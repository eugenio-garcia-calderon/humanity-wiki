// Invoices: drafts, issuing (number + hash + entry + PDF + Drive), received ones, corrective ones and payments.
import express, { type Express, type Request, type Response, type RequestHandler } from 'express';
import { sql } from 'drizzle-orm';
import crypto from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { guardarArchivo, rutaLocalDeUpload } from '../uploads.js';
import { enviarCorreo, hayCorreo, remitenteConNombre } from '../correo.js';
import { BASE, quien } from './acceso.js';
import { ajustes, apuntar, asentar, Aviso, deshacerAsiento, entero, fechaIva, filas, nuevoId, secreto, texto, trimestresPresentados, una, type Ajustes } from './nucleo.js';
import { leerFactura } from './leer.js';
import { pdfFactura } from './pdf.js';
import { guardarEnDrive } from './drive.js';
import { ahoraConHuso, enviar, huella, sobre } from './verifactu.js';
import { asientoBanco, asientoEmitida, asientoRecibida, autorepercute, cerrar, cuentaDePago, limpiarNif, nifValido, REGIMENES, TIPOS_IVA, totales, type Linea, type Regimen } from '../../utils/contabilidad/facturas.js';
import { euros } from '../../utils/contabilidad/dinero.js';
import { anioDe, corta, esFecha, hoy, trimestreDe } from '../../utils/contabilidad/fechas.js';

