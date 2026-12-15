// ============================================================================
// humanity.wiki/contabilidad — THE ASSOCIATION'S ACCOUNTING PROGRAMME (2026-12-15)
// ============================================================================
// Eugenio: «una web que se llame contabilidad y que se pueda acceder con el código… subir ahí las facturas… conectarnos
// con la API de Hacienda… los bancos… cuadrar cuentas… tan sofisticado como Holded, pero propio nuestro… los pasos
// pendientes… un emisor de facturas… un gestor de préstamos, el balance de acreedores».
//
//   acceso.ts     the door: authorised account + code          nucleo.ts    entries, settings, encryption
//   facturas.ts   issue, receive, correct, pay                 leer.ts      the AI reads the paper (proposes only)
//   banco.ts      statements and matching                      prestamos.ts loans, payments, receipts
//   impuestos.ts  forms, payslips, books                       verifactu.ts the AEAT's invoice records
//   drive.ts      Google Drive, through a script of theirs     pdf.ts       the papers
// The calculations are in `src/utils/contabilidad/` (shared with the browser) and tested by
// `scripts/probar-contabilidad.ts` (no database) and `scripts/probar-contabilidad-servidor.ts` (with one).
import express, { type Express, type Request, type Response, type NextFunction, type RequestHandler } from 'express';
import { sql } from 'drizzle-orm';
import crypto from 'node:crypto';
import { ipDe, esperaPendiente, anotarFallo, levantarFreno } from '../limites/index.js';
import { hayCorreo } from '../correo.js';
import { hayClaveMaestra } from '../seguridad/cifrado.js';
import { autorizado, BASE, codigoCorrecto, codigoGuardado, dentro, esAdmin, FRENO, hashCodigo, hayLlave, ponerPase, puerta, quitarPase } from './acceso.js';
import { ajustes, apuntar, Aviso, cerrar, filas, secreto, sembrarCuentas, texto, entero, una } from './nucleo.js';
import { registrarFacturas } from './facturas.js';
import { registrarBanco } from './banco.js';
import { registrarPrestamosConta } from './prestamos.js';
import { registrarImpuestos } from './impuestos.js';
import { hayLector } from './leer.js';
import { llamarDrive, URL_SCRIPT } from './drive.js';
import { leerCertificado } from './verifactu.js';
import { TITULOS } from '../../utils/contabilidad/impuestos.js';
import { esFecha } from '../../utils/contabilidad/fechas.js';
import { limpiarNif, nifValido } from '../../utils/contabilidad/facturas.js';
import { PASOS } from '../../utils/contabilidad/pasos.js';

// The platform's JSON reader stops at 100 kB; a year of bank movements is more. Same way out as `prestamos.ts` and
// `planificador.ts`: our own content type, with its own cap.
const TIPO = 'application/x-contabilidad-json';

