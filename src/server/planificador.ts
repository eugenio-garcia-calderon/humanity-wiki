import crypto from 'crypto';
import express, { type Express, type Request, type Response } from 'express';
import { sql } from 'drizzle-orm';
import { limpiarPlan, planNuevo, planParaInversores, configPrestamoDeRonda, type Plan } from '../components/planificador/modelo';
import { rolEnPagina, capacidades, quienDe, rango } from './permisos';
import { avisar } from './avisos';
import { enviarCorreo, hayCorreo } from './correo';
import { normalizarDominio } from './dominios';

// ============================================================================
// PLANIFICADOR ECONÓMICO DE PROYECTOS — EL SERVIDOR (2026-12-05, Eugenio)
// ============================================================================
// «El usuario se puede registrar y crear una cuenta y luego también puede compartir ese proyecto a sus compañeros de
// trabajo y pueden iniciar sesión con el email y acceder a esa información… se crea un proyecto cuando se crea una
// cuenta… se extrae en formato web, donde se oculta el menú de la herramienta y solo se ve la parte de proyecto de
// financiación, para que le llegue a los inversores… y que las personas puedan hacer el préstamo a un número de
// cuenta bancaria y firmar online.»
//
// WHAT A PLAN IS. A private page (`knowledge_windows`, kind 'pagina') whose `config.aplicacion` is 'planificador' and
// whose `config.plan` is the whole plan (`planificador/modelo.ts`). Being a page, it gets for free who-may-do-what
// (`rolEnPagina`: owner, «editar», «ver»), invitations by e-mail that come true when that person signs up
// (`invitaciones_acceso` + `cumplirInvitaciones`), the recycle bin and the nightly backup. No new table, no junction.
//
// WHAT INVESTORS SEE. Another page (its row never `publico`: see `sincronizarDossier`), made by this module and hung from the plan with a `subpagina` block (so it
// inherits the plan's team: `madresValidas`): `config.aplicacion = 'planificador-dossier'`, `config.plan = <plan id>`,
// and one `prestamo` block per published round. The dossier's data come from `/api/planificador/dossier/:pagina`,
// which reads the plan and returns `planParaInversores` (no tasks, people, suppliers, notes, creditors or internal risks), to anyone
// when the plan says `dossier.publicado`, to the team otherwise. Signatures go through
// the platform's loan module (`prestamos.ts`, contract in `prestamo/contrato.ts`, mode `directo`): data, contract,
// signature, transfer receipt, PDF and copies by e-mail. The plan's page is never made public.
//
// THE ROUTES
//   GET    /api/planificador/planes                    my plans
//   POST   /api/planificador/planes                    a new one { titulo? }
//   GET    /api/planificador/planes/:id                { plan, version, rol, puedeEditar, puedeGestionar, esDuenyo }
//   PUT    /api/planificador/planes/:id                body `application/x-planificador-json` { plan, version_base }
//   DELETE /api/planificador/planes/:id                to the recycle bin (owner; refused with signed loans)
//   GET    /api/planificador/planes/:id/equipo         people with access and pending invitations
//   POST   /api/planificador/planes/:id/invitar        { emails, rol: 'editar' | 'ver' }
//   DELETE /api/planificador/planes/:id/equipo/:user   / …/invitacion/:inv
//   GET    /api/planificador/invitacion?t=…            public: the address and plan behind a signed invitation link
//   GET    /api/planificador/dossier/:pagina           public: what investors see
//   GET    /api/planificador/disponible                public: does this site (by host) have /planificador?

const TIPO_CUERPO = 'application/x-planificador-json';
const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,}$/i;
const nuevoId = (p: string) => `${p}${Date.now().toString(36).toUpperCase()}${Math.floor(Math.random() * 46656).toString(36).toUpperCase()}`;
const BLOQUE_DOSSIER = 'BPLANDOSSIER1';

/** Where the planner lives on the request's site, for links in e-mails and the loan panel. */
// ── THE INVITATION LINK (2026-12-05, Eugenio: «con ese enlace no le hagas repetir el email, que solo ponga su nombre y
// que cree una contraseña y listo») ─────────────────────────────────────────────────────────────────────────────────
// The e-mail carries `?invitacion=<id>.<signature>`. The sign-up page asks the server for the address behind it and only
// asks for a name and a password. Signed and not a bare id so nobody can walk the ids and read who was invited to what;
// stateless (HMAC of id and address with `SESSION_SECRET`, no new column), so inviting the same address again gives the
// same link and older e-mails keep working. Without the secret the e-mail falls back to the plain sign-up link.
const SECRETO_INVITACION = () => process.env.SESSION_SECRET || '';
const firmaInvitacion = (id: string, email: string) =>
  crypto.createHmac('sha256', SECRETO_INVITACION()).update(`planificador-invitacion:${id}:${email}`).digest('base64url').slice(0, 27);
