// ============================================================================
// humanity.wiki/utilidad-publica — LA GINCANA DE MARÍA ROCA (2026-12-15)
// ============================================================================
// Eugenio: «créame una web en humanity.wiki que sea utilidad pública, que solo se pueda acceder con un código…
// ahí metes toda la documentación que tenemos ya, la documentación que nos hace falta, las tareas pendientes y
// permite ahí subir documentos, hacer checks de que eso ya está listo o añadir nuevas tareas… Y permite al que
// meta la contraseña, pues borrar documentos o subir documentos».
//
// ── WHO MAY: WHOEVER KNOWS THE CODE, OR AN ADMIN ───────────────────────────────────────────────────────────
// This is the one deliberate exception to «every write route checks the role» (src/server/CLAUDE.md), asked for
// by Eugenio so María can work without an account. What holds it up, instead of a role:
//   1. THE CODE IS NOT IN THE REPOSITORY. An admin sets it from the page (`PUT /codigo`, level 4); it is kept as
//      a scrypt hash in `up_ajustes`. Until it is set, nobody without an admin session gets in.
//   2. GUESSING IT IS SLOW. Every wrong code goes through the house limiter (`frenos`): three free tries, then
//      10 s, 20, 40… up to an hour, per IP. A two-digit code is still weak; the page says so to the admin.
//   3. THE SESSION IS A RANDOM TOKEN in an httpOnly cookie that only travels to this API; the table keeps its
//      SHA-256, never the token. 30 days, and «Salir» deletes it.
//   4. THE FILES ARE PRIVATE: `/uploads/privado/…`, never served by the static handler, only through
//      `GET /documentos/:id/archivo` after the same check. They will hold ID cards and accounts.
//   5. NOTHING IS LOST BY ONE CLICK. Deleting a paper moves it to the bin; only «vaciar» removes the bytes.
//      Deleting a mission archives it.
// Not indexed: `X-Robots-Tag` on every answer here, and the page sets its own robots tag.
import express, { type Express, type Request, type Response, type NextFunction } from 'express';
import { sql } from 'drizzle-orm';
import crypto from 'node:crypto';
import { unlinkSync, existsSync } from 'node:fs';
import { guardarArchivo, rutaLocalDeUpload } from './uploads.js';
import { ipDe, esperaPendiente, anotarFallo, levantarFreno, ritmo, type Regla } from './limites/index.js';
import { BORRADORES } from './utilidadPublicaBorradores.js';

const BASE = '/api/utilidad-publica';
const COOKIE = 'up_sesion';
const DIAS_SESION = 30;
const FRENO_CODIGO: Regla = { puerta: 'utilidad-publica-codigo', gracia: 3, baseSegundos: 10, topeSegundos: 3600, alFallar: 'cerrar' };
const FRENO_SUBIDA: Regla = { puerta: 'utilidad-publica-subida', gracia: 60, baseSegundos: 30, topeSegundos: 1800, alFallar: 'cerrar' };
const MAX_ARCHIVO = 20 * 1024 * 1024;
const TIPOS = new Set([
  'application/pdf', 'image/png', 'image/jpeg', 'image/webp',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.oasis.opendocument.text', 'application/vnd.oasis.opendocument.spreadsheet',
  'text/plain', 'text/csv',
]);
const ESTADOS = new Set(['falta', 'subido', 'firmado']);

