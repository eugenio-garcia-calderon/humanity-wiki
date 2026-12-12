import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, ChevronDown } from 'lucide-react';
import { cn } from '../../../utils/cn';
import { miniatura } from '../../../utils/miniatura';
import { AREAS, areaDeIcono } from '../disenoUno/herramientas';
import { fotoPropia, type DatosPortada, type HitoPortada, type ProyectoPortada } from '../portadaEscaparate';
import { EmblemaArea } from './emblemas';
import { MARCA } from './marca';

// ============================================================================
// CÓMO HA CRECIDO LA ASOCIACIÓN LUZ & HUMANIDAD: A RURAL PATH (2026-12-12, 21:01, Eugenio)
// ============================================================================
// «Utiliza imágenes con info debajo… imágenes que se van quedando como en una carretera… como en una vista isométrica
// en el fondo… más que un bosque que va creciendo, es como una carretera que se va recorriendo… un camino más que
// una carretera… Un camino rural donde va habiendo más personas cada vez que recorren ese camino… van pasando los años
// y se van cumpliendo hitos donde van apareciendo ramas… aparece la rama de energía y se integra, aparece la rama de la
// movilidad… de la economía… de las comunidades… No hace falta que respetes tanto exactamente en qué año apareció la
// rama X, sino que sea algo más orgánico, o sea, artístico.» It replaces the tree of the same afternoon.
//
// How it reads that (Diseño 3 and 4):
//  · A dirt path winds down the page, a raised slab with grass on its edges, and draws itself as you scroll.
//  · Each year is a stop: a stone with the year on the path and, beside it, the year's picture standing like a sign
//    turned towards the path (a 3D tilt), its shadow on the ground, and its words underneath — the milestone or the
//    main project, one line, who joins, and the year's projects folded.
//  · The areas come in as side paths from the edge, each with its sign, and merge into the main one. Each joins near
//    the year its first project appears, but one per stop, spread out: organic, not a register.
//  · People walk the path: the faces of the team, more of them on every stretch, the further it goes.
//  · Nothing is invented: years, areas and people come from the tables (people join the year of their first project;
//    those with no dated project, in the last year).

export type PersonaHistoria = { id: string; nombre: string; foto: string | null; proyectos: string[] };
type Capitulo = {
  ano: number; proyectos: ProyectoPortada[]; hitos: HitoPortada[]; areasNuevas: string[]; personasNuevas: PersonaHistoria[];
  acumProyectos: number; acumPersonas: number; principal: ProyectoPortada | null;
};

const areaDe = (n: string) => areaDeIcono(n, n);
const nombreRama = (id: string) => (id === 'vivienda' ? 'Comunidades' : AREAS[id]?.nombre || id);
const azar = (semilla: number) => { let s = semilla || 1; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; };
const r1 = (n: number) => Math.round(n * 10) / 10;

function capitulosDe(datos: DatosPortada, personas: PersonaHistoria[] | null | undefined): Capitulo[] {
  const porAno = new Map<number, Capitulo>();
  const de = (a: number) => porAno.get(a) || (porAno.set(a, { ano: a, proyectos: [], hitos: [], areasNuevas: [], personasNuevas: [], acumProyectos: 0, acumPersonas: 0, principal: null }), porAno.get(a)!);
  const valido = (a: number) => a > 1900 && a < 2200;
  for (const p of datos.proyectos) { const a = Number(p.ano); if (valido(a)) de(a).proyectos.push(p); }
  for (const h of datos.historia || []) { const a = Number(h.ano); if (valido(a)) de(a).hitos.push(h); }
  const lista = [...porAno.values()].sort((a, b) => a.ano - b.ano);
  if (!lista.length) return [];
  const anoDeFila = new Map(datos.proyectos.filter(p => p.fila && valido(Number(p.ano))).map(p => [p.fila!, Number(p.ano)]));
  for (const persona of personas || []) {
    const anos = persona.proyectos.map(f => anoDeFila.get(f)).filter((a): a is number => !!a);
    const a = anos.length ? Math.min(...anos) : lista[lista.length - 1].ano;
    (lista.find(c => c.ano === a) || lista[lista.length - 1]).personasNuevas.push(persona);
  }
  const vistas = new Set<string>();
  let p = 0, g = 0;
  for (const c of lista) {
    for (const pr of c.proyectos) for (const n of pr.areas || []) { const id = areaDe(n); if (!vistas.has(id)) { vistas.add(id); c.areasNuevas.push(id); } }
    p += c.proyectos.length; g += c.personasNuevas.length;
    c.acumProyectos = p; c.acumPersonas = g;
    const conFoto = c.proyectos.filter(x => fotoPropia(x.portada));
    c.principal = c.proyectos.find(x => c.hitos.some(h => h.proyecto && h.proyecto === x.pagina) && fotoPropia(x.portada))
      || [...conFoto].sort((a, b) => (b.descripcion || '').length - (a.descripcion || '').length)[0] || c.proyectos[0] || null;
  }
  return lista;
}

