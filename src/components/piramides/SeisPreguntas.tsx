// «Las seis preguntas» (2026-12-12, Eugenio): ser consciente de quién, cómo,
// cuándo, dónde, con quién y para qué eres. They open from «Entendimiento
// propio» of «La pirámide del amor» (its base until the pyramid had four steps a
// half, the same evening).
//
// Collected (Eugenio, the same day: «si pincho en una de ellas no se entiende que
// lo de abajo cambia… que esté un poco más recogidito y si pinchas se expande»):
// six tabs in one row, and only the chosen one opens, joined to its tab. Inside,
// the list shows a few items and the questions show only the question; each
// opens on demand.
import { useEffect, useState } from 'react';
import { ChevronDown, X } from 'lucide-react';
import type { ContenidoAmor } from './amor';
import { cn } from '../../utils/cn';
import { BotonLibre, BotonOscuro } from '../conciencia/botones';

const SERIF = { fontFamily: '"Cinzel", Georgia, serif' };
const VISIBLES = 5;

export function SeisPreguntas({ seis, abierta, onAbrir, colores }: {
  seis: ContenidoAmor['seis']; abierta: number | null; onAbrir(i: number | null): void; colores: string[] | null;
}) {
  const [toda, setToda] = useState(false);
  useEffect(() => { setToda(false); }, [abierta]);
  const p = abierta !== null ? seis.preguntas[abierta] : null;
  return (
    <section id="seis-preguntas" aria-labelledby="seis-titulo" className="mx-auto mt-10 max-w-5xl scroll-mt-20">
      <h2 id="seis-titulo" className="text-center text-xl text-white sm:text-2xl" style={SERIF}>{seis.titulo}</h2>
      <p className="mx-auto mt-2 max-w-2xl text-center text-sm leading-relaxed text-slate-400">{seis.intro}</p>

      {/* The six tabs: one row (it scrolls sideways on a phone) */}
      <div role="tablist" aria-label="Las seis preguntas" className={cn('-mx-2 mt-6 flex items-end gap-1.5 overflow-x-auto px-2 [scrollbar-width:none]', !p && 'pb-1')}>
        {seis.preguntas.map((q, i) => {
          const activa = abierta === i;
          const c = colores?.[i];
          return (
            <BotonLibre key={i} role="tab" aria-selected={activa} aria-controls="seis-panel" onClick={() => onAbrir(activa ? null : i)}
              className={cn('flex h-auto min-w-[8.5rem] flex-1 flex-col items-center gap-0.5 whitespace-nowrap border px-3 pt-2.5 font-normal transition',
                activa ? 'rounded-b-none rounded-t-2xl border-b-0 border-white/20 bg-slate-800 pb-4 text-white'
                  : cn('rounded-2xl border-white/10 bg-white/[0.04] pb-2.5 text-slate-300 hover:bg-white/[0.08]', p && 'mb-1.5 opacity-80'))}
              style={c ? { boxShadow: `inset 0 3px 0 ${c}` } : undefined}>
              <span className="text-lg font-semibold leading-none text-white">{q.numero}</span>
              <span className="text-[13px] font-semibold uppercase tracking-wide">{q.titulo}</span>
              {!p && <ChevronDown className="h-3.5 w-3.5 text-slate-500" aria-hidden />}
            </BotonLibre>
          );
        })}
      </div>

      {/* The open one, joined to its tab */}
      {p && (
        <div id="seis-panel" role="tabpanel" className="relative rounded-b-3xl rounded-tr-3xl border border-t-0 border-white/20 bg-slate-800 p-5 sm:p-7">
          <BotonOscuro onClick={() => onAbrir(null)} aria-label="Cerrar" className="absolute right-3 top-3"><X className="h-4 w-4" /></BotonOscuro>
          <p className="pr-10 text-xs text-slate-400">{p.numero} · Ser consciente de</p>
          <h3 className="pr-10 text-2xl uppercase tracking-wide text-white" style={SERIF}>{p.titulo}</h3>
          <p className="mt-1 italic text-amber-100">{p.lema}</p>
          <p className="mt-3 max-w-3xl text-[15px] leading-relaxed text-slate-300">{p.texto}</p>

          <div className="mt-5 grid gap-6 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
            {p.lista.length > 0 && (
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-widest text-slate-400">{p.listaTitulo}</h4>
                <ol className="mt-3 border-l border-white/15">
                  {(toda ? p.lista : p.lista.slice(0, VISIBLES)).map((it, k) => (
                    <li key={k} className="relative pb-2.5 pl-4">
                      <span aria-hidden className="absolute -left-[4.5px] top-1.5 h-2 w-2 rounded-full bg-amber-200/80" />
                      <span className="block text-[13px] font-semibold uppercase tracking-wide text-white">{it.nombre}</span>
                      <span className="block text-[13px] leading-snug text-slate-400">{it.texto}</span>
                    </li>
                  ))}
                </ol>
                {p.lista.length > VISIBLES && (
                  <BotonOscuro onClick={() => setToda(!toda)} className="mt-1 text-xs text-amber-100">
                    {toda ? 'Ver menos' : `Ver los ${p.lista.length}`} <ChevronDown className={cn('h-3.5 w-3.5 transition-transform', toda && 'rotate-180')} />
                  </BotonOscuro>
                )}
              </div>
            )}
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-widest text-slate-400">Preguntas y respuestas</h4>
              <div className="mt-3 space-y-2">
                {p.preguntas.map((q, k) => (
                  <details key={`${abierta}-${k}`} className="group rounded-2xl bg-white/[0.05] open:bg-white/[0.08]">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 font-semibold text-white [&::-webkit-details-marker]:hidden">
                      {q.pregunta}
                      <ChevronDown className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-open:rotate-180" aria-hidden />
                    </summary>
                    <p className="px-4 pb-4 text-[14.5px] leading-relaxed text-slate-300">{q.respuesta}</p>
                  </details>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