/** The `invitacion` value for an invitation, or null when the server has no secret to sign it with. */
export const tokenInvitacion = (id: string, email: string) => (SECRETO_INVITACION() ? `${id}.${firmaInvitacion(id, email)}` : null);
const firmaValida = (id: string, email: string, firma: string) => {
  const buena = Buffer.from(firmaInvitacion(id, email)), dada = Buffer.from(firma);
  return buena.length === dada.length && crypto.timingSafeEqual(buena, dada);
};
const enlaceRegistro = (origen: string, planId: string, token: string | null) =>
  `${origen}/planificador/registro?${token ? `invitacion=${encodeURIComponent(token)}&` : ''}volver=${encodeURIComponent(`/planificador/${planId}`)}`;

const origenDe = (req: Request) => `https://${String(req.headers['x-forwarded-host'] || req.headers.host || 'luzhumanidad.com').split(',')[0].trim()}`;

async function leerPlan(db: any, id: string): Promise<{ id: string; titulo: string; config: any; version: number; duenyo: string } | null> {
  const w = (await db.execute(sql`
    SELECT id, title, config, version, creator_user_id FROM knowledge_windows
    WHERE id = ${id} AND kind = 'pagina' AND deleted_at IS NULL AND archived_at IS NULL AND config->>'aplicacion' = 'planificador'
  `)).rows[0] as any;
  return w ? { id: w.id, titulo: w.title || '', config: w.config || {}, version: Number(w.version || 1), duenyo: String(w.creator_user_id) } : null;
}

/**
 * Makes (or updates) the dossier page so it says what the plan says: its title and one loan block per round.
 * The page row is ALWAYS `publico = false`: a public row would show up in humanity.wiki's page feed, search and
 * aggregator (feedTema, agregador, buscador), and a dossier is shared by link, not announced. Whether investors can
 * read it is the plan's `dossier.publicado`: GET /api/planificador/dossier/:pagina checks it, and so does signing a
 * loan (prestamos.ts asks `dossierPublicado` where other pages ask `paginaVisible`).
 */
async function sincronizarDossier(db: any, req: Request, planId: string, duenyo: string, plan: Plan, paginaActual: string | null): Promise<string | null> {
  const bloques = plan.rondas.filter(r => r.estado !== 'borrador').map(r => ({ id: r.bloqueId, tipo: 'prestamo', datos: configPrestamoDeRonda(r, plan) }));
  const panel = `${origenDe(req)}/planificador/${planId}/financiacion`;
  if (paginaActual) {
    const w = (await db.execute(sql`
      SELECT id FROM knowledge_windows
      WHERE id = ${paginaActual} AND deleted_at IS NULL AND config->>'aplicacion' = 'planificador-dossier' AND config->>'plan' = ${planId}
    `)).rows[0];
    if (w) {
      await db.execute(sql`
        UPDATE knowledge_windows
        SET title = ${plan.proyecto.nombre}, publico = false,
            config = jsonb_build_object('aplicacion', 'planificador-dossier', 'plan', ${planId}::text, 'panel', ${panel}::text, 'bloques', ${JSON.stringify(bloques)}::jsonb),
            version = version + 1, updated_at = now()
        WHERE id = ${paginaActual}
      `);
      return paginaActual;
    }
  }
  if (!plan.dossier.publicado && !bloques.length) return null;
  const id = nuevoId('KW');
  await db.execute(sql`
    INSERT INTO knowledge_windows (id, title, kind, config, publico, creator_user_id, is_ai_generated, created_by, updated_by)
    VALUES (${id}, ${plan.proyecto.nombre}, 'pagina',
      jsonb_build_object('aplicacion', 'planificador-dossier', 'plan', ${planId}::text, 'panel', ${panel}::text, 'bloques', ${JSON.stringify(bloques)}::jsonb),
      false, ${duenyo}, false, ${req.user!.id}, ${req.user!.id})
  `);
  return id;
}

