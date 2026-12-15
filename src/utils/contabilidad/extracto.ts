// Reading a bank statement. CaixaBank's Excel («Movimientos_cuenta_….xls»: Fecha, Fecha valor, Movimiento, Más datos,
// Importe, Saldo), any other bank's Excel or CSV with a header row, and the Spanish standard «Norma 43» text file.
import { aCentimos } from './dinero';
import { diasEntre, leerFecha } from './fechas';

export type Movimiento = { fecha: string; fecha_valor: string | null; concepto: string; importe: number; saldo: number | null };
export type Lectura = { movimientos: Movimiento[]; iban4: string | null; saltadas: number; cuadra: boolean | null };
const llano = (t: unknown) => String(t ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

export function leerFilas(filas: unknown[][]): Lectura {
  const cab = filas.findIndex(f => { const t = (f || []).map(llano); return t.some(x => /^(f\.?|fecha)/.test(x)) && t.some(x => /importe|cantidad|amount/.test(x)); });
  if (cab < 0) throw new Error('No encuentro la fila de títulos (Fecha, Movimiento, Importe, Saldo). ¿Es el extracto que se descarga del banco?');
  const t = filas[cab].map(llano), col = (re: RegExp, no?: RegExp) => t.findIndex(x => re.test(x) && !(no && no.test(x)));
  const iF = col(/fecha|^f\.?/, /valor/), iV = col(/valor/, /importe/), iI = col(/importe|cantidad|amount/), iS = col(/saldo|balance/);
  const textos = t.map((x, i) => (/movimiento|concepto|mas datos|descripcion|observac|beneficiario|ordenante|detalle/.test(x) ? i : -1)).filter(i => i >= 0);
  const movimientos: Movimiento[] = []; let saltadas = 0;
  for (const f of filas.slice(cab + 1)) {
    if (!f || f.every(x => x === null || x === undefined || x === '')) continue;
    const fecha = leerFecha(f[iF]), importe = aCentimos(f[iI]);
    if (!fecha || importe === null) { saltadas++; continue; }
    movimientos.push({ fecha, fecha_valor: iV >= 0 ? leerFecha(f[iV]) : null, concepto: textos.map(i => String(f[i] ?? '').replace(/\s+/g, ' ').trim()).filter(Boolean).filter((x, i, a) => a.indexOf(x) === i).join(' · ') || 'Sin concepto', importe, saldo: iS >= 0 ? aCentimos(f[iS]) : null });
  }
  const cabecera = filas.slice(0, cab).flat().map(x => String(x ?? '')).join(' '), iban = /ES\d{2}(?:\s?\d{4}){5}/.exec(cabecera);
  return { movimientos, iban4: iban ? iban[0].replace(/\s/g, '').slice(-4) : null, saltadas, cuadra: saldosCuadran(movimientos) };
}
/** Each balance must be the previous one plus the movement. Banks list newest or oldest first: both are tried. */
export function saldosCuadran(m: Movimiento[]): boolean | null {
  if (m.length < 2 || m.some(x => x.saldo === null)) return null;
  const sube = (l: Movimiento[]) => l.every((x, i) => !i || l[i - 1].saldo! + x.importe === x.saldo);
  return sube(m) || sube([...m].reverse());
}
export function leerCsv(texto: string): unknown[][] {
  const sep = [';', '\t', ','].map(s => [s, (texto.split('\n').slice(0, 10).join('\n').match(new RegExp(s === '\t' ? '\t' : `\\${s}`, 'g')) || []).length] as const).sort((a, b) => b[1] - a[1])[0][0];
  const filas: string[][] = []; let fila: string[] = [], campo = '', comillas = false;
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i];
    if (comillas) { if (c === '"') { if (texto[i + 1] === '"') { campo += '"'; i++; } else comillas = false; } else campo += c; }
    else if (c === '"') comillas = true;
    else if (c === sep) { fila.push(campo); campo = ''; }
    else if (c === '\n') { fila.push(campo.replace(/\r$/, '')); filas.push(fila); fila = []; campo = ''; }
    else campo += c;
  }
  if (campo || fila.length) { fila.push(campo); filas.push(fila); }
  return filas;
}
export const esN43 = (t: string) => /^11\d{18}/.test(t.trimStart());
/** Norma 43 (AEB): 11 header, 22 movement, 23 its text, 33 end of account. Amounts come with two implied decimals. */
export function leerN43(texto: string): Lectura {
  const movimientos: Movimiento[] = []; let saldo: number | null = null, iban4: string | null = null, saltadas = 0, final: number | null = null;
  const fecha = (t: string) => leerFecha(`20${t.slice(0, 2)}-${t.slice(2, 4)}-${t.slice(4, 6)}`);
  for (const l of texto.split(/\r?\n/)) {
    const r = l.slice(0, 2);
    if (r === '11') { iban4 = l.slice(16, 20) || null; saldo = Number(l.slice(33, 47)) * (l[32] === '1' ? -1 : 1); }
    else if (r === '22') {
      const f = fecha(l.slice(10, 16)), importe = Number(l.slice(28, 42)) * (l[27] === '1' ? -1 : 1);
      if (!f || !Number.isFinite(importe)) { saltadas++; continue; }
      if (saldo !== null) saldo += importe;
      movimientos.push({ fecha: f, fecha_valor: fecha(l.slice(16, 22)), concepto: l.slice(52, 80).trim(), importe, saldo });
    } else if (r === '23' && movimientos.length) { const m = movimientos[movimientos.length - 1]; m.concepto = `${m.concepto} ${l.slice(4, 80).replace(/\s+/g, ' ').trim()}`.trim(); }
    else if (r === '33') final = Number(l.slice(59, 73)) * (l[58] === '1' ? -1 : 1);
  }
  return { movimientos: movimientos.map(m => ({ ...m, concepto: m.concepto || 'Sin concepto' })), iban4, saltadas, cuadra: final === null ? null : final === saldo };
}

