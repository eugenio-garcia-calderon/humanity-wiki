// Money for humanity.wiki/contabilidad (2026-12-15). Every amount is an INTEGER NUMBER OF CENTS: 0.1 + 0.2 is not 0.3
// in a floating-point number, and an entry that does not balance by one cent does not get saved.
export const r2 = (n: number) => Math.sign(n) * Math.round(Math.abs(n) + 1e-9);
/** «1.234,56», «1234.56», «-12», 12.5 → cents. Returns null for anything that is not an amount: never a silent 0. */
export function aCentimos(v: unknown): number | null {
  if (typeof v === 'number') return Number.isFinite(v) ? r2(v * 100) : null;
  let t = String(v ?? '').replace(/[€\s ]/g, '').replace(/[−–]/g, '-');
  if (!t) return null;
  const coma = t.lastIndexOf(','), punto = t.lastIndexOf('.');
  if (coma >= 0 && punto >= 0) t = coma > punto ? t.replace(/\./g, '').replace(',', '.') : t.replace(/,/g, '');
  else if (coma >= 0) t = t.replace(',', '.');
  // «1.234» alone is a Spanish thousand, «1.23» is a decimal.
  else if (/^-?\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
  if (!/^[+-]?\d+(\.\d+)?$/.test(t)) return null;
  return r2(Number(t) * 100);
}
export const porcentaje = (centimos: number, pct: number) => r2((centimos * pct) / 100);
const FORMATO = new Intl.NumberFormat('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: 'always' } as any);
export const numero = (centimos: number) => FORMATO.format((centimos || 0) / 100);
export const euros = (centimos: number) => `${numero(centimos)} €`;
/** «1234.56»: for CSV, XML and the database. */
export const decimal = (centimos: number) => (centimos / 100).toFixed(2);