/** Is this page a dossier whose plan is published (and alive)? The loan module asks before taking a signature. */
export async function dossierPublicado(db: any, pagina: string): Promise<boolean> {
  const r = (await db.execute(sql`
    SELECT (p.config->'plan'->'dossier'->>'publicado') = 'true' AS si
    FROM knowledge_windows d JOIN knowledge_windows p ON p.id = d.config->>'plan'
    WHERE d.id = ${pagina} AND d.deleted_at IS NULL AND d.archived_at IS NULL AND d.config->>'aplicacion' = 'planificador-dossier'
      AND p.deleted_at IS NULL AND p.archived_at IS NULL AND p.config->>'aplicacion' = 'planificador'
      AND p.config->'plan'->'dossier'->>'paginaId' = d.id
  `)).rows[0] as any;
  return r?.si === true;
}

async function exigir(db: any, req: Request, res: Response, id: string, que: 'ver' | 'editar' | 'gestionar') {
  if (!req.user) { res.status(401).json({ error: 'Inicia sesión para abrir tus planes.' }); return null; }
  const plan = await leerPlan(db, id);
  if (!plan) { res.status(404).json({ error: 'Ese plan no existe o ya no está.' }); return null; }
  const a = await rolEnPagina(db, quienDe(req), id);
  const c = capacidades(a);
  const vale = que === 'ver' ? rango(a.rol) >= 1 : que === 'editar' ? c.editar : c.gestionar;
  if (!vale) { res.status(403).json({ error: que === 'ver' ? 'No tienes acceso a este plan.' : 'Tu acceso a este plan es de solo lectura.' }); return null; }
  return { plan, a, c };
}

