// The bank: statements in, each movement matched with what it paid, and the entry it leaves.
import type { Express, Request, Response, RequestHandler } from 'express';
import { sql } from 'drizzle-orm';
import crypto from 'node:crypto';
import { BASE } from './acceso.js';
import { ajustes, apuntar, asentar, Aviso, deshacerAsiento, entero, filas, nuevoId, texto, una } from './nucleo.js';
import { COLUMNAS } from './facturas.js';
import { registrarPago } from './prestamos.js';
import { asientoBanco, cuentaDePago, type Apunte } from '../../utils/contabilidad/facturas.js';
import { CATEGORIAS_BANCO } from '../../utils/contabilidad/cuentas.js';
import { categoriaProbable, proponer, type Candidata } from '../../utils/contabilidad/extracto.js';
import { esFecha } from '../../utils/contabilidad/fechas.js';

type Ruta = (h: (req: Request, res: Response) => Promise<unknown>) => RequestHandler;
/** Over this, and with no rival as good, «Cuadrar solo» does it without asking. */
const SEGURO = 75;
const COLS = sql`m.id, m.banco_id, m.fecha, m.fecha_valor, m.concepto, m.importe, m.saldo, m.estado, m.categoria,
  (SELECT json_agg(json_build_object('id', f.id, 'nombre', f.contraparte->>'nombre', 'numero', f.numero, 'tipo', f.tipo)) FROM conta_cobros c JOIN conta_facturas f ON f.id = c.factura_id WHERE c.movimiento_id = m.id AND c.anulado_at IS NULL) AS facturas,
  (SELECT json_agg(json_build_object('id', p.id, 'nombre', p.nombre)) FROM conta_prestamo_pagos g JOIN conta_prestamos p ON p.id = g.prestamo_id WHERE g.movimiento_id = m.id AND g.anulado_at IS NULL) AS prestamos`;
async function pendientes(db: any): Promise<Candidata[]> {
  const l = await filas(db, sql`SELECT * FROM (SELECT ${COLUMNAS} FROM conta_facturas f WHERE f.archived_at IS NULL AND f.estado = 'registrada') x WHERE x.total <> x.pagado`);
  return l.map(f => ({ id: f.id, tipo: f.tipo, pendiente: f.total - f.pagado, fecha: f.fecha, nombre: f.contraparte.nombre || '', numero: f.numero || '' }));
}

export async function cuadrar(tx: any, req: Request, id: string, b: any) {
  await tx.execute(sql`SELECT id FROM conta_movimientos WHERE id = ${id} FOR UPDATE`);
  const m = await una(tx, sql`SELECT * FROM conta_movimientos WHERE id = ${id}`);
  if (!m) throw new Aviso('No encuentro ese movimiento.', 404);
  if (m.estado === 'cuadrado') throw new Aviso('Ese movimiento ya está cuadrado.', 409);
  if (b.prestamo) { await registrarPago(tx, req, String(b.prestamo.id), { ...b.prestamo, fecha: m.fecha }, m); await tx.execute(sql`UPDATE conta_movimientos SET estado = 'cuadrado', categoria = 'prestamo' WHERE id = ${id}`); return; }
  const apuntes: Apunte[] = []; let resto = m.importe;
  const ids = [...new Set((Array.isArray(b.facturas) ? b.facturas : []).map(String))].slice(0, 40) as string[], cobros: any[] = [];
  for (const fid of ids) {
    const f = await una(tx, sql`SELECT ${COLUMNAS} FROM conta_facturas f WHERE f.id = ${fid} AND f.archived_at IS NULL AND f.estado = 'registrada'`);
    if (!f) throw new Aviso('Una de las facturas ya no está.', 404);
    const queda = f.total - f.pagado, signo = f.tipo === 'emitida' ? 1 : -1;
    if (!queda) throw new Aviso(`${f.contraparte.nombre} ${f.numero || ''} ya está pagada.`, 409);
    // One invoice and less money than it asks for: a partial payment. Otherwise each one is settled in full.
    const importe = ids.length === 1 && !b.categoria && Math.sign(m.importe) === Math.sign(signo * queda) && Math.abs(m.importe) < Math.abs(queda) ? signo * m.importe : queda;
    resto -= signo * importe; cobros.push({ f, importe });
    apuntes.push(...asientoBanco(signo * importe, cuentaDePago(f.tipo, f.cuenta), '572', f.contacto_id).filter(a => a.cuenta !== '572'));
  }
  const cat = b.categoria ? CATEGORIAS_BANCO.find(c => c.id === b.categoria) : null;
  if (b.categoria && !cat) throw new Aviso('Esa categoría no existe.');
  if (resto) {
    if (!cat) throw new Aviso(ids.length ? 'Las facturas no suman lo mismo que el movimiento. Elige también qué es la diferencia (por ejemplo, una comisión).' : 'Elige qué es este movimiento.');
    apuntes.push(...asientoBanco(resto, cat.cuenta).filter((_, i) => i === 1));
  }
  apuntes.unshift(m.importe > 0 ? { cuenta: '572', debe: m.importe, haber: 0 } : { cuenta: '572', debe: 0, haber: -m.importe });
  const as = await asentar(tx, req, { fecha: m.fecha, concepto: m.concepto, origen: 'banco', origen_id: id, apuntes });
  for (const c of cobros) await tx.execute(sql`INSERT INTO conta_cobros (id, factura_id, movimiento_id, fecha, importe, asiento_id) VALUES (${nuevoId('CB')}, ${c.f.id}, ${id}, ${m.fecha}, ${c.importe}, ${as})`);
  await tx.execute(sql`UPDATE conta_movimientos SET estado = 'cuadrado', categoria = ${cat?.id ?? null}, asiento_id = ${as} WHERE id = ${id}`);
}

