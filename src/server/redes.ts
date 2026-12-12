// ============================================================================
// REDES: THE SOCIAL NETWORKS OF LUZ & HUMANIDAD (2026-12-12, phase 1: Facebook and Instagram)
// ============================================================================
// Eugenio, 18:08: «créame una aplicación con la URL humanity.wiki/redes que me permita gestionar todas las redes
// sociales de Luz y Humanidad… dándole a la aprobación, se pueda generar contenido y publicaciones que luego se
// publiquen en todas estas redes… Que se prepare el contenido y se adapte a cada una de ellas… hacer un track de cómo va
// cada red social y el engagement y el número de seguidores… planificando en un calendario… se vayan agregando la
// experiencia de lo que funciona y lo que no… Empecemos por la de Instagram y Facebook.»
//
// What this module does:
//  · CONNECT. «Conectar con Facebook» sends Eugenio to Facebook's own permission screen (he signs in there, never
//    here). On the way back, the Pages he manages and the Instagram professional accounts linked to them are saved,
//    each with its Page key encrypted (`seguridad/cifrado.ts`). A Page key obtained from a long-lived user key does not
//    expire, so nobody has to reconnect every 60 days.
//  · PREPARE. A post is an idea, a picture and one text per network. The AI can propose those texts, after reading the
//    learnings («lo que funciona y lo que no») and the numbers of the latest posts.
//  · APPROVE. Nothing goes out as a draft. Approving is the only door: it goes out at once, or at the date set in the
//    calendar (a pass every minute).
//  · MEASURE. Followers per profile and day, and likes, comments and shares per post, read back from the networks.
//
// Admin only (level 4), every route: these are the association's official accounts.
//
// WITHOUT META KEYS THIS DOES NOT BREAK, IT SWITCHES OFF: no `META_APP_ID` / `META_APP_SECRET` (or no `CLAVE_MAESTRA`
// to encrypt with) and the screen shows the setup steps instead of the button. Drafts, the calendar and the learnings
// work without them.
import type { Express, Request, Response } from 'express';
import { sql } from 'drizzle-orm';
import crypto from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { cifrar, descifrar, hayClaveMaestra } from './seguridad/cifrado.js';
import { rutaLocalDeUpload } from './uploads.js';
import { getProvider, providerOfModel } from './ai/provider.js';
import { hayPresupuesto, apuntarGasto } from './ai/tope.js';

const ADMIN = 4;

// ── THE NETWORKS ────────────────────────────────────────────────────────────
// `disponible`: can be connected today. The rest are listed so a draft can already carry their text, and so the screen
// says what is coming instead of pretending they are not wanted.
export const REDES: Record<string, { nombre: string; limite: number; disponible: boolean; necesitaImagen?: boolean; estilo: string }> = {
  instagram: { nombre: 'Instagram', limite: 2200, disponible: true, necesitaImagen: true,
    estilo: 'Visual y cercano. Primera línea que enganche (se corta a los ~125 caracteres). Frases cortas, saltos de línea, 1–3 emojis con sentido, llamada a la acción suave («enlace en la bio», «guárdalo», «cuéntanos»). Entre 5 y 12 hashtags relevantes al final, en español.' },
  facebook: { nombre: 'Facebook', limite: 5000, disponible: true,
    estilo: 'Más narrativo y comunitario. Cuenta la historia y el porqué, puede ser más largo (80–250 palabras). Pregunta al final para invitar a comentar. Pocos hashtags (0–3). Si hay un enlace, que vaya en el texto.' },
  linkedin: { nombre: 'LinkedIn', limite: 3000, disponible: false,
    estilo: 'Profesional, con datos e impacto: qué problema, qué solución, qué resultado medible. Párrafos cortos. 3–5 hashtags.' },
  x: { nombre: 'X (Twitter)', limite: 280, disponible: false,
    estilo: 'Una idea, directa, menos de 280 caracteres contando el enlace. 1–2 hashtags como mucho.' },
  youtube: { nombre: 'YouTube', limite: 5000, disponible: false,
    estilo: 'Descripción de vídeo: dos primeras líneas con la idea clave, después contexto, enlaces y capítulos si los hay.' },
};
const DE_META = ['facebook', 'instagram'];

// ── META ────────────────────────────────────────────────────────────────────
// The Graph API version is fixed per call (v26.0, July 2026; versions live about two years). A test may point the
// addresses elsewhere; in production these variables do not exist.
const VERSION = () => process.env.META_GRAPH_VERSION || 'v26.0';
const GRAPH = () => process.env.META_GRAPH_URL || `https://graph.facebook.com/${VERSION()}`;
const DIALOGO = () => process.env.META_DIALOG_URL || `https://www.facebook.com/${VERSION()}/dialog/oauth`;
/** The public address Meta's servers fetch the picture from (they cannot see a page behind a session). */
const PUBLICA = () => (process.env.REDES_URL_PUBLICA || 'https://humanity.wiki').replace(/\/+$/, '');
const PERMISOS_META = [
  'pages_show_list', 'pages_read_engagement', 'pages_manage_posts', 'read_insights', 'business_management',
  'instagram_basic', 'instagram_content_publish', 'instagram_manage_insights', 'instagram_manage_comments',
  // Who commented on the Page's posts (the community list). Without it Facebook hides the author of each comment.
  'pages_read_user_content',
];
const metaFaltan = () => [
  !process.env.META_APP_ID && 'META_APP_ID',
  !process.env.META_APP_SECRET && 'META_APP_SECRET',
  !hayClaveMaestra() && 'CLAVE_MAESTRA',
].filter(Boolean) as string[];
// Always the same address (not the one the request came by: www., another domain…), because Facebook compares it letter
// by letter with the one pasted in the app's settings.
const vuelta = (_req?: Request) => process.env.META_REDIRECT_URI || `${PUBLICA()}/api/redes/meta/vuelta`;

// The round-trip pass (same as `google.ts`): signed here, checked on the way back, ten minutes of life.
// No hardcoded fallback (src/server/CLAUDE.md, «Secrets»). Production has no SESSION_SECRET (seen in /redes on
// 2026-12-12), so the pass is signed with a key derived from CLAVE_MAESTRA, which it does have and without which
// nothing here works anyway. Derived, not reused: the master key itself never signs anything.
const SECRETO = () => process.env.SESSION_SECRET
  || (process.env.CLAVE_MAESTRA ? crypto.createHash('sha256').update(`redes-pase:${process.env.CLAVE_MAESTRA}`).digest('base64url') : '');
function firmarPase(userId: string): string {
  if (!SECRETO()) throw new Error('No hay con qué firmar el pase (SESSION_SECRET o CLAVE_MAESTRA).');
  const cuerpo = Buffer.from(JSON.stringify({ u: userId, t: Date.now(), r: 'redes' })).toString('base64url');
  return `${cuerpo}.${crypto.createHmac('sha256', SECRETO()).update(cuerpo).digest('base64url')}`;
}
function abrirPase(pase: string): string | null {
  const [cuerpo, firma] = String(pase).split('.');
  if (!cuerpo || !firma || !SECRETO()) return null;
  const a = Buffer.from(firma), b = Buffer.from(crypto.createHmac('sha256', SECRETO()).update(cuerpo).digest('base64url'));
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const { u, t, r } = JSON.parse(Buffer.from(cuerpo, 'base64url').toString());
    return u && r === 'redes' && Date.now() - t < 10 * 60 * 1000 ? String(u) : null;
  } catch { return null; }
}

class ErrorDeRed extends Error {}
/** One call to the Graph API. Meta's error text is kept (it says what is wrong); the key never is. */
async function graph(ruta: string, opciones: { token?: string; metodo?: 'GET' | 'POST' | 'DELETE'; datos?: Record<string, string> }): Promise<any> {
  const metodo = opciones.metodo || 'GET';
  const campos = { ...(opciones.datos || {}), ...(opciones.token ? { access_token: opciones.token } : {}) };
  const enLaUrl = metodo !== 'POST';
  const r = await fetch(`${GRAPH()}/${ruta.replace(/^\/+/, '')}${enLaUrl ? `?${new URLSearchParams(campos)}` : ''}`, {
    method: metodo,
    ...(enLaUrl ? {} : { headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(campos) }),
    signal: AbortSignal.timeout(30000),
  });
  const j: any = await r.json().catch(() => null);
  if (!r.ok || j?.error) {
    const e = j?.error;
    throw new ErrorDeRed(e?.error_user_msg || e?.message || `La red ha contestado ${r.status}.`);
  }
  return j;
}