export function registrarPlanificador(app: Express, db: any) {
  app.get('/api/planificador/planes', async (req: Request, res: Response) => {
    try {
      if (!req.user) return res.status(401).json({ error: 'Inicia sesión.' });
      const r = await db.execute(sql`
        SELECT w.id, w.title, w.updated_at, w.creator_user_id = ${req.user.id} AS mio,
               w.config->'plan'->'proyecto'->>'portada' AS portada,
               w.config->'plan'->'proyecto'->>'descripcion' AS descripcion,
               COALESCE((SELECT a.rol FROM accesos_entidad a WHERE a.entidad_tipo = 'pagina' AND a.entidad_id = w.id AND a.user_id = ${req.user.id}), 'duenyo') AS rol
        FROM knowledge_windows w
        WHERE w.kind = 'pagina' AND w.deleted_at IS NULL AND w.archived_at IS NULL AND w.config->>'aplicacion' = 'planificador'
          AND (w.creator_user_id = ${req.user.id}
               OR EXISTS (SELECT 1 FROM accesos_entidad a WHERE a.entidad_tipo = 'pagina' AND a.entidad_id = w.id AND a.user_id = ${req.user.id}))
        ORDER BY w.updated_at DESC LIMIT 200
      `);
      res.json(r.rows);
    } catch (e: any) { console.error('planificador: lista', e?.message || e); res.status(500).json({ error: 'No se han podido leer tus planes.' }); }
  });

  app.post('/api/planificador/planes', async (req: Request, res: Response) => {
    try {
      if (!req.user) return res.status(401).json({ error: 'Inicia sesión para crear un plan.' });
      if ((req.user.roleLevel ?? 0) < 1) return res.status(403).json({ error: 'Tu cuenta todavía no puede crear planes.' });
      const cuantos = Number(((await db.execute(sql`
        SELECT count(*)::int AS n FROM knowledge_windows WHERE creator_user_id = ${req.user.id} AND config->>'aplicacion' = 'planificador' AND deleted_at IS NULL
      `)).rows[0] as any)?.n || 0);
      if (cuantos >= 50) return res.status(429).json({ error: 'Ya tienes 50 planes. Borra alguno para crear otro.' });
      const titulo = String(req.body?.titulo || '').trim().slice(0, 140) || (cuantos ? `Proyecto ${cuantos + 1}` : 'Mi proyecto');
      const plan = planNuevo(titulo);
      const id = nuevoId('KW');
      await db.execute(sql`
        INSERT INTO knowledge_windows (id, title, kind, config, publico, creator_user_id, is_ai_generated, created_by, updated_by)
        VALUES (${id}, ${titulo}, 'pagina', ${JSON.stringify({ aplicacion: 'planificador', plan })}::jsonb, false, ${req.user.id}, false, ${req.user.id}, ${req.user.id})
      `);
      res.json({ id });
    } catch (e: any) { console.error('planificador: crear', e?.message || e); res.status(500).json({ error: 'No se ha podido crear el plan.' }); }
  });

  app.get('/api/planificador/planes/:id', async (req: Request, res: Response) => {
    try {
      res.set('Cache-Control', 'no-store');
      const x = await exigir(db, req, res, String(req.params.id), 'ver');
      if (!x) return;
      res.json({
        id: x.plan.id, version: x.plan.version, plan: limpiarPlan(x.plan.config.plan || {}),
        rol: x.a.rol, puedeEditar: x.c.editar, puedeGestionar: x.c.gestionar, esDuenyo: x.c.esDuenyo,
      });
    } catch (e: any) { console.error('planificador: leer', e?.message || e); res.status(500).json({ error: 'No se ha podido abrir el plan.' }); }
  });

  // A plan with many tasks passes the global 100 kB JSON cap of server.ts: its own type and its own limit.
  app.put('/api/planificador/planes/:id', express.raw({ type: TIPO_CUERPO, limit: '4mb' }), async (req: Request, res: Response) => {
    try {
      const id = String(req.params.id);
      const x = await exigir(db, req, res, id, 'editar');
      if (!x) return;
      let b: any;
      try { if (!Buffer.isBuffer(req.body)) throw new Error('tipo'); b = JSON.parse(req.body.toString('utf8')); }
      catch { return res.status(400).json({ error: 'El guardado ha llegado incompleto. Vuelve a intentarlo.' }); }
      const base = Number(b?.version_base);
      if (!Number.isFinite(base) || base !== x.plan.version) {
        // Somebody saved in between: the screen gets what is stored and applies its pending changes on top.
        return res.status(409).json({ error: 'Otra persona ha guardado cambios.', version: x.plan.version, plan: limpiarPlan(x.plan.config.plan || {}) });
      }
      const plan = limpiarPlan(b?.plan);
      // The dossier page is the server's to make: whatever id came in, the stored one stays.
      const guardada = limpiarPlan(x.plan.config.plan || {});
      plan.dossier.paginaId = guardada.dossier.paginaId;
      const paginaId = await sincronizarDossier(db, req, id, x.plan.duenyo, plan, plan.dossier.paginaId);
      plan.dossier.paginaId = paginaId;
      const bloques = paginaId ? [{ id: BLOQUE_DOSSIER, tipo: 'subpagina', entityId: paginaId, pubTitulo: 'Dossier para inversores' }] : [];
      const config = { ...x.plan.config, aplicacion: 'planificador', plan, bloques };
      const r = await db.execute(sql`
        UPDATE knowledge_windows SET config = ${JSON.stringify(config)}::jsonb, title = ${plan.proyecto.nombre},
          version = version + 1, updated_at = now(), updated_by = ${req.user!.id}
        WHERE id = ${id} AND version = ${base}
        RETURNING version
      `);
      if (!r.rows.length) return res.status(409).json({ error: 'Otra persona ha guardado cambios.', ...(await (async () => { const p = await leerPlan(db, id); return { version: p?.version, plan: limpiarPlan(p?.config.plan || {}) }; })()) });
      res.json({ version: Number((r.rows[0] as any).version), dossier: paginaId });
    } catch (e: any) { console.error('planificador: guardar', e?.message || e); res.status(500).json({ error: 'No se ha podido guardar. Tus cambios siguen en la pantalla: vuelve a intentarlo.' }); }
  });

  app.delete('/api/planificador/planes/:id', async (req: Request, res: Response) => {
    try {
      const id = String(req.params.id);
      const x = await exigir(db, req, res, id, 'ver');
      if (!x) return;
      if (!x.c.esDuenyo) return res.status(403).json({ error: 'Solo quien creó el plan puede borrarlo.' });
      // To the recycle bin (15 days), with its dossier: a public page of a deleted plan would still take signatures.
      const dossier = limpiarPlan(x.plan.config.plan || {}).dossier.paginaId;
      // Not with signed loans: `prestamos_firmados.pagina_id` is ON DELETE CASCADE (0183), so emptying the bin 15 days
      // later would take the contracts with it. A contract is the lender's record as much as the project's.
      if (dossier) {
        const n = Number(((await db.execute(sql`SELECT count(*)::int AS n FROM prestamos_firmados WHERE pagina_id = ${dossier}`)).rows[0] as any)?.n || 0);
        if (n > 0) return res.status(409).json({ error: `Este plan tiene ${n} préstamo(s) firmado(s) y sus contratos tienen que conservarse, así que no se puede borrar. Puedes cerrar sus rondas y despublicar el dossier.` });
      }
      await db.execute(sql`UPDATE knowledge_windows SET deleted_at = now(), updated_at = now() WHERE id IN (${id}, ${dossier || id}) AND creator_user_id = ${req.user!.id}`);
      res.json({ ok: true });
    } catch (e: any) { console.error('planificador: borrar', e?.message || e); res.status(500).json({ error: 'No se ha podido borrar el plan.' }); }
  });

  // ── The team ──────────────────────────────────────────────────────────────
  app.get('/api/planificador/planes/:id/equipo', async (req: Request, res: Response) => {
    try {
      const id = String(req.params.id);
      const x = await exigir(db, req, res, id, 'ver');
      if (!x) return;
      const duenyo = (await db.execute(sql`SELECT id, COALESCE(display_name, name) AS nombre, email FROM users WHERE id = ${x.plan.duenyo}`)).rows[0] as any;
      const personas = (await db.execute(sql`
        SELECT a.user_id, a.rol, COALESCE(u.display_name, u.name) AS nombre, u.email
        FROM accesos_entidad a JOIN users u ON u.id = a.user_id
        WHERE a.entidad_tipo = 'pagina' AND a.entidad_id = ${id} ORDER BY a.created_at
      `)).rows;
      const invitaciones = x.c.gestionar ? ((await db.execute(sql`
        SELECT id, email, rol, created_at FROM invitaciones_acceso
        WHERE entidad_tipo = 'pagina' AND entidad_id = ${id} AND cumplida_en IS NULL ORDER BY created_at
      `)).rows as any[]).map(i => {
        // The same link the e-mail carries, for whoever manages the team to pass on by hand (when e-mail is off).
        const token = tokenInvitacion(String(i.id), String(i.email));
        return { ...i, enlace: token ? enlaceRegistro(origenDe(req), id, token) : null };
      }) : [];
      // E-mail addresses are for whoever manages the team; the rest see names.
      const verCorreos = x.c.gestionar;
      res.json({
        duenyo: duenyo ? { id: duenyo.id, nombre: duenyo.nombre, email: verCorreos ? duenyo.email : undefined } : null,
        personas: (personas as any[]).map(p => ({ ...p, email: verCorreos ? p.email : undefined })),
        invitaciones, puedeGestionar: x.c.gestionar, correoActivo: hayCorreo(),
      });
    } catch (e: any) { console.error('planificador: equipo', e?.message || e); res.status(500).json({ error: 'No se ha podido leer el equipo.' }); }
  });

  app.post('/api/planificador/planes/:id/invitar', async (req: Request, res: Response) => {
    try {
      const id = String(req.params.id);
      const x = await exigir(db, req, res, id, 'gestionar');
      if (!x) return;
      const rol = req.body?.rol === 'ver' ? 'ver' : 'editar';
      const crudo = Array.isArray(req.body?.emails) ? req.body.emails.join(',') : String(req.body?.emails || '');
      const emails = [...new Set(crudo.split(/[\s,;]+/).map((s: string) => s.trim().toLowerCase()).filter(Boolean))] as string[];
      if (!emails.length) return res.status(400).json({ error: 'Escribe al menos un correo.' });
      if (emails.length > 30) return res.status(400).json({ error: 'Como mucho 30 correos de una vez.' });
      const malos = emails.filter(e => !EMAIL.test(e));
      if (malos.length) return res.status(400).json({ error: `Estos correos no parecen válidos: ${malos.slice(0, 5).join(', ')}` });
      const titulo = x.plan.titulo || 'un plan';
      const de = req.user!.displayName || req.user!.name || 'Alguien';
      const enlace = `${origenDe(req)}/planificador/${id}`;
      let concedidos = 0, invitados = 0, correos = 0;
      for (const email of emails) {
        const u = (await db.execute(sql`SELECT id FROM users WHERE lower(email) = ${email} AND archived_at IS NULL AND deleted_at IS NULL`)).rows[0] as any;
        if (u) {
          if (u.id === x.plan.duenyo) continue;
          await db.execute(sql`
            INSERT INTO accesos_entidad (entidad_tipo, entidad_id, user_id, rol, otorgado_por)
            VALUES ('pagina', ${id}, ${u.id}, ${rol}, ${req.user!.id})
            ON CONFLICT (entidad_tipo, entidad_id, user_id) DO UPDATE SET rol = EXCLUDED.rol WHERE accesos_entidad.rol <> 'admin'
          `);
          concedidos++;
          await avisar(db, { paraQuien: u.id, dePartede: req.user!.id, tipo: 'acceso_concedido', entidadTipo: 'knowledge_windows', entidadId: id, datos: { titulo, rol } }).catch(() => {});
          if (await enviarCorreo({ para: email, asunto: `${de} te ha dado acceso al plan «${titulo}»`, texto: `${de} te ha dado acceso al plan económico «${titulo}» en el Planificador económico de proyectos.\n\nÁbrelo aquí, con tu cuenta de siempre:\n${enlace}\n` })) correos++;
        } else {
          // RETURNING: inviting the same address again keeps the first row's id, and the link is signed with that one.
          const inv = (await db.execute(sql`
            INSERT INTO invitaciones_acceso (id, entidad_tipo, entidad_id, email, rol, invitado_por)
            VALUES (${nuevoId('INV')}, 'pagina', ${id}, ${email}, ${rol}, ${req.user!.id})
            ON CONFLICT (entidad_tipo, entidad_id, email) WHERE cumplida_en IS NULL
            DO UPDATE SET rol = EXCLUDED.rol, invitado_por = EXCLUDED.invitado_por
            RETURNING id
          `)).rows[0] as any;
          invitados++;
          const token = tokenInvitacion(String(inv.id), email);
          if (await enviarCorreo({
            para: email, asunto: `${de} te invita al plan «${titulo}»`,
            texto: token
              ? `${de} te invita a trabajar en el plan económico «${titulo}» en el Planificador económico de proyectos de Luz & Humanidad.\n\nSolo tienes que poner tu nombre y elegir una contraseña:\n${enlaceRegistro(origenDe(req), id, token)}\n`
              : `${de} te invita a trabajar en el plan económico «${titulo}» en el Planificador económico de proyectos de Luz & Humanidad.\n\nCrea tu cuenta gratis con este mismo correo y lo tendrás en tu lista:\n${enlaceRegistro(origenDe(req), id, null)}\n`,
          })) correos++;
        }
      }
      res.json({ ok: true, concedidos, invitados, correos, correoActivo: hayCorreo() });
    } catch (e: any) { console.error('planificador: invitar', e?.message || e); res.status(500).json({ error: 'No se ha podido invitar.' }); }
  });

  app.delete('/api/planificador/planes/:id/equipo/:userId', async (req: Request, res: Response) => {
    try {
      const id = String(req.params.id);
      const x = await exigir(db, req, res, id, 'gestionar');
      if (!x) return;
      await db.execute(sql`DELETE FROM accesos_entidad WHERE entidad_tipo = 'pagina' AND entidad_id = ${id} AND user_id = ${String(req.params.userId)} AND (rol <> 'admin' OR ${x.c.esDuenyo})`);
      res.json({ ok: true });
    } catch (e: any) { res.status(500).json({ error: 'No se ha podido quitar el acceso.' }); }
  });

  /** GET /api/planificador/invitacion?t=<id>.<firma> — who is invited, to what, by whom. Public: the signature is the key,
   *  and it only reached the invited address (or whoever manages that plan). Never says anything about an invalid token. */
  app.get('/api/planificador/invitacion', async (req: Request, res: Response) => {
    try {
      const [invId, firma] = String(req.query.t || '').split('.');
      const nula = () => res.status(404).json({ error: 'Este enlace de invitación ya no vale.' });
      if (!SECRETO_INVITACION() || !invId || !firma || !/^INV[A-Z0-9]{4,30}$/.test(invId)) return nula();
      const i = (await db.execute(sql`
        SELECT i.id, i.email, i.rol, i.entidad_id, i.cumplida_en, w.title, COALESCE(u.display_name, u.name) AS de
        FROM invitaciones_acceso i
        JOIN knowledge_windows w ON w.id = i.entidad_id AND w.deleted_at IS NULL AND w.config->>'aplicacion' = 'planificador'
        LEFT JOIN users u ON u.id = i.invitado_por
        WHERE i.id = ${invId} AND i.entidad_tipo = 'pagina'
      `)).rows[0] as any;
      if (!i || !firmaValida(i.id, i.email, firma)) return nula();
      if (i.cumplida_en) return res.status(410).json({ error: 'Esta invitación ya se ha usado: entra con tu cuenta.', plan: i.entidad_id });
      const cuenta = (await db.execute(sql`SELECT 1 FROM users WHERE lower(email) = ${i.email} AND archived_at IS NULL AND deleted_at IS NULL`)).rows.length > 0;
      res.set('Cache-Control', 'no-store');
      res.json({ email: i.email, rol: i.rol, plan: i.entidad_id, titulo: i.title || 'un plan', de: i.de || 'Alguien', yaTieneCuenta: cuenta });
    } catch (e: any) { console.error('planificador: invitación', e?.message || e); res.status(500).json({ error: 'No se ha podido leer la invitación.' }); }
  });

  app.delete('/api/planificador/planes/:id/invitacion/:invId', async (req: Request, res: Response) => {
    try {
      const id = String(req.params.id);
      const x = await exigir(db, req, res, id, 'gestionar');
      if (!x) return;
      await db.execute(sql`DELETE FROM invitaciones_acceso WHERE id = ${String(req.params.invId)} AND entidad_tipo = 'pagina' AND entidad_id = ${id} AND cumplida_en IS NULL`);
      res.json({ ok: true });
    } catch (e: any) { res.status(500).json({ error: 'No se ha podido anular la invitación.' }); }
  });

  // ── Is the planner on this site? ──────────────────────────────────────────
  // The domain app mounts /planificador on every custom domain and asks here; only a site whose root page says
  // `sitio.planificador` (migration 0257: luzhumanidad.com) answers yes. Anyone else's domain says «no existe».
  app.get('/api/planificador/disponible', async (req: Request, res: Response) => {
    try {
      const d = normalizarDominio(String(req.hostname || ''));
      if (!d) return res.json({ disponible: false });
      const r = (await db.execute(sql`
        SELECT w.config->'sitio'->>'planificador' AS p
        FROM dominios_paginas dp JOIN knowledge_windows w ON w.id = COALESCE(dp.entidad_id, dp.pagina_id)
        WHERE dp.dominio = ${d} AND dp.estado = 'activo' AND COALESCE(dp.entidad_tipo, 'pagina') = 'pagina' AND w.deleted_at IS NULL
      `)).rows[0] as any;
      res.set('Cache-Control', 'public, max-age=300');
      res.json({ disponible: r?.p === 'true' });
    } catch (e: any) { console.error('planificador: disponible', e?.message || e); res.status(500).json({ error: 'No se ha podido comprobar.' }); }
  });

  // ── What investors see ────────────────────────────────────────────────────
  app.get('/api/planificador/dossier/:pagina', async (req: Request, res: Response) => {
    try {
      const pagina = String(req.params.pagina);
      const d = (await db.execute(sql`
        SELECT id, title, config, updated_at FROM knowledge_windows
        WHERE id = ${pagina} AND kind = 'pagina' AND deleted_at IS NULL AND archived_at IS NULL AND config->>'aplicacion' = 'planificador-dossier'
      `)).rows[0] as any;
      if (!d) return res.status(404).json({ error: 'Este dossier no existe.' });
      const planId = String(d.config?.plan || '');
      // Not published: only the plan's team may look at it (to check it before sending the link).
      let equipo = false;
      if (req.user && planId) { const a = await rolEnPagina(db, quienDe(req), planId); equipo = rango(a.rol) >= 1; }
      const p = await leerPlan(db, planId);
      if (!p) return res.status(404).json({ error: 'Este dossier ya no está disponible.' });
      const plan = limpiarPlan(p.config.plan || {});
      if (!plan.dossier.publicado && !equipo) return res.status(404).json({ error: 'Este dossier no está publicado.' });
      res.set('Cache-Control', 'no-store');
      res.json({
        pagina: d.id, planId, publicado: plan.dossier.publicado, actualizado: d.updated_at,
        plan: planParaInversores(plan),
        bloques: Array.isArray(d.config?.bloques) ? d.config.bloques : [],
        equipo,
      });
    } catch (e: any) { console.error('planificador: dossier', e?.message || e); res.status(500).json({ error: 'No se ha podido abrir el dossier.' }); }
  });
}
