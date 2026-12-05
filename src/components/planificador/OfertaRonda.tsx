import { Link } from 'react-router-dom';
import { Gift, HandCoins, ShieldCheck, Users } from 'lucide-react';
import { cn } from '../../utils/cn';
import { euros, nombreMes, pct, sumarMeses, type Ronda } from './modelo';

// What a round offers, said the same way on the dossier and on the loan page: amounts, the interest options, the
// term, the rewards (redeeming capital with the project's services) and membership. Every figure comes from the round
// as saved, which is also what writes the contract (`configPrestamoDeRonda` → prestamo/contrato.ts).

export const interesesOfrecidos = (l: number[]) => l.map(i => (i === 0 ? '0 % (solidario)' : `${pct(i, 2)} anual`)).join(' o ');

/** «Hacer un préstamo»: the call to action of the dossier. Without a link (the tab's preview) it is drawn, not usable. */
export function BotonPrestar({ href, grande, className }: { href: string | null; grande?: boolean; className?: string }) {
  const clase = cn('inline-flex items-center justify-center gap-2 rounded-xl bg-amber-300 font-extrabold text-slate-900 shadow-sm transition-colors hover:bg-amber-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900',
    grande ? 'h-12 px-6 text-base' : 'h-10 px-4 text-sm', className);
  if (!href) return <span className={cn(clase, 'cursor-default opacity-80')} title="En el dossier publicado lleva al formulario">{<HandCoins className="h-5 w-5" aria-hidden />}Hacer un préstamo</span>;
  return <Link to={href} className={clase}><HandCoins className="h-5 w-5" aria-hidden />Hacer un préstamo</Link>;
}

export function ResumenRonda({ x, entidad }: { x: Ronda; entidad: string }) {
  const recompensas = x.recompensas.filter(r => r.nombre.trim() && r.valor > 0);
  const garantias = x.garantias.filter(Boolean);
  const ejemplo = recompensas[0];
  return (
    <div className="grid grid-cols-1 gap-5">
      <dl className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
        <div><dt className="text-slate-500">Se buscan</dt><dd className="text-lg font-bold tabular-nums text-slate-900">{euros(x.importe)}</dd></div>
        <div><dt className="text-slate-500">Desde</dt><dd className="text-lg font-bold tabular-nums text-slate-900">{euros(x.importeMin)}</dd></div>
        <div><dt className="text-slate-500">Interés, a elegir</dt><dd className="text-lg font-bold tabular-nums text-slate-900">{x.intereses.map(i => pct(i, 2)).join(' o ')}</dd></div>
        <div><dt className="text-slate-500">Se devuelve en</dt><dd className="text-lg font-bold capitalize text-slate-900">{nombreMes(sumarMeses(x.inicio, x.plazoMeses), true)}</dd></div>
      </dl>
      <p className="text-[15px] leading-relaxed text-slate-700">
        Prestas desde {euros(x.importeMin)}{x.importeMax > x.importeMin ? ` hasta ${euros(x.importeMax)}` : ''} a {entidad || 'la entidad'} durante {x.plazoMeses} meses y eliges el interés: {interesesOfrecidos(x.intereses)}. Por defecto, el capital (y los intereses simples, si los eliges) se devuelve en dinero, en un solo pago al vencer.
        {x.destino && <> <strong className="text-slate-900">Para qué:</strong> {x.destino}</>}
      </p>
      {(x.socios.activo || recompensas.length > 0) && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {x.socios.activo && (
            <div className="rounded-2xl bg-violet-50 p-4 ring-1 ring-violet-200">
              <p className="flex items-center gap-2 font-bold text-violet-950"><Users className="h-5 w-5 text-violet-700" aria-hidden />Pasas a ser socio o socia</p>
              <p className="mt-1 text-sm leading-relaxed text-violet-950">Mientras dure tu préstamo eres socio de {entidad || 'la entidad'} sin pagar la cuota anual{x.socios.cuota > 0 ? ` (${euros(x.socios.cuota)})` : ''}, con un <strong>{pct(x.socios.descuento, 2)} de descuento</strong> en los servicios del proyecto.</p>
            </div>
          )}
          {recompensas.length > 0 && (
            <div className="rounded-2xl bg-emerald-50 p-4 ring-1 ring-emerald-200">
              <p className="flex items-center gap-2 font-bold text-emerald-950"><Gift className="h-5 w-5 text-emerald-700" aria-hidden />Puedes canjearlo por servicios</p>
              <p className="mt-1 text-sm leading-relaxed text-emerald-950">Si quieres, en lugar de recibir el dinero puedes usar los servicios del proyecto: cada uso se resta de tu préstamo a este valor.</p>
              <ul className="mt-2 grid list-none gap-1 p-0 text-sm text-emerald-950">
                {recompensas.map((r, i) => (
                  <li key={i} className="flex justify-between gap-3 border-b border-emerald-200/70 py-1 last:border-0">
                    <span>{r.nombre}{r.descripcion ? <span className="text-emerald-800"> · {r.descripcion}</span> : null}</span>
                    <span className="whitespace-nowrap font-bold tabular-nums">{euros(r.valor)} <span className="font-normal">{r.unidad}</span></span>
                  </li>
                ))}
              </ul>
              {ejemplo && <p className="mt-2 text-xs text-emerald-900">Con {euros(x.importeMin)}, por ejemplo, {Math.floor(x.importeMin / ejemplo.valor)} × «{ejemplo.nombre.toLowerCase()}». Es tu elección: si no canjeas, se te devuelve en dinero.</p>}
            </div>
          )}
        </div>
      )}
      {garantias.length > 0 && (
        <div>
          <p className="flex items-center gap-2 font-semibold text-slate-800"><ShieldCheck className="h-5 w-5 text-slate-600" aria-hidden />Garantías</p>
          <ul className="mt-1 list-disc pl-6 text-[15px] text-slate-700">{garantias.map((g, i) => <li key={i}>{g}</li>)}</ul>
        </div>
      )}
    </div>
  );
}
