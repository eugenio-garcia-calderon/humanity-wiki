import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUpRight, ChevronLeft, ChevronRight, Newspaper } from 'lucide-react';
import { cn } from '../../utils/cn';
import { miniatura } from '../../utils/miniatura';

// ============================================================================
// LUZ & HUMANIDAD EN LOS MEDIOS: A SLIM CAROUSEL (2026-12-12, Eugenio)
// ============================================================================
// «Elimina el tema de en los medios, que son esas 143 noticias… deja igual un carrusel y que sea todo como muy
// estrechito, con las principales apariciones, como por ejemplo la de Antena 3 de autoconsumo remoto. O el premio
// Xataka a la honorabilidad… O el artículo en El País. El artículo de La Sexta. Y quita bastantes artículos del Aptera…
// Deja solo uno… dando más importancia a los medios de comunicación relevantes, más que artículos como de páginas como
// Comunidad Solar.»
//
// Diseño 3 and 4 show this instead of the full grid (Diseño 1 and 2 keep the grid, `NoticiasSitio`). Who gets in:
//  · the four he named, first, in his order, and then The New York Times;
//  · general media (TV, radio, national papers, Xataka), newest first, at most two per outlet;
//  · specialised or regional media, at most one per project, and none for a project that already has a general one
//    (that is what leaves Aptera with El Español alone);
//  · nothing else: the project's own sites, councils, foundations, crowdfunding pages. All of them stay on /prensa,
//    which the «Ver todas» link opens at its «En los medios» heading.
// The lists below are outlet names as the news blocks write them (`medio`). A new outlet that is not on either list
// does not reach the carousel until it is added here; it is still on /prensa.

export type Aparicion = {
  titulo: string; url: string; medio: string; fecha: string | null; fechaTexto: string | null;
  imagen: string | null; logo?: string | null; video: boolean; proyectos: Array<{ titulo: string; url: string }>;
};

const DESTACADAS: Array<[RegExp, RegExp?]> = [
  [/antena ?3/i, /autoconsumo/i], [/xataka/i, /honorabilidad/i], [/el pa[ií]s/i], [/lasexta/i], [/new york times/i],
];
const GENERALES = /new york times|antena ?3|lasexta|el pa[ií]s|telecinco|\bcuatro\b|telemadrid|rtve|\btve\b|cadena ser|\bcope\b|onda cero|la raz[oó]n|el espa[nñ]ol|eldiario|^p[uú]blico$|infolibre|the objective|el salto|\befe|europa press|xataka|el mundo|^abc\b|la vanguardia|20 ?minutos|el confidencial|el peri[oó]dico/i;
const ESPECIALIZADOS = /energ[ií]as renovables|diariomotor|motorpasi[oó]n|h[ií]bridos y el[eé]ctricos|electrive|electrek|interempresas|dpl news|merca2|^qu[eé]!?$|madrid24horas|funds society|yorokobu|ecoticias|ciclosfera|granada digital|toledo diario|diario ja[eé]n|republica\.com|el referente|cienciasambientales|punto radio|diario de la educaci[oó]n/i;
const MAXIMO = 18;
/** The heading of «En los medios» on /prensa (a block id: it stays when the text above it changes). */
export const TODAS_LAS_APARICIONES = '/prensa#BMW5UAQL20E';

const medioCorto = (m: string) => m.split(' · ')[0].trim();
const cuando = (n: Aparicion) => n.fecha || '';