type Ruta = (h: (req: Request, res: Response) => Promise<unknown>) => RequestHandler;
const LEIBLES = new Set(['application/pdf', 'image/jpeg', 'image/png', 'image/webp']);
const ext = (t: string) => ({ 'application/pdf': 'pdf', 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' } as Record<string, string>)[t] || 'bin';
const limpioArchivo = (t: string) => t.normalize('NFC').replace(/[^\p{L}\p{N} ._-]+/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 120);

export const COLUMNAS = sql`f.id, f.tipo, f.estado, f.serie, f.orden, f.numero, f.fecha, f.fecha_iva, f.vencimiento, f.contacto_id, f.contraparte, f.concepto, f.lineas, f.desglose, f.regimen, f.cuenta, f.actividad, f.deducible,
  f.base, f.iva, f.retencion_pct, f.retencion_tipo, f.retencion, f.total, f.rectifica_id, f.notas, f.archivo_nombre, (f.archivo IS NOT NULL) AS con_archivo, f.drive_url, f.vf, f.asiento_id, f.created_at,
  COALESCE((SELECT sum(c.importe) FROM conta_cobros c WHERE c.factura_id = f.id AND c.anulado_at IS NULL), 0)::bigint AS pagado`;
export const leerUna = (db: any, id: string) => una(db, sql`SELECT ${COLUMNAS} FROM conta_facturas f WHERE f.id = ${id} AND f.archived_at IS NULL`);

/** Finds the contact by tax number (or exact name), or creates it, and keeps its data up to date. */
export async function contactoDe(tx: any, c: any, recuerda: { cuenta?: string; regimen?: string } = {}): Promise<{ id: string; nombre: string; nif: string; pais: string; direccion: string; email: string }> {
  const x = { nombre: texto(c?.nombre, 160), nif: limpiarNif(texto(c?.nif, 40)), pais: /^[A-Z]{2}$/.test(String(c?.pais || '')) ? String(c.pais) : 'ES', direccion: texto(c?.direccion, 300), email: texto(c?.email, 160) };
  if (!x.nombre) throw new Aviso('Falta el nombre del cliente o proveedor.');
  const ya = await una(tx, x.nif ? sql`SELECT id FROM conta_contactos WHERE nif = ${x.nif} AND archived_at IS NULL` : sql`SELECT id FROM conta_contactos WHERE lower(nombre) = ${x.nombre.toLowerCase()} AND nif IS NULL AND archived_at IS NULL LIMIT 1`);
  const id = ya?.id || nuevoId('CT');
  if (ya) await tx.execute(sql`UPDATE conta_contactos SET nombre = ${x.nombre}, pais = ${x.pais}, direccion = COALESCE(NULLIF(${x.direccion}, ''), direccion), email = COALESCE(NULLIF(${x.email}, ''), email), cuenta = COALESCE(${recuerda.cuenta ?? null}, cuenta), regimen = COALESCE(${recuerda.regimen ?? null}, regimen) WHERE id = ${id}`);
  else await tx.execute(sql`INSERT INTO conta_contactos (id, nombre, nif, pais, direccion, email, cuenta, regimen) VALUES (${id}, ${x.nombre}, ${x.nif || null}, ${x.pais}, ${x.direccion || null}, ${x.email || null}, ${recuerda.cuenta ?? null}, ${recuerda.regimen ?? null})`);
  return { id, ...x };
}
const regimenDe = (v: unknown): Regimen => { if (!REGIMENES.some(r => r.id === v)) throw new Aviso('Elige qué IVA lleva.'); return v as Regimen; };
const fechaDe = (v: unknown, que: string) => { if (!esFecha(v)) throw new Aviso(`${que}: falta la fecha.`); return v; };
const pct = (v: unknown) => { const n = Number(v || 0); if (!(n >= 0 && n <= 50)) throw new Aviso('El porcentaje de retención no es válido.'); return n; };
function lineasDe(v: unknown, signo = 1): Linea[] {
  const l = (Array.isArray(v) ? v : []).slice(0, 100).map((x: any) => ({ concepto: texto(x?.concepto, 600), cantidad: Number(x?.cantidad), precio: Number(x?.precio), iva: Number(x?.iva) })).filter(x => x.concepto || x.precio);
  if (!l.length) throw new Aviso('La factura necesita al menos una línea.');
  for (const x of l) {
    if (!x.concepto) throw new Aviso('Hay una línea sin concepto.');
    if (!Number.isFinite(x.cantidad) || Math.abs(x.cantidad) > 1e6 || !Number.isInteger(x.precio) || Math.abs(x.precio) > 1e11) throw new Aviso(`«${x.concepto}»: revisa la cantidad y el precio.`);
    if (!TIPOS_IVA.includes(x.iva)) throw new Aviso(`«${x.concepto}»: el tipo de IVA no es válido.`);
  }
  return signo === 1 ? l : l.map(x => ({ ...x, cantidad: -x.cantidad }));
}

/** Issues a draft: the only place where an invoice gets its number. One at a time (row lock), so numbers never repeat,
 *  never skip, and each hash continues the previous one. */
async function emitir(db: any, req: Request, id: string) {
  const a = await ajustes(db), e = a.entidad;
  if (!e.nombre || !nifValido(e.nif) || !e.direccion) throw new Aviso('Antes de emitir, completa en Ajustes el nombre, el NIF y la dirección de la asociación.');
  await db.transaction(async (tx: any) => {
    await tx.execute(sql`SELECT id FROM conta_ajustes WHERE id = 1 FOR UPDATE`);
    const f = await leerUna(tx, id);
    if (!f || f.tipo !== 'emitida') throw new Aviso('No encuentro esa factura.', 404);
    if (f.estado !== 'borrador') throw new Aviso('Esta factura ya está emitida.', 409);
    const c = f.contraparte;
    if (!c.nif) throw new Aviso('Falta el NIF del cliente: sin él no es una factura completa.');
    if (c.pais === 'ES' && !nifValido(c.nif)) throw new Aviso('El NIF del cliente no es válido. Revísalo: Hacienda la rechazaría.');
    if (!c.direccion) throw new Aviso('Falta la dirección del cliente.');
    if (f.fecha > hoy()) throw new Aviso('No se puede emitir con fecha futura.');
    if (f.fecha < a.inicio) throw new Aviso(`Los libros de este programa empiezan el ${corta(a.inicio)}. Las facturas anteriores se emiten como hasta ahora.`);
    if ((await trimestresPresentados(tx)).has(`${anioDe(f.fecha)}-${trimestreDe(f.fecha)}`)) throw new Aviso('El IVA de ese trimestre ya está presentado. Ponle una fecha del trimestre en curso.');
    const rectifica = f.rectifica_id ? await una(tx, sql`SELECT numero, fecha FROM conta_facturas WHERE id = ${f.rectifica_id}`) : null;
    // Corrective invoices go in a series of their own (RD 1619/2012, art. 6.1.a).
    const serie = `${rectifica ? 'R-' : ''}${a.serie.replace(/\{AAAA\}/g, f.fecha.slice(0, 4)).replace(/\{AA\}/g, f.fecha.slice(2, 4))}`;
    const ultima = await una(tx, sql`SELECT orden, fecha FROM conta_facturas WHERE tipo = 'emitida' AND serie = ${serie} AND orden IS NOT NULL ORDER BY orden DESC LIMIT 1`);
    if (ultima && f.fecha < ultima.fecha) throw new Aviso(`La última factura de la serie es del ${corta(ultima.fecha)}: esta no puede llevar una fecha anterior.`);
    const orden = (ultima?.orden || 0) + 1, numero = `${serie}${String(orden).padStart(4, '0')}`;
    // The chain follows the order of issue, across series.
    const previa = (await tx.execute(sql`SELECT numero, to_char(fecha, 'YYYY-MM-DD') AS fecha, vf FROM conta_facturas WHERE tipo = 'emitida' AND vf IS NOT NULL ORDER BY (vf->>'n')::int DESC LIMIT 1`)).rows[0];
    const r = { nif: e.nif, numero, fecha: f.fecha, tipo: rectifica ? 'R1' : 'F1', cuota: f.iva, importe: f.base + f.iva, anterior: previa?.vf?.huella || '', generado: ahoraConHuso() };
    const vf = { n: (previa?.vf?.n || 0) + 1, modo: a.verifactu, tipo: r.tipo, generado: r.generado, huella: huella(r), previa: previa ? { numero: previa.numero, fecha: previa.fecha, huella: previa.vf.huella } : null, estado: 'guardado' };
    const asiento = await asentar(tx, req, { fecha: f.fecha, concepto: `Factura ${numero} · ${c.nombre}`, origen: 'factura', origen_id: id, apuntes: asientoEmitida({ ...f }) });
    const { url } = guardarArchivo('application/pdf', await pdfFactura(a, { ...f, numero, vf }, rectifica), { privado: true });
    await tx.execute(sql`UPDATE conta_facturas SET estado = 'registrada', serie = ${serie}, orden = ${orden}, numero = ${numero}, fecha_iva = ${f.fecha}, vf = ${JSON.stringify(vf)}::jsonb, asiento_id = ${asiento}, archivo = ${url}, archivo_nombre = ${limpioArchivo(`Factura ${numero} ${c.nombre}`)} || '.pdf', updated_at = now() WHERE id = ${id}`);
    // The corrective one and its original, if nobody has paid it, settle each other: in the books 430 is already at zero.
    if (rectifica) {
      const o = await leerUna(tx, f.rectifica_id);
      if (o && !o.pagado) for (const z of [o, f]) await tx.execute(sql`INSERT INTO conta_cobros (id, factura_id, fecha, importe) VALUES (${nuevoId('CB')}, ${z.id}, ${f.fecha}, ${z.total})`);
    }
    await apuntar(tx, req, 'emitir factura', numero);
  });
}
/** After issuing: to Drive and, in «real» mode, to the AEAT. If either fails the invoice is issued all the same, and the
 *  screen says what is pending with its button. */
async function despues(db: any, a: Ajustes, id: string): Promise<string[]> {
  const avisos: string[] = [];
  if (await secreto(db, 'drive')) await subirADrive(db, id).catch(e => avisos.push(`No se ha guardado en Drive: ${e.message}`));
  if (a.verifactu === 'real') await aHacienda(db, a, id, true).then(r => { if (!r.aceptada) avisos.push(`Hacienda no la ha aceptado: ${r.error || r.estado}`); }).catch(e => avisos.push(`No se ha enviado a Hacienda: ${e.message}`));
  return avisos;
}
async function subirADrive(db: any, id: string) {
  const f = (await db.execute(sql`SELECT tipo, archivo, archivo_nombre, drive_id, to_char(fecha_iva, 'YYYY-MM-DD') AS fecha FROM conta_facturas WHERE id = ${id}`)).rows[0];
  if (!f?.archivo) throw new Aviso('Esta factura no tiene archivo.');
  if (f.drive_id) throw new Aviso('Ya está en Drive.', 409);
  const ruta = rutaLocalDeUpload(f.archivo); if (!ruta) throw new Aviso('No encuentro el archivo.', 404);
  const r = await guardarEnDrive(db, { anio: anioDe(f.fecha), trimestre: trimestreDe(f.fecha), carpeta: f.tipo === 'emitida' ? 'Facturas Emitidas' : 'Facturas Recibidas', nombre: f.archivo_nombre, tipo: tipoDe(f.archivo), bytes: await readFile(ruta) });
  await db.execute(sql`UPDATE conta_facturas SET drive_id = ${r.id}, drive_url = ${r.url} WHERE id = ${id}`);
}
const tipoDe = (url: string) => ({ pdf: 'application/pdf', jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' } as Record<string, string>)[url.split('.').pop()!] || 'application/octet-stream';
async function aHacienda(db: any, a: Ajustes, id: string, real: boolean) {
  const f = await leerUna(db, id);
  if (!f?.vf) throw new Aviso('Esta factura no está emitida.');
  const cert = await secreto(db, 'certificado');
  if (!cert) throw new Aviso('Falta el certificado digital de la asociación. Se sube en Ajustes.', 409);
  const rect = f.rectifica_id ? await una(db, sql`SELECT numero, fecha FROM conta_facturas WHERE id = ${f.rectifica_id}`) : null;
  const r = await enviar(sobre({ nif: a.entidad.nif, nombre: a.entidad.nombre, numero: f.numero, fecha: f.fecha, tipo: f.vf.tipo, cuota: f.iva, importe: f.base + f.iva, anterior: f.vf.previa?.huella || '', generado: f.vf.generado, huella: f.vf.huella,
    descripcion: f.lineas.map((l: Linea) => l.concepto).join('; '), regimen: f.regimen, desglose: f.desglose, cliente: f.contraparte, rectifica: rect, previa: f.vf.previa, instalacion: '1' }), real, { pfx: Buffer.from(cert.pfx, 'base64'), clave: cert.clave });
  const vf = real ? { ...f.vf, estado: r.aceptada ? 'enviado' : 'rechazado', csv: r.csv, error: r.error, enviado: new Date().toISOString() } : { ...f.vf, prueba: { ...r, cuando: new Date().toISOString() } };
  await db.execute(sql`UPDATE conta_facturas SET vf = ${JSON.stringify(vf)}::jsonb WHERE id = ${id}`);
  if (!real && r.aceptada) await db.execute(sql`UPDATE conta_ajustes SET datos = datos || ${JSON.stringify({ verifactu_probado: hoy() })}::jsonb WHERE id = 1`);
  return r;
}

export function registrarFacturas(app: Express, db: any, ruta: Ruta) {
  app.get(`${BASE}/facturas`, ruta(async (req, res) => {
    const anio = Number(req.query.anio) || anioDe(hoy());
    res.json({ facturas: await filas(db, sql`SELECT ${COLUMNAS} FROM conta_facturas f WHERE f.archived_at IS NULL AND (EXTRACT(YEAR FROM f.fecha) = ${anio} OR EXTRACT(YEAR FROM f.fecha_iva) = ${anio}) ORDER BY f.fecha DESC, f.orden DESC NULLS FIRST, f.created_at DESC`) });
  }));

  // A draft of an issued invoice. Saving the same id again updates it, while it is still a draft.
  app.post(`${BASE}/facturas/emitidas`, ruta(async (req, res) => {
    const b = req.body || {}, regimen = regimenDe(b.regimen), fecha = fechaDe(b.fecha, 'Factura'), lineas = lineasDe(b.lineas), p = pct(b.retencion_pct), t = totales(lineas, regimen, p);
    const actividad = b.actividad === 'propia' ? 'propia' : 'economica', cuenta = texto(b.cuenta, 8) || '705', vence = esFecha(b.vencimiento) ? b.vencimiento : null;
    const id = await db.transaction(async (tx: any) => {
      const c = await contactoDe(tx, b.contraparte, {}), concepto = lineas.map(l => l.concepto).join('; ').slice(0, 300);
      if (b.id) {
        const r = await tx.execute(sql`UPDATE conta_facturas SET fecha = ${fecha}, fecha_iva = ${fecha}, vencimiento = ${vence}, contacto_id = ${c.id}, contraparte = ${JSON.stringify(c)}::jsonb, concepto = ${concepto}, lineas = ${JSON.stringify(lineas)}::jsonb, desglose = ${JSON.stringify(t.desglose)}::jsonb, regimen = ${regimen}, cuenta = ${cuenta}, actividad = ${actividad}, base = ${t.base}, iva = ${t.iva}, retencion_pct = ${p}, retencion = ${t.retencion}, total = ${t.total}, notas = ${texto(b.notas, 1000) || null}, updated_at = now() WHERE id = ${String(b.id)} AND tipo = 'emitida' AND estado = 'borrador' AND archived_at IS NULL RETURNING id`);
        if (!r.rows.length) throw new Aviso('Esa factura ya no es un borrador.', 409);
        return String(b.id);
      }
      const nuevo = nuevoId('FE');
      await tx.execute(sql`INSERT INTO conta_facturas (id, tipo, fecha, fecha_iva, vencimiento, contacto_id, contraparte, concepto, lineas, desglose, regimen, cuenta, actividad, base, iva, retencion_pct, retencion, total, notas, created_by)
        VALUES (${nuevo}, 'emitida', ${fecha}, ${fecha}, ${vence}, ${c.id}, ${JSON.stringify(c)}::jsonb, ${concepto}, ${JSON.stringify(lineas)}::jsonb, ${JSON.stringify(t.desglose)}::jsonb, ${regimen}, ${cuenta}, ${actividad}, ${t.base}, ${t.iva}, ${p}, ${t.retencion}, ${t.total}, ${texto(b.notas, 1000) || null}, ${quien(req)})`);
      return nuevo;
    });
    res.json({ factura: await leerUna(db, id) });
  }));
  app.post(`${BASE}/facturas/:id/emitir`, ruta(async (req, res) => {
    const id = String(req.params.id); await emitir(db, req, id);
    const avisos = await despues(db, await ajustes(db), id);
    res.json({ factura: await leerUna(db, id), avisos });
  }));
  // A corrective invoice undoes the whole original. To bill the right thing, a new normal invoice is made.
  app.post(`${BASE}/facturas/:id/rectificar`, ruta(async (req, res) => {
    const motivo = texto(req.body?.motivo, 500); if (!motivo) throw new Aviso('Escribe el motivo: la ley pide que figure en la rectificativa.');
    const id = await db.transaction(async (tx: any) => {
      const f = await leerUna(tx, String(req.params.id));
      if (!f || f.tipo !== 'emitida' || f.estado !== 'registrada') throw new Aviso('Solo se rectifica una factura emitida.');
      if (f.rectifica_id) throw new Aviso('Esta ya es una rectificativa.');
      if (await una(tx, sql`SELECT 1 AS x FROM conta_facturas WHERE rectifica_id = ${f.id} AND archived_at IS NULL`)) throw new Aviso('Esta factura ya tiene una rectificativa.', 409);
      const lineas = f.lineas.map((l: Linea) => ({ ...l, cantidad: -l.cantidad })), t = totales(lineas, f.regimen, f.retencion_pct), nuevo = nuevoId('FE');
      // Corporate rounding: the corrective must undo the exact cents of the original.
      if (t.base !== -f.base || t.iva !== -f.iva || t.total !== -f.total) throw new Aviso('La rectificativa no da el mismo importe que la original.');
      await tx.execute(sql`INSERT INTO conta_facturas (id, tipo, fecha, fecha_iva, contacto_id, contraparte, concepto, lineas, desglose, regimen, cuenta, actividad, base, iva, retencion_pct, retencion, total, notas, rectifica_id, created_by)
        VALUES (${nuevo}, 'emitida', ${hoy()}, ${hoy()}, ${f.contacto_id}, ${JSON.stringify(f.contraparte)}::jsonb, ${`Rectifica ${f.numero}`}, ${JSON.stringify(lineas)}::jsonb, ${JSON.stringify(t.desglose)}::jsonb, ${f.regimen}, ${f.cuenta}, ${f.actividad}, ${t.base}, ${t.iva}, ${f.retencion_pct}, ${t.retencion}, ${t.total}, ${motivo}, ${f.id}, ${quien(req)})`);
      return nuevo;
    });
    res.json({ factura: await leerUna(db, id) });
  }));

  // ── RECEIVED ──
  // The file goes in first (private), read by the AI if it can; the data is saved in a second step by the person.
  app.post(`${BASE}/leer`, express.raw({ type: 'application/octet-stream', limit: '15mb' }), ruta(async (req, res) => {
    const tipo = String(req.query.type || '').toLowerCase().split(';')[0], bytes = req.body as Buffer;
    if (!LEIBLES.has(tipo)) throw new Aviso('Sube la factura en PDF o en foto (JPG, PNG o WebP).');
    if (!Buffer.isBuffer(bytes) || !bytes.length) throw new Aviso('El archivo llegó vacío.');
    if (bytes.length > 10 * 1024 * 1024) throw new Aviso('El archivo supera los 10 MB.', 413);
    const h = crypto.createHash('sha256').update(bytes).digest('hex');
    const ya = await una(db, sql`SELECT numero, contraparte->>'nombre' AS nombre FROM conta_facturas WHERE archivo_huella = ${h} AND archived_at IS NULL AND estado <> 'anulada'`);
    if (ya) throw new Aviso(`Este archivo ya está subido: ${ya.nombre || ''} ${ya.numero || ''}`.trim(), 409);
    const { url } = guardarArchivo(tipo, bytes, { privado: true }), a = await ajustes(db);
    const { propuesta, error } = await leerFactura(db, tipo, bytes, a.entidad);
    const conocido = propuesta?.nif ? await una(db, sql`SELECT cuenta, regimen, direccion FROM conta_contactos WHERE nif = ${propuesta.nif} AND archived_at IS NULL`) : null;
    res.json({ archivo: url, huella: h, propuesta: propuesta ? { ...propuesta, cuenta: conocido?.cuenta || propuesta.cuenta } : null, error: error || null });
  }));
  app.post(`${BASE}/facturas/recibidas`, ruta(async (req, res) => {
    const b = req.body || {}, regimen = regimenDe(b.regimen), fecha = fechaDe(b.fecha, 'Factura'), cuenta = texto(b.cuenta, 8);
    if (fecha > hoy()) throw new Aviso('La fecha de la factura es futura: revísala.');
    if (!(await una(db, sql`SELECT codigo FROM conta_cuentas WHERE codigo = ${cuenta}`))) throw new Aviso('Elige qué tipo de gasto es.');
    const desglose = (Array.isArray(b.desglose) ? b.desglose : []).slice(0, 6).map((d: any) => ({ tipo: Number(d?.tipo) || 0, base: entero(d?.base, 'Base'), cuota: regimen === 'interior' ? entero(d?.cuota, 'IVA') : 0 })).filter((d: any) => d.base || d.cuota);
    if (!desglose.length) throw new Aviso('Faltan los importes.');
    for (const d of desglose) if (Math.abs(Math.round((d.base * d.tipo) / 100) - d.cuota) > 5 && regimen === 'interior') throw new Aviso(`El IVA del ${d.tipo} % no corresponde a su base. Revisa los importes.`);
    const retencion = entero(b.retencion || 0, 'Retención', 0), t = cerrar(desglose, 0, retencion), actividad = b.actividad === 'propia' ? 'propia' : 'economica', deducible = Math.max(0, Math.min(100, Math.round(Number(b.deducible ?? 100)) || 0));
    const numero = texto(b.numero, 60), id = nuevoId('FR'), archivo = texto(b.archivo, 300), rectificativa = t.base < 0;
    // Only a file that came in through this module's own door can be attached.
    if (archivo && !/^\/uploads\/privado\/\d{4}\/\d{2}\/[0-9a-f-]{36}\.\w+$/.test(archivo)) throw new Aviso('El archivo adjunto no es válido.');
    if (autorepercute(regimen) && String(b.contraparte?.pais || 'ES') === 'ES') throw new Aviso('Una compra a la UE o a otro país necesita el país del proveedor (no puede ser España).');
    await db.transaction(async (tx: any) => {
      const c = await contactoDe(tx, b.contraparte, { cuenta, regimen });
      if (numero && (await una(tx, sql`SELECT 1 AS x FROM conta_facturas WHERE tipo = 'recibida' AND contacto_id = ${c.id} AND numero = ${numero} AND EXTRACT(YEAR FROM fecha) = ${anioDe(fecha)} AND estado <> 'anulada' AND archived_at IS NULL`))) throw new Aviso(`La factura ${numero} de ${c.nombre} ya está registrada.`, 409);
      const iva = fechaIva(fecha, await trimestresPresentados(tx), (await ajustes(tx)).inicio);
      const asiento = await asentar(tx, req, { fecha: iva, concepto: `${c.nombre}${numero ? ` · ${numero}` : ''} · ${texto(b.concepto, 120)}`, origen: 'factura', origen_id: id, apuntes: asientoRecibida({ ...t, cuenta, regimen, deducible, contacto_id: c.id }) });
      const nombre = archivo ? `${limpioArchivo(`${fecha} ${c.nombre} ${numero}`)}.${archivo.split('.').pop()}` : null;
      await tx.execute(sql`INSERT INTO conta_facturas (id, tipo, estado, numero, fecha, fecha_iva, vencimiento, contacto_id, contraparte, concepto, desglose, regimen, cuenta, actividad, deducible, base, iva, retencion_tipo, retencion, total, notas, archivo, archivo_nombre, archivo_huella, drive_id, drive_url, asiento_id, created_by)
        VALUES (${id}, 'recibida', 'registrada', ${numero || null}, ${fecha}, ${iva}, ${esFecha(b.vencimiento) ? b.vencimiento : null}, ${c.id}, ${JSON.stringify(c)}::jsonb, ${texto(b.concepto, 300)}, ${JSON.stringify(desglose)}::jsonb, ${regimen}, ${cuenta}, ${actividad}, ${deducible}, ${t.base}, ${t.iva}, ${retencion ? (b.retencion_tipo === 'alquiler' ? 'alquiler' : 'profesional') : null}, ${retencion}, ${t.total}, ${rectificativa ? 'Rectificativa (abono)' : texto(b.notas, 1000) || null}, ${archivo || null}, ${nombre}, ${/^[0-9a-f]{64}$/.test(b.huella || '') ? b.huella : null}, ${texto(b.drive_id, 80) || null}, ${/^https:\/\/(drive|docs)\.google\.com\//.test(b.drive_url || '') ? String(b.drive_url).slice(0, 400) : null}, ${asiento}, ${quien(req)})`);
      await apuntar(tx, req, 'registrar factura recibida', `${c.nombre} ${numero}`);
    });
    const avisos: string[] = [];
    if (archivo && !b.drive_id && (await secreto(db, 'drive'))) await subirADrive(db, id).catch(e => avisos.push(`No se ha guardado en Drive: ${e.message}`));
    const f = await leerUna(db, id);
    if (f.fecha_iva !== f.fecha) avisos.push(`Su trimestre ya está cerrado: cuenta en el ${trimestreDe(f.fecha_iva)}.º trimestre de ${anioDe(f.fecha_iva)}.`);
    res.json({ factura: f, avisos });
  }));
  // Cancel a received invoice typed wrong, or drop a draft. A filed quarter is closed: there it is corrected with another one.
  app.delete(`${BASE}/facturas/:id`, ruta(async (req, res) => {
    await db.transaction(async (tx: any) => {
      const f = await leerUna(tx, String(req.params.id)); if (!f) throw new Aviso('No encuentro esa factura.', 404);
      if (f.estado === 'borrador') { await tx.execute(sql`UPDATE conta_facturas SET archived_at = now() WHERE id = ${f.id}`); return; }
      if (f.tipo === 'emitida') throw new Aviso('Una factura emitida no se borra: se hace una rectificativa.');
      if (f.pagado) throw new Aviso('Tiene un pago apuntado. Deshaz primero el pago.');
      if ((await trimestresPresentados(tx)).has(`${anioDe(f.fecha_iva)}-${trimestreDe(f.fecha_iva)}`)) throw new Aviso('El IVA de ese trimestre ya está presentado.');
      await deshacerAsiento(tx, req, f.asiento_id);
      await tx.execute(sql`UPDATE conta_facturas SET estado = 'anulada', updated_at = now() WHERE id = ${f.id}`);
      await apuntar(tx, req, 'anular factura recibida', `${f.contraparte.nombre} ${f.numero || ''}`);
    });
    res.json({ ok: true });
  }));

  // ── PAPER, MAIL, DRIVE, AEAT, PAYMENTS ──
  app.get(`${BASE}/facturas/:id/archivo`, ruta(async (req, res) => {
    const id = String(req.params.id), f = await leerUna(db, id); if (!f) throw new Aviso('No encuentro esa factura.', 404);
    const u = (await db.execute(sql`SELECT archivo FROM conta_facturas WHERE id = ${id}`)).rows[0]?.archivo as string | null;
    res.setHeader('X-Content-Type-Options', 'nosniff');
    if (!u) {
      if (f.tipo !== 'emitida') throw new Aviso('Esta factura no tiene archivo.', 404);
      res.type('application/pdf').setHeader('Content-Disposition', 'inline; filename="borrador.pdf"');
      return res.send(await pdfFactura(await ajustes(db), { ...f, numero: 'BORRADOR', vf: null }, f.rectifica_id ? await una(db, sql`SELECT numero, fecha FROM conta_facturas WHERE id = ${f.rectifica_id}`) : null));
    }
    const r = rutaLocalDeUpload(u); if (!r) throw new Aviso('No encuentro el archivo.', 404);
    res.type(tipoDe(u)).setHeader('Content-Disposition', `${req.query.bajar ? 'attachment' : 'inline'}; filename*=UTF-8''${encodeURIComponent(f.archivo_nombre || `factura.${ext(tipoDe(u))}`)}`);
    res.send(await readFile(r));
  }));
  app.post(`${BASE}/facturas/:id/correo`, ruta(async (req, res) => {
    const f = await leerUna(db, String(req.params.id)), a = await ajustes(db), para = texto(req.body?.para, 160);
    if (!f || f.tipo !== 'emitida' || f.estado !== 'registrada') throw new Aviso('Solo se envía una factura emitida.');
    if (!/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(para)) throw new Aviso('La dirección de correo no es válida.');
    if (!hayCorreo()) throw new Aviso('El correo no está configurado en el servidor. Descarga el PDF y envíalo tú.', 503);
    const u = (await db.execute(sql`SELECT archivo FROM conta_facturas WHERE id = ${f.id}`)).rows[0]?.archivo, r = rutaLocalDeUpload(u); if (!r) throw new Aviso('No encuentro el PDF.', 404);
    const ok = await enviarCorreo({ para, asunto: `Factura ${f.numero} · ${a.entidad.nombre}`, remitente: remitenteConNombre(a.entidad.nombre), responderA: a.entidad.email || undefined,
      texto: texto(req.body?.mensaje, 3000) || `Hola:\n\nAdjuntamos la factura ${f.numero}, de ${euros(f.total)}.\n\nGracias,\n${a.entidad.nombre}`, adjuntos: [{ nombre: f.archivo_nombre || `${f.numero}.pdf`, tipo: 'application/pdf', contenido: await readFile(r) }] });
    if (!ok) throw new Aviso('El correo no ha salido. Vuelve a intentarlo o descarga el PDF.', 502);
    if (f.contacto_id) await db.execute(sql`UPDATE conta_contactos SET email = COALESCE(email, ${para}) WHERE id = ${f.contacto_id}`);
    await apuntar(db, req, 'enviar factura por correo', f.numero); res.json({ ok: true });
  }));
  app.post(`${BASE}/facturas/:id/drive`, ruta(async (req, res) => { await subirADrive(db, String(req.params.id)); res.json({ factura: await leerUna(db, String(req.params.id)) }); }));
  app.post(`${BASE}/facturas/:id/hacienda`, ruta(async (req, res) => {
    const a = await ajustes(db); if (a.verifactu === 'apagado') throw new Aviso('VERI*FACTU está apagado. Se enciende en Ajustes.', 409);
    const f = await leerUna(db, String(req.params.id)); if (a.verifactu === 'real' && f?.vf?.estado === 'enviado') throw new Aviso('Hacienda ya tiene esta factura.', 409);
    const r = await aHacienda(db, a, String(req.params.id), a.verifactu === 'real'); await apuntar(db, req, `enviar a Hacienda (${a.verifactu})`, f?.numero);
    res.json({ respuesta: r, factura: await leerUna(db, String(req.params.id)) });
  }));
  // A payment that did not go through the bank account: cash, or somebody who paid from their pocket.
  app.post(`${BASE}/facturas/:id/cobro`, ruta(async (req, res) => {
    const fecha = fechaDe(req.body?.fecha, 'Pago'), contra = req.body?.desde === 'socio' ? '551' : '570';
    await db.transaction(async (tx: any) => {
      await tx.execute(sql`SELECT id FROM conta_facturas WHERE id = ${String(req.params.id)} FOR UPDATE`);
      const f = await leerUna(tx, String(req.params.id)); if (!f || f.estado !== 'registrada') throw new Aviso('No encuentro esa factura.', 404);
      const queda = f.total - f.pagado; if (!queda) throw new Aviso('Ya está pagada.', 409);
      const signo = f.tipo === 'emitida' ? 1 : -1;
      const as = await asentar(tx, req, { fecha, concepto: `${f.tipo === 'emitida' ? 'Cobro' : 'Pago'} de ${f.contraparte.nombre} ${f.numero || ''}`, origen: 'cobro', origen_id: f.id, apuntes: asientoBanco(signo * queda, cuentaDePago(f.tipo, f.cuenta), contra, f.contacto_id) });
      await tx.execute(sql`INSERT INTO conta_cobros (id, factura_id, fecha, importe, asiento_id) VALUES (${nuevoId('CB')}, ${f.id}, ${fecha}, ${queda}, ${as})`);
    });
    res.json({ factura: await leerUna(db, String(req.params.id)) });
  }));
  app.delete(`${BASE}/facturas/:id/cobro`, ruta(async (req, res) => {
    await db.transaction(async (tx: any) => {
      const l = await filas(tx, sql`SELECT id, asiento_id, movimiento_id FROM conta_cobros WHERE factura_id = ${String(req.params.id)} AND anulado_at IS NULL`);
      if (l.some(x => x.movimiento_id)) throw new Aviso('El pago viene de un movimiento del banco: deshazlo en Banco.');
      for (const x of l) { await deshacerAsiento(tx, req, x.asiento_id); await tx.execute(sql`UPDATE conta_cobros SET anulado_at = now() WHERE id = ${x.id}`); }
    });
    res.json({ factura: await leerUna(db, String(req.params.id)) });
  }));
}
