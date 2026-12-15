// Loans: the ones the association owes (its creditors) and the ones it has lent. The schedule, the withholding and the
// entry each payment leaves.
import { porcentaje, r2 } from './dinero';
import { sumarMeses } from './fechas';
import type { Apunte } from './facturas';

export type Sentido = 'recibido' | 'concedido';
/** francesa: constant instalment · vencimiento: everything at the end, simple interest · capital: equal capital plus interest. */
export type Metodo = 'francesa' | 'capital' | 'vencimiento';
export const METODOS: Array<{ id: Metodo; texto: string }> = [
  { id: 'francesa', texto: 'Cuota constante (la habitual)' }, { id: 'capital', texto: 'Mismo capital en cada cuota' }, { id: 'vencimiento', texto: 'Todo al final' },
];
export type Cuota = { n: number; fecha: string; capital: number; interes: number; pendiente: number };
/** `cada`: months between instalments (1, 3, 6, 12). `interes`: nominal yearly %. */
export function cuadro(p: { principal: number; interes: number; inicio: string; meses: number; cada: number; metodo: Metodo }): Cuota[] {
  const cada = Math.max(1, Math.round(p.cada)), n = Math.max(1, Math.round(p.meses / cada)), i = (p.interes / 100 / 12) * cada;
  if (!(p.principal > 0)) return [];
  if (p.metodo === 'vencimiento') {
    const interes = r2(p.principal * (p.interes / 100) * (p.meses / 12));
    return [{ n: 1, fecha: sumarMeses(p.inicio, p.meses), capital: p.principal, interes, pendiente: 0 }];
  }
  const fija = i === 0 ? p.principal / n : (p.principal * i) / (1 - (1 + i) ** -n);
  const filas: Cuota[] = [];
  let vivo = p.principal;
  for (let k = 1; k <= n; k++) {
    const interes = r2(vivo * i);
    const capital = k === n ? vivo : Math.min(vivo, p.metodo === 'capital' ? r2(p.principal / n) : r2(fija) - interes);
    vivo -= capital;
    filas.push({ n: k, fecha: sumarMeses(p.inicio, k * cada), capital, interes, pendiente: vivo });
  }
  return filas;
}
/** Withholding on the interest we pay: 19 % to residents (IRPF, forms 123/193) and to non-residents (IRNR, 216/296).
 *  EU residents are usually exempt of IRNR with a certificate of residence: the percentage is editable per loan. */
export const RETENCION_INTERESES = 19;
export const retencionDe = (interes: number, pct = RETENCION_INTERESES) => porcentaje(interes, pct);

/** The loan account: partners, board members and their companies go apart (related parties). */
export const cuentaPrestamo = (sentido: Sentido, vinculado: boolean) => (sentido === 'concedido' ? '252' : vinculado ? '163' : '171');
const lim = (a: Apunte[]) => a.filter(x => x.debe || x.haber);
export const asientoAlta = (sentido: Sentido, cuenta: string, principal: number, banco = '572'): Apunte[] => (sentido === 'recibido'
  ? [{ cuenta: banco, debe: principal, haber: 0 }, { cuenta, debe: 0, haber: principal }]
  : [{ cuenta, debe: principal, haber: 0 }, { cuenta: banco, debe: 0, haber: principal }]);
/** `donado`: capital the lender gives to the association instead of taking it back. */
export function asientoPago(sentido: Sentido, cuenta: string, p: { capital: number; interes: number; retencion: number; donado?: number }, banco = '572'): Apunte[] {
  const donado = p.donado || 0, neto = p.capital + p.interes - p.retencion;
  return sentido === 'recibido'
    ? lim([{ cuenta, debe: p.capital + donado, haber: 0 }, { cuenta: '662', debe: p.interes, haber: 0 }, { cuenta: '4751', debe: 0, haber: p.retencion }, { cuenta: '740', debe: 0, haber: donado }, { cuenta: banco, debe: 0, haber: neto }])
    : lim([{ cuenta: banco, debe: neto, haber: 0 }, { cuenta: '473', debe: p.retencion, haber: 0 }, { cuenta, debe: 0, haber: p.capital }, { cuenta: '762', debe: 0, haber: p.interes }]);
}