export function registrarContabilidad(app: Express, db: any) {
  /** Every handler goes through here: an `Aviso` is told to the person, a broken rule of the database too, the rest stays in the log. */
  const ruta = (h: (req: Request, res: Response) => Promise<unknown>): RequestHandler => async (req, res) => {
    try { await h(req, res); } catch (e: any) {
      if (res.headersSent) return;
      if (e instanceof Aviso) return res.status(e.status).json({ error: e.message });
      const pg = e?.cause?.message || e?.message || '';
      if (/^(Una factura emitida|Lo anotado en contabilidad|El asiento )/.test(pg)) return res.status(409).json({ error: pg });
      console.error(`[contabilidad] ${req.method} ${req.path}:`, pg); res.status(500).json({ error: 'Algo ha fallado y no se ha guardado nada. Vuelve a intentarlo.' });
    }
  };
  app.use('/contabilidad', (_req: Request, res: Response, next: NextFunction) => { res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive'); next(); });
  app.use(BASE, (_req: Request, res: Response, next: NextFunction) => { res.setHeader('Cache-Control', 'no-store'); res.setHeader('X-Robots-Tag', 'noindex'); next(); });
  app.use(BASE, express.json({ type: TIPO, limit: '6mb' }));

  // ── THE DOOR (the only four routes outside the gate) ──
  app.get(`${BASE}/acceso`, ruta(async (req, res) => {
    res.json({ sesion: !!req.user, email: req.user?.email || null, autorizado: await autorizado(db, req), admin: esAdmin(req), hayCodigo: !!(await codigoGuardado(db)), dentro: await dentro(db, req), listo: hayLlave() && hayClaveMaestra() });
  }));
  app.post(`${BASE}/entrar`, ruta(async (req, res) => {
    if (!(await autorizado(db, req))) throw new Aviso('Tu cuenta no tiene acceso a la contabilidad.', req.user ? 403 : 401);
    if (!hayLlave()) throw new Aviso('Falta la llave de cifrado en el servidor (CLAVE_MAESTRA).', 503);
    const ip = ipDe(req), quien = req.user!.id, espera = await esperaPendiente(db, FRENO, ip, quien);
    if (espera > 0) throw new Aviso(`Demasiados intentos. Espera ${espera < 60 ? `${espera} segundos` : `${Math.ceil(espera / 60)} minutos`}.`, 429);
    const hash = await codigoGuardado(db), codigo = texto(req.body?.codigo, 64);
    if (!hash) throw new Aviso('Todavía no hay código: lo crea un administrador la primera vez que entra.', 409);
    if (!codigo || !codigoCorrecto(codigo, hash)) { await anotarFallo(db, FRENO, ip, quien); throw new Aviso('Ese no es el código.', 403); }
    await levantarFreno(db, FRENO, ip, quien); ponerPase(res, quien, hash); await sembrarCuentas(db); await apuntar(db, req, 'entrar');
    res.json({ ok: true });
  }));
  app.post(`${BASE}/salir`, ruta(async (_req, res) => { quitarPase(res); res.json({ ok: true }); }));
  app.put(`${BASE}/codigo`, ruta(async (req, res) => {
    if (!esAdmin(req)) throw new Aviso('Solo un administrador cambia el código.', req.user ? 403 : 401);
    if (!hayLlave()) throw new Aviso('Falta la llave de cifrado en el servidor (CLAVE_MAESTRA).', 503);
    // The first time anyone with level 4 sets it; afterwards only somebody who is already inside.
    if ((await codigoGuardado(db)) && !(await dentro(db, req))) throw new Aviso('Entra primero con el código actual.', 403);
    const codigo = texto(req.body?.codigo, 64); if (codigo.length < 2) throw new Aviso('El código necesita al menos dos caracteres.');
    const hash = hashCodigo(codigo);
    await db.execute(sql`UPDATE conta_ajustes SET codigo_hash = ${hash}, updated_at = now(), updated_by = ${req.user!.id} WHERE id = 1`);
    await sembrarCuentas(db); await apuntar(db, req, 'cambiar código'); ponerPase(res, req.user!.id, hash); res.json({ ok: true });
  }));

  // ── EVERYTHING BELOW NEEDS THE PASS ──
  app.use(BASE, puerta(db));
  const soloAdmin = (req: Request) => { if (!esAdmin(req)) throw new Aviso('Esto solo lo cambia un administrador.', 403); };

  app.get(`${BASE}/estado`, ruta(async (req, res) => {
    const a = await ajustes(db), s = (await db.execute(sql`SELECT secretos ? 'drive' AS drive, secretos ? 'certificado' AS certificado, secretos->'certificado'->>'nombre' AS cert_nombre FROM conta_ajustes WHERE id = 1`)).rows[0];
    res.json({
      ajustes: a, admin: esAdmin(req), conexiones: { drive: !!s.drive, certificado: !!s.certificado, certificado_nombre: s.cert_nombre || null, correo: hayCorreo(), lector: hayLector() },
      contactos: await filas(db, sql`SELECT id, nombre, nif, pais, direccion, email, cuenta, regimen FROM conta_contactos WHERE archived_at IS NULL ORDER BY nombre`),
      cuentas: await filas(db, sql`SELECT codigo, nombre FROM conta_cuentas ORDER BY codigo`), bancos: await filas(db, sql`SELECT b.id, b.nombre, b.ultimos, (SELECT m.saldo FROM conta_movimientos m WHERE m.banco_id = b.id ORDER BY m.fecha DESC, m.created_at DESC, m.orden DESC LIMIT 1) AS saldo, (SELECT to_char(max(m.fecha), 'YYYY-MM-DD') FROM conta_movimientos m WHERE m.banco_id = b.id) AS hasta FROM conta_bancos b WHERE b.archived_at IS NULL ORDER BY b.created_at`),
      pasos: await filas(db, sql`SELECT id, hecho_at, nota FROM conta_pasos`), accesos: esAdmin(req) ? await filas(db, sql`SELECT email FROM conta_accesos ORDER BY email`) : [],
    });
  }));
  app.put(`${BASE}/ajustes`, ruta(async (req, res) => {
    soloAdmin(req); const b = req.body || {}, a = await ajustes(db), e = { ...a.entidad, ...(b.entidad || {}) };
    const entidad = { nombre: texto(e.nombre, 160), nif: limpiarNif(texto(e.nif, 20)), direccion: texto(e.direccion, 300), email: texto(e.email, 160) }, privado = { iban: texto(e.iban, 40).replace(/\s/g, ''), representante: texto(e.representante, 160), representante_nif: limpiarNif(texto(e.representante_nif, 20)) };
    if (entidad.nif && !nifValido(entidad.nif)) throw new Aviso('El NIF de la asociación no es válido.');
    const serie = texto(b.serie ?? a.serie, 20); if (!/^[A-Z0-9{}/-]{1,20}$/i.test(serie)) throw new Aviso('La serie solo puede llevar letras, números, guiones y {AA} o {AAAA} para el año.');
    const verifactu = ['apagado', 'pruebas', 'real'].includes(b.verifactu) ? b.verifactu : a.verifactu;
    if (verifactu !== 'apagado' && !(await secreto(db, 'certificado'))) throw new Aviso('Para enviar a Hacienda hace falta subir antes el certificado digital.');
    if (verifactu === 'real' && !a.verifactu_probado) throw new Aviso('Antes de enviar de verdad, Hacienda tiene que haber aceptado una factura en modo de pruebas.');
    const datos = { entidad, serie, inicio: esFecha(b.inicio) ? b.inicio : a.inicio, modelos: (Array.isArray(b.modelos) ? b.modelos.map(String) : a.modelos).filter((m: string) => TITULOS[m]), compensar_inicial: entero(b.compensar_inicial ?? a.compensar_inicial, 'IVA a compensar', 0), base_202: entero(b.base_202 ?? a.base_202, 'Base del 202', 0),
      nominas_economica: (b.nominas_economica ?? a.nominas_economica) !== false, verifactu, verifactu_probado: a.verifactu_probado, pie_factura: texto(b.pie_factura ?? a.pie_factura, 600) };
    await db.execute(sql`UPDATE conta_ajustes SET datos = ${JSON.stringify(datos)}::jsonb, secretos = secretos || ${JSON.stringify({ privado: cerrar(privado) })}::jsonb, updated_at = now(), updated_by = ${req.user!.id} WHERE id = 1`);
    await apuntar(db, req, 'cambiar ajustes'); res.json({ ajustes: await ajustes(db) });
  }));
  app.post(`${BASE}/accesos`, ruta(async (req, res) => {
    soloAdmin(req); const email = texto(req.body?.email, 160).toLowerCase(); if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Aviso('Ese correo no es válido.');
    await db.execute(sql`INSERT INTO conta_accesos (email, created_by) VALUES (${email}, ${req.user!.id}) ON CONFLICT DO NOTHING`); await apuntar(db, req, 'dar acceso', email); res.json({ ok: true });
  }));
  app.delete(`${BASE}/accesos/:email`, ruta(async (req, res) => { soloAdmin(req); const e = String(req.params.email).toLowerCase(); await db.execute(sql`DELETE FROM conta_accesos WHERE email = ${e}`); await apuntar(db, req, 'quitar acceso', e); res.json({ ok: true }); }));
  app.put(`${BASE}/pasos/:id`, ruta(async (req, res) => {
    const id = String(req.params.id); if (!PASOS.some(p => p.id === id)) throw new Aviso('Ese paso no existe.', 404);
    const nota = req.body?.nota === undefined ? null : texto(req.body.nota, 1000), hecho = req.body?.hecho;
    await db.execute(sql`INSERT INTO conta_pasos (id, hecho_at, nota, hecho_por) VALUES (${id}, CASE WHEN ${hecho === true} THEN now() END, ${nota ?? ''}, ${req.user!.id})
      ON CONFLICT (id) DO UPDATE SET hecho_at = CASE WHEN ${hecho === undefined} THEN conta_pasos.hecho_at WHEN ${hecho === true} THEN now() END, nota = COALESCE(${nota}::text, conta_pasos.nota), hecho_por = ${req.user!.id}`);
    res.json({ paso: await una(db, sql`SELECT id, hecho_at, nota FROM conta_pasos WHERE id = ${id}`) });
  }));

  // ── CONNECTIONS ──
  app.put(`${BASE}/drive`, ruta(async (req, res) => {
    soloAdmin(req); const url = texto(req.body?.url, 300), clave = texto(req.body?.clave, 100);
    if (!url) { await db.execute(sql`UPDATE conta_ajustes SET secretos = secretos - 'drive' WHERE id = 1`); await apuntar(db, req, 'desconectar Drive'); return res.json({ ok: true }); }
    if (!URL_SCRIPT.test(url)) throw new Aviso('La dirección tiene que empezar por https://script.google.com/macros/s/ y acabar en /exec.'); if (clave.length < 20) throw new Aviso('Falta la clave del script.');
    const antes = (await db.execute(sql`SELECT secretos->'drive' AS d FROM conta_ajustes WHERE id = 1`)).rows[0]?.d || null;
    await db.execute(sql`UPDATE conta_ajustes SET secretos = secretos || ${JSON.stringify({ drive: cerrar({ url, clave }) })}::jsonb WHERE id = 1`);
    try { const r = await llamarDrive(db, { accion: 'probar' }); await apuntar(db, req, 'conectar Drive'); res.json({ ok: true, carpeta: texto(r.carpeta, 120) }); }
    catch (e) { await db.execute(antes ? sql`UPDATE conta_ajustes SET secretos = secretos || ${JSON.stringify({ drive: antes })}::jsonb WHERE id = 1` : sql`UPDATE conta_ajustes SET secretos = secretos - 'drive' WHERE id = 1`); throw e; }
  }));
  // What is in «Facturas Recibidas» of a quarter and is not in the books yet. The browser fetches each one, turns the
  // iPhone's HEIC into JPG and sends it through `/leer`, as if the person had dropped it on the page.
  app.get(`${BASE}/drive/nuevas`, ruta(async (req, res) => {
    const anio = entero(req.query.anio, 'Año', 2020, 2100), trimestre = entero(req.query.trimestre, 'Trimestre', 1, 4), r = await llamarDrive(db, { accion: 'listar', anio, trimestre, carpeta: 'Facturas Recibidas' });
    const ya = new Set((await filas(db, sql`SELECT drive_id FROM conta_facturas WHERE drive_id IS NOT NULL AND estado <> 'anulada' AND archived_at IS NULL`)).map(x => x.drive_id));
    res.json({ archivos: (Array.isArray(r.archivos) ? r.archivos : []).filter((x: any) => /^[\w-]{10,80}$/.test(x?.id) && !ya.has(x.id) && /^(application\/pdf|image\/)/.test(x.tipo || '')).map((x: any) => ({ id: x.id, nombre: texto(x.nombre, 200), tipo: texto(x.tipo, 60), url: texto(x.url, 400) })) });
  }));
  app.get(`${BASE}/drive/archivo/:id`, ruta(async (req, res) => {
    const r = await llamarDrive(db, { accion: 'leer', id: String(req.params.id) }), bytes = Buffer.from(String(r.base64 || ''), 'base64'); if (bytes.length > 15 * 1024 * 1024) throw new Aviso('El archivo es demasiado grande.', 413);
    res.setHeader('X-Content-Type-Options', 'nosniff'); res.setHeader('Content-Disposition', 'attachment'); res.type('application/octet-stream').send(bytes);
  }));
  app.put(`${BASE}/certificado`, express.raw({ type: 'application/octet-stream', limit: '200kb' }), ruta(async (req, res) => {
    soloAdmin(req); const pfx = req.body as Buffer, clave = Buffer.from(String(req.headers['x-clave'] || ''), 'base64').toString('utf8'), nombre = texto(decodeURIComponent(String(req.query.nombre || 'certificado.p12')), 120);
    if (!Buffer.isBuffer(pfx) || !pfx.length) throw new Aviso('Falta el archivo del certificado (.p12 o .pfx).');
    const { error } = await leerCertificado(pfx, clave); if (error) throw new Aviso(error);
    await db.execute(sql`UPDATE conta_ajustes SET secretos = secretos || ${JSON.stringify({ certificado: { ...cerrar({ pfx: pfx.toString('base64'), clave }), nombre } })}::jsonb WHERE id = 1`); await apuntar(db, req, 'subir certificado'); res.json({ ok: true });
  }));
  app.delete(`${BASE}/certificado`, ruta(async (req, res) => { soloAdmin(req); await db.execute(sql`UPDATE conta_ajustes SET secretos = secretos - 'certificado', datos = datos || '{"verifactu":"apagado"}'::jsonb WHERE id = 1`); await apuntar(db, req, 'quitar certificado'); res.json({ ok: true }); }));
  /** A fresh key for the Drive script. Not stored until the script answers with it (`PUT /drive`). */
  app.get(`${BASE}/drive/clave`, ruta(async (req, res) => { soloAdmin(req); res.json({ clave: crypto.randomBytes(24).toString('base64url') }); }));

  registrarFacturas(app, db, ruta);
  registrarBanco(app, db, ruta);
  registrarPrestamosConta(app, db, ruta);
  registrarImpuestos(app, db, ruta);
}
