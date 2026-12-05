import { cn } from '../../utils/cn';
import { euros, pct, type FilaAno, type Resultado } from './modelo';

// The yearly tables: income statement and cash flow, and each asset's result. Shared by the Resumen tab, the investor
// dossier and its PDF. A sticky first column, numbers right-aligned in tabular figures, negatives in red with a sign.

// ON A PHONE (2026-12-05, Eugenio: «la cuenta de resultados en versión móvil no se ve muy bien los números al ocupar
// demasiado el concepto de la partida»): the concept column was one unbroken line, so «Resultado de explotación
// (EBITDA)» took half the screen and left room for barely one year. Below `sm` the column is narrow (8.5rem), the text
// may wrap and uses `corta`, a shorter name for the same line; the full name stays in the tooltip, on wider screens
// and in the PDF.
type FilaTabla = { etiqueta: string; corta?: string; valor: (a: FilaAno) => number; fuerte?: boolean; signo?: -1 | 1; ayuda?: string };

const RESULTADOS: FilaTabla[] = [
  { etiqueta: 'Ingresos', valor: a => a.ingresos, fuerte: true },
  { etiqueta: 'Gastos de los activos', corta: 'Gastos activos', valor: a => a.gastosActivos, signo: -1 },
  { etiqueta: 'Gastos fijos del proyecto', corta: 'Gastos fijos', valor: a => a.gastosFijos, signo: -1 },
  { etiqueta: 'Resultado de explotación (EBITDA)', corta: 'EBITDA', valor: a => a.ebitda, fuerte: true },
  { etiqueta: 'Amortizaciones', valor: a => a.amortizacion, signo: -1, ayuda: 'El desgaste de lo invertido, repartido en su vida útil.' },
  { etiqueta: 'Intereses', valor: a => a.intereses, signo: -1 },
  { etiqueta: 'Beneficio antes de impuestos', corta: 'Antes de impuestos', valor: a => a.bai },
  { etiqueta: 'Impuesto sobre beneficios', corta: 'Impuesto', valor: a => a.impuesto, signo: -1 },
  { etiqueta: 'Beneficio neto', valor: a => a.beneficioNeto, fuerte: true },
];
const CAJA: FilaTabla[] = [
  { etiqueta: 'Resultado de explotación (EBITDA)', corta: 'EBITDA', valor: a => a.ebitda },
  { etiqueta: 'Impuesto pagado', valor: a => a.impuesto, signo: -1 },
  { etiqueta: 'Inversión', valor: a => a.inversion, signo: -1 },
  { etiqueta: 'Flujo del proyecto', valor: a => a.flujoProyecto, fuerte: true, ayuda: 'Antes de la financiación: con él se calculan la TIR y el VAN.' },
  { etiqueta: 'Financiación recibida', corta: 'Financiación', valor: a => a.entradaFinanciacion },
  { etiqueta: 'Devolución de capital', corta: 'Devolución', valor: a => a.devolucionCapital, signo: -1 },
  { etiqueta: 'Intereses pagados', corta: 'Intereses', valor: a => a.interesesPagados, signo: -1 },
  { etiqueta: 'Flujo de caja neto', valor: a => a.flujoNeto, fuerte: true },
  { etiqueta: 'Caja al final del año', corta: 'Caja final', valor: a => a.cajaFinal, fuerte: true },
  { etiqueta: 'Deuda viva al final del año', corta: 'Deuda viva', valor: a => a.deudaViva },
];

function Celda({ v, fuerte }: { v: number; fuerte?: boolean }) {
  const r = Math.round(v);
  return <td className={cn('whitespace-nowrap px-2 py-2 text-right tabular-nums sm:px-3', fuerte && 'font-bold', r < 0 ? 'text-rose-700' : 'text-slate-800')}>{r === 0 ? '—' : euros(r)}</td>;
}

/** The sticky concept column: 8.5rem and wrapping on a phone, one line from `sm` up; the inset hairline on its right
 *  edge travels with it, so the figures scrolling underneath never look like part of the label. */
const CONCEPTO = 'sticky left-0 z-10 w-[8.5rem] min-w-[8.5rem] max-w-[8.5rem] px-2 py-2 text-left leading-tight shadow-[inset_-1px_0_0_var(--color-slate-200)] sm:w-auto sm:min-w-0 sm:max-w-none sm:whitespace-nowrap sm:px-3 sm:leading-normal';