export function principales(noticias: Aparicion[]): Aparicion[] {
  const fuera = new Set<Aparicion>();
  const elegidas: Aparicion[] = [];
  for (const [medio, titulo] of DESTACADAS) {
    const n = noticias.find(x => !fuera.has(x) && medio.test(medioCorto(x.medio)) && (!titulo || titulo.test(x.titulo)));
    if (n) { elegidas.push(n); fuera.add(n); }
  }
  const porFecha = (a: Aparicion, b: Aparicion) => cuando(b).localeCompare(cuando(a));
  const generales = noticias.filter(n => !fuera.has(n) && GENERALES.test(medioCorto(n.medio))).sort(porFecha);
  const porMedio = new Map<string, number>();
  for (const n of elegidas) porMedio.set(medioCorto(n.medio), (porMedio.get(medioCorto(n.medio)) || 0) + 1);
  for (const n of generales) {
    const m = medioCorto(n.medio);
    if ((porMedio.get(m) || 0) >= 2) continue;
    porMedio.set(m, (porMedio.get(m) || 0) + 1);
    elegidas.push(n); fuera.add(n);
  }
  // A project already told by a general outlet does not need a specialised one too.
  const cubiertos = new Set(elegidas.flatMap(n => n.proyectos.map(p => p.url)));
  for (const n of noticias.filter(x => !fuera.has(x) && ESPECIALIZADOS.test(medioCorto(x.medio))).sort(porFecha)) {
    const clave = n.proyectos[0]?.url || medioCorto(n.medio);
    if (n.proyectos.some(p => cubiertos.has(p.url)) || cubiertos.has(clave)) continue;
    cubiertos.add(clave);
    elegidas.push(n);
  }
  return elegidas.slice(0, MAXIMO);
}