const nuevoId = (prefijo: string) => prefijo + crypto.randomBytes(8).toString('base64url').replace(/[-_]/g, '').toUpperCase().slice(0, 10);

function esAdmin(req: Request, res: Response): boolean {
  if (!req.user) { res.status(401).json({ error: 'Inicia sesión.' }); return false; }
  if ((req.user.roleLevel ?? 0) < ADMIN) { res.status(403).json({ error: 'Las redes de la asociación son solo para la administración.' }); return false; }
  return true;
}

async function tokenDeCuenta(db: any, cuentaId: string): Promise<{ token: string; cuenta: any } | null> {
  const c = (await db.execute(sql`SELECT * FROM redes_cuentas WHERE id = ${cuentaId}`)).rows[0] as any;
  if (!c?.token_cifrado) return null;
  try { return { token: descifrar(c.token_cifrado, c.token_llave), cuenta: c }; }
  catch {
    await db.execute(sql`UPDATE redes_cuentas SET rota_desde = COALESCE(rota_desde, now()), rota_porque = 'no se ha podido descifrar la llave guardada' WHERE id = ${cuentaId}`);
    return null;
  }
}

// ── PUBLISHING ──────────────────────────────────────────────────────────────
const urlImagen = (versionId: string) => `${PUBLICA()}/api/redes/imagen/${encodeURIComponent(versionId)}.jpg`;

async function publicarVersion(db: any, v: any, p: any): Promise<{ externo_id: string; enlace: string | null }> {
  const llave = v.cuenta_id ? await tokenDeCuenta(db, v.cuenta_id) : null;
  if (!llave) throw new ErrorDeRed('La cuenta no está conectada (o su permiso se ha roto). Vuelve a conectarla en «Cuentas».');
  const { token, cuenta } = llave;
  const texto = String(v.texto || '').trim();
  if (v.red === 'facebook') {
    if (p.imagen) {
      const j = await graph(`${cuenta.externo_id}/photos`, { token, metodo: 'POST', datos: { url: urlImagen(v.id), caption: texto, published: 'true' } });
      const id = String(j.post_id || j.id);
      return { externo_id: id, enlace: `https://www.facebook.com/${id}` };
    }
    if (!texto) throw new ErrorDeRed('Una publicación de Facebook sin imagen necesita texto.');
    const j = await graph(`${cuenta.externo_id}/feed`, { token, metodo: 'POST', datos: { message: texto } });
    return { externo_id: String(j.id), enlace: `https://www.facebook.com/${j.id}` };
  }
  if (v.red === 'instagram') {
    if (!p.imagen) throw new ErrorDeRed('Instagram no admite publicaciones sin imagen.');
    // Two steps: a container with the picture, wait until Instagram has processed it, then publish it.
    const c = await graph(`${cuenta.externo_id}/media`, { token, metodo: 'POST', datos: { image_url: urlImagen(v.id), caption: texto } });
    for (let i = 0; i < 15; i++) {
      const e = await graph(String(c.id), { token, datos: { fields: 'status_code' } }).catch(() => null);
      if (!e || e.status_code === 'FINISHED') break;
      if (e.status_code === 'ERROR' || e.status_code === 'EXPIRED') throw new ErrorDeRed('Instagram no ha podido procesar la imagen (debe ser JPG, de 320 a 1.440 px de ancho, entre 4:5 y 1,91:1).');
      await new Promise(r => setTimeout(r, 2000));
    }
    const j = await graph(`${cuenta.externo_id}/media_publish`, { token, metodo: 'POST', datos: { creation_id: String(c.id) } });
    const info = await graph(String(j.id), { token, datos: { fields: 'permalink' } }).catch(() => null);
    return { externo_id: String(j.id), enlace: info?.permalink || null };
  }
  throw new ErrorDeRed(`${REDES[v.red]?.nombre || v.red} todavía no se puede conectar.`);
}

/** Recomputes a post's state from its versions. */
async function cerrarPublicacion(db: any, publicacionId: string) {
  await db.execute(sql`
    UPDATE redes_publicaciones p SET estado = CASE
        WHEN NOT EXISTS (SELECT 1 FROM redes_versiones v WHERE v.publicacion_id = p.id AND v.activa AND v.estado IN ('pendiente', 'publicando')) THEN
          CASE WHEN NOT EXISTS (SELECT 1 FROM redes_versiones v WHERE v.publicacion_id = p.id AND v.activa AND v.estado = 'publicada') THEN 'error'
               WHEN EXISTS (SELECT 1 FROM redes_versiones v WHERE v.publicacion_id = p.id AND v.activa AND v.estado IN ('error', 'sin_cuenta')) THEN 'parcial'
               ELSE 'publicada' END
        ELSE p.estado END,
      updated_at = now()
    WHERE p.id = ${publicacionId} AND p.estado = 'aprobada'`);
}

let enMarcha = false;
/** The pass: every approved version whose time has come. Claiming them first (UPDATE … RETURNING) means two passes —
 *  or two servers — can never send the same post twice. */
async function pasada(db: any, soloPublicacion?: string): Promise<void> {
  if (enMarcha && !soloPublicacion) return;
  if (!soloPublicacion) enMarcha = true;
  try {
    // A version left «publicando» for 15 minutes (the server stopped half-way): it may or may not have gone out, and
    // trying again could post it twice. It is marked so a person looks before retrying.
    await db.execute(sql`UPDATE redes_versiones SET estado = 'error', error = 'No se sabe si llegó a salir (el servidor se paró a medias). Míralo en la red antes de reintentar.'
      WHERE estado = 'publicando' AND tomada_at < now() - interval '15 minutes'`);
    const tomadas = (await db.execute(sql`
      UPDATE redes_versiones v SET estado = 'publicando', intentos = v.intentos + 1, tomada_at = now()
        FROM redes_publicaciones p
       WHERE v.publicacion_id = p.id AND p.estado = 'aprobada' AND p.archived_at IS NULL
         AND (p.programada_at IS NULL OR p.programada_at <= now())
         AND v.estado = 'pendiente' AND v.activa
         AND (${soloPublicacion ?? null}::text IS NULL OR p.id = ${soloPublicacion ?? null})
      RETURNING v.*, p.imagen AS p_imagen`)).rows as any[];
    const tocadas = new Set<string>();
    for (const v of tomadas) {
      tocadas.add(v.publicacion_id);
      try {
        const r = await publicarVersion(db, v, { imagen: v.p_imagen });
        await db.execute(sql`UPDATE redes_versiones SET estado = 'publicada', externo_id = ${r.externo_id}, enlace = ${r.enlace}, publicada_at = now(), error = NULL WHERE id = ${v.id}`);
      } catch (e: any) {
        const msg = e instanceof ErrorDeRed ? e.message : 'Algo ha fallado al publicar.';
        if (!(e instanceof ErrorDeRed)) console.error('[redes] publicar:', e);
        await db.execute(sql`UPDATE redes_versiones SET estado = 'error', error = ${msg.slice(0, 500)} WHERE id = ${v.id}`);
      }
    }
    for (const id of tocadas) await cerrarPublicacion(db, id);
  } catch (e) {
    console.error('[redes] pasada:', e);
  } finally {
    if (!soloPublicacion) enMarcha = false;
  }
}

// ── NUMBERS ─────────────────────────────────────────────────────────────────
/** Followers today for every profile, the latest posts of each with their numbers, and the numbers of what was
 *  published from here. Meta has been removing «reach» and «impressions» metrics (v25–v26), so this reads what
 *  stays: followers, likes, comments, shares; the extra Instagram ones are asked for and skipped if refused. */