function TablaAnual({ titulo, filas, anos }: { titulo: string; filas: FilaTabla[]; anos: FilaAno[] }) {
  return (
    <div className="relative overflow-x-auto rounded-xl border border-slate-200">
      <table className="w-full border-collapse text-[13px] sm:text-sm">
        <caption className="sr-only">{titulo}</caption>
        <thead>
          <tr className="bg-slate-50 text-left">
            <th scope="col" className={cn(CONCEPTO, 'bg-slate-50 font-semibold text-slate-600')}>{titulo}</th>
            {anos.map(a => <th key={a.ano} scope="col" className="whitespace-nowrap px-2 py-2 text-right font-semibold text-slate-600 sm:px-3">Año {a.ano}</th>)}
            <th scope="col" className="whitespace-nowrap px-2 py-2 text-right font-semibold text-slate-600 sm:px-3">Total</th>
          </tr>
        </thead>
        <tbody>
          {filas.map(f => {
            const conSigno = (a: FilaAno) => (f.signo ?? 1) * f.valor(a);
            const total = filas === CAJA && /Caja al final|Deuda viva/.test(f.etiqueta) ? null : anos.reduce((t, a) => t + conSigno(a), 0);
            return (
              <tr key={f.etiqueta} className={cn('border-t border-slate-100', f.fuerte && 'bg-slate-50/60')}>
                <th scope="row" title={f.ayuda || (f.corta ? f.etiqueta : undefined)} className={cn(CONCEPTO, 'font-normal text-slate-700', f.fuerte ? 'bg-slate-50 font-semibold text-slate-900' : 'bg-white')}>
                  {f.corta ? <><span className="sm:hidden">{f.corta}</span><span className="hidden sm:inline">{f.etiqueta}</span></> : f.etiqueta}
                </th>
                {anos.map(a => <Celda key={a.ano} v={conSigno(a)} fuerte={f.fuerte} />)}
                {total === null ? <td className="px-2 py-2 text-right text-slate-400 sm:px-3">—</td> : <Celda v={total} fuerte={f.fuerte} />}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export const TablaResultados = ({ anos }: { anos: FilaAno[] }) => <TablaAnual titulo="Cuenta de resultados" filas={RESULTADOS} anos={anos} />;
export const TablaCaja = ({ anos }: { anos: FilaAno[] }) => <TablaAnual titulo="Flujo de caja" filas={CAJA} anos={anos} />;

export function TablaActivos({ r }: { r: Resultado }) {
  if (!r.activos.length) return null;
  return (
    <div className="relative overflow-x-auto rounded-xl border border-slate-200">
      <table className="w-full border-collapse text-sm">
        <caption className="sr-only">Resultado de cada activo</caption>
        <thead>
          <tr className="bg-slate-50 text-left">
            <th scope="col" className="px-3 py-2 font-semibold text-slate-600">Activo</th>
            <th scope="col" className="px-3 py-2 text-right font-semibold text-slate-600">Inversión</th>
            <th scope="col" className="px-3 py-2 text-right font-semibold text-slate-600">Ingresos ({r.anos.length} años)</th>
            <th scope="col" className="px-3 py-2 text-right font-semibold text-slate-600">Resultado ({r.anos.length} años)</th>
            <th scope="col" className="px-3 py-2 text-right font-semibold text-slate-600">Rentabilidad anual media</th>
            <th scope="col" className="px-3 py-2 text-right font-semibold text-slate-600">Recupera la inversión</th>
          </tr>
        </thead>
        <tbody>
          {r.activos.map(a => (
            <tr key={a.id} className="border-t border-slate-100">
              <th scope="row" className="px-3 py-2 text-left font-semibold text-slate-900">{a.nombre}</th>
              <Celda v={a.inversion} />
              <Celda v={a.ingresosTotales} />
              <Celda v={a.resultadoTotal} fuerte />
              <td className="px-3 py-2 text-right tabular-nums text-slate-800">{pct(a.rentabilidad)}</td>
              <td className="px-3 py-2 text-right text-slate-800">{a.recuperacion ? `Año ${a.recuperacion}` : a.inversion ? 'No, en el plazo del plan' : '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