export default function AparicionesSitio({ noticias, oscuro = false }: { noticias: Aparicion[]; oscuro?: boolean }) {
  const lista = useMemo(() => principales(noticias), [noticias]);
  const medios = useMemo(() => new Set(noticias.map(n => medioCorto(n.medio))).size, [noticias]);
  const carril = useRef<HTMLUListElement>(null);
  const pausa = useRef(false);
  const [bordes, setBordes] = useState({ inicio: true, fin: false });

  const medir = () => {
    const el = carril.current;
    if (!el) return;
    setBordes({ inicio: el.scrollLeft < 8, fin: el.scrollLeft + el.clientWidth >= el.scrollWidth - 8 });
  };
  const mover = (dir: 1 | -1) => {
    const el = carril.current;
    if (!el) return;
    const paso = (el.querySelector('li')?.getBoundingClientRect().width || 370) + 12;
    if (dir === 1 && el.scrollLeft + el.clientWidth >= el.scrollWidth - 8) el.scrollTo({ left: 0, behavior: 'smooth' });
    else el.scrollBy({ left: dir * paso, behavior: 'smooth' });
  };
  // It moves on by itself, one card every 5 s, while nobody is pointing at it or inside it, the tab is visible and
  // the reader has not asked the system for less motion.
  useEffect(() => {
    medir();
    if (typeof window === 'undefined' || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const t = window.setInterval(() => { if (!pausa.current && !document.hidden) mover(1); }, 5000);
    return () => window.clearInterval(t);
  }, [lista.length]);

  if (lista.length === 0) return null;
  const t = oscuro
    ? { kicker: 'text-[rgb(255_251_234/0.7)]', h2: 'text-[rgb(255_251_234)]', sub: 'text-[rgb(255_251_234/0.7)]',
        tarjeta: 'bg-white/[0.07] ring-1 ring-white/15 hover:bg-white/[0.12] hover:ring-[rgb(252_228_56)]',
        medio: 'text-[rgb(252_228_56)]', titulo: 'text-[rgb(255_251_234)]', flecha: 'bg-white/10 text-[rgb(255_251_234)] ring-white/25 hover:bg-white/20',
        enlace: 'text-[rgb(252_228_56)] hover:text-white' }
    : { kicker: 'text-slate-500', h2: 'text-slate-900', sub: 'text-slate-500',
        tarjeta: 'bg-white ring-1 ring-slate-200 hover:ring-slate-400 hover:shadow-md',
        medio: 'text-amber-700', titulo: 'text-slate-900', flecha: 'bg-white text-slate-700 ring-slate-200 hover:ring-slate-400',
        enlace: 'text-slate-900 hover:text-amber-700' };

  return (
    <section data-ancla="medios" aria-labelledby="titulo-medios" className="mt-16 scroll-mt-36 outline-none sm:scroll-mt-24"
      onPointerEnter={() => { pausa.current = true; }} onPointerLeave={() => { pausa.current = false; }}
      onFocus={() => { pausa.current = true; }} onBlur={() => { pausa.current = false; }}>
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <div>
          <p className={cn('inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-[0.2em]', t.kicker)}><Newspaper className="h-3.5 w-3.5" aria-hidden /> En los medios</p>
          <h2 id="titulo-medios" className={cn('mt-1 text-2xl font-black tracking-tight sm:text-3xl', t.h2)}>Luz &amp; Humanidad en los medios</h2>
          <p className={cn('mt-1 text-sm font-semibold', t.sub)}>{noticias.length} noticias en {medios} medios · aquí, las principales</p>
        </div>
        <div className="flex items-center gap-3">
          <a href={TODAS_LAS_APARICIONES} className={cn('inline-flex items-center gap-1 text-sm font-black underline-offset-4 hover:underline', t.enlace)}>
            Ver todas las apariciones <ArrowUpRight className="h-4 w-4" aria-hidden />
          </a>
          <span className="hidden gap-1.5 sm:flex">
            <button type="button" aria-label="Anteriores" disabled={bordes.inicio} onClick={() => mover(-1)}
              className={cn('grid h-9 w-9 place-items-center rounded-full ring-1 transition disabled:opacity-30', t.flecha)}><ChevronLeft className="h-4 w-4" /></button>
            <button type="button" aria-label="Siguientes" onClick={() => mover(1)}
              className={cn('grid h-9 w-9 place-items-center rounded-full ring-1 transition', t.flecha)}><ChevronRight className="h-4 w-4" /></button>
          </span>
        </div>
      </div>

      <ul ref={carril} onScroll={medir} aria-label="Principales apariciones en los medios"
        className="-mx-4 mt-5 flex list-none snap-x snap-mandatory gap-3 overflow-x-auto scroll-smooth px-4 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {lista.map(n => {
          const src = n.imagen ? (n.imagen.startsWith('/uploads/') ? miniatura(n.imagen, 480) : n.imagen) : null;
          const ano = n.fecha?.slice(0, 4);
          return (
            <li key={n.url} className="w-[84vw] max-w-[380px] shrink-0 snap-start sm:w-[370px]">
              <a href={n.url} target="_blank" rel="noopener noreferrer"
                className={cn('group flex h-[124px] overflow-hidden rounded-2xl transition', t.tarjeta)}>
                <span className="relative w-[150px] shrink-0 overflow-hidden bg-slate-200">
                  {src
                    ? <img src={src} alt="" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                    : <span aria-hidden className="absolute inset-0 grid place-items-center bg-slate-700 text-2xl font-black text-white">{medioCorto(n.medio).charAt(0)}</span>}
                  {n.logo && (
                    <span className="absolute bottom-2 left-2 grid h-8 w-8 place-items-center overflow-hidden rounded-lg bg-white p-0.5 shadow">
                      <img src={n.logo} alt="" loading="lazy" decoding="async" className="h-full w-full object-contain" />
                    </span>
                  )}
                </span>
                <span className="flex min-w-0 flex-1 flex-col justify-center px-3.5 py-2.5">
                  <span data-no-traducir="" className={cn('truncate text-[13px] font-black uppercase tracking-wide', t.medio)}>
                    {medioCorto(n.medio)}{ano ? <span className="font-bold opacity-70"> · {ano}</span> : null}
                  </span>
                  <span className={cn('mt-1 line-clamp-3 text-[15px] font-bold leading-snug group-hover:underline', t.titulo)}>{n.titulo}</span>
                </span>
              </a>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
