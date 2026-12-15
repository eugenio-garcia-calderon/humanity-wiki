// The little path María walks: seven stations, one per phase, with her marker on the first unfinished one.
import { cn } from '../../utils/cn';
import { FASES } from './juego';

export type AvanceFase = { n: number; hechas: number; total: number };

const X = (i: number) => 78 + i * 102;
const Y = (i: number) => (i % 2 === 0 ? 62 : 168);
const TRAZO = FASES.map((_, i) => (i === 0
  ? `M ${X(0)} ${Y(0)}`
  : `C ${X(i - 1) + 56} ${Y(i - 1)} ${X(i) - 56} ${Y(i)} ${X(i)} ${Y(i)}`)).join(' ');

export function Camino({ avance, actual, elegida, onElegir }: {
  avance: AvanceFase[]; actual: number; elegida: number; onElegir: (n: number) => void;
}) {
  // How far along the path María is: the finished phases, plus the share done of the current one.
  const a = avance.find(f => f.n === actual);
  const recorrido = actual > FASES.length ? 100
    : Math.min(100, ((actual - 1) + (a && a.total ? a.hechas / a.total : 0)) / (FASES.length - 1) * 100);
  const iMaria = Math.min(actual, FASES.length) - 1;

  return (
    <div className="overflow-x-auto pb-1">
      <svg viewBox="0 0 770 232" className="mx-auto block w-full min-w-[640px] max-w-4xl" role="group" aria-label="El camino de la gincana">
        <path d={TRAZO} fill="none" className="stroke-amber-200" strokeWidth={14} strokeLinecap="round" />
        <path d={TRAZO} fill="none" className="stroke-amber-50" strokeWidth={4} strokeDasharray="2 10" strokeLinecap="round" />
        <path d={TRAZO} fill="none" pathLength={100} className="stroke-emerald-500 transition-all duration-700" strokeWidth={8}
          strokeLinecap="round" strokeDasharray="100 100" strokeDashoffset={100 - recorrido} />
        {FASES.map((f, i) => {
          const av = avance.find(v => v.n === f.n) || { hechas: 0, total: 0 };
          const hecha = av.total > 0 && av.hechas === av.total;
          const esActual = f.n === actual;
          const bloqueada = !hecha && f.n > actual;
          return (
            <g key={f.n} role="button" tabIndex={0} aria-label={`Fase ${f.n}: ${f.nombre}`}
              onClick={() => onElegir(f.n)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onElegir(f.n); } }}
              className="cursor-pointer outline-none [&:focus-visible_circle.borde]:stroke-sky-500">
              {esActual && <circle cx={X(i)} cy={Y(i)} r={36} className="fill-emerald-200/60 animate-ping origin-center [transform-box:fill-box]" />}
              <circle cx={X(i)} cy={Y(i)} r={28}
                className={cn('borde transition-colors', hecha ? 'fill-amber-300 stroke-amber-500' : esActual ? 'fill-white stroke-emerald-500' : 'fill-slate-100 stroke-slate-300',
                  elegida === f.n && 'stroke-sky-500')}
                strokeWidth={elegida === f.n ? 5 : 3} />
              <text x={X(i)} y={Y(i) + 8} textAnchor="middle" fontSize={24} className={cn(bloqueada && 'opacity-40')}>{hecha ? '⭐' : f.emoji}</text>
              <text x={X(i)} y={Y(i) + (i % 2 === 0 ? -40 : 48)} textAnchor="middle" fontSize={10.5}
                className={cn('font-black uppercase tracking-wider', hecha ? 'fill-amber-700' : esActual ? 'fill-emerald-700' : 'fill-slate-400')}>
                Fase {f.n}
              </text>
              <text x={X(i)} y={Y(i) + (i % 2 === 0 ? -28 : 61)} textAnchor="middle" fontSize={11}
                className={cn('font-bold', bloqueada ? 'fill-slate-400' : 'fill-slate-800')}>
                {f.nombre}
              </text>
              {av.total > 0 && (
                <text x={X(i) + 33} y={Y(i) + 4} textAnchor="start" fontSize={10} className="fill-slate-500 font-bold">{av.hechas}/{av.total}</text>
              )}
            </g>
          );
        })}
        {iMaria >= 0 && actual <= FASES.length && (
          <g className="pointer-events-none" transform={`translate(${X(iMaria) - 44} ${Y(iMaria)})`}>
            <g>
              {/* A small bob drawn by SVG itself: Tailwind's animate-bounce moves an SVG group by a quarter of
                  the whole drawing and throws the marker out of the frame. */}
              <animateTransform attributeName="transform" type="translate" values="0 0; 0 -5; 0 0" dur="1.1s" repeatCount="indefinite" />
              <circle cx={0} cy={0} r={15} className="fill-fuchsia-500 stroke-white" strokeWidth={3} />
              <text x={0} y={5} textAnchor="middle" fontSize={14} className="fill-white font-black">M</text>
            </g>
          </g>
        )}
        {actual > FASES.length && (
          <text x={X(FASES.length - 1)} y={Y(FASES.length - 1) - 58} textAnchor="middle" fontSize={26}>👑</text>
        )}
      </svg>
    </div>
  );
}
