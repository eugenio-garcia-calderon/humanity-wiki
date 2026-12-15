// What an invoice adds up to, and the entry it leaves in the books. Pure functions: the browser shows with them the
// same totals the server saves.
import { porcentaje, r2 } from './dinero';
import { esInversion } from './cuentas';

/** Where the VAT of the invoice goes.
 *  interior          Spanish VAT on the invoice (or 0 % lines).
 *  intracomunitaria  EU supplier/customer with a VAT number (Hetzner…): no VAT on the paper, we self-assess it.
 *  extranjero        supplier outside the EU (Notion…): reverse charge, boxes 12/13.
 *  exenta            exempt (art. 20 LIVA) · no_sujeta: fees, grants, taxes… outside VAT. */
export type Regimen = 'interior' | 'intracomunitaria' | 'extranjero' | 'exenta' | 'no_sujeta';
export const REGIMENES: Array<{ id: Regimen; texto: string; ayudaEmitida: string; ayudaRecibida: string }> = [
  { id: 'interior', texto: 'España, con IVA', ayudaEmitida: 'La normal.', ayudaRecibida: 'La normal: el IVA viene en la factura.' },
  { id: 'intracomunitaria', texto: 'Unión Europea, sin IVA', ayudaEmitida: 'Cliente de la UE con número de IVA intracomunitario.', ayudaRecibida: 'Proveedor de la UE (Hetzner…) que factura sin IVA: el IVA se declara y se deduce a la vez.' },
  { id: 'extranjero', texto: 'Fuera de la UE', ayudaEmitida: 'Exportación o servicio a un cliente de fuera de la UE.', ayudaRecibida: 'Proveedor de fuera de la UE (Notion, Miro…): el IVA se declara y se deduce a la vez.' },
  { id: 'exenta', texto: 'Exenta de IVA', ayudaEmitida: 'Operación exenta por el art. 20 de la Ley del IVA.', ayudaRecibida: 'Seguros, formación reglada, sanidad…' },
  { id: 'no_sujeta', texto: 'No lleva IVA (tasas, cuotas)', ayudaEmitida: 'Fuera del IVA.', ayudaRecibida: 'Tasas, suplidos, multas, particulares.' },
];
export type Linea = { concepto: string; cantidad: number; precio: number; iva: number };
export type Desglose = { tipo: number; base: number; cuota: number };
export type Totales = { desglose: Desglose[]; base: number; iva: number; retencion: number; total: number };
export const TIPOS_IVA = [21, 10, 4, 0];

/** `precio` in cents per unit; `cantidad` may have decimals. VAT is computed on the sum of each rate, not line by line. */
export function totales(lineas: Linea[], regimen: Regimen, retencionPct = 0): Totales {
  const porTipo = new Map<number, number>();
  for (const l of lineas) {
    const tipo = regimen === 'interior' ? l.iva : 0;
    porTipo.set(tipo, (porTipo.get(tipo) || 0) + r2(l.cantidad * l.precio));
  }
  const desglose = [...porTipo].sort((a, b) => b[0] - a[0]).map(([tipo, base]) => ({ tipo, base, cuota: porcentaje(base, tipo) }));
  return cerrar(desglose, retencionPct);
}
export function cerrar(desglose: Desglose[], retencionPct = 0, retencionFija?: number): Totales {
  const base = desglose.reduce((s, d) => s + d.base, 0), iva = desglose.reduce((s, d) => s + d.cuota, 0);
  const retencion = retencionFija ?? porcentaje(base, retencionPct);
  return { desglose, base, iva, retencion, total: base + iva - retencion };
}
export const autorepercute = (r: Regimen) => r === 'intracomunitaria' || r === 'extranjero';
/** The VAT we charge ourselves on a foreign purchase (21 %). */
export const ivaAutorepercutido = (base: number) => porcentaje(base, 21);