const huella = (t: string) => crypto.createHash('sha256').update(t, 'utf8').digest('hex');
const texto = (v: unknown, n: number) => String(v ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, n);
const nombreArchivo = (v: unknown) => String(v ?? '').split(/[\\/]/).pop()!.replace(/[\u0000-\u001f\u007f"]/g, '').trim().slice(0, 160);
const fechaValida = (v: unknown): string | null => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null);

function cookies(header: string | undefined): Record<string, string> {
  const r: Record<string, string> = {};
  for (const p of (header || '').split(';')) {
    const i = p.indexOf('=');
    if (i > 0) r[p.slice(0, i).trim()] = decodeURIComponent(p.slice(i + 1).trim());
  }
  return r;
}
function ponerCookie(res: Response, valor: string, segundos: number) {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  res.setHeader('Set-Cookie', `${COOKIE}=${encodeURIComponent(valor)}; Path=${BASE}; HttpOnly; SameSite=Strict; Max-Age=${segundos}${secure}`);
}

// scrypt with its own salt: `scrypt$<salt hex>$<hash hex>`.
function hashCodigo(codigo: string): string {
  const sal = crypto.randomBytes(16);
  return `scrypt$${sal.toString('hex')}$${crypto.scryptSync(codigo, sal, 32).toString('hex')}`;
}
function codigoCorrecto(codigo: string, guardado: string): boolean {
  const [tipo, sal, hash] = guardado.split('$');
  if (tipo !== 'scrypt' || !sal || !hash) return false;
  const a = crypto.scryptSync(codigo, Buffer.from(sal, 'hex'), 32);
  const b = Buffer.from(hash, 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

/** A mission id from the body, or null (also for «no mission»). */
const idTarea = (v: unknown): number | null => (Number.isInteger(Number(v)) && Number(v) > 0 ? Number(v) : null);

const esAdmin = (req: Request) => !!req.user && (req.user.roleLevel ?? 0) >= 4;

export function registrarUtilidadPublica(app: Express, db: any) {
  async function codigoGuardado(): Promise<string | null> {
    const r = await db.execute(sql`SELECT valor FROM up_ajustes WHERE clave = 'codigo'`);
    return (r.rows[0] as any)?.valor ?? null;
  }
  async function tieneSesion(req: Request): Promise<boolean> {
    if (esAdmin(req)) return true;
    const t = cookies(req.headers.cookie)[COOKIE];
    if (!t || t.length < 20) return false;
    const r = await db.execute(sql`SELECT 1 FROM up_sesiones WHERE token_hash = ${huella(t)} AND expires_at > now()`);
    return r.rows.length > 0;
  }
  /** The gate of every route that reads or writes the gincana. */
  const dentro = async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (await tieneSesion(req)) return next();
      res.status(401).json({ error: 'Escribe el código para entrar.' });
    } catch (e: any) {
      console.error('[utilidad-publica] sesión:', e?.message || e);
      res.status(500).json({ error: 'No se ha podido comprobar el acceso.' });
    }
  };

  // The page itself, not only its API: the HTML the server sends for /utilidad-publica carries the header, so a
  // search engine that finds the address drops it before it runs any JavaScript. Deliberately NOT in robots.txt:
  // a blocked crawler never reads this header, and a blocked URL can still be listed from a link elsewhere.
  app.use('/utilidad-publica', (_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive');
    next();
  });
  app.use(BASE, (_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive');
    res.setHeader('Cache-Control', 'no-store');
    next();
  });

  /** Whether this browser is already inside, and whether a code exists at all. */
  app.get(`${BASE}/acceso`, async (req: Request, res: Response) => {
    try {
      res.json({ dentro: await tieneSesion(req), hayCodigo: !!(await codigoGuardado()), admin: esAdmin(req) });
    } catch (e: any) {
      console.error('[utilidad-publica] acceso:', e?.message || e);
      res.status(500).json({ error: 'No se ha podido comprobar el acceso.' });
    }
  });

  /** POST /entrar { codigo } — slow to guess: the house limiter, per IP. */
  app.post(`${BASE}/entrar`, express.json({ limit: '2kb' }), async (req: Request, res: Response) => {
    try {
      const ip = ipDe(req);
      const espera = await esperaPendiente(db, FRENO_CODIGO, ip);
      if (espera > 0) {
        res.setHeader('Retry-After', String(espera));
        return res.status(429).json({ error: `Demasiados intentos. Espera ${espera < 60 ? `${espera} segundos` : `${Math.ceil(espera / 60)} minutos`} y vuelve a probar.` });
      }
      const guardado = await codigoGuardado();
      if (!guardado) return res.status(503).json({ error: 'Todavía no hay código. Eugenio tiene que crearlo entrando con su cuenta.' });
      const codigo = texto(req.body?.codigo, 64);
      if (!codigo || !codigoCorrecto(codigo, guardado)) {
        await anotarFallo(db, FRENO_CODIGO, ip);
        return res.status(403).json({ error: 'Ese no es el código.' });
      }
      await levantarFreno(db, FRENO_CODIGO, ip);
      const token = crypto.randomBytes(32).toString('base64url');
      await db.execute(sql`INSERT INTO up_sesiones (token_hash, expires_at) VALUES (${huella(token)}, now() + make_interval(days => ${DIAS_SESION}))`);
      await db.execute(sql`DELETE FROM up_sesiones WHERE expires_at < now()`);
      ponerCookie(res, token, DIAS_SESION * 86400);
      res.json({ ok: true });
    } catch (e: any) {
      console.error('[utilidad-publica] entrar:', e?.message || e);
      res.status(500).json({ error: 'No se ha podido entrar.' });
    }
  });

  app.post(`${BASE}/salir`, async (req: Request, res: Response) => {
    try {
      const t = cookies(req.headers.cookie)[COOKIE];
      if (t) await db.execute(sql`DELETE FROM up_sesiones WHERE token_hash = ${huella(t)}`);
      ponerCookie(res, '', 0);
      res.json({ ok: true });
    } catch (e: any) {
      console.error('[utilidad-publica] salir:', e?.message || e);
      res.status(500).json({ error: 'No se ha podido salir.' });
    }
  });

  /** PUT /codigo { codigo } — only an admin with a session sets or changes it. Changing it closes every open door. */
  app.put(`${BASE}/codigo`, express.json({ limit: '2kb' }), async (req: Request, res: Response) => {
    try {
      if (!req.user) return res.status(401).json({ error: 'Debes iniciar sesión.' });
      if (!esAdmin(req)) return res.status(403).json({ error: 'Requiere nivel 4 o superior.' });
      const codigo = texto(req.body?.codigo, 64);
      if (codigo.length < 2) return res.status(400).json({ error: 'El código necesita al menos dos caracteres.' });
      await db.execute(sql`
        INSERT INTO up_ajustes (clave, valor) VALUES ('codigo', ${hashCodigo(codigo)})
        ON CONFLICT (clave) DO UPDATE SET valor = EXCLUDED.valor, updated_at = now()
      `);
      await db.execute(sql`DELETE FROM up_sesiones`);
      res.json({ ok: true });
    } catch (e: any) {
      console.error('[utilidad-publica] código:', e?.message || e);
      res.status(500).json({ error: 'No se ha podido guardar el código.' });
    }
  });

  /** Everything the page shows: missions, papers (with the bin) and the drafts to sign. */
  app.get(`${BASE}/estado`, dentro, async (_req: Request, res: Response) => {
    try {
      const tareas = await db.execute(sql`
        SELECT id, fase, titulo, detalle, responsable, to_char(fecha, 'YYYY-MM-DD') AS fecha, puntos, orden, hecho,
               to_json(hecho_at) #>> '{}' AS hecho_at
          FROM up_tareas WHERE archived_at IS NULL ORDER BY fase, fecha NULLS LAST, orden, id
      `);
      const documentos = await db.execute(sql`
        SELECT id, categoria, titulo, detalle, estado, borrador, tarea_id, nombre, tipo, bytes, orden, (url IS NOT NULL) AS tiene_archivo,
               to_json(updated_at) #>> '{}' AS actualizado, to_json(deleted_at) #>> '{}' AS borrado
          FROM up_documentos ORDER BY categoria, orden, id
      `);
      res.json({
        tareas: tareas.rows,
        documentos: documentos.rows,
        borradores: BORRADORES,
      });
    } catch (e: any) {
      console.error('[utilidad-publica] estado:', e?.message || e);
      res.status(500).json({ error: 'No se ha podido cargar la gincana.' });
    }
  });

  // ── MISSIONS ──────────────────────────────────────────────────────────────────────────────────────────
  app.post(`${BASE}/tareas`, dentro, express.json({ limit: '20kb' }), async (req: Request, res: Response) => {
    try {
      const b = req.body || {};
      const fase = Number(b.fase);
      const titulo = texto(b.titulo, 200);
      if (!Number.isInteger(fase) || fase < 1 || fase > 7) return res.status(400).json({ error: 'Elige una fase del 1 al 7.' });
      if (!titulo) return res.status(400).json({ error: 'Escribe qué hay que hacer.' });
      const puntos = Math.max(0, Math.min(100, Math.round(Number(b.puntos) || 10)));
      const r = await db.execute(sql`
        INSERT INTO up_tareas (fase, titulo, detalle, responsable, fecha, puntos, orden)
        VALUES (${fase}, ${titulo}, ${texto(b.detalle, 2000)}, ${texto(b.responsable, 80)}, ${fechaValida(b.fecha)}, ${puntos},
                (SELECT COALESCE(MAX(orden), 0) + 1 FROM up_tareas WHERE fase = ${fase}))
        RETURNING id
      `);
      res.json({ id: (r.rows[0] as any).id });
    } catch (e: any) {
      console.error('[utilidad-publica] tarea nueva:', e?.message || e);
      res.status(500).json({ error: 'No se ha podido guardar la misión.' });
    }
  });

  app.patch(`${BASE}/tareas/:id`, dentro, express.json({ limit: '20kb' }), async (req: Request, res: Response) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id)) return res.status(400).json({ error: 'Misión no válida.' });
      const b = req.body || {};
      const r = await db.execute(sql`
        UPDATE up_tareas SET
          hecho       = COALESCE(${typeof b.hecho === 'boolean' ? b.hecho : null}::boolean, hecho),
          hecho_at    = CASE WHEN ${typeof b.hecho === 'boolean'} THEN (CASE WHEN ${b.hecho === true} THEN now() ELSE NULL END) ELSE hecho_at END,
          titulo      = COALESCE(NULLIF(${b.titulo === undefined ? '' : texto(b.titulo, 200)}, ''), titulo),
          detalle     = CASE WHEN ${b.detalle !== undefined} THEN ${texto(b.detalle, 2000)} ELSE detalle END,
          responsable = CASE WHEN ${b.responsable !== undefined} THEN ${texto(b.responsable, 80)} ELSE responsable END,
          fecha       = CASE WHEN ${b.fecha !== undefined} THEN ${fechaValida(b.fecha)}::date ELSE fecha END,
          puntos      = CASE WHEN ${b.puntos !== undefined && Number.isFinite(Number(b.puntos))} THEN ${Math.max(0, Math.min(100, Math.round(Number(b.puntos) || 0)))}::smallint ELSE puntos END,
          fase        = CASE WHEN ${Number.isInteger(Number(b.fase)) && Number(b.fase) >= 1 && Number(b.fase) <= 7} THEN ${Number(b.fase) || 1}::smallint ELSE fase END,
          updated_at  = now()
        WHERE id = ${id} AND archived_at IS NULL
        RETURNING id
      `);
      if (!r.rows.length) return res.status(404).json({ error: 'Esa misión ya no está.' });
      res.json({ ok: true });
    } catch (e: any) {
      console.error('[utilidad-publica] tarea:', e?.message || e);
      res.status(500).json({ error: 'No se ha podido guardar la misión.' });
    }
  });

  app.delete(`${BASE}/tareas/:id`, dentro, async (req: Request, res: Response) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id)) return res.status(400).json({ error: 'Misión no válida.' });
      await db.execute(sql`UPDATE up_tareas SET archived_at = now() WHERE id = ${id} AND archived_at IS NULL`);
      res.json({ ok: true });
    } catch (e: any) {
      console.error('[utilidad-publica] tarea borrar:', e?.message || e);
      res.status(500).json({ error: 'No se ha podido quitar la misión.' });
    }
  });

  // ── FEEDBACK: María's requests about the tool ─────────────────────────────────────────────────────────
  // Read every day by a scheduled agent that builds them, deploys and answers here (estado 'hecho' + respuesta).
  app.get(`${BASE}/feedback`, dentro, async (_req: Request, res: Response) => {
    try {
      const r = await db.execute(sql`
        SELECT id, texto, autor, estado, respuesta, to_json(created_at) #>> '{}' AS creado, to_json(hecho_at) #>> '{}' AS hecho_at
          FROM up_feedback WHERE archived_at IS NULL ORDER BY (estado = 'pendiente') DESC, created_at DESC LIMIT 200
      `);
      res.json(r.rows);
    } catch (e: any) {
      console.error('[utilidad-publica] feedback:', e?.message || e);
      res.status(500).json({ error: 'No se han podido cargar las peticiones.' });
    }
  });

  app.post(`${BASE}/feedback`, dentro, express.json({ limit: '20kb' }), async (req: Request, res: Response) => {
    try {
      const textoPeticion = texto(req.body?.texto, 4000);
      if (textoPeticion.length < 3) return res.status(400).json({ error: 'Cuéntanos qué quieres que mejoremos.' });
      const ip = ipDe(req);
      const espera = await esperaPendiente(db, FRENO_SUBIDA, ip);
      if (espera > 0) return res.status(429).json({ error: `Demasiadas peticiones seguidas. Prueba en ${Math.ceil(espera / 60)} minutos.` });
      void ritmo(db, FRENO_SUBIDA, ip);
      const r = await db.execute(sql`
        INSERT INTO up_feedback (texto, autor) VALUES (${textoPeticion}, ${texto(req.body?.autor, 80) || 'María'}) RETURNING id
      `);
      res.json({ id: (r.rows[0] as any).id });
    } catch (e: any) {
      console.error('[utilidad-publica] feedback nuevo:', e?.message || e);
      res.status(500).json({ error: 'No se ha podido enviar la petición.' });
    }
  });

  /** PATCH /feedback/:id { estado?, respuesta? } — how the daily agent (or María) closes a request. */
  app.patch(`${BASE}/feedback/:id`, dentro, express.json({ limit: '20kb' }), async (req: Request, res: Response) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id)) return res.status(400).json({ error: 'Petición no válida.' });
      const b = req.body || {};
      const estado = ['pendiente', 'hecho', 'descartado'].includes(b.estado) ? b.estado : null;
      const r = await db.execute(sql`
        UPDATE up_feedback SET
          estado    = COALESCE(${estado}::text, estado),
          hecho_at  = CASE WHEN ${estado}::text IS NULL THEN hecho_at WHEN ${estado}::text = 'pendiente' THEN NULL ELSE now() END,
          respuesta = CASE WHEN ${b.respuesta !== undefined} THEN ${texto(b.respuesta, 4000)} ELSE respuesta END
        WHERE id = ${id} AND archived_at IS NULL RETURNING id
      `);
      if (!r.rows.length) return res.status(404).json({ error: 'Esa petición ya no está.' });
      res.json({ ok: true });
    } catch (e: any) {
      console.error('[utilidad-publica] feedback:', e?.message || e);
      res.status(500).json({ error: 'No se ha podido guardar.' });
    }
  });

  // ── PAPERS ────────────────────────────────────────────────────────────────────────────────────────────
  /** POST /documentos { categoria, titulo, detalle } — a new slot for a paper (no file yet). */
  app.post(`${BASE}/documentos`, dentro, express.json({ limit: '20kb' }), async (req: Request, res: Response) => {
    try {
      const categoria = texto(req.body?.categoria, 60) || 'Otros papeles';
      const titulo = texto(req.body?.titulo, 200);
      if (!titulo) return res.status(400).json({ error: 'Ponle un nombre al papel.' });
      const r = await db.execute(sql`
        INSERT INTO up_documentos (categoria, titulo, detalle, tarea_id, orden)
        VALUES (${categoria}, ${titulo}, ${texto(req.body?.detalle, 1000)},
                (SELECT id FROM up_tareas WHERE id = ${idTarea(req.body?.tarea_id) ?? -1} AND archived_at IS NULL),
                (SELECT COALESCE(MAX(orden), 0) + 1 FROM up_documentos WHERE categoria = ${categoria}))
        RETURNING id
      `);
      res.json({ id: (r.rows[0] as any).id });
    } catch (e: any) {
      console.error('[utilidad-publica] papel nuevo:', e?.message || e);
      res.status(500).json({ error: 'No se ha podido crear el papel.' });
    }
  });

  // The raw bytes, with errors answered in Spanish JSON (Express would answer an HTML page).
  const crudo = express.raw({ type: 'application/octet-stream', limit: MAX_ARCHIVO + 1024 });
  const cuerpo = (req: Request, res: Response, next: NextFunction) => crudo(req, res, (e?: any) => {
    if (!e) return next();
    res.status(e.status === 413 ? 413 : 400).json({ error: e.status === 413 ? 'El archivo supera los 20 MB.' : 'El archivo no ha llegado bien. Prueba otra vez.' });
  });

  /** POST /documentos/:id/archivo?type=…&nombre=… — attaches (or replaces) the file of a paper. Private. */
  app.post(`${BASE}/documentos/:id/archivo`, dentro, cuerpo, async (req: Request, res: Response) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id)) return res.status(400).json({ error: 'Papel no válido.' });
      const tipo = String(req.query.type || '').toLowerCase().split(';')[0].trim();
      const nombre = nombreArchivo(req.query.nombre) || 'documento';
      if (!TIPOS.has(tipo)) return res.status(400).json({ error: 'Formato no admitido. Sirven PDF, fotos (JPG, PNG, WebP), Word, Excel, OpenDocument, CSV y texto.' });
      const bytes = req.body as Buffer;
      if (!Buffer.isBuffer(bytes) || !bytes.length) return res.status(400).json({ error: 'El archivo llegó vacío.' });
      const ip = ipDe(req);
      const espera = await esperaPendiente(db, FRENO_SUBIDA, ip);
      if (espera > 0) return res.status(429).json({ error: `Demasiados archivos seguidos. Prueba en ${Math.ceil(espera / 60)} minutos.` });
      const antes = (await db.execute(sql`SELECT url FROM up_documentos WHERE id = ${id} AND deleted_at IS NULL`)).rows[0] as any;
      if (!antes) return res.status(404).json({ error: 'Ese papel ya no está.' });
      void ritmo(db, FRENO_SUBIDA, ip);
      const g = guardarArchivo(tipo, bytes, { privado: true });
      await db.execute(sql`
        UPDATE up_documentos
           SET url = ${g.url}, nombre = ${nombre}, tipo = ${tipo}, bytes = ${g.bytes},
               estado = CASE WHEN estado = 'falta' THEN 'subido' ELSE estado END, updated_at = now()
         WHERE id = ${id}
      `);
      // The replaced file goes: a paper has one file, and the old one would be an orphan nobody can reach.
      if (antes.url) borrarBytes(String(antes.url));
      res.json({ ok: true });
    } catch (e: any) {
      console.error('[utilidad-publica] subir:', e?.message || e);
      res.status(500).json({ error: 'No se ha podido subir el archivo.' });
    }
  });

  /** GET /documentos/:id/archivo — the file, only from inside. */
  app.get(`${BASE}/documentos/:id/archivo`, dentro, async (req: Request, res: Response) => {
    try {
      const id = Number(req.params.id);
      const f = (await db.execute(sql`SELECT url, nombre, tipo FROM up_documentos WHERE id = ${Number.isInteger(id) ? id : -1}`)).rows[0] as any;
      const ruta = f?.url ? rutaLocalDeUpload(String(f.url)) : null;
      if (!ruta || !existsSync(ruta)) return res.status(404).json({ error: 'Ese archivo no está.' });
      const verEnNavegador = String(req.query.ver || '') === '1' && /^(application\/pdf|image\/)/.test(String(f.tipo));
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; img-src data: 'self'");
      res.setHeader('Content-Type', String(f.tipo || 'application/octet-stream'));
      res.setHeader('Content-Disposition', `${verEnNavegador ? 'inline' : 'attachment'}; filename*=UTF-8''${encodeURIComponent(String(f.nombre || 'documento'))}`);
      res.sendFile(ruta);
    } catch (e: any) {
      console.error('[utilidad-publica] descargar:', e?.message || e);
      res.status(500).json({ error: 'No se ha podido descargar.' });
    }
  });

  /** PATCH /documentos/:id { estado?, titulo?, detalle?, categoria?, restaurar? } */
  app.patch(`${BASE}/documentos/:id`, dentro, express.json({ limit: '20kb' }), async (req: Request, res: Response) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id)) return res.status(400).json({ error: 'Papel no válido.' });
      const b = req.body || {};
      const estado = typeof b.estado === 'string' && ESTADOS.has(b.estado) ? b.estado : null;
      const r = await db.execute(sql`
        UPDATE up_documentos SET
          estado     = COALESCE(${estado}, estado),
          titulo     = COALESCE(NULLIF(${b.titulo === undefined ? '' : texto(b.titulo, 200)}, ''), titulo),
          detalle    = CASE WHEN ${b.detalle !== undefined} THEN ${texto(b.detalle, 1000)} ELSE detalle END,
          categoria  = COALESCE(NULLIF(${b.categoria === undefined ? '' : texto(b.categoria, 60)}, ''), categoria),
          tarea_id   = CASE WHEN ${b.tarea_id !== undefined}
                            THEN (SELECT id FROM up_tareas WHERE id = ${idTarea(b.tarea_id) ?? -1} AND archived_at IS NULL)
                            ELSE tarea_id END,
          deleted_at = CASE WHEN ${b.restaurar === true} THEN NULL ELSE deleted_at END,
          updated_at = now()
        WHERE id = ${id}
        RETURNING id
      `);
      if (!r.rows.length) return res.status(404).json({ error: 'Ese papel ya no está.' });
      res.json({ ok: true });
    } catch (e: any) {
      console.error('[utilidad-publica] papel:', e?.message || e);
      res.status(500).json({ error: 'No se ha podido guardar el papel.' });
    }
  });

  /** DELETE /documentos/:id — to the bin (restorable). `?definitivo=1` on a paper already in the bin removes it and its bytes. */
  app.delete(`${BASE}/documentos/:id`, dentro, async (req: Request, res: Response) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id)) return res.status(400).json({ error: 'Papel no válido.' });
      if (String(req.query.definitivo || '') === '1') {
        const f = (await db.execute(sql`DELETE FROM up_documentos WHERE id = ${id} AND deleted_at IS NOT NULL RETURNING url`)).rows[0] as any;
        if (!f) return res.status(409).json({ error: 'Solo se borra del todo lo que ya está en la papelera.' });
        if (f.url) borrarBytes(String(f.url));
        return res.json({ ok: true });
      }
      await db.execute(sql`UPDATE up_documentos SET deleted_at = now(), updated_at = now() WHERE id = ${id} AND deleted_at IS NULL`);
      res.json({ ok: true });
    } catch (e: any) {
      console.error('[utilidad-publica] papel borrar:', e?.message || e);
      res.status(500).json({ error: 'No se ha podido borrar el papel.' });
    }
  });

  /** DELETE /documentos/:id/archivo — takes the file off a paper (the slot stays, back to «falta»). */
  app.delete(`${BASE}/documentos/:id/archivo`, dentro, async (req: Request, res: Response) => {
    try {
      const id = Number(req.params.id);
      const f = (await db.execute(sql`
        UPDATE up_documentos d SET url = NULL, nombre = NULL, tipo = NULL, bytes = NULL, estado = 'falta', updated_at = now()
          FROM (SELECT id, url FROM up_documentos WHERE id = ${Number.isInteger(id) ? id : -1}) a
         WHERE d.id = a.id RETURNING a.url
      `)).rows[0] as any;
      if (!f) return res.status(404).json({ error: 'Ese papel ya no está.' });
      if (f.url) borrarBytes(String(f.url));
      res.json({ ok: true });
    } catch (e: any) {
      console.error('[utilidad-publica] quitar archivo:', e?.message || e);
      res.status(500).json({ error: 'No se ha podido quitar el archivo.' });
    }
  });
}

function borrarBytes(url: string) {
  const ruta = rutaLocalDeUpload(url);
  if (!ruta) return;
  try { unlinkSync(ruta); } catch (e: any) { if (e?.code !== 'ENOENT') console.error('[utilidad-publica] borrar bytes:', e?.message || e); }
}