async function actualizarNumeros(db: any): Promise<{ cuentas: number; errores: string[] }> {
  const cuentas = (await db.execute(sql`SELECT id FROM redes_cuentas WHERE token_cifrado IS NOT NULL AND red IN ('facebook', 'instagram')`)).rows as any[];
  const errores: string[] = [];
  for (const { id } of cuentas) {
    const llave = await tokenDeCuenta(db, id);
    if (!llave) continue;
    const { token, cuenta } = llave;
    try {
      let seguidores: number | null = null, publicaciones: number | null = null, recientes: any[] = [];
      if (cuenta.red === 'facebook') {
        const j = await graph(cuenta.externo_id, { token, datos: { fields: 'followers_count,fan_count,name,picture{url}' } });
        seguidores = Number(j.followers_count ?? j.fan_count ?? 0) || 0;
        const posts = await graph(`${cuenta.externo_id}/posts`, { token, datos: { limit: '25', fields: 'id,message,created_time,permalink_url,full_picture,shares,reactions.summary(total_count).limit(0),comments.summary(total_count).limit(0)' } }).catch(() => ({ data: [] }));
        recientes = (posts.data || []).map((x: any) => ({
          id: x.id, texto: String(x.message || '').slice(0, 280), fecha: x.created_time, enlace: x.permalink_url, imagen: x.full_picture || null,
          me_gusta: x.reactions?.summary?.total_count ?? 0, comentarios: x.comments?.summary?.total_count ?? 0, compartidos: x.shares?.count ?? 0,
        }));
        await db.execute(sql`UPDATE redes_cuentas SET nombre = COALESCE(${j.name || null}, nombre), foto = COALESCE(${j.picture?.data?.url || null}, foto) WHERE id = ${id}`);
      } else {
        const j = await graph(cuenta.externo_id, { token, datos: { fields: 'followers_count,media_count,username,profile_picture_url' } });
        seguidores = Number(j.followers_count ?? 0) || 0;
        publicaciones = Number(j.media_count ?? 0) || 0;
        const media = await graph(`${cuenta.externo_id}/media`, { token, datos: { limit: '25', fields: 'id,caption,timestamp,permalink,media_type,media_url,thumbnail_url,like_count,comments_count' } }).catch(() => ({ data: [] }));
        recientes = [];
        for (const x of media.data || []) {
          const extra: any = {};
          const ins = await graph(`${x.id}/insights`, { token, datos: { metric: 'reach,saved,shares,total_interactions' } }).catch(() => null);
          for (const m of ins?.data || []) extra[m.name] = m.values?.[0]?.value ?? m.total_value?.value ?? null;
          recientes.push({
            id: x.id, texto: String(x.caption || '').slice(0, 280), fecha: x.timestamp, enlace: x.permalink, imagen: x.thumbnail_url || x.media_url || null,
            me_gusta: x.like_count ?? 0, comentarios: x.comments_count ?? 0, compartidos: extra.shares ?? 0, guardados: extra.saved ?? null, alcance: extra.reach ?? null,
          });
        }
        await db.execute(sql`UPDATE redes_cuentas SET usuario = COALESCE(${j.username || null}, usuario), foto = COALESCE(${j.profile_picture_url || null}, foto) WHERE id = ${id}`);
      }
      await db.execute(sql`
        INSERT INTO redes_metricas (cuenta_id, dia, seguidores, publicaciones) VALUES (${id}, (now() AT TIME ZONE 'Europe/Madrid')::date, ${seguidores}, ${publicaciones})
        ON CONFLICT (cuenta_id, dia) DO UPDATE SET seguidores = EXCLUDED.seguidores, publicaciones = COALESCE(EXCLUDED.publicaciones, redes_metricas.publicaciones)`);
      await db.execute(sql`UPDATE redes_cuentas SET datos = datos || jsonb_build_object('recientes', ${JSON.stringify(recientes)}::jsonb, 'leida_at', now()::text), rota_desde = NULL, rota_porque = NULL WHERE id = ${id}`);
      // The posts made from here take their numbers from that same list (no extra calls).
      for (const x of recientes) {
        await db.execute(sql`UPDATE redes_versiones SET metricas = ${JSON.stringify({ me_gusta: x.me_gusta, comentarios: x.comentarios, compartidos: x.compartidos, guardados: x.guardados ?? null, alcance: x.alcance ?? null, seguidores })}::jsonb, metricas_at = now()
          WHERE cuenta_id = ${id} AND externo_id = ${String(x.id)}`);
      }
    } catch (e: any) {
      const msg = e instanceof ErrorDeRed ? e.message : 'error leyendo los números';
      errores.push(`${cuenta.nombre || cuenta.usuario || cuenta.red}: ${msg}`);
      if (e instanceof ErrorDeRed && /token|session|permission|OAuth/i.test(msg)) {
        await db.execute(sql`UPDATE redes_cuentas SET rota_desde = COALESCE(rota_desde, now()), rota_porque = ${msg.slice(0, 300)} WHERE id = ${id}`);
      }
    }
  }
  return { cuentas: cuentas.length, errores };
}

// ── THE COMMUNITY: WHO COMMENTS AND WHO MENTIONS US ─────────────────────────
// Eugenio, 18:39: «examine una vez a la semana los seguidores que tenemos y los que más interactúan, para establecer
// una amistad más cercana hacia ellos». He proposed scraping Instagram (followers, who liked each post); declined:
// it breaks Instagram's terms, needs a bot logged in with the account's password, and gets accounts restricted
// (memory/03_DECISIONS.md). The official API gives the people who COMMENT on our posts and who MENTION (tag) us —
// the ones who took the trouble — and that is what this reads. Followers stay a number; likes stay a count.
async function leerComunidad(db: any): Promise<{ personas: number; errores: string[] }> {
  const cuentas = (await db.execute(sql`SELECT id FROM redes_cuentas WHERE token_cifrado IS NOT NULL AND red IN ('facebook', 'instagram')`)).rows as any[];
  const errores: string[] = [];
  const apuntar = async (cuenta: any, red: string, autor: { id: string; usuario?: string | null; nombre?: string | null }, x: { id: string; tipo: string; publicacion: string; enlace: string | null; texto: string; fecha: string | null }) => {
    if (!autor.id) return;
    const persona = (await db.execute(sql`
      INSERT INTO redes_personas (id, red, externo_id, usuario, nombre) VALUES (${nuevoId('RH')}, ${red}, ${autor.id}, ${autor.usuario || null}, ${autor.nombre || null})
      ON CONFLICT (red, externo_id) DO UPDATE SET usuario = COALESCE(EXCLUDED.usuario, redes_personas.usuario), nombre = COALESCE(EXCLUDED.nombre, redes_personas.nombre)
      RETURNING id`)).rows[0] as any;
    await db.execute(sql`INSERT INTO redes_interacciones (id, persona_id, cuenta_id, tipo, publicacion, enlace, texto, fecha)
      VALUES (${`${red}:${x.tipo}:${x.id}`}, ${persona.id}, ${cuenta.id}, ${x.tipo}, ${x.publicacion}, ${x.enlace}, ${x.texto.slice(0, 280)}, ${fechaValida(x.fecha)})
      ON CONFLICT (id) DO NOTHING`);
  };
  for (const { id } of cuentas) {
    const llave = await tokenDeCuenta(db, id);
    if (!llave) continue;
    const { token, cuenta } = llave;
    try {
      if (cuenta.red === 'instagram') {
        const media = await graph(`${cuenta.externo_id}/media`, { token, datos: { limit: '25', fields: 'id,permalink' } });
        for (const m of media.data || []) {
          const c = await graph(`${m.id}/comments`, { token, datos: { limit: '50', fields: 'id,text,timestamp,username,from{id,username}' } }).catch(() => ({ data: [] }));
          for (const k of c.data || []) {
            const usuario = k.from?.username || k.username;
            if (!usuario || usuario === cuenta.usuario) continue;
            // Keyed by the handle: mentions only come with the handle, and one person must be one row.
            await apuntar(cuenta, 'instagram', { id: String(usuario).toLowerCase(), usuario }, { id: k.id, tipo: 'comentario', publicacion: m.id, enlace: m.permalink || null, texto: String(k.text || ''), fecha: k.timestamp });
          }
        }
        const etiquetas = await graph(`${cuenta.externo_id}/tags`, { token, datos: { limit: '50', fields: 'id,caption,permalink,timestamp,username' } }).catch(() => ({ data: [] }));
        for (const t of etiquetas.data || []) {
          if (!t.username || t.username === cuenta.usuario) continue;
          await apuntar(cuenta, 'instagram', { id: String(t.username).toLowerCase(), usuario: t.username }, { id: t.id, tipo: 'mencion', publicacion: t.id, enlace: t.permalink || null, texto: String(t.caption || ''), fecha: t.timestamp });
        }
      } else {
        const posts = await graph(`${cuenta.externo_id}/posts`, { token, datos: { limit: '25', fields: 'id,permalink_url' } });
        for (const p of posts.data || []) {
          const c = await graph(`${p.id}/comments`, { token, datos: { limit: '50', fields: 'id,message,created_time,from{id,name}' } }).catch(() => ({ data: [] }));
          for (const k of c.data || []) {
            if (!k.from?.id || String(k.from.id) === String(cuenta.externo_id)) continue;
            await apuntar(cuenta, 'facebook', { id: String(k.from.id), nombre: k.from.name }, { id: k.id, tipo: 'comentario', publicacion: p.id, enlace: p.permalink_url || null, texto: String(k.message || ''), fecha: k.created_time });
          }
        }
      }
      await db.execute(sql`UPDATE redes_cuentas SET datos = datos || jsonb_build_object('comunidad_at', now()::text) WHERE id = ${id}`);
    } catch (e: any) {
      errores.push(`${cuenta.nombre || cuenta.usuario || cuenta.red}: ${e instanceof ErrorDeRed ? e.message : 'error leyendo los comentarios'}`);
    }
  }
  await db.execute(sql`
    UPDATE redes_personas p SET
      comentarios = (SELECT count(*) FROM redes_interacciones i WHERE i.persona_id = p.id AND i.tipo = 'comentario'),
      menciones   = (SELECT count(*) FROM redes_interacciones i WHERE i.persona_id = p.id AND i.tipo = 'mencion'),
      primera_at  = (SELECT min(fecha) FROM redes_interacciones i WHERE i.persona_id = p.id),
      ultima_at   = (SELECT max(fecha) FROM redes_interacciones i WHERE i.persona_id = p.id)`);
  const n = (await db.execute(sql`SELECT count(*)::int AS n FROM redes_personas`)).rows[0] as any;
  return { personas: n?.n || 0, errores };
}

