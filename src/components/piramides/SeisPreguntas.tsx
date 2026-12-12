// «Las seis preguntas del cuestionamiento propio» (2026-12-12, Eugenio): ser
// consciente de quién, cómo, cuándo, dónde, con quién y para qué eres. They open
// from the base of «La pirámide del amor». Each one: Eugenio's line, a short
// text, a list (the levels of what you are, the laws, the timeline, your address
// in the cosmos, your circles, the purposes) and questions with answers.
import { ChevronDown } from 'lucide-react';
import type { ContenidoAmor } from './amor';
import { cn } from '../../utils/cn';
import { BotonLibre } from '../conciencia/botones';

const SERIF = { fontFamily: '"Cinzel", Georgia, serif' };

export function SeisPreguntas({ seis, abierta, onAbrir, colores }: {
  seis: ContenidoAmor['seis']; abierta: number | null; onAbrir(i: number | null): void; colores: string[] | null;
}) {
  return (
    <section id="seis-preguntas" aria-labelledby="seis-titulo" className="mx-auto mt-14 max-w-5xl scroll-mt-20">
      <h2 id="seis-titulo" className="text-center text-2xl text-white sm:text-3xl" style={SERIF}>{seis.titulo}</h2>
      <p className="mx-auto mt-3 max-w-3xl text-center text-[15px] leading-relaxed text-slate-300">{seis.intro}</p>

      <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {seis.preguntas.map((p, i) => {
          const activa = abierta === i;
          const c = colores?.[i];
          return (
            <BotonLibre key={i} onClick={() => onAbrir(activa ? null : i)} aria-expanded={activa} aria-controls="seis-detalle"
              className={cn('block h-auto w-full whitespace-normal rounded-2xl border p-4 text-center font-normal transition', activa ? 'border-amber-200/60 bg-white/10' : 'border-white/10 bg-white/[0.04] hover:bg-white/[0.07]')}
              style={c ? { boxShadow: `inset 0 3px 0 ${c}` } : undefined}>
              <span className="block text-3xl font-semibold text-white">{p.numero}</span>
              <span className="mt-1 block text-xs text-slate-400">Ser consciente de</span>
              <span className="block text-lg font-semibold uppercase tracking-wide text-white">{p.titulo}</span>
              <span className="mt-2 block text-sm leading-snug text-slate-300">{p.lema}</span>
              <ChevronDown className={cn('mx-auto mt-2 h-4 w-4 text-slate-400 transition-transform', activa && 'rotate-180')} aria-hidden />
            </BotonLibre>
          );
        })}
      </div>

      {abierta !== null && seis.preguntas[abierta] && (() => {
        const p = seis.preguntas[abierta];
        return (
          <article id="seis-detalle" className="mt-6 rounded-3xl border border-white/10 bg-slate-900/70 p-5 sm:p-8">
            <p className="text-sm text-slate-400">{p.numero} · Ser consciente de</p>
            <h3 className="text-2xl uppercase tracking-wide text-white sm:text-3xl" style={SERIF}>{p.titulo}</h3>
            <p className="mt-1 italic text-amber-100">{p.lema}</p>
            <p className="mt-4 max-w-3xl text-[15px] leading-relaxed text-slate-200">{p.texto}</p>

            <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
              {p.lista.length > 0 && (
                <div>
                  <h4 className="text-xs font-semibold uppercase tracking-widest text-slate-400">{p.listaTitulo}</h4>
                  <ol className="mt-3 border-l border-white/15">
                    {p.lista.map((it, k) => (
                      <li key={k} className="relative pb-3 pl-5">
                        <span aria-hidden className="absolute -left-[5px] top-1.5 h-2.5 w-2.5 rounded-full bg-amber-200/80" />
                        <span className="block text-sm font-semibold uppercase tracking-wide text-white">{it.nombre}</span>
                        <span className="block text-sm leading-snug text-slate-300">{it.texto}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              )}
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-widest text-slate-400">Preguntas y respuestas</h4>
                <dl className="mt-3 space-y-4">
                  {p.preguntas.map((q, k) => (
                    <div key={k} className="rounded-2xl bg-white/[0.04] p-4">
                      <dt className="font-semibold text-white">{q.pregunta}</dt>
                      <dd className="mt-1.5 text-[15px] leading-relaxed text-slate-300">{q.respuesta}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>
          </article>
        );
      })()}
    </section>
  );
}
