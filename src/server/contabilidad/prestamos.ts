// Loans owed and lent, their payments (with withholding) and the receipt for the lender.
import type { Express, Request, Response, RequestHandler } from 'express';
import { sql } from 'drizzle-orm';
import { BASE, quien } from './acceso.js';
import { abrir, ajustes, apuntar, asentar, Aviso, cerrar, deshacerAsiento, entero, filas, nuevoId, texto, una } from './nucleo.js';
import { pdfRecibo } from './pdf.js';
import { asientoAlta, asientoPago, cuentaPrestamo, METODOS } from '../../utils/contabilidad/prestamos.js';
import { esFecha } from '../../utils/contabilidad/fechas.js';
import { euros } from '../../utils/contabilidad/dinero.js';
import { limpiarNif } from '../../utils/contabilidad/facturas.js';

type Ruta = (h: (req: Request, res: Response) => Promise<unknown>) => RequestHandler;
const leer = async (db: any, id?: string) => {
  const l = await filas(db, sql`SELECT p.* FROM conta_prestamos p WHERE p.archived_at IS NULL AND (${id ?? null}::text IS NULL OR p.id = ${id ?? null}) ORDER BY p.nombre, p.inicio`);
  const g = await filas(db, sql`SELECT id, prestamo_id, fecha, capital, interes, retencion, donado, movimiento_id FROM conta_prestamo_pagos WHERE anulado_at IS NULL AND (${id ?? null}::text IS NULL OR prestamo_id = ${id ?? null}) ORDER BY fecha, created_at`);
  return l.map(p => { const pagos = g.filter(x => x.prestamo_id === p.id); return { ...p, privado: abrir(p.privado) || {}, pagos, pendiente: p.principal - p.amortizado - pagos.reduce((s, x) => s + x.capital + x.donado, 0) }; });
};
/** Validates one loan, typed by hand or read from a file. */
function datos(b: any) {
  const num = (v: unknown, que: string, min: number, max: number) => { const n = Number(v); if (!Number.isFinite(n) || n < min || n > max) throw new Aviso(`${que}: no es válido.`); return n; };
  const nombre = texto(b.nombre, 160); if (!nombre) throw new Aviso('Falta el nombre.');
  if (!esFecha(b.inicio)) throw new Aviso(`${nombre}: falta la fecha de inicio.`);
  const principal = entero(b.principal, `${nombre}: capital`, 1), amortizado = entero(b.amortizado || 0, `${nombre}: ya devuelto`, 0);
  if (amortizado > principal) throw new Aviso(`${nombre}: lo ya devuelto es más que el capital.`);
  const privado = { nif: limpiarNif(texto(b.privado?.nif, 40)), iban: texto(b.privado?.iban, 60), direccion: texto(b.privado?.direccion, 240), email: texto(b.privado?.email, 160) };
  return { sentido: b.sentido === 'concedido' ? 'concedido' as const : 'recibido' as const, nombre, privado, proyecto: texto(b.proyecto, 160), vinculado: b.vinculado === true, residente: b.residente !== false, principal, amortizado,
    interes: num(b.interes ?? 0, `${nombre}: interés`, 0, 100), retencion: num(b.retencion ?? 19, `${nombre}: retención`, 0, 50), inicio: b.inicio as string, meses: Math.round(num(b.meses ?? 12, `${nombre}: duración`, 1, 600)), cada: Math.round(num(b.cada ?? 12, `${nombre}: cada cuántos meses`, 1, 600)),
    metodo: METODOS.some(m => m.id === b.metodo) ? b.metodo : 'francesa', notas: texto(b.notas, 2000) };
}
async function crear(tx: any, req: Request, b: any, inicio: string) {
  const d = datos(b), id = nuevoId('PR');
  // A loan from before the books began is already inside the opening entry: here it only goes on the list.
  const as = d.inicio >= inicio && b.asentar !== false ? await asentar(tx, req, { fecha: d.inicio, concepto: `Préstamo ${d.sentido === 'recibido' ? 'de' : 'a'} ${d.nombre}${d.proyecto ? ` · ${d.proyecto}` : ''}`, origen: 'prestamo', origen_id: id, apuntes: asientoAlta(d.sentido, cuentaPrestamo(d.sentido, d.vinculado), d.principal, '555') }) : null;
  await tx.execute(sql`INSERT INTO conta_prestamos (id, sentido, nombre, privado, proyecto, vinculado, residente, principal, amortizado, interes, retencion, inicio, meses, cada, metodo, notas, asiento_id, created_by)
    VALUES (${id}, ${d.sentido}, ${d.nombre}, ${JSON.stringify(cerrar(d.privado))}::jsonb, ${d.proyecto || null}, ${d.vinculado}, ${d.residente}, ${d.principal}, ${d.amortizado}, ${d.interes}, ${d.retencion}, ${d.inicio}, ${d.meses}, ${d.cada}, ${d.metodo}, ${d.notas || null}, ${as}, ${quien(req)})`);
  return id;
}
/** A payment, from the bank (`m`) or typed. What leaves the bank must be exactly capital + interest − withholding. */
export async function registrarPago(tx: any, req: Request, id: string, b: any, m?: { id: string; importe: number } | null) {
  await tx.execute(sql`SELECT id FROM conta_prestamos WHERE id = ${id} FOR UPDATE`);
  const [p] = await leer(tx, id); if (!p) throw new Aviso('No encuentro ese préstamo.', 404);
  const capital = entero(b.capital || 0, 'Capital', 0), interes = entero(b.interes || 0, 'Intereses', 0), retencion = entero(b.retencion || 0, 'Retención', 0), donado = p.sentido === 'recibido' ? entero(b.donado || 0, 'Donación', 0) : 0;
  if (!esFecha(b.fecha)) throw new Aviso('Falta la fecha del pago.');
  if (!capital && !interes && !donado) throw new Aviso('El pago está vacío.');
  if (retencion > interes) throw new Aviso('La retención no puede ser mayor que los intereses.');
  if (capital + donado > p.pendiente) throw new Aviso(`De este préstamo solo quedan ${euros(p.pendiente)} de capital.`);
  const neto = capital + interes - retencion;
  if (m && m.importe !== (p.sentido === 'recibido' ? -neto : neto)) throw new Aviso(`El movimiento es de ${euros(Math.abs(m.importe))} y el pago suma ${euros(neto)}. Ajusta capital, intereses y retención.`);
  const as = await asentar(tx, req, { fecha: b.fecha, concepto: `${p.sentido === 'recibido' ? 'Devolución a' : 'Cobro de'} ${p.nombre}${p.proyecto ? ` · ${p.proyecto}` : ''}`, origen: 'prestamo', origen_id: id, apuntes: asientoPago(p.sentido, cuentaPrestamo(p.sentido, p.vinculado), { capital, interes, retencion, donado }, m ? '572' : '555') });
  const pago = nuevoId('PG');
  await tx.execute(sql`INSERT INTO conta_prestamo_pagos (id, prestamo_id, movimiento_id, fecha, capital, interes, retencion, donado, asiento_id) VALUES (${pago}, ${id}, ${m?.id ?? null}, ${b.fecha}, ${capital}, ${interes}, ${retencion}, ${donado}, ${as})`);
  return pago;
}
export function registrarPrestamosConta(app: Express, db: any, ruta: Ruta) {
  app.get(`${BASE}/prestamos`, ruta(async (_req, res) => { res.json({ prestamos: await leer(db) }); }));
  app.post(`${BASE}/prestamos`, ruta(async (req, res) => {
    const a = await ajustes(db), id = await db.transaction((tx: any) => crear(tx, req, req.body || {}, a.inicio));
    await apuntar(db, req, 'crear préstamo', id); res.json({ prestamo: (await leer(db, id))[0] });
  }));
  app.post(`${BASE}/prestamos/importar`, ruta(async (req, res) => {
    const l = Array.isArray(req.body?.prestamos) ? req.body.prestamos : []; if (!l.length || l.length > 2000) throw new Aviso('El archivo no trae préstamos, o trae más de 2.000.');
    const a = await ajustes(db), ya = new Set((await leer(db)).map(p => `${p.nombre.toLowerCase()}|${p.inicio}|${p.principal}|${(p.proyecto || '').toLowerCase()}`)); let nuevos = 0;
    await db.transaction(async (tx: any) => { for (const b of l) { const k = `${texto(b?.nombre, 160).toLowerCase()}|${b?.inicio}|${b?.principal}|${texto(b?.proyecto, 160).toLowerCase()}`; if (ya.has(k)) continue; ya.add(k); await crear(tx, req, b, a.inicio); nuevos++; } });
    await apuntar(db, req, 'importar préstamos', String(nuevos)); res.json({ nuevos, repetidos: l.length - nuevos });
  }));
  app.put(`${BASE}/prestamos/:id`, ruta(async (req, res) => {
    const id = String(req.params.id), [p] = await leer(db, id); if (!p) throw new Aviso('No encuentro ese préstamo.', 404);
    const d = datos({ ...p, ...req.body, sentido: p.sentido });
    if ((p.asiento_id || p.pagos.length) && (d.principal !== p.principal || d.inicio !== p.inicio || d.vinculado !== p.vinculado)) throw new Aviso('Este préstamo ya tiene apuntes en los libros: no se pueden cambiar el capital, la fecha ni si es de una persona vinculada.');
    if (d.principal - d.amortizado < p.pagos.reduce((s: number, x: any) => s + x.capital + x.donado, 0)) throw new Aviso('Con esos datos se habría devuelto más de lo prestado.');
    await db.execute(sql`UPDATE conta_prestamos SET nombre = ${d.nombre}, privado = ${JSON.stringify(cerrar(d.privado))}::jsonb, proyecto = ${d.proyecto || null}, vinculado = ${d.vinculado}, residente = ${d.residente}, principal = ${d.principal}, amortizado = ${d.amortizado}, interes = ${d.interes}, retencion = ${d.retencion}, inicio = ${d.inicio}, meses = ${d.meses}, cada = ${d.cada}, metodo = ${d.metodo}, notas = ${d.notas || null} WHERE id = ${id}`);
    await apuntar(db, req, 'cambiar préstamo', id); res.json({ prestamo: (await leer(db, id))[0] });
  }));
  app.delete(`${BASE}/prestamos/:id`, ruta(async (req, res) => {
    await db.transaction(async (tx: any) => {
      const [p] = await leer(tx, String(req.params.id)); if (!p) throw new Aviso('No encuentro ese préstamo.', 404);
      if (p.pagos.length) throw new Aviso('Tiene pagos apuntados: deshazlos primero.');
      await deshacerAsiento(tx, req, p.asiento_id); await tx.execute(sql`UPDATE conta_prestamos SET archived_at = now() WHERE id = ${p.id}`); await apuntar(tx, req, 'quitar préstamo', p.id);
    });
    res.json({ ok: true });
  }));
  app.post(`${BASE}/prestamos/:id/pagos`, ruta(async (req, res) => { const id = String(req.params.id); await db.transaction((tx: any) => registrarPago(tx, req, id, req.body || {})); res.json({ prestamo: (await leer(db, id))[0] }); }));
  app.delete(`${BASE}/prestamos/:id/pagos/:pago`, ruta(async (req, res) => {
    const id = String(req.params.id);
    await db.transaction(async (tx: any) => {
      const g = await una(tx, sql`SELECT * FROM conta_prestamo_pagos WHERE id = ${String(req.params.pago)} AND prestamo_id = ${id} AND anulado_at IS NULL`); if (!g) throw new Aviso('No encuentro ese pago.', 404);
      if (g.movimiento_id) throw new Aviso('Este pago viene de un movimiento del banco: deshazlo en Banco.');
      await deshacerAsiento(tx, req, g.asiento_id); await tx.execute(sql`UPDATE conta_prestamo_pagos SET anulado_at = now() WHERE id = ${g.id}`);
    });
    res.json({ prestamo: (await leer(db, id))[0] });
  }));
  app.get(`${BASE}/prestamos/:id/pagos/:pago/recibo`, ruta(async (req, res) => {
    const [p] = await leer(db, String(req.params.id)), i = p?.pagos.findIndex((x: any) => x.id === String(req.params.pago)) ?? -1; if (i < 0) throw new Aviso('No encuentro ese pago.', 404);
    const pendiente = p.principal - p.amortizado - p.pagos.slice(0, i + 1).reduce((s: number, x: any) => s + x.capital + x.donado, 0);
    res.type('application/pdf').setHeader('Content-Disposition', `inline; filename*=UTF-8''${encodeURIComponent(`${p.pagos[i].fecha} Recibo liquidación préstamo ${p.nombre}.pdf`)}`);
    res.send(await pdfRecibo(await ajustes(db), p, p.pagos[i], pendiente));
  }));
}