// ── THE AI ──────────────────────────────────────────────────────────────────
const MODELO = () => process.env.REDES_MODELO || 'claude-sonnet-5';

async function contextoParaIA(db: any): Promise<string> {
  const aprendizajes = (await db.execute(sql`SELECT tipo, texto, red FROM redes_aprendizajes WHERE archived_at IS NULL ORDER BY created_at DESC LIMIT 60`)).rows as any[];
  const cuentas = (await db.execute(sql`SELECT red, nombre, usuario, datos->'recientes' AS recientes FROM redes_cuentas WHERE token_cifrado IS NOT NULL`)).rows as any[];
  const areas = (await db.execute(sql`SELECT config->'sitio'->'sectores' AS s FROM knowledge_windows WHERE id = 'KWMUO4S4V663'`)).rows[0] as any;
  const sectores = Array.isArray(areas?.s) ? areas.s.map((s: any) => `${s.titulo}${s.vision ? `: ${String(s.vision).slice(0, 160)}` : ''}`).join('\n') : '';
  const etiqueta: Record<string, string> = { funciona: 'FUNCIONA', no_funciona: 'NO FUNCIONA', idea: 'IDEA' };
  const mejores = cuentas.flatMap(c => (Array.isArray(c.recientes) ? c.recientes : []).map((x: any) => ({ ...x, red: c.red })))
    .sort((a: any, b: any) => (b.me_gusta + 2 * b.comentarios + 3 * b.compartidos) - (a.me_gusta + 2 * a.comentarios + 3 * a.compartidos));
  const linea = (x: any) => `- [${x.red}] ${x.me_gusta} me gusta, ${x.comentarios} comentarios, ${x.compartidos} compartidos: «${String(x.texto).replace(/\s+/g, ' ').slice(0, 160)}»`;
  return [
    'LUZ & HUMANIDAD (Asociación Sociocultural Light for Humanity): laboratorio de innovación ecosocial que crea soluciones para comunidades humanas (energía solar comunitaria, movilidad ligera, agricultura sintrópica, economía, conciencia, relaciones…). Web: luzhumanidad.com.',
    sectores && `ÁREAS:\n${sectores}`,
    aprendizajes.length ? `APRENDIZAJES DEL EQUIPO (lo que funciona y lo que no; respétalos):\n${aprendizajes.map(a => `- ${etiqueta[a.tipo] || 'IDEA'}${a.red ? ` (${a.red})` : ''}: ${a.texto}`).join('\n')}` : '',
    mejores.length ? `LAS PUBLICACIONES QUE MEJOR HAN FUNCIONADO:\n${mejores.slice(0, 6).map(linea).join('\n')}` : '',
    mejores.length > 6 ? `LAS QUE PEOR:\n${mejores.slice(-4).map(linea).join('\n')}` : '',
  ].filter(Boolean).join('\n\n');
}

async function pedirJSON(db: any, sistema: string, usuario: string, maxTokens: number): Promise<{ datos: any; error?: string; status?: number }> {
  const presupuesto = await hayPresupuesto(db);
  if (!presupuesto.ok) return { datos: null, error: presupuesto.mensaje, status: 429 };
  const proveedor = getProvider(providerOfModel(MODELO()));
  if (!proveedor.isReady()) return { datos: null, error: 'La IA no está configurada en este servidor.', status: 503 };
  const r = await proveedor.complete({ system: sistema, messages: [{ role: 'user', content: usuario }], maxTokens, temperature: 0.7, model: MODELO() });
  apuntarGasto(r.costCents);
  const m = String(r.text || '').match(/\{[\s\S]*\}/);
  try { return { datos: JSON.parse(m ? m[0] : '{}') }; } catch { return { datos: null, error: 'La IA no ha devuelto una propuesta utilizable. Vuelve a intentarlo.', status: 502 }; }
}

// ── READING POSTS ───────────────────────────────────────────────────────────
async function leerPublicaciones(db: any, filtro: { id?: string; desde?: string; hasta?: string }) {
  const filas = (await db.execute(sql`
    SELECT p.*, COALESCE((SELECT json_agg(json_build_object('id', v.id, 'red', v.red, 'texto', v.texto, 'activa', v.activa, 'estado', v.estado,
             'enlace', v.enlace, 'error', v.error, 'publicada_at', v.publicada_at, 'metricas', v.metricas, 'cuenta_id', v.cuenta_id) ORDER BY v.red)
           FROM redes_versiones v WHERE v.publicacion_id = p.id), '[]') AS versiones
      FROM redes_publicaciones p
     WHERE p.archived_at IS NULL
       AND (${filtro.id ?? null}::text IS NULL OR p.id = ${filtro.id ?? null})
       AND (${filtro.desde ?? null}::timestamptz IS NULL OR COALESCE(p.programada_at, p.created_at) >= ${filtro.desde ?? null}::timestamptz)
       AND (${filtro.hasta ?? null}::timestamptz IS NULL OR COALESCE(p.programada_at, p.created_at) < ${filtro.hasta ?? null}::timestamptz)
     ORDER BY COALESCE(p.programada_at, p.created_at) DESC
     LIMIT 500`)).rows as any[];
  return filas;
}

function limpiarVersiones(entrada: any): Array<{ red: string; texto: string; activa: boolean }> {
  const lista = Array.isArray(entrada) ? entrada : [];
  const vistas = new Set<string>();
  return lista.filter((v: any) => REDES[v?.red] && !vistas.has(v.red) && vistas.add(v.red))
    .map((v: any) => ({ red: String(v.red), texto: String(v.texto || '').slice(0, REDES[v.red].limite + 500), activa: v.activa !== false }));
}