/** Spanish NIF/NIE/CIF, with its control character. A wrong NIF is the first cause of rejection at the AEAT. */
export function nifValido(v: string): boolean {
  const n = limpiarNif(v), letras = 'TRWAGMYFPDXBNJZSQVHLCKE';
  if (/^\d{8}[A-Z]$/.test(n)) return letras[Number(n.slice(0, 8)) % 23] === n[8];
  if (/^[XYZ]\d{7}[A-Z]$/.test(n)) return letras[Number('XYZ'.indexOf(n[0]) + n.slice(1, 8)) % 23] === n[8];
  if (/^[ABCDEFGHJNPQRSUVW]\d{7}[0-9A-J]$/.test(n)) {
    let s = 0;
    for (let i = 0; i < 7; i++) { const d = Number(n[i + 1]); if (i % 2) s += d; else { const x = d * 2; s += x > 9 ? x - 9 : x; } }
    const c = (10 - (s % 10)) % 10;
    return n[8] === String(c) || n[8] === 'JABCDEFGHI'[c];
  }
  return false;
}
export const limpiarNif = (v: string) => String(v || '').toUpperCase().replace(/[\s.\-]/g, '').replace(/^ES(?=[0-9A-Z]{9}$)/, '');

// ── ENTRIES ─────────────────────────────────────────────────────────────────
export type Apunte = { cuenta: string; debe: number; haber: number; contacto_id?: string | null; concepto?: string };
export const cuadra = (a: Apunte[]) => a.reduce((s, x) => s + x.debe - x.haber, 0) === 0;
/** A negative amount goes to the other side: that is how a corrective invoice undoes the original. */
const d = (cuenta: string, n: number, contacto_id?: string | null): Apunte => (n >= 0 ? { cuenta, debe: n, haber: 0, contacto_id } : { cuenta, debe: 0, haber: -n, contacto_id });
const h = (cuenta: string, n: number, contacto_id?: string | null): Apunte => d(cuenta, -n, contacto_id);
const limpio = (a: Apunte[]) => a.filter(x => x.debe || x.haber);

export const asientoEmitida = (f: { base: number; iva: number; retencion: number; total: number; cuenta: string; contacto_id?: string | null }) => limpio([
  d('430', f.total, f.contacto_id), d('473', f.retencion), h(f.cuenta, f.base), h('477', f.iva),
]);

/** `deducible`: the share (0–100) of the VAT that can be deducted. The rest is more cost. */
export function asientoRecibida(f: { base: number; iva: number; retencion: number; total: number; cuenta: string; regimen: Regimen; deducible: number; contacto_id?: string | null }) {
  const propio = autorepercute(f.regimen) ? ivaAutorepercutido(f.base) : 0;
  const soportado = f.iva + propio, deducible = porcentaje(soportado, f.deducible);
  const proveedor = f.cuenta.startsWith('60') ? '400' : '410';
  return limpio([
    d(f.cuenta, f.base + soportado - deducible), d('472', deducible), h('477', propio), h('4751', f.retencion), h(proveedor, f.total, f.contacto_id),
  ]);
}
export const cuentaDePago = (tipo: 'emitida' | 'recibida', cuenta: string) => (tipo === 'emitida' ? '430' : cuenta.startsWith('60') ? '400' : '410');
/** Money in or out of the bank against a customer or supplier. `importe` signed as the bank shows it. */
export const asientoBanco = (importe: number, contra: string, banco = '572', contacto_id?: string | null) => limpio([d(banco, importe), h(contra, importe, contacto_id)]);
export const asientoNomina = (n: { bruto: number; irpf: number; ss_trabajador: number; ss_empresa: number }) => limpio([
  d('640', n.bruto), d('642', n.ss_empresa), h('4751', n.irpf), h('476', n.ss_trabajador + n.ss_empresa), h('465', n.bruto - n.irpf - n.ss_trabajador),
]);
export { esInversion };