// ── MATCHING ────────────────────────────────────────────────────────────────
export type Candidata = { id: string; tipo: 'emitida' | 'recibida'; pendiente: number; fecha: string; nombre: string; numero: string };
export type Propuesta = { id: string; puntos: number; motivo: string };
const VACIAS = new Set(['sociedad', 'limitada', 'anonima', 'transferencia', 'recibo', 'compra', 'tarjeta', 'pago', 'asociacion', 'online', 'gmbh', 'ltd', 'inc', 'limited']);
const palabras = (t: string) => llano(t).split(/[^a-z0-9]+/).filter(x => x.length >= 4 && !VACIAS.has(x));
/** Same amount is required. Name and date only decide how sure it is; under 60 points a person has to say so. */
export function proponer(m: { importe: number; fecha: string; concepto: string }, facturas: Candidata[]): Propuesta[] {
  return facturas.filter(f => (f.tipo === 'emitida' ? f.pendiente : -f.pendiente) === m.importe).map(f => {
    const c = new Set(palabras(m.concepto)), nombre = palabras(f.nombre).some(p => c.has(p)), num = f.numero && llano(m.concepto).replace(/\W/g, '').includes(llano(f.numero).replace(/\W/g, '')) && f.numero.length >= 4;
    const dias = diasEntre(f.fecha, m.fecha);
    const puntos = 40 + (nombre ? 35 : 0) + (num ? 25 : 0) + (dias >= -5 && dias <= 45 ? 20 : dias > 45 && dias <= 120 ? 8 : 0);
    return { id: f.id, puntos: Math.min(100, puntos), motivo: ['mismo importe', nombre && 'mismo nombre', num && 'mismo número', dias >= -5 && dias <= 45 && 'fecha cercana'].filter(Boolean).join(', ') };
  }).sort((a, b) => b.puntos - a.puntos);
}
/** Reads the bank's own wording, for movements with no invoice. */
export function categoriaProbable(concepto: string, importe: number): string | null {
  const t = llano(concepto);
  if (/tgss|seguridad social|seg\.? social|cotizacion/.test(t) && importe < 0) return 'seguridad_social';
  if (/comision|mantenimiento|cuota tarjeta|precio trf|gasto(s)? (corr|de)/.test(t) && importe < 0) return 'comision';
  if (/nomina/.test(t) && importe < 0) return 'nomina';
  if (/(mod(elo)?\.?\s?)303/.test(t)) return 'iva';
  if (/(mod(elo)?\.?\s?)(111|115|123|216)/.test(t)) return 'retenciones';
  if (/(mod(elo)?\.?\s?)202/.test(t)) return 'fraccionado';
  if (/cajero|reintegro/.test(t)) return 'caja';
  if (/donacion|donativo|donorbox/.test(t) && importe > 0) return 'donacion';
  return null;
}