const fechaValida = (x: any): string | null => {
  if (x === null || x === undefined || x === '') return null;
  const d = new Date(String(x));
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
};

async function guardarVersiones(db: any, publicacionId: string, versiones: Array<{ red: string; texto: string; activa: boolean }>) {
  for (const v of versiones) {
    const cuenta = (await db.execute(sql`SELECT id FROM redes_cuentas WHERE red = ${v.red} AND token_cifrado IS NOT NULL ORDER BY conectada_at DESC LIMIT 1`)).rows[0] as any;
    await db.execute(sql`
      INSERT INTO redes_versiones (id, publicacion_id, cuenta_id, red, texto, activa) VALUES (${nuevoId('RV')}, ${publicacionId}, ${cuenta?.id ?? null}, ${v.red}, ${v.texto}, ${v.activa})
      ON CONFLICT (publicacion_id, red) DO UPDATE SET texto = EXCLUDED.texto, activa = EXCLUDED.activa, cuenta_id = COALESCE(EXCLUDED.cuenta_id, redes_versiones.cuenta_id)
      WHERE redes_versiones.estado <> 'publicada'`);
  }
  const redes = versiones.map(v => v.red);
  // A network taken out of the post: its version goes, unless it already went out.
  await db.execute(sql`DELETE FROM redes_versiones WHERE publicacion_id = ${publicacionId} AND estado <> 'publicada'
    AND NOT (red = ANY(ARRAY(SELECT jsonb_array_elements_text(${JSON.stringify(redes)}::jsonb))))`);
}