export function registrarBanco(app: Express, db: any, ruta: Ruta) {
  app.get(`${BASE}/movimientos`, ruta(async (req, res) => {
    const anio = Number(req.query.anio) || 0;
    const l = await filas(db, sql`SELECT ${COLS} FROM conta_movimientos m WHERE (${anio}::int = 0 OR EXTRACT(YEAR FROM m.fecha) = ${anio}::int OR m.estado = 'pendiente') ORDER BY m.fecha DESC, m.orden DESC LIMIT 3000`);
    const c = await pendientes(db);
    res.json({ movimientos: l.map(m => (m.estado === 'pendiente' ? { ...m, propuestas: proponer(m, c).slice(0, 4), sugerida: categoriaProbable(m.concepto, m.importe) } : m)), pendientes: c });
  }));
  app.post(`${BASE}/movimientos/importar`, ruta(async (req, res) => {
    const b = req.body || {}, l = Array.isArray(b.movimientos) ? b.movimientos : [];
    if (!l.length || l.length > 5000) throw new Aviso('El extracto no trae movimientos, o trae más de 5.000.');
    const r = await db.transaction(async (tx: any) => {
      const ultimos = /^\d{4}$/.test(b.iban4 || '') ? String(b.iban4) : null;
      let banco = b.banco_id ? await una(tx, sql`SELECT id FROM conta_bancos WHERE id = ${String(b.banco_id)}`) : await una(tx, sql`SELECT id FROM conta_bancos WHERE ultimos IS NOT DISTINCT FROM ${ultimos} AND archived_at IS NULL LIMIT 1`);
      if (!banco) { banco = { id: nuevoId('BK') }; await tx.execute(sql`INSERT INTO conta_bancos (id, nombre, ultimos) VALUES (${banco.id}, ${ultimos ? `Cuenta ···${ultimos}` : 'Cuenta del banco'}, ${ultimos})`); }
      const inicio = (await ajustes(tx)).inicio; let nuevos = 0, anteriores = 0; const visto = new Map<string, number>();
      // Oldest first, so `orden` follows time whatever way the bank lists them.
      const asc = l.length > 1 && String(l[0].fecha) > String(l[l.length - 1].fecha) ? [...l].reverse() : l;
      for (const [i, m] of asc.entries()) {
        if (!esFecha(m?.fecha)) throw new Aviso('Hay un movimiento sin fecha válida.');
        if (m.fecha < inicio) { anteriores++; continue; }
        const importe = entero(m.importe, 'Importe'), saldo = m.saldo === null || m.saldo === undefined ? null : entero(m.saldo, 'Saldo'), concepto = texto(m.concepto, 300) || 'Sin concepto';
        // With a balance, date + amount + balance identify a movement. Without one, two equal movements on a day are told apart by counting.
        const base = `${m.fecha}|${importe}|${saldo ?? concepto}`, k = (visto.get(base) || 0) + 1; visto.set(base, k);
        const clave = crypto.createHash('sha256').update(`${base}|${k}`).digest('hex').slice(0, 32);
        const x = await tx.execute(sql`INSERT INTO conta_movimientos (id, banco_id, fecha, fecha_valor, concepto, importe, saldo, orden, clave) VALUES (${nuevoId('MV')}, ${banco.id}, ${m.fecha}, ${esFecha(m.fecha_valor) ? m.fecha_valor : null}, ${concepto}, ${importe}, ${saldo}, ${i}, ${clave}) ON CONFLICT (banco_id, clave) DO NOTHING RETURNING id`);
        nuevos += x.rows.length;
      }
      await apuntar(tx, req, 'subir extracto', `${nuevos} movimientos nuevos`);
      return { nuevos, repetidos: l.length - nuevos - anteriores, anteriores };
    });
    res.json(r);
  }));
  app.post(`${BASE}/movimientos/:id/cuadrar`, ruta(async (req, res) => {
    await db.transaction((tx: any) => cuadrar(tx, req, String(req.params.id), req.body || {}));
    res.json({ movimiento: await una(db, sql`SELECT ${COLS} FROM conta_movimientos m WHERE m.id = ${String(req.params.id)}`) });
  }));
  app.post(`${BASE}/movimientos/solo`, ruta(async (req, res) => {
    const l = await filas(db, sql`SELECT m.id, m.fecha, m.concepto, m.importe FROM conta_movimientos m WHERE m.estado = 'pendiente' ORDER BY m.fecha, m.orden`);
    let hechos = 0;
    for (const m of l) {
      const p = proponer(m, await pendientes(db)), cat = p.length ? null : categoriaProbable(m.concepto, m.importe);
      const body = p[0]?.puntos >= SEGURO && !(p[1]?.puntos >= SEGURO) ? { facturas: [p[0].id] } : cat && ['seguridad_social', 'comision', 'iva', 'retenciones', 'fraccionado'].includes(cat) ? { categoria: cat } : null;
      if (body) { await db.transaction((tx: any) => cuadrar(tx, req, m.id, body)); hechos++; }
    }
    res.json({ hechos, quedan: l.length - hechos });
  }));
  app.post(`${BASE}/movimientos/:id/deshacer`, ruta(async (req, res) => {
    const id = String(req.params.id);
    await db.transaction(async (tx: any) => {
      const m = await una(tx, sql`SELECT * FROM conta_movimientos WHERE id = ${id} FOR UPDATE`); if (!m || m.estado !== 'cuadrado') throw new Aviso('Ese movimiento no está cuadrado.');
      await deshacerAsiento(tx, req, m.asiento_id);
      await tx.execute(sql`UPDATE conta_cobros SET anulado_at = now() WHERE movimiento_id = ${id} AND anulado_at IS NULL`);
      for (const p of await filas(tx, sql`SELECT id, asiento_id FROM conta_prestamo_pagos WHERE movimiento_id = ${id} AND anulado_at IS NULL`)) { await deshacerAsiento(tx, req, p.asiento_id); await tx.execute(sql`UPDATE conta_prestamo_pagos SET anulado_at = now() WHERE id = ${p.id}`); }
      await tx.execute(sql`UPDATE conta_movimientos SET estado = 'pendiente', categoria = NULL, asiento_id = NULL WHERE id = ${id}`);
    });
    res.json({ ok: true });
  }));
  app.put(`${BASE}/bancos/:id`, ruta(async (req, res) => { const n = texto(req.body?.nombre, 80); if (!n) throw new Aviso('Ponle un nombre.'); await db.execute(sql`UPDATE conta_bancos SET nombre = ${n} WHERE id = ${String(req.params.id)}`); res.json({ ok: true }); }));
}
