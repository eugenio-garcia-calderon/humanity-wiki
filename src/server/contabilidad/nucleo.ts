// What every part of contabilidad shares: reading rows with cents as numbers and dates as text, writing an entry, the
// settings, and which quarters are already filed.
import { sql } from 'drizzle-orm';
import crypto from 'node:crypto';
import type { Request } from 'express';
import { cuadra, type Apunte } from '../../utils/contabilidad/facturas.js';
import { CUENTAS } from '../../utils/contabilidad/cuentas.js';
import { anioDe, trimestreDe, rangoTrimestre } from '../../utils/contabilidad/fechas.js';
import { cifrar, descifrar } from '../seguridad/cifrado.js';
import { quien } from './acceso.js';

/** An error whose text is for the person: the routes answer it with its status. Anything else is a 500 without detail. */
export class Aviso extends Error { constructor(mensaje: string, public status = 400) { super(mensaje); } }
export const nuevoId = (p: string) => p + Date.now().toString(36).toUpperCase() + crypto.randomBytes(4).toString('hex').toUpperCase();
export const texto = (v: unknown, n = 300) => String(v ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, n);
export const entero = (v: unknown, que: string, min = -1e12, max = 1e12) => { const n = Number(v); if (!Number.isInteger(n) || n < min || n > max) throw new Aviso(`${que}: no es un importe válido.`); return n; };

const CENTIMOS = new Set(['base', 'iva', 'retencion', 'total', 'importe', 'saldo', 'debe', 'haber', 'principal', 'amortizado', 'capital', 'interes', 'donado', 'bruto', 'irpf', 'ss_trabajador', 'ss_empresa', 'resultado', 'a_compensar', 'pagado', 'n', 'numero_asiento', 'retencion_pct', 'deducible']);
/** pg gives bigint and numeric as text and `date` as a Date in the server's time zone: here both stop being a trap. */
export function fila(r: any): any {
  if (!r) return r;
  const x: any = {};
  for (const [k, v] of Object.entries(r)) {
    if (v instanceof Date && /^(fecha|fecha_iva|fecha_valor|vencimiento|inicio|presentada_el)$/.test(k)) x[k] = `${v.getFullYear()}-${String(v.getMonth() + 1).padStart(2, '0')}-${String(v.getDate()).padStart(2, '0')}`;
    else x[k] = typeof v === 'string' && CENTIMOS.has(k) && /^-?\d+(\.\d+)?$/.test(v) ? Number(v) : v;
  }
  return x;
}
export const filas = async (db: any, q: any): Promise<any[]> => (await db.execute(q)).rows.map(fila);
export const una = async (db: any, q: any): Promise<any | null> => fila((await db.execute(q)).rows[0]) || null;

// ── SETTINGS ────────────────────────────────────────────────────────────────
export type Ajustes = {
  entidad: { nombre: string; nif: string; direccion: string; email: string; iban: string; representante: string; representante_nif: string };
  serie: string; inicio: string; modelos: string[]; compensar_inicial: number; base_202: number; nominas_economica: boolean;
  verifactu: 'apagado' | 'pruebas' | 'real'; verifactu_probado: string | null; pie_factura: string;
};
export const POR_DEFECTO: Ajustes = {
  entidad: { nombre: '', nif: '', direccion: '', email: '', iban: '', representante: '', representante_nif: '' },
  serie: 'L{AA}-', inicio: '2027-01-01', modelos: ['303', '390', '111', '190', '123', '193', '202', '200', '347'], compensar_inicial: 0, base_202: 0, nominas_economica: true,
  verifactu: 'apagado', verifactu_probado: null, pie_factura: '',
};
export async function ajustes(db: any): Promise<Ajustes> {
  const r = (await db.execute(sql`SELECT datos, secretos->'privado' AS privado FROM conta_ajustes WHERE id = 1`)).rows[0];
  const d = r?.datos || {}, p = abrir(r?.privado) || {};
  return { ...POR_DEFECTO, ...d, entidad: { ...POR_DEFECTO.entidad, ...(d.entidad || {}), ...p } };
}
export const cerrar = (dato: any) => { const { paquete, llaveEnvuelta } = cifrar(JSON.stringify(dato)); return { p: paquete, k: llaveEnvuelta }; };
export function abrir(c: any): any { if (!c?.p || !c?.k) return null; try { return JSON.parse(descifrar(c.p, c.k)); } catch { return null; } }
export async function secreto(db: any, nombre: 'drive' | 'certificado'): Promise<any> { return abrir((await db.execute(sql`SELECT secretos->${nombre} AS s FROM conta_ajustes WHERE id = 1`)).rows[0]?.s); }