/** One branch per stop, near the year its area first appears: each area keeps its order of arrival but moves to the
 *  nearest free stop (later first, then earlier). Never a stop with two. */
function repartirRamas(capitulos: Capitulo[]): Map<number, string> {
  const ramas = new Map<number, string>();
  capitulos.forEach((c, i) => {
    for (const a of c.areasNuevas) {
      let j = -1;
      for (let d = 0; d < capitulos.length && j < 0; d++) {
        if (i + d < capitulos.length && !ramas.has(i + d) && i + d > 0) j = i + d;
        else if (i - d > 0 && !ramas.has(i - d)) j = i - d;
      }
      if (j > 0) ramas.set(j, a);
    }
  });
  return ramas;
}

export default function CaminoHistoria({ datos, enlace, personas, oscuro = false }: {
  datos: DatosPortada; enlace: (p: ProyectoPortada) => string; personas?: PersonaHistoria[] | null; oscuro?: boolean;
}) {
  const capitulos = useMemo(() => capitulosDe(datos, personas), [datos, personas]);
  const ramas = useMemo(() => repartirRamas(capitulos), [capitulos]);
  // The scene is drawn in px from its own width, so the path, the branches and the walkers share one geometry.
  const escena = useRef<HTMLDivElement>(null);
  const [ancho, setAncho] = useState(0);
  useLayoutEffect(() => {
    const el = escena.current;
    if (!el) return;
    const medir = () => setAncho(el.clientWidth);
    medir();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(medir) : null;
    ro?.observe(el);
    return () => ro?.disconnect();
  }, []);
  const movil = ancho > 0 && ancho < 640;
  const PASO = movil ? 560 : 520, ARRIBA = 90, ABAJO = 170;
  const alto = ARRIBA + Math.max(0, capitulos.length - 1) * PASO + ABAJO;
  // Where each stop sits on the path: a gentle swing round the middle, the year's picture on the side it swings to
  // (on a phone, the path near the left edge and every picture on its right).
  const paradas = useMemo(() => capitulos.map((_, i) => ({
    x: movil ? ancho * (i % 2 ? 0.15 : 0.09) : ancho * (i % 2 ? 0.565 : 0.435),
    y: ARRIBA + i * PASO,
  })), [capitulos, ancho, movil, PASO]);
  /** The year's picture and words: beside its stop, on the side the path swings to. */
  const tarjetas = useMemo(() => paradas.map(p => {
    const derecha = movil ? true : p.x > ancho / 2;
    const margen = movil ? 22 : 56;
    const disponible = derecha ? ancho - p.x - margen - 4 : p.x - margen - 4;
    const w = Math.min(movil ? disponible : 470, disponible);
    return { derecha, w, left: derecha ? p.x + margen : p.x - margen - w, top: p.y - (movil ? 60 : 150) };
  }), [paradas, ancho, movil]);
  const tramo = (a: { x: number; y: number }, b: { x: number; y: number }) => `C${r1(a.x)},${r1(a.y + PASO * 0.55)} ${r1(b.x)},${r1(b.y - PASO * 0.55)} ${r1(b.x)},${r1(b.y)}`;
  const camino = useMemo(() => {
    if (!paradas.length) return '';
    const ini = { x: movil ? ancho * 0.12 : ancho * 0.5, y: 0 }, fin = { x: movil ? ancho * 0.12 : ancho * 0.5, y: alto };
    let d = `M${r1(ini.x)},${r1(ini.y)} ${tramo({ x: ini.x, y: ini.y - PASO * 0.2 }, paradas[0])}`;
    for (let i = 1; i < paradas.length; i++) d += ` ${tramo(paradas[i - 1], paradas[i])}`;
    return d + ` ${tramo(paradas[paradas.length - 1], fin)}`;
  }, [paradas, ancho, alto, movil, PASO]);

  // The path draws itself as the reader goes down (all of it, for whoever asked the system for less motion).
  const [avance, setAvance] = useState(0);
  useEffect(() => {
    const el = escena.current;
    if (!el) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { setAvance(1); return; }
    let pedido = 0;
    const medir = () => { pedido = 0; const r = el.getBoundingClientRect(); setAvance(Math.max(0, Math.min(1, (window.innerHeight * 0.62 - r.top) / r.height))); };
    const alMover = () => { if (!pedido) pedido = requestAnimationFrame(medir); };
    medir();
    window.addEventListener('scroll', alMover, { passive: true });
    window.addEventListener('resize', alMover);
    return () => { window.removeEventListener('scroll', alMover); window.removeEventListener('resize', alMover); cancelAnimationFrame(pedido); };
  }, [ancho]);
  const alcanzada = (i: number) => avance * alto >= paradas[i]?.y - 140;

  const decorado = useMemo(() => {
    // Little trees and stones along the edges, a few more the further it goes.
    const rnd = azar(capitulos.length * 31 + 7);
    const cosas: Array<{ x: number; y: number; tipo: 'arbol' | 'piedra'; s: number }> = [];
    if (!ancho) return cosas;
    // Anywhere off the path and off the pictures: the empty side of each stretch fills with countryside.
    const libre = (x: number, y: number) => !tarjetas.some(c => x > c.left - 24 && x < c.left + c.w + 24 && y > c.top - 30 && y < c.top + (movil ? 470 : 470))
      && !paradas.some(p => Math.abs(x - p.x) < (movil ? 34 : 90) && Math.abs(y - p.y) < PASO * 0.5);
    const n = Math.round(capitulos.length * (movil ? 3 : 9));
    for (let k = 0, intentos = 0; cosas.length < n && intentos < n * 12; intentos++) {
      const y = ARRIBA * 0.4 + rnd() * (alto - ABAJO * 0.6);
      const x = movil ? rnd() * ancho * 0.2 : ancho * (0.02 + rnd() * 0.96);
      if (!libre(x, y)) continue;
      cosas.push({ x, y, tipo: rnd() < 0.75 ? 'arbol' : 'piedra', s: 0.55 + (y / alto) * 0.7 + rnd() * 0.3 });
      k++;
    }
    return cosas.sort((a, b) => a.y - b.y);
  }, [capitulos.length, ancho, alto, movil, tarjetas, paradas, PASO]);

  if (capitulos.length < 2) return null;
  const total = capitulos[capitulos.length - 1].acumProyectos;
  const totalPersonas = capitulos[capitulos.length - 1].acumPersonas;
  const todasPersonas = capitulos.flatMap(c => c.personasNuevas);
  const t = oscuro
    ? { tinta: 'rgb(255 251 234)', suave: 'rgb(255 251 234 / 0.68)', tierra: 'rgb(186 150 98)', tierraOscura: 'rgb(110 84 52)', borde: 'rgb(74 140 82)', linea: 'rgb(236 210 130 / 0.55)', tarjeta: 'bg-[rgb(30_22_62/0.85)] ring-white/15' }
    : { tinta: 'rgb(46 34 92)', suave: 'rgb(46 34 92 / 0.62)', tierra: 'rgb(214 186 136)', tierraOscura: 'rgb(150 116 72)', borde: 'rgb(122 178 98)', linea: 'rgb(255 255 255 / 0.7)', tarjeta: 'bg-white/95 ring-[rgb(46_34_92/0.1)]' };
  const anchoCamino = movil ? 30 : 46;

  return (
    <section data-ancla="historia" aria-labelledby="titulo-historia" className="mt-20 scroll-mt-36 outline-none sm:scroll-mt-24"
      style={{ ...MARCA, '--tinta': t.tinta, '--suave': t.suave } as CSSProperties}>
      <style>{'@keyframes luz-andar{from{offset-distance:0%}to{offset-distance:100%}}@keyframes luz-paso{0%,100%{transform:translateY(0)}50%{transform:translateY(-3px)}}.luz-caminante{animation:luz-andar var(--dur) linear var(--ret) infinite;offset-rotate:0deg}.luz-caminante>span{animation:luz-paso .6s ease-in-out infinite}@media (prefers-reduced-motion:reduce){.luz-caminante{animation:none;offset-distance:var(--quieto)}.luz-caminante>span{animation:none}}'}</style>
      <div className="text-center">
        <p className="text-xs font-black uppercase tracking-[0.2em] text-[var(--suave)]">Nuestra historia</p>
        <h2 id="titulo-historia" className="mx-auto mt-2 max-w-3xl text-3xl font-black tracking-tight text-[var(--tinta)] sm:text-4xl">Cómo ha crecido la asociación Luz &amp; Humanidad</h2>
        <p className="mt-3 text-sm font-semibold text-[var(--suave)]">
          Un camino que empezó en {capitulos[0].ano} y hoy recorren {totalPersonas ? `${totalPersonas} personas con ` : ''}{total} proyectos
        </p>
      </div>

      <div ref={escena} className="relative mx-auto mt-10 max-w-6xl" style={{ height: ancho ? alto : undefined, minHeight: ancho ? undefined : 600 }}>
        {ancho > 0 && (
          <>
            {/* The ground: grass edges, the raised slab of the path, its worn middle, and the part already walked */}
            <svg width={ancho} height={alto} viewBox={`0 0 ${ancho} ${alto}`} aria-hidden className="pointer-events-none absolute inset-0 overflow-visible">
              {/* On a phone the path runs along the edge: no room for a side path, the sign alone says it */}
              {!movil && [...ramas.entries()].map(([i, a]) => {
                const p = paradas[i]; if (!p) return null;
                const izquierda = tarjetas[i].derecha;
                const e = { x: izquierda ? -20 : ancho + 20, y: p.y - PASO * 0.3 };
                const d = `M${r1(e.x)},${r1(e.y)} C${r1(e.x + (izquierda ? 1 : -1) * ancho * 0.16)},${r1(e.y)} ${r1(p.x + (izquierda ? -1 : 1) * 70)},${r1(p.y - 60)} ${r1(p.x)},${r1(p.y)}`;
                const visible = alcanzada(i);
                return (
                  <g key={`rama-${a}`} style={{ opacity: visible ? 1 : 0, transition: 'opacity 900ms ease-out' }}>
                    <path d={d} fill="none" stroke={t.borde} strokeWidth={anchoCamino * 0.72 + 10} strokeLinecap="round" opacity={0.55} />
                    <path d={d} fill="none" stroke={t.tierraOscura} strokeWidth={anchoCamino * 0.72} strokeLinecap="round" transform="translate(0 5)" />
                    <path d={d} fill="none" stroke={t.tierra} strokeWidth={anchoCamino * 0.72} strokeLinecap="round" pathLength={1}
                      style={{ strokeDasharray: 1, strokeDashoffset: visible ? 0 : 1, transition: 'stroke-dashoffset 1400ms ease-out' }} />
                  </g>
                );
              })}
              <path d={camino} fill="none" stroke={t.borde} strokeWidth={anchoCamino + 16} strokeLinecap="round" opacity={0.6} />
              <path d={camino} fill="none" stroke={t.tierraOscura} strokeWidth={anchoCamino} strokeLinecap="round" transform="translate(0 7)" />
              <path d={camino} fill="none" stroke={t.tierra} strokeWidth={anchoCamino} strokeLinecap="round" />
              <path d={camino} fill="none" stroke={t.linea} strokeWidth={2} strokeDasharray="2 14" strokeLinecap="round" />
              {/* The stretch already walked, in the logo's yellow, growing with the scroll */}
              <path d={camino} fill="none" stroke="rgb(252 228 56)" strokeWidth={movil ? 3 : 4} strokeLinecap="round" pathLength={1} opacity={0.9}
                style={{ strokeDasharray: 1, strokeDashoffset: 1 - avance }} />
              {decorado.map((c, k) => c.tipo === 'arbol' ? (
                <g key={k} transform={`translate(${r1(c.x)} ${r1(c.y)}) scale(${r1(c.s)})`}>
                  <ellipse cx={0} cy={2} rx={13} ry={5} fill="rgb(0 0 0 / 0.18)" />
                  <rect x={-2} y={-14} width={4} height={16} rx={1} fill={t.tierraOscura} />
                  <circle cx={0} cy={-24} r={13} fill={k % 3 ? 'rgb(74 170 92)' : 'rgb(110 190 90)'} />
                  <circle cx={-6} cy={-28} r={6} fill="rgb(255 255 255 / 0.14)" />
                </g>
              ) : (
                <g key={k} transform={`translate(${r1(c.x)} ${r1(c.y)}) scale(${r1(c.s)})`}>
                  <path d="M-9,0 L-6,-7 L4,-9 L10,-2 L7,2 L-6,3 Z" fill={oscuro ? 'rgb(150 140 170)' : 'rgb(170 160 150)'} />
                </g>
              ))}
            </svg>

            {/* The signs of the branches, where they come in */}
            {[...ramas.entries()].map(([i, a]) => {
              const p = paradas[i]; if (!p) return null;
              const izquierda = movil ? true : tarjetas[i].derecha;
              const visible = alcanzada(i);
              return (
                <div key={`cartel-${a}`} className="absolute z-10 flex items-center gap-2" data-rama={a}
                  style={{ top: movil ? p.y - 128 : p.y - PASO * 0.3 + 18, [izquierda ? 'left' : 'right']: movil ? p.x + 20 : 8, opacity: visible ? 1 : 0, transform: visible ? 'none' : 'translateY(10px)', transition: 'opacity 700ms ease-out, transform 700ms ease-out', flexDirection: izquierda ? 'row' : 'row-reverse' } as CSSProperties}>
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[rgb(46_34_92)] p-1.5 shadow-[0_0_0_2px_rgb(252_228_56)] sm:h-14 sm:w-14">
                    <EmblemaArea area={a} />
                  </span>
                  <span className={cn('rounded-xl px-2.5 py-1 text-left shadow-md ring-1', t.tarjeta)}>
                    <span className="block text-[10px] font-black uppercase tracking-[0.16em] text-[var(--suave)]">Se suma la rama</span>
                    <span className="block text-sm font-black text-[var(--tinta)] sm:text-base">{nombreRama(a)}</span>
                  </span>
                </div>
              );
            })}

            {/* People walking: on every stretch, the faces of those already on the path, more each time */}
            {paradas.slice(0, -1).map((p, i) => {
              if (!alcanzada(i) || !todasPersonas.length) return null;
              const cuantos = Math.min(movil ? 4 : 7, Math.max(1, Math.ceil(capitulos[i].acumPersonas / 3)));
              const d = `M${r1(p.x)},${r1(p.y)} ${tramo(p, paradas[i + 1])}`;
              return Array.from({ length: cuantos }, (_, k) => {
                const persona = todasPersonas[(i * 3 + k) % Math.max(1, capitulos[i].acumPersonas || todasPersonas.length)];
                const dur = 16 + ((i + k * 3) % 7) * 2.5;
                return (
                  <div key={`andar-${i}-${k}`} aria-hidden className="luz-caminante pointer-events-none absolute left-0 top-0 z-[5]"
                    style={{ offsetPath: `path('${d}')`, '--dur': `${dur}s`, '--ret': `-${r1((k / cuantos) * dur)}s`, '--quieto': `${r1(((k + 0.5) / cuantos) * 100)}%` } as CSSProperties}>
                    <span className="block h-7 w-7 -translate-x-1/2 -translate-y-[80%] overflow-hidden rounded-full bg-[rgb(252_228_56)] text-center text-[11px] font-black leading-7 text-[rgb(46_34_92)] shadow-[0_3px_6px_rgb(0_0_0/0.35)] ring-2 ring-white sm:h-8 sm:w-8 sm:leading-8">
                      {persona?.foto ? <img src={miniatura(persona.foto, 96)} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" /> : (persona?.nombre || '·').charAt(0)}
                    </span>
                  </div>
                );
              });
            })}

            {/* The stops: a stone with the year on the path, and the year's picture standing beside it */}
            {capitulos.map((c, i) => {
              const p = paradas[i];
              const tj = tarjetas[i];
              const visible = alcanzada(i);
              return (
                <div key={c.ano}>
                  <div className="absolute z-10 -translate-x-1/2 -translate-y-1/2" style={{ left: p.x, top: p.y }}>
                    <span className="grid place-items-center rounded-full bg-[rgb(252_228_56)] px-2.5 py-1 text-xs font-black tabular-nums text-[rgb(46_34_92)] shadow-[0_4px_0_rgb(170_140_30),0_6px_14px_rgb(0_0_0/0.3)] sm:px-3 sm:text-sm">{c.ano}</span>
                  </div>
                  <div className="absolute z-20" data-parada={c.ano}
                    style={{ left: tj.left, top: tj.top, width: tj.w,
                      opacity: visible ? 1 : 0, transform: visible ? 'none' : 'translateY(24px)', transition: 'opacity 700ms ease-out, transform 700ms ease-out' }}>
                    <Parada c={c} derecha={tj.derecha} movil={movil} enlace={enlace} t={t} />
                  </div>
                </div>
              );
            })}

            {/* Where it goes: today */}
            <div className="absolute z-10 -translate-x-1/2 text-center" style={{ left: movil ? ancho * 0.12 : ancho * 0.5, top: alto - 70 }}>
              <span className="inline-block rounded-2xl bg-[rgb(46_34_92)] px-4 py-2 text-sm font-black text-[rgb(255_251_234)] shadow-[0_0_0_2px_rgb(252_228_56),0_10px_30px_-8px_rgb(0_0_0/0.5)] sm:text-base">
                Hoy · {total} proyectos{totalPersonas ? ` · ${totalPersonas} personas` : ''}
              </span>
            </div>
          </>
        )}
      </div>
    </section>
  );
}

function Parada({ c, derecha, movil, enlace, t }: { c: Capitulo; derecha: boolean; movil: boolean; enlace: (p: ProyectoPortada) => string; t: { tarjeta: string } }) {
  const hito = c.hitos[0] || null;
  const p = c.principal;
  const foto = p ? fotoPropia(p.portada) : null;
  const titular = hito?.texto || p?.titulo || `${c.proyectos.length} proyectos`;
  const linea = hito ? null : (p?.descripcion || '');
  const futuro = c.ano > new Date().getFullYear();
  return (
    <article>
      {foto && p && (
        <div className="relative" style={{ perspective: '900px' }}>
          {/* Its shadow on the ground, and the picture standing, turned towards the path */}
          <span aria-hidden className="absolute -bottom-3 left-[8%] right-[8%] h-6 rounded-[50%] bg-black/25 blur-md" />
          <Link to={enlace(p)} className="group relative block overflow-hidden rounded-2xl shadow-[0_18px_40px_-14px_rgb(0_0_0/0.55)] ring-4 ring-white/90 transition-transform duration-500 hover:[transform:none]"
            style={{ transform: movil ? 'none' : `rotateY(${derecha ? -10 : 10}deg) rotateX(3deg)`, transformOrigin: derecha ? 'left center' : 'right center' }}>
            <img src={miniatura(foto, 900)} alt={p.titulo} loading="lazy" decoding="async" className="aspect-[16/10] w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]" />
          </Link>
        </div>
      )}
      <div className={cn('mt-4 rounded-2xl p-3.5 shadow-md ring-1 sm:p-4', t.tarjeta)}>
        <div className="flex flex-wrap items-center gap-2">
          {futuro && <span className="rounded-full px-2.5 py-0.5 text-[11px] font-black uppercase tracking-wider text-[var(--tinta)] ring-1 ring-[rgb(252_228_56)]">Lo que viene</span>}
          {c.proyectos.length > 0 && <span className="text-xs font-bold text-[var(--suave)]">{c.ano} · {c.proyectos.length} {c.proyectos.length === 1 ? 'proyecto nuevo' : 'proyectos nuevos'}</span>}
        </div>
        <h3 className="mt-1 line-clamp-3 text-lg font-black leading-tight tracking-tight text-[var(--tinta)] sm:text-xl" title={titular}>{titular}</h3>
        {hito?.fuente?.url && <a href={hito.fuente.url} target="_blank" rel="noopener noreferrer" className="mt-0.5 inline-flex items-center gap-1 text-xs font-bold text-[var(--suave)] hover:underline">{hito.fuente.nombre} <ArrowUpRight className="h-3 w-3" /></a>}
        {linea && <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-[var(--suave)]">{linea}</p>}
        {c.personasNuevas.length > 0 && (
          <div className="mt-2.5 flex items-center gap-2">
            <span className="flex -space-x-2">
              {c.personasNuevas.slice(0, movil ? 5 : 7).map(x => (
                <span key={x.id} title={x.nombre} className="grid h-7 w-7 place-items-center overflow-hidden rounded-full bg-[rgb(252_228_56)] text-[11px] font-black text-[rgb(46_34_92)] ring-2 ring-white">
                  {x.foto ? <img src={miniatura(x.foto, 96)} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" /> : x.nombre.charAt(0)}
                </span>
              ))}
            </span>
            <span className="text-xs font-bold text-[var(--suave)]">Se {c.personasNuevas.length === 1 ? `suma ${c.personasNuevas[0].nombre}` : `suman ${c.personasNuevas.length} personas`}</span>
          </div>
        )}
        {c.proyectos.length > 0 && (
          <details className="group/lista mt-3">
            <summary className="inline-flex cursor-pointer list-none items-center gap-1.5 rounded-full px-3 py-1 text-xs font-black text-[var(--tinta)] ring-1 ring-[rgb(236_210_130/0.7)] hover:bg-[rgb(252_228_56/0.15)] [&::-webkit-details-marker]:hidden">
              Ver {c.proyectos.length === 1 ? 'el proyecto' : `los ${c.proyectos.length} proyectos`} <ChevronDown className="h-3.5 w-3.5 transition-transform group-open/lista:rotate-180" />
            </summary>
            <ul className="mt-2 grid list-none gap-1 p-0">
              {c.proyectos.map(x => (
                <li key={x.pagina}>
                  <Link to={enlace(x)} className="flex items-center gap-2 rounded-lg px-2 py-1 text-sm font-semibold text-[var(--tinta)] hover:bg-[rgb(252_228_56/0.15)]">
                    <span aria-hidden className="h-2 w-2 shrink-0 rounded-full" style={{ background: x.color || 'rgb(252 228 56)' }} />
                    <span className="truncate">{x.titulo}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </details>
        )}
      </div>
    </article>
  );
}
