import type { CSSProperties } from 'react';
import { ArrowUpRight, Check, Clock, MapPin } from 'lucide-react';
import { CONTENIDO, ESCALAS, NOMBRE_AREA, type IdArea, type IdEscala } from './escalas';
import { EmblemaArea } from '../disenoTres/emblemas';
import { IconoEscala } from './iconosEscala';
import type { ProyectoPortada } from '../portadaEscaparate';

// ============================================================================
// DISEÑO 5: UNDER THE MAP, EVERY AREA AT EVERY SCALE (2026-12-15, 17:17, Eugenio)
// ============================================================================
// «Cuando hagamos scroll down, en la página inicial tiene que aparecer como de nuevo todas las áreas, empezando por la
// de energía… y aparece ahí en diferentes escalas las soluciones de energía y los proyectos que hay. Y de esa manera
// se puede acceder a la información de Luz & Humanidad tanto a través del menú de arriba con las escalas como a través
// de los botones laterales de las áreas de innovación.»
//
// The same content as the map, read the other way: one block per area, in the wheel's order (Energía first), with its
// eight scales side by side. A column of area buttons stays at the side on a computer. Choosing a scale or a solution
// takes the map up to that scale and area (and that piece), in its system mode.

const TINTAS_ORO = { '--morado': 'rgb(236 210 130)', '--amarillo': 'rgb(236 210 130 / 0.28)', '--verde': 'rgb(236 210 130 / 0.8)' } as CSSProperties;

export function AreasPorEscala({ orden, proyectosDe, enlaceProyecto, cargando, irAlMapa }: {
  orden: IdArea[];
  proyectosDe: (re?: RegExp) => ProyectoPortada[];
  enlaceProyecto: (p: ProyectoPortada) => string;
  cargando: boolean;
  irAlMapa: (escala: IdEscala, area: IdArea, pieza?: string) => void;
}) {
  const ir = (a: IdArea) => document.getElementById(`area-${a}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  return (
    <section aria-labelledby="areas-escala-t" className="mx-auto max-w-[1500px] px-4 pb-16 pt-12 sm:px-6">
      <h2 id="areas-escala-t" className="text-2xl font-black text-[rgb(30_24_60)] sm:text-3xl">Las áreas, escala a escala</h2>
      <p className="mt-1 max-w-3xl text-[15px] leading-snug text-slate-600">De una persona al planeta: lo que hace falta en cada área y los proyectos que ya están en marcha. Pulsa una escala o una solución para verla en el mapa.</p>

      <div className="mt-6 lg:grid lg:grid-cols-[190px_minmax(0,1fr)] lg:gap-8">
        {/* The side buttons of the areas */}
        <nav aria-label="Áreas de innovación" className="mb-4 lg:mb-0">
          <ol className="flex gap-2 overflow-x-auto pb-2 [scrollbar-width:none] lg:sticky lg:top-24 lg:flex-col lg:gap-1 lg:overflow-visible lg:pb-0">
            {orden.map(a => (
              <li key={a} className="shrink-0">
                <button type="button" onClick={() => ir(a)}
                  className="flex min-h-[44px] w-full items-center gap-2.5 rounded-xl px-2.5 text-left text-[14px] font-black text-[rgb(46_34_92)] transition-colors hover:bg-[rgb(242_238_250)]">
                  <span className="luz-oro h-8 w-8 shrink-0 rounded-full bg-[var(--noche,rgb(30_24_60))] p-0.5" style={TINTAS_ORO}><EmblemaArea area={a} /></span>
                  {NOMBRE_AREA[a]}
                </button>
              </li>
            ))}
          </ol>
        </nav>

        <div className="min-w-0">
          {orden.map(a => (
            <article key={a} id={`area-${a}`} aria-labelledby={`area-${a}-t`} className="scroll-mt-24 border-t border-slate-200 py-7 first:border-t-0 first:pt-0">
              <div className="flex items-center gap-3">
                <span className="luz-oro h-11 w-11 shrink-0 rounded-full bg-[var(--noche,rgb(30_24_60))] p-1 shadow-[0_0_0_1.5px_rgb(236_210_130/0.75)]" style={TINTAS_ORO}><EmblemaArea area={a} /></span>
                <h3 id={`area-${a}-t`} className="text-xl font-black text-[rgb(30_24_60)] sm:text-2xl">{NOMBRE_AREA[a]}</h3>
              </div>
              <ol className="mt-4 flex snap-x gap-3 overflow-x-auto pb-2 [scrollbar-width:thin]">
                {ESCALAS.map(e => {
                  const d = CONTENIDO[e.id][a];
                  const conProyectos = d.soluciones.map(s => ({ s, ps: proyectosDe(s.proyecto) }));
                  return (
                    <li key={e.id} className="w-[250px] shrink-0 snap-start rounded-2xl border border-slate-200 bg-white p-3.5 sm:w-[270px]">
                      <button type="button" onClick={() => irAlMapa(e.id, a)} className="group flex w-full items-center gap-2 text-left">
                        <IconoEscala escala={e.id} className="h-5 w-5 shrink-0 text-[rgb(46_34_92)]" />
                        <span className="text-[15px] font-black text-[rgb(46_34_92)] group-hover:underline">{e.nombre}</span>
                        <MapPin className="ml-auto h-4 w-4 shrink-0 text-slate-400 group-hover:text-[rgb(46_34_92)]" aria-label="Ver en el mapa" />
                      </button>
                      <p className="mt-1 text-[12.5px] leading-snug text-slate-600">{d.lema}</p>
                      <ul className="mt-2.5 space-y-2">
                        {conProyectos.map(({ s, ps }) => (
                          <li key={s.titulo}>
                            <button type="button" onClick={() => irAlMapa(e.id, a, s.pieza)} className="w-full text-left">
                              <span className="flex items-start gap-1.5">
                                {cargando ? null : ps.length
                                  ? <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-700" strokeWidth={3} aria-label="En marcha" />
                                  : <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" aria-label="Pendiente de trabajar" />}
                                <span className={`text-[13.5px] font-black leading-snug hover:underline ${ps.length || cargando ? 'text-slate-900' : 'text-slate-500'}`}>{s.titulo}</span>
                              </span>
                            </button>
                            {ps.length > 0 && (
                              <ul className="mt-1 flex flex-wrap gap-1 pl-5">
                                {ps.slice(0, 3).map(p => (
                                  <li key={p.pagina}>
                                    <a href={enlaceProyecto(p)} className="inline-flex items-center gap-1 rounded-full bg-[rgb(240_236_250)] px-2 py-0.5 text-[11.5px] font-black text-[rgb(46_34_92)] hover:bg-[rgb(228_222_246)]">
                                      {p.titulo}<ArrowUpRight className="h-3 w-3" />
                                    </a>
                                  </li>
                                ))}
                              </ul>
                            )}
                          </li>
                        ))}
                      </ul>
                    </li>
                  );
                })}
              </ol>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