export function registrarRedes(app: Express, db: any) {
  // ── STATE ──
  app.get('/api/redes/estado', async (req: Request, res: Response) => {
    try {
      res.set('Cache-Control', 'private, no-store');
      if (!esAdmin(req, res)) return;
      const cuentas = (await db.execute(sql`
        SELECT c.id, c.red, c.externo_id, c.nombre, c.usuario, c.foto, c.pagina_id, c.conectada_at, c.rota_desde, c.rota_porque,
               (c.token_cifrado IS NOT NULL) AS con_llave, c.datos->>'leida_at' AS leida_at
          FROM redes_cuentas c ORDER BY c.red, c.nombre`)).rows;
      const proveedor = getProvider(providerOfModel(MODELO()));
      res.json({
        redes: REDES,
        meta: { configurada: metaFaltan().length === 0, faltan: metaFaltan(), vuelta: vuelta(req), permisos: PERMISOS_META, version: VERSION() },
        ia: proveedor.isReady(),
        cuentas,
      });
    } catch (e: any) { console.error('[redes] estado:', e); res.status(500).json({ error: e.message }); }
  });

  // ── CONNECT WITH FACEBOOK (covers Instagram) ──
  app.get('/api/redes/meta/conectar', (req: Request, res: Response) => {
    if (!req.user || (req.user.roleLevel ?? 0) < ADMIN) return res.status(403).send('Solo la administración puede conectar las redes de la asociación.');
    if (metaFaltan().length) return res.status(503).send(`Falta configurar en el servidor: ${metaFaltan().join(', ')}.`);
    const p = new URLSearchParams({
      client_id: process.env.META_APP_ID!, redirect_uri: vuelta(req), response_type: 'code', state: firmarPase(req.user.id),
      ...(process.env.META_CONFIG_ID ? { config_id: process.env.META_CONFIG_ID } : { scope: PERMISOS_META.join(',') }),
    });
    res.redirect(`${DIALOGO()}?${p}`);
  });

  app.get('/api/redes/meta/vuelta', async (req: Request, res: Response) => {
    const pagina = (titulo: string, detalle: string, bien: boolean) => res.send(
      `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${titulo}</title>`
      + `<body style="font:15px/1.5 system-ui;padding:3rem 1.5rem;max-width:34rem;margin:auto;color:#0f172a">`
      + `<h1 style="font-size:1.15rem">${bien ? '✅' : '⚠️'} ${titulo}</h1><p style="color:#475569">${detalle}</p>`
      + `<p><a href="/redes/cuentas" style="color:#0f172a;font-weight:700">Volver a Redes</a></p>`
      + `<script>try{window.opener&&window.opener.postMessage({redes:'${bien ? 'ok' : 'error'}'},location.origin);${bien ? 'setTimeout(function(){window.opener?window.close():location.href="/redes/cuentas"},1500)' : ''}}catch(e){}</script>`);
    try {
      if (req.query.error) return pagina('No se ha conectado', 'Has cancelado el permiso, o Facebook no lo ha concedido. No se ha guardado nada.', false);
      const userId = abrirPase(String(req.query.state || ''));
      if (!userId) return pagina('Esta vuelta no vale', 'El pase ha caducado o no es nuestro. Vuelve a empezar desde humanity.wiki/redes.', false);
      const u = (await db.execute(sql`SELECT role_level FROM users WHERE id = ${userId}`)).rows[0] as any;
      if (!u || Number(u.role_level) < ADMIN) return pagina('Sin permiso', 'Solo la administración puede conectar las redes de la asociación.', false);
      const codigo = String(req.query.code || '');
      if (!codigo) return pagina('Falta el código', 'Facebook no ha devuelto el código de autorización.', false);

      // The code → a short user key → a long-lived one (60 days). The Page keys read with the long one do not expire.
      const corta = await graph('oauth/access_token', { datos: { client_id: process.env.META_APP_ID!, client_secret: process.env.META_APP_SECRET!, redirect_uri: vuelta(req), code: codigo } });
      const larga = await graph('oauth/access_token', { datos: { grant_type: 'fb_exchange_token', client_id: process.env.META_APP_ID!, client_secret: process.env.META_APP_SECRET!, fb_exchange_token: corta.access_token } });
      const paginas = await graph('me/accounts', { token: larga.access_token, datos: { limit: '100', fields: 'id,name,access_token,picture{url},instagram_business_account{id,username,profile_picture_url}' } });
      const lista = (paginas.data || []) as any[];
      if (!lista.length) return pagina('No hay páginas', 'Tu usuario de Facebook no administra ninguna página, o no la marcaste en la pantalla de permisos. Vuelve a conectar y marca la página de Luz & Humanidad.', false);
      let ig = 0;
      for (const pg of lista) {
        if (!pg.access_token) continue;
        const f = cifrar(String(pg.access_token));
        await db.execute(sql`
          INSERT INTO redes_cuentas (id, red, externo_id, nombre, foto, token_cifrado, token_llave, conectada_por)
          VALUES (${nuevoId('RC')}, 'facebook', ${String(pg.id)}, ${pg.name || null}, ${pg.picture?.data?.url || null}, ${JSON.stringify(f.paquete)}::jsonb, ${JSON.stringify(f.llaveEnvuelta)}::jsonb, ${userId})
          ON CONFLICT (red, externo_id) DO UPDATE SET nombre = EXCLUDED.nombre, foto = EXCLUDED.foto, token_cifrado = EXCLUDED.token_cifrado,
            token_llave = EXCLUDED.token_llave, conectada_por = EXCLUDED.conectada_por, conectada_at = now(), rota_desde = NULL, rota_porque = NULL`);
        const cuentaIg = pg.instagram_business_account;
        if (cuentaIg?.id) {
          ig++;
          const g = cifrar(String(pg.access_token));
          await db.execute(sql`
            INSERT INTO redes_cuentas (id, red, externo_id, nombre, usuario, foto, pagina_id, token_cifrado, token_llave, conectada_por)
            VALUES (${nuevoId('RC')}, 'instagram', ${String(cuentaIg.id)}, ${cuentaIg.username || pg.name || null}, ${cuentaIg.username || null}, ${cuentaIg.profile_picture_url || null}, ${String(pg.id)},
                    ${JSON.stringify(g.paquete)}::jsonb, ${JSON.stringify(g.llaveEnvuelta)}::jsonb, ${userId})
            ON CONFLICT (red, externo_id) DO UPDATE SET nombre = EXCLUDED.nombre, usuario = EXCLUDED.usuario, foto = EXCLUDED.foto, pagina_id = EXCLUDED.pagina_id,
              token_cifrado = EXCLUDED.token_cifrado, token_llave = EXCLUDED.token_llave, conectada_por = EXCLUDED.conectada_por, conectada_at = now(), rota_desde = NULL, rota_porque = NULL`);
        }
      }
      // Drafts written before connecting get their account now.
      await db.execute(sql`UPDATE redes_versiones v SET cuenta_id = (SELECT c.id FROM redes_cuentas c WHERE c.red = v.red AND c.token_cifrado IS NOT NULL ORDER BY c.conectada_at DESC LIMIT 1)
        WHERE v.cuenta_id IS NULL AND v.estado IN ('pendiente', 'sin_cuenta')`);
      actualizarNumeros(db).then(() => leerComunidad(db)).catch(() => {});
      return pagina('Redes conectadas',
        `${lista.length === 1 ? 'Una página de Facebook' : `${lista.length} páginas de Facebook`}${ig ? ` y ${ig === 1 ? 'una cuenta' : `${ig} cuentas`} de Instagram` : ''}. `
        + (ig ? '' : 'No se ha encontrado ninguna cuenta de Instagram profesional vinculada a esas páginas: vincúlala desde la app de Instagram (Configuración › Cuenta › Compartir en otras apps / Centro de cuentas) y vuelve a conectar.'),
        true);
    } catch (e: any) {
      console.error('[redes] vuelta:', e instanceof ErrorDeRed ? e.message : e);
      return pagina('Algo ha fallado', e instanceof ErrorDeRed ? `Facebook ha contestado: ${e.message}` : 'No se ha podido completar la conexión. No se ha guardado nada.', false);
    }
  });

  app.delete('/api/redes/cuentas/:id', async (req: Request, res: Response) => {
    try {
      if (!esAdmin(req, res)) return;
      // The key is deleted here; the permission itself is withdrawn from Facebook (Configuración › Integraciones
      // empresariales), because a Page key cannot withdraw the user's permission. The screen says so.
      await db.execute(sql`UPDATE redes_versiones SET cuenta_id = NULL WHERE cuenta_id = ${req.params.id} AND estado <> 'publicada'`);
      await db.execute(sql`UPDATE redes_cuentas SET token_cifrado = NULL, token_llave = NULL, rota_desde = now(), rota_porque = 'desconectada' WHERE id = ${req.params.id}`);
      res.json({ ok: true });
    } catch (e: any) { console.error('[redes] desconectar:', e); res.status(500).json({ error: e.message }); }
  });

  // ── POSTS ──
  app.get('/api/redes/publicaciones', async (req: Request, res: Response) => {
    try {
      res.set('Cache-Control', 'private, no-store');
      if (!esAdmin(req, res)) return;
      res.json({ publicaciones: await leerPublicaciones(db, { desde: fechaValida(req.query.desde) || undefined, hasta: fechaValida(req.query.hasta) || undefined }) });
    } catch (e: any) { console.error('[redes] lista:', e); res.status(500).json({ error: e.message }); }
  });

  app.post('/api/redes/publicaciones', async (req: Request, res: Response) => {
    try {
      if (!esAdmin(req, res)) return;
      const b = req.body || {};
      const id = nuevoId('RP');
      const imagen = typeof b.imagen === 'string' && b.imagen.startsWith('/uploads/') ? b.imagen : null;
      await db.execute(sql`INSERT INTO redes_publicaciones (id, idea, imagen, programada_at, created_by)
        VALUES (${id}, ${String(b.idea || '').slice(0, 4000)}, ${imagen}, ${fechaValida(b.programada_at)}, ${req.user!.id})`);
      await guardarVersiones(db, id, limpiarVersiones(b.versiones));
      res.json({ publicacion: (await leerPublicaciones(db, { id }))[0] });
    } catch (e: any) { console.error('[redes] crear:', e); res.status(500).json({ error: e.message }); }
  });

  app.patch('/api/redes/publicaciones/:id', async (req: Request, res: Response) => {
    try {
      if (!esAdmin(req, res)) return;
      const p = (await db.execute(sql`SELECT * FROM redes_publicaciones WHERE id = ${req.params.id} AND archived_at IS NULL`)).rows[0] as any;
      if (!p) return res.status(404).json({ error: 'No existe esa publicación.' });
      if (['publicada'].includes(p.estado)) return res.status(409).json({ error: 'Ya se ha publicado: no se puede cambiar desde aquí.' });
      const b = req.body || {};
      const imagen = b.imagen === null ? null : (typeof b.imagen === 'string' && b.imagen.startsWith('/uploads/') ? b.imagen : p.imagen);
      // Changing an approved post takes it back to draft: what was approved is no longer what would go out.
      const vuelveABorrador = p.estado === 'aprobada';
      await db.execute(sql`UPDATE redes_publicaciones SET idea = ${b.idea !== undefined ? String(b.idea).slice(0, 4000) : p.idea}, imagen = ${imagen},
          programada_at = ${b.programada_at !== undefined ? fechaValida(b.programada_at) : p.programada_at},
          estado = ${vuelveABorrador ? 'borrador' : p.estado}, aprobada_por = ${vuelveABorrador ? null : p.aprobada_por}, aprobada_at = ${vuelveABorrador ? null : p.aprobada_at}, updated_at = now()
        WHERE id = ${p.id}`);
      if (b.versiones !== undefined) await guardarVersiones(db, p.id, limpiarVersiones(b.versiones));
      res.json({ publicacion: (await leerPublicaciones(db, { id: p.id }))[0], vueltaABorrador: vuelveABorrador });
    } catch (e: any) { console.error('[redes] editar:', e); res.status(500).json({ error: e.message }); }
  });

  /** APPROVE: the only door out. Without a date (or with one already past) it goes out now and the answer says how
   *  each network went; with a future date, the minute pass sends it then. */
  app.post('/api/redes/publicaciones/:id/aprobar', async (req: Request, res: Response) => {
    try {
      if (!esAdmin(req, res)) return;
      const p = (await db.execute(sql`SELECT * FROM redes_publicaciones WHERE id = ${req.params.id} AND archived_at IS NULL`)).rows[0] as any;
      if (!p) return res.status(404).json({ error: 'No existe esa publicación.' });
      if (p.estado !== 'borrador') return res.status(409).json({ error: 'Solo se aprueba un borrador.' });
      const versiones = (await db.execute(sql`SELECT * FROM redes_versiones WHERE publicacion_id = ${p.id} AND activa`)).rows as any[];
      if (!versiones.length) return res.status(400).json({ error: 'Elige al menos una red.' });
      for (const v of versiones) {
        if (!String(v.texto || '').trim() && !(v.red === 'facebook' && p.imagen)) return res.status(400).json({ error: `Falta el texto de ${REDES[v.red]?.nombre || v.red}.` });
        if (String(v.texto || '').length > (REDES[v.red]?.limite || 5000)) return res.status(400).json({ error: `El texto de ${REDES[v.red]?.nombre} pasa de ${REDES[v.red]?.limite} caracteres.` });
        if (REDES[v.red]?.necesitaImagen && !p.imagen) return res.status(400).json({ error: `${REDES[v.red].nombre} necesita una imagen.` });
      }
      await db.execute(sql`UPDATE redes_versiones v SET cuenta_id = COALESCE(v.cuenta_id, (SELECT c.id FROM redes_cuentas c WHERE c.red = v.red AND c.token_cifrado IS NOT NULL ORDER BY c.conectada_at DESC LIMIT 1))
        WHERE v.publicacion_id = ${p.id} AND v.activa AND v.estado <> 'publicada'`);
      // A network with no connected account is not attempted: it is said, not failed.
      await db.execute(sql`UPDATE redes_versiones SET estado = CASE WHEN cuenta_id IS NULL THEN 'sin_cuenta' ELSE 'pendiente' END, error = NULL
        WHERE publicacion_id = ${p.id} AND activa AND estado <> 'publicada'`);
      const programada = p.programada_at && new Date(p.programada_at).getTime() > Date.now() + 30_000;
      await db.execute(sql`UPDATE redes_publicaciones SET estado = 'aprobada', aprobada_por = ${req.user!.id}, aprobada_at = now(), updated_at = now() WHERE id = ${p.id}`);
      if (!programada) await pasada(db, p.id);
      await cerrarPublicacion(db, p.id);
      res.json({ publicacion: (await leerPublicaciones(db, { id: p.id }))[0], programada: Boolean(programada) });
    } catch (e: any) { console.error('[redes] aprobar:', e); res.status(500).json({ error: e.message }); }
  });

  app.post('/api/redes/publicaciones/:id/retirar', async (req: Request, res: Response) => {
    try {
      if (!esAdmin(req, res)) return;
      const r = await db.execute(sql`UPDATE redes_publicaciones SET estado = 'borrador', aprobada_por = NULL, aprobada_at = NULL, updated_at = now()
        WHERE id = ${req.params.id} AND estado = 'aprobada' AND NOT EXISTS (SELECT 1 FROM redes_versiones v WHERE v.publicacion_id = ${req.params.id} AND v.estado IN ('publicada', 'publicando'))`);
      if (!r.rowCount) return res.status(409).json({ error: 'Ya ha empezado a salir: no se puede retirar.' });
      await db.execute(sql`UPDATE redes_versiones SET estado = 'pendiente' WHERE publicacion_id = ${req.params.id} AND estado IN ('pendiente', 'sin_cuenta')`);
      res.json({ publicacion: (await leerPublicaciones(db, { id: req.params.id }))[0] });
    } catch (e: any) { console.error('[redes] retirar:', e); res.status(500).json({ error: e.message }); }
  });

  app.post('/api/redes/versiones/:id/reintentar', async (req: Request, res: Response) => {
    try {
      if (!esAdmin(req, res)) return;
      const v = (await db.execute(sql`UPDATE redes_versiones SET estado = 'pendiente', error = NULL WHERE id = ${req.params.id} AND estado IN ('error', 'sin_cuenta') RETURNING publicacion_id`)).rows[0] as any;
      if (!v) return res.status(409).json({ error: 'Esa versión no está en error.' });
      await db.execute(sql`UPDATE redes_publicaciones SET estado = 'aprobada', updated_at = now() WHERE id = ${v.publicacion_id} AND estado IN ('error', 'parcial')`);
      await db.execute(sql`UPDATE redes_versiones v SET cuenta_id = COALESCE(v.cuenta_id, (SELECT c.id FROM redes_cuentas c WHERE c.red = v.red AND c.token_cifrado IS NOT NULL ORDER BY c.conectada_at DESC LIMIT 1)) WHERE v.id = ${req.params.id}`);
      await pasada(db, v.publicacion_id);
      await cerrarPublicacion(db, v.publicacion_id);
      res.json({ publicacion: (await leerPublicaciones(db, { id: v.publicacion_id }))[0] });
    } catch (e: any) { console.error('[redes] reintentar:', e); res.status(500).json({ error: e.message }); }
  });

  // Archived, never deleted (Constitution, rule 6). What already went out stays on the network.
  app.delete('/api/redes/publicaciones/:id', async (req: Request, res: Response) => {
    try {
      if (!esAdmin(req, res)) return;
      await db.execute(sql`UPDATE redes_publicaciones SET archived_at = now(), updated_at = now() WHERE id = ${req.params.id} AND estado <> 'aprobada'`);
      res.json({ ok: true });
    } catch (e: any) { console.error('[redes] archivar:', e); res.status(500).json({ error: e.message }); }
  });

  /** The picture as Instagram wants it: JPEG, 320–1,440 px wide, between 4:5 and 1.91:1 (cropped to fit). Public
   *  because Meta's servers fetch it without a session — and only for posts already approved. */
  app.get('/api/redes/imagen/:id.jpg', async (req: Request, res: Response) => {
    try {
      const v = (await db.execute(sql`SELECT p.imagen FROM redes_versiones v JOIN redes_publicaciones p ON p.id = v.publicacion_id
        WHERE v.id = ${req.params.id} AND p.estado IN ('aprobada', 'publicada', 'parcial', 'error')`)).rows[0] as any;
      const ruta = v?.imagen ? rutaLocalDeUpload(v.imagen) : null;
      if (!ruta) return res.status(404).end();
      const sharp = (await import('sharp')).default;
      const img = sharp(await readFile(ruta), { failOn: 'none' }).rotate();
      const meta = await img.metadata();
      const w0 = meta.width || 1080, h0 = meta.height || 1080;
      const ratio = Math.min(1.91, Math.max(0.8, w0 / h0));
      const ancho = Math.max(320, Math.min(1440, w0));
      const salida = await img.resize({ width: ancho, height: Math.round(ancho / ratio), fit: 'cover', position: 'attention' }).jpeg({ quality: 88, mozjpeg: true }).toBuffer();
      res.set('Content-Type', 'image/jpeg');
      res.set('Cache-Control', 'public, max-age=3600');
      res.send(salida);
    } catch (e: any) { console.error('[redes] imagen:', e); res.status(500).end(); }
  });

  // ── THE AI PROPOSES THE TEXTS ──
  app.post('/api/redes/ia/proponer', async (req: Request, res: Response) => {
    try {
      if (!esAdmin(req, res)) return;
      const idea = String(req.body?.idea || '').trim().slice(0, 4000);
      if (!idea) return res.status(400).json({ error: 'Escribe primero la idea de la publicación.' });
      const redes = (Array.isArray(req.body?.redes) ? req.body.redes : DE_META).filter((r: string) => REDES[r]);
      if (!redes.length) return res.status(400).json({ error: 'Elige al menos una red.' });
      const sistema = `Eres la persona de comunicación de Luz & Humanidad. Escribes en español de España, con calidez, claridad y verdad: nada de promesas que no se puedan cumplir, ni datos inventados, ni tono de anuncio. Adaptas una misma idea a cada red según su estilo.
Responde SOLO con JSON válido: {"versiones":[{"red":"<red>","texto":"<texto listo para publicar>"}],"consejo":"<una frase sobre la mejor hora o el formato, si la sabes por los datos; vacío si no>"}`;
      const usuario = `${await contextoParaIA(db)}\n\nREDES Y SU ESTILO:\n${redes.map((r: string) => `- ${r} (máx. ${REDES[r].limite} caracteres): ${REDES[r].estilo}`).join('\n')}\n\n${req.body?.conImagen ? 'La publicación lleva una imagen.' : 'La publicación no lleva imagen todavía.'}\n\nIDEA DE LA PUBLICACIÓN:\n${idea}`;
      const r = await pedirJSON(db, sistema, usuario, 2500);
      if (r.error) return res.status(r.status || 500).json({ error: r.error });
      const versiones = limpiarVersiones(r.datos?.versiones).filter(v => redes.includes(v.red) && v.texto.trim());
      if (!versiones.length) return res.status(502).json({ error: 'La IA no ha devuelto textos. Vuelve a intentarlo.' });
      res.json({ versiones, consejo: String(r.datos?.consejo || '').slice(0, 300) });
    } catch (e: any) { console.error('[redes] proponer:', e); res.status(500).json({ error: e.message }); }
  });

  // ── LEARNINGS ──
  app.get('/api/redes/aprendizajes', async (req: Request, res: Response) => {
    try {
      res.set('Cache-Control', 'private, no-store');
      if (!esAdmin(req, res)) return;
      res.json({ aprendizajes: (await db.execute(sql`SELECT id, tipo, texto, red, publicacion_id, autor, created_at FROM redes_aprendizajes WHERE archived_at IS NULL ORDER BY created_at DESC LIMIT 300`)).rows });
    } catch (e: any) { console.error('[redes] aprendizajes:', e); res.status(500).json({ error: e.message }); }
  });

  app.post('/api/redes/aprendizajes', async (req: Request, res: Response) => {
    try {
      if (!esAdmin(req, res)) return;
      const texto = String(req.body?.texto || '').trim().slice(0, 1000);
      if (!texto) return res.status(400).json({ error: 'Escribe el aprendizaje.' });
      const tipo = ['funciona', 'no_funciona', 'idea'].includes(req.body?.tipo) ? req.body.tipo : 'idea';
      const red = REDES[req.body?.red] ? req.body.red : null;
      const id = nuevoId('RA');
      await db.execute(sql`INSERT INTO redes_aprendizajes (id, tipo, texto, red, autor, created_by) VALUES (${id}, ${tipo}, ${texto}, ${red}, 'humano', ${req.user!.id})`);
      res.json({ ok: true, id });
    } catch (e: any) { console.error('[redes] aprender:', e); res.status(500).json({ error: e.message }); }
  });

  app.delete('/api/redes/aprendizajes/:id', async (req: Request, res: Response) => {
    try {
      if (!esAdmin(req, res)) return;
      await db.execute(sql`UPDATE redes_aprendizajes SET archived_at = now() WHERE id = ${req.params.id}`);
      res.json({ ok: true });
    } catch (e: any) { console.error('[redes] olvidar:', e); res.status(500).json({ error: e.message }); }
  });

  /** The AI reads the numbers and writes down what it sees working (and not), as learnings signed «IA». */
  app.post('/api/redes/ia/aprender', async (req: Request, res: Response) => {
    try {
      if (!esAdmin(req, res)) return;
      const contexto = await contextoParaIA(db);
      if (!/MEJOR HAN FUNCIONADO/.test(contexto)) return res.status(400).json({ error: 'Todavía no hay números que leer: conecta una red y pulsa «Actualizar números».' });
      const sistema = 'Eres analista de redes sociales de una asociación. Mira los números y saca conclusiones prudentes y útiles, sin inventar: si hay pocos datos, dilo. Responde SOLO con JSON válido: {"aprendizajes":[{"tipo":"funciona|no_funciona|idea","red":"instagram|facebook|null","texto":"<una frase concreta y accionable>"}]}. Entre 2 y 5. No repitas los que ya están.';
      const r = await pedirJSON(db, sistema, contexto, 1200);
      if (r.error) return res.status(r.status || 500).json({ error: r.error });
      const nuevos = (Array.isArray(r.datos?.aprendizajes) ? r.datos.aprendizajes : []).slice(0, 5)
        .map((a: any) => ({ tipo: ['funciona', 'no_funciona', 'idea'].includes(a?.tipo) ? a.tipo : 'idea', red: REDES[a?.red] ? a.red : null, texto: String(a?.texto || '').trim().slice(0, 600) }))
        .filter((a: any) => a.texto);
      for (const a of nuevos) await db.execute(sql`INSERT INTO redes_aprendizajes (id, tipo, texto, red, autor, created_by) VALUES (${nuevoId('RA')}, ${a.tipo}, ${a.texto}, ${a.red}, 'ia', ${req.user!.id})`);
      res.json({ nuevos: nuevos.length });
    } catch (e: any) { console.error('[redes] ia aprender:', e); res.status(500).json({ error: e.message }); }
  });

  // ── THE COMMUNITY ──
  app.get('/api/redes/personas', async (req: Request, res: Response) => {
    try {
      res.set('Cache-Control', 'private, no-store');
      if (!esAdmin(req, res)) return;
      const personas = (await db.execute(sql`
        SELECT p.*, (p.comentarios + 2 * p.menciones) AS puntos,
               COALESCE((SELECT json_agg(x ORDER BY x.fecha DESC) FROM (SELECT i.tipo, i.texto, i.enlace, i.fecha FROM redes_interacciones i WHERE i.persona_id = p.id ORDER BY i.fecha DESC NULLS LAST LIMIT 5) x), '[]') AS ultimas
          FROM redes_personas p
         ORDER BY (p.comentarios + 2 * p.menciones) DESC, p.ultima_at DESC NULLS LAST
         LIMIT 300`)).rows;
      const leida = (await db.execute(sql`SELECT max(datos->>'comunidad_at') AS t FROM redes_cuentas WHERE token_cifrado IS NOT NULL`)).rows[0] as any;
      res.json({ personas, leida_at: leida?.t || null });
    } catch (e: any) { console.error('[redes] personas:', e); res.status(500).json({ error: e.message }); }
  });

  app.patch('/api/redes/personas/:id', async (req: Request, res: Response) => {
    try {
      if (!esAdmin(req, res)) return;
      await db.execute(sql`UPDATE redes_personas SET notas = ${String(req.body?.notas ?? '').slice(0, 2000)} WHERE id = ${req.params.id}`);
      res.json({ ok: true });
    } catch (e: any) { console.error('[redes] notas:', e); res.status(500).json({ error: e.message }); }
  });

  /** Forget a person: a real delete, with their comments (third-party data; see the migration). If they comment
   *  again they reappear, and the screen says so. */
  app.delete('/api/redes/personas/:id', async (req: Request, res: Response) => {
    try {
      if (!esAdmin(req, res)) return;
      await db.execute(sql`DELETE FROM redes_personas WHERE id = ${req.params.id}`);
      res.json({ ok: true });
    } catch (e: any) { console.error('[redes] olvidar persona:', e); res.status(500).json({ error: e.message }); }
  });

  app.post('/api/redes/personas/actualizar', async (req: Request, res: Response) => {
    try {
      if (!esAdmin(req, res)) return;
      res.json(await leerComunidad(db));
    } catch (e: any) { console.error('[redes] comunidad:', e); res.status(500).json({ error: e.message }); }
  });

  // ── NUMBERS ──
  app.get('/api/redes/estadisticas', async (req: Request, res: Response) => {
    try {
      res.set('Cache-Control', 'private, no-store');
      if (!esAdmin(req, res)) return;
      const cuentas = (await db.execute(sql`SELECT id, red, nombre, usuario, foto, datos->'recientes' AS recientes, datos->>'leida_at' AS leida_at FROM redes_cuentas WHERE token_cifrado IS NOT NULL ORDER BY red`)).rows as any[];
      const series = (await db.execute(sql`SELECT cuenta_id, dia::text AS dia, seguidores, publicaciones FROM redes_metricas WHERE dia > now() - interval '400 days' ORDER BY dia`)).rows as any[];
      res.json({ cuentas: cuentas.map(c => ({ ...c, recientes: Array.isArray(c.recientes) ? c.recientes : [], serie: series.filter(s => s.cuenta_id === c.id) })) });
    } catch (e: any) { console.error('[redes] estadísticas:', e); res.status(500).json({ error: e.message }); }
  });

  app.post('/api/redes/estadisticas/actualizar', async (req: Request, res: Response) => {
    try {
      if (!esAdmin(req, res)) return;
      res.json(await actualizarNumeros(db));
    } catch (e: any) { console.error('[redes] actualizar:', e); res.status(500).json({ error: e.message }); }
  });

  // ── THE CLOCK ── every minute, what is due. Every hour, a look at what is stale: the numbers after 6 hours, the
  // community after 7 days (Eugenio: «una vez a la semana»). Asked to the database, not to a timer, because every
  // deploy restarts the server and a 7-day timer would never get to ring.
  if (process.env.NODE_ENV !== 'test' && !process.env.REDES_SIN_RELOJ) {
    setInterval(() => { pasada(db).catch(() => {}); }, 60_000).unref?.();
    const revisar = async () => {
      const c = (await db.execute(sql`SELECT
          bool_or(COALESCE((datos->>'leida_at')::timestamptz, 'epoch') < now() - interval '6 hours') AS numeros,
          bool_or(COALESCE((datos->>'comunidad_at')::timestamptz, 'epoch') < now() - interval '7 days') AS comunidad
        FROM redes_cuentas WHERE token_cifrado IS NOT NULL`)).rows[0] as any;
      if (c?.numeros) await actualizarNumeros(db);
      if (c?.comunidad) await leerComunidad(db);
    };
    setInterval(() => { revisar().catch(e => console.error('[redes] reloj:', e?.message || e)); }, 60 * 60 * 1000).unref?.();
  }
}