export const apuntar = (db: any, req: Request, accion: string, asunto?: string) => db.execute(sql`INSERT INTO conta_registro (accion, asunto, user_id) VALUES (${accion}, ${asunto ?? null}, ${quien(req)})`);

// ── ENTRIES ─────────────────────────────────────────────────────────────────
export async function sembrarCuentas(db: any) {
  for (const [c, n] of CUENTAS) await db.execute(sql`INSERT INTO conta_cuentas (codigo, nombre) VALUES (${c}, ${n}) ON CONFLICT (codigo) DO NOTHING`);
}
/** Writes an entry inside the caller's transaction. The database checks again that it balances when it closes. */
export async function asentar(tx: any, req: Request, a: { fecha: string; concepto: string; origen: string; origen_id?: string | null; anula_id?: string | null; apuntes: Apunte[] }): Promise<string | null> {
  if (!a.apuntes.length) return null;
  if (!cuadra(a.apuntes)) throw new Aviso('El asiento no cuadra: la suma del debe y la del haber tienen que ser iguales.');
  const id = nuevoId('AS');
  await tx.execute(sql`INSERT INTO conta_asientos (id, fecha, concepto, origen, origen_id, anula_id, created_by) VALUES (${id}, ${a.fecha}, ${a.concepto.slice(0, 300)}, ${a.origen}, ${a.origen_id ?? null}, ${a.anula_id ?? null}, ${quien(req)})`);
  for (const p of a.apuntes) await tx.execute(sql`INSERT INTO conta_apuntes (asiento_id, cuenta, debe, haber, contacto_id, concepto) VALUES (${id}, ${p.cuenta}, ${p.debe}, ${p.haber}, ${p.contacto_id ?? null}, ${p.concepto ?? null})`);
  return id;
}
/** The opposite entry, on the same date, so the year adds up as if it had never been there and both stay in the books. */
export async function deshacerAsiento(tx: any, req: Request, id: string | null) {
  if (!id) return;
  const a = await una(tx, sql`SELECT * FROM conta_asientos WHERE id = ${id}`);
  if (!a || (await una(tx, sql`SELECT 1 AS x FROM conta_asientos WHERE anula_id = ${id}`))) return;
  const l = await filas(tx, sql`SELECT cuenta, debe, haber, contacto_id FROM conta_apuntes WHERE asiento_id = ${id} ORDER BY id`);
  await asentar(tx, req, { fecha: a.fecha, concepto: `Anula: ${a.concepto}`, origen: a.origen, origen_id: a.origen_id, anula_id: id, apuntes: l.map(x => ({ cuenta: x.cuenta, debe: x.haber, haber: x.debe, contacto_id: x.contacto_id })) });
}

// ── FILED QUARTERS ──────────────────────────────────────────────────────────
export async function trimestresPresentados(db: any): Promise<Set<string>> {
  return new Set((await filas(db, sql`SELECT ejercicio, periodo FROM conta_presentaciones WHERE modelo = '303'`)).map(x => `${x.ejercicio}-${x.periodo[0]}`));
}
/** The date that counts for VAT: the invoice's own, or the first day of the first open quarter if its quarter is already
 *  filed. The law gives four years to deduct (art. 99 LIVA), so a late invoice is not lost. */
export function fechaIva(original: string, presentados: Set<string>, inicio: string): string {
  // An invoice from before our books begin was not in the advisers' ones: it counts from our first day.
  const fecha = original < inicio ? inicio : original;
  let a = anioDe(fecha), t = trimestreDe(fecha);
  if (!presentados.has(`${a}-${t}`)) return fecha;
  while (presentados.has(`${a}-${t}`)) { t++; if (t > 4) { t = 1; a++; } }
  return rangoTrimestre(a, t)[0];
}
