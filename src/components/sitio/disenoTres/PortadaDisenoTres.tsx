import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, X } from 'lucide-react';
import { cn } from '../../../utils/cn';
import { miniatura } from '../../../utils/miniatura';
import { HERRAMIENTAS, AREAS, areaDeIcono } from '../disenoUno/herramientas';
import { IconoArea } from '../disenoUno/visuales/iconosAreas';
import { Beneficiarias, plano, sinInnovacion, type Destino, type FilaPortada, type GrupoPortada, type TextosTarjeta, type VisionArea } from '../disenoUno/PortadaDisenoUno';
import { DIBUJOS, type ConfigPrincipios } from '../PrincipiosSitio';
import type { EstadoTarjeta } from '../../tablas/TarjetaPortada';
import { EscenaArea, FONDO_ESCENA } from './escenas';

// ============================================================================
// DISEÑO 3 DE LA PORTADA DE luzhumanidad.com: LA FLOR DE LAS ÁREAS (2026-12-12, Eugenio)
// ============================================================================
// With a permaculture wheel as the model: «quiero que la hagas con mayor contenido como la imagen que te adjunto,
// que tiene ilustraciones más sofisticadas y tiene espacio para indicar cada una de las ramas. No le añadas los
// números. Y en el centro, en vez de poner el logo de Light Humanity, lo puedes poner, pero puedes poner también los
// principios. Y cuando se pinche en principios… se ensancha el círculo y te aparecen todos los principios ahí en ese
// círculo. Y aún así te siguen apareciendo en un círculo exterior todo el resto de áreas… Tiene que aparecer ya
// precargada la imagen de lo que va a aparecer a continuación… Cuando pinches en un área, por ejemplo economía, no te
// lleve a otro círculo, sino que es como si ese pétalo — eso es una flor al final — le salen otros pétalos que son
// los proyectos de economía. Y se sigue viendo la flor completa, solo que se hace como una especie de zoom en ese
// pétalo. Se ve todavía que hay una flor, se ve el centro, y uno puede volver a pinchar en el centro para ver la flor
// completa. Coloca las áreas por grupos de afinidad… clusters dentro de la flor, pero que sea geométrico y simétrico.»
// Then: «En el diseño número 3, dale protagonismo a la flor, que ocupe toda la pantalla y que no tenga nada a la
// derecha, como en el diseño 2».
//
// How it reads that:
//  · One petal per area, each a window onto its own illustrated scene (`escenas.tsx`), with its name near the tip.
//  · The areas come in five pairs of affinity (`RAMILLETES`): the two petals of a pair sit close together and the
//    pairs are evenly spaced, so the flower has a five-fold symmetry. A soft leaf behind each pair marks it.
//  · The centre is the logo with «Principios». Pressed, the centre grows and shows the four principles, each in
//    its quarter with its drawing; the petals step out into an outer ring. The small logo in the middle closes it.
//  · Pressing a petal zooms the whole flower towards it and that petal grows its projects as smaller petals from
//    its tip, each with the illustration of its Diseño 1 card (or the photo of its page). The centre stays in view;
//    pressing it (or Escape) zooms back to the whole flower. The area is kept in the address (`#area-economia`).
//  · Nothing beside it: the flower takes the screen. A short caption in a corner says where you are.
//  · No waiting on the second level: the project illustrations are drawings in this same file's chunk, and the
//    photos of projects without one are fetched as soon as the flower is on screen.
//
// Geometry in % of a square stage (left/top/width), so it is one drawing at any size; text sized in `cqw`.

type EstadoDe = (f: FilaPortada) => EstadoTarjeta | null;
type TextosDe = (f: FilaPortada) => TextosTarjeta;
type Seccion = { id: string; area: string; nombre: string; corto: string; lema: string; vision: VisionArea | null; filas: FilaPortada[] };
type Modo = 'reposo' | 'principios' | 'area';

/** The pairs of affinity, in order round the flower from the top, clockwise. Neighbours across a gap are related
 *  too: Movilidad–Informática, Economía–Política, Seguridad–Cultura, Salud–Agricultura, Vivienda–Energía. */
const RAMILLETES: string[][] = [
  ['energia', 'movilidad'],
  ['informatica', 'economia'],
  ['politica', 'seguridad'],
  ['conciencia', 'salud'],
  ['agricultura', 'vivienda'],
];

/** The ring and the ink of each area. Literal classes, for Tailwind. */
const TONO: Record<string, { anillo: string; texto: string; hoja: string }> = {
  energia: { anillo: 'ring-amber-300', texto: 'text-amber-700', hoja: 'bg-amber-200/50' },
  movilidad: { anillo: 'ring-sky-300', texto: 'text-sky-700', hoja: 'bg-sky-200/50' },
  politica: { anillo: 'ring-rose-300', texto: 'text-rose-700', hoja: 'bg-rose-200/50' },
  economia: { anillo: 'ring-indigo-300', texto: 'text-indigo-700', hoja: 'bg-indigo-200/50' },
  vivienda: { anillo: 'ring-emerald-300', texto: 'text-emerald-700', hoja: 'bg-emerald-200/50' },
  agricultura: { anillo: 'ring-lime-400', texto: 'text-lime-800', hoja: 'bg-lime-200/50' },
  salud: { anillo: 'ring-red-300', texto: 'text-red-700', hoja: 'bg-red-200/50' },
  conciencia: { anillo: 'ring-violet-300', texto: 'text-violet-700', hoja: 'bg-violet-200/50' },
  seguridad: { anillo: 'ring-blue-300', texto: 'text-blue-700', hoja: 'bg-blue-200/50' },
  informatica: { anillo: 'ring-cyan-300', texto: 'text-cyan-800', hoja: 'bg-cyan-200/50' },
};
const tono = (a: string) => TONO[a] || TONO.informatica;

// ── The geometry ──
const GEO = {
  reposo: { centro: 13, base: 11, largo: 38 },      // centre radius; where petals start; how long they are
  principios: { centro: 31, base: 30, largo: 19 },
  ancho: 0.6,                                         // a petal's width, as a share of its length
  paso: 32,                                           // degrees between the two petals of a pair
  zoom: 1.16,                                         // how close the flower comes when a petal opens
  foco: 50,                                           // the radius the zoom centres on: the centre stays in view
  brotes: 54,                                         // where the projects' petals start, just past the flower
};

/** Where the projects of a petal at `angulo` go: an arc just outside the flower, centred on the petal, each project a
 *  petal pointing outwards. Fewer projects, bigger petals; the arc widens with them, never wider than the zoom shows. */
function brotes(angulo: number, n: number, compacto = false) {
  const largo = (n <= 2 ? 22 : n <= 4 ? 19 : n <= 6 ? 16 : 15) * (compacto ? 0.85 : 1);
  const desde = compacto ? GEO.brotes - 2 : GEO.brotes;
  const centro = desde + largo / 2;
  const paso = (((largo * ANCHO_BROTE + 2.2) / centro) * 180) / Math.PI;
  return Array.from({ length: n }, (_, j) => {
    const phi = angulo + (j - (n - 1) / 2) * paso;
    return { phi, largo, c: punto(centro, phi), base: punto(desde, phi), etiqueta: punto(desde + largo + 3.4, phi) };
  });
}
const ANCHO_BROTE = 0.64;
const rad = (g: number) => (g * Math.PI) / 180;
const r2 = (n: number) => Math.round(n * 100) / 100;
const punto = (r: number, g: number) => ({ x: 50 + r * Math.cos(rad(g)), y: 50 + r * Math.sin(rad(g)) });

/** A petal pointing at `angulo` (degrees, 0 = right, clockwise), as polygon points in its square box (0–100). It is
 *  drawn tip-up — base (50,100), tip (50,0), widest a third from the tip — then turned round the box's centre. */
function petalo(angulo: number, ancho: number): [number, number][] {
  const h = ancho * 50;
  const tramos: [number, number][][] = [
    [[50, 100], [50 + h * 0.35, 92], [50 + h * 1.05, 62], [50 + h, 38]],
    [[50 + h, 38], [50 + h * 0.95, 14], [50 + h * 0.45, 0], [50, 0]],
  ];
  const bez = (p: [number, number][], t: number): [number, number] => {
    const u = 1 - t;
    return [0, 1].map(k => u * u * u * p[0][k] + 3 * u * u * t * p[1][k] + 3 * u * t * t * p[2][k] + t * t * t * p[3][k]) as [number, number];
  };
  const derecha: [number, number][] = [];
  for (const tr of tramos) for (let i = derecha.length ? 1 : 0; i <= 10; i++) derecha.push(bez(tr, i / 10));
  const izquierda = derecha.slice(1, -1).reverse().map(([x, y]) => [100 - x, y] as [number, number]);
  const a = rad(angulo + 90), c = Math.cos(a), s = Math.sin(a);
  return [...derecha, ...izquierda].map(([x, y]) => [r2(50 + (x - 50) * c - (y - 50) * s), r2(50 + (x - 50) * s + (y - 50) * c)]);
}
const recorte = (pts: [number, number][]) => `polygon(${pts.map(([x, y]) => `${x}% ${y}%`).join(',')})`;

/** Where each area goes: pairs evenly spaced, the two of a pair `paso` degrees apart. Areas outside the pairs (a
 *  new one, some day) get a place of their own, so the flower stays symmetric with whatever there is. */
function colocar(secciones: Seccion[]) {
  const por = new Map(secciones.map(s => [s.area, s]));
  const usados = new Set<string>();
  const grupos: Seccion[][] = RAMILLETES.map(r => r.map(a => por.get(a)).filter((s): s is Seccion => {
    if (!s || usados.has(s.area)) return false;
    usados.add(s.area);
    return true;
  })).filter(g => g.length);
  for (const s of secciones) if (!usados.has(s.area)) { usados.add(s.area); grupos.push([s]); }
  const hueco = 360 / Math.max(grupos.length, 1);
  const paso = Math.min(GEO.paso, hueco * 0.45);
  return grupos.flatMap((g, k) => {
    const centro = -90 + hueco * k;
    return g.map((s, j) => ({ s, angulo: centro + (j - (g.length - 1) / 2) * paso, grupo: k, centroGrupo: centro, enGrupo: g.length }));
  });
}

/** Whether the screen is taller than wide (a phone held upright). */
function useVertical() {
  const consulta = '(orientation: portrait)';
  const [v, setV] = useState(() => typeof window !== 'undefined' && !!window.matchMedia?.(consulta).matches);
  useEffect(() => {
    const m = window.matchMedia?.(consulta);
    if (!m) return;
    const oir = () => setV(m.matches);
    m.addEventListener('change', oir);
    return () => m.removeEventListener('change', oir);
  }, []);
  return v;
}

const MOVIMIENTO = 'transition-[left,top,width,opacity,filter] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none';
const letra = (min: number, cqw: number, max: number): CSSProperties => ({ fontSize: `clamp(${min}px, ${cqw}cqw, ${max}px)` });

export default function PortadaDisenoTres({ grupos, beneficiarias, destino, nombreFila, estadoDe, textosDe, logo, marca, principios }: {
  grupos: GrupoPortada[];
  beneficiarias?: GrupoPortada[] | null;
  destino: (f: FilaPortada) => Destino | null;
  nombreFila: (f: FilaPortada) => string;
  estadoDe?: EstadoDe;
  textosDe?: TextosDe;
  /** The site's logo (`config.icono` of the root page), its name and its principles (`sitio.principios`). */
  logo?: string | null;
  marca: string;
  principios?: ConfigPrincipios | null;
}) {
  const secciones: Seccion[] = useMemo(() => grupos.map(g => {
    const area = areaDeIcono(g.icono || '', g.titulo);
    const info = AREAS[area];
    const filas = [...g.filas].sort((a, b) => (HERRAMIENTAS[a.id]?.orden ?? 99) - (HERRAMIENTAS[b.id]?.orden ?? 99) || a.orden - b.orden);
    const nombre = info?.nombre || sinInnovacion(g.titulo);
    return { id: `area-${plano(nombre)}`, area, nombre, corto: info?.corto || nombre, lema: info?.lema || '', vision: g.vision || null, filas };
  }), [grupos]);
  const lugares = useMemo(() => colocar(secciones), [secciones]);
  const lista = (principios?.lista || []).filter(p => p && p.titulo);

  const [elegida, setElegida] = useState<string | null>(() => {
    const h = typeof window === 'undefined' ? '' : decodeURIComponent(window.location.hash.slice(1));
    return secciones.some(s => s.id === h) ? h : null;
  });
  const [verPrincipios, setVerPrincipios] = useState(false);
  const modo: Modo = elegida ? 'area' : verPrincipios ? 'principios' : 'reposo';

  // The projects grow one frame after the petal is chosen, so they start at its tip and travel out.
  const [abierta, setAbierta] = useState(false);
  useEffect(() => {
    setAbierta(false);
    if (!elegida) return;
    let b = 0;
    const a = requestAnimationFrame(() => { b = requestAnimationFrame(() => setAbierta(true)); });
    return () => { cancelAnimationFrame(a); cancelAnimationFrame(b); };
  }, [elegida]);

  const elegir = (id: string | null) => {
    setElegida(id);
    if (id) setVerPrincipios(false);
    history.replaceState(history.state, '', `${window.location.pathname}${window.location.search}${id ? `#${id}` : ''}`);
  };
  useEffect(() => {
    if (modo === 'reposo') return;
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { elegir(null); setVerPrincipios(false); } };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [modo]);

  // «Tiene que aparecer ya precargada la imagen de lo que va a aparecer a continuación»: the photos of the projects
  // that have no drawing, at the size the petals ask for, as soon as the flower is on screen.
  useEffect(() => {
    const urls = secciones.flatMap(s => s.filas).filter(f => !HERRAMIENTAS[f.id] && f.pagina?.imagen).map(f => miniatura(f.pagina!.imagen!, 480));
    if (!urls.length) return;
    const ir = () => { for (const u of urls) { const im = new Image(); im.decoding = 'async'; im.src = u; } };
    const ric = (window as any).requestIdleCallback as ((f: () => void, o?: object) => number) | undefined;
    const id = ric ? ric(ir, { timeout: 1500 }) : window.setTimeout(ir, 300);
    return () => { const c = (window as any).cancelIdleCallback; if (ric && c) c(id); else window.clearTimeout(id); };
  }, [secciones]);

  const actual = lugares.find(l => l.s.id === elegida) || null;
  const total = secciones.reduce((n, s) => n + s.filas.length, 0);

  // The zoom: bring the point `foco` along the open petal to the middle of the stage, `zoom` times closer. On a
  // phone held upright the stage is as wide as the screen, so any zoom pushes the centre out sideways: there the
  // flower only slides towards the open side, far enough for its projects, and the centre stays on screen.
  const vertical = useVertical();
  const zoom = vertical ? 1 : GEO.zoom, foco = vertical ? 33 : GEO.foco;
  const f = actual ? punto(foco, actual.angulo) : { x: 50, y: 50 };
  const camara: CSSProperties = actual
    ? { transform: `translate(${r2(-zoom * (f.x - 50))}%, ${r2(-zoom * (f.y - 50))}%) scale(${zoom})` }
    : { transform: 'translate(0%, 0%) scale(1)' };

  return (
    <div data-diseno="3">
      <section aria-label="Áreas de innovación" className="relative ml-[calc(50%-50vw)] h-[calc(100svh-96px)] min-h-[440px] w-screen overflow-hidden [container-type:size]">
        <div className="absolute inset-0 grid place-items-center">
          <div className="relative aspect-square w-[min(calc(100cqw-1rem),calc(100cqh-1.5rem))] select-none [container-type:inline-size]">
            <div className="absolute inset-0 transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none" style={camara}>
              {/* The leaves behind each pair */}
              {[...new Map(lugares.filter(l => l.enGrupo > 1).map(l => [l.grupo, l])).values()].map(l => {
                const g = modo === 'principios' ? GEO.principios : GEO.reposo;
                // A leaf a little longer than the petals, behind the pair: its tip shows between them, its edges round them.
                const largo = g.largo * 1.03, c = punto(g.base + 1 + largo / 2, l.centroGrupo);
                return (
                  <div key={`hoja-${l.grupo}`} aria-hidden className={cn('pointer-events-none absolute aspect-square -translate-x-1/2 -translate-y-1/2 bg-emerald-100', MOVIMIENTO)}
                    style={{ left: `${c.x}%`, top: `${c.y}%`, width: `${largo}%`, clipPath: recorte(petalo(l.centroGrupo, 0.74)),
                      backgroundImage: `linear-gradient(${r2(l.centroGrupo + 90)}deg, transparent 45%, rgb(110 231 183 / 0.6))` }} data-hoja={l.grupo}>
                  </div>
                );
              })}

              {/* The petals: one per area */}
              {lugares.map(l => (
                <Petalo key={l.s.id} l={l} modo={modo} esta={actual?.s.id === l.s.id} elegir={elegir} />
              ))}

              {/* The open petal's projects: stems from its tip, then a petal each */}
              {actual && (() => {
                const sitios = brotes(actual.angulo, actual.s.filas.length, vertical);
                const punta = punto(GEO.reposo.base + GEO.reposo.largo, actual.angulo);
                const codo = punto(GEO.reposo.base + GEO.reposo.largo + 4, actual.angulo);
                return (<>
                  <svg viewBox="0 0 100 100" aria-hidden className={cn('pointer-events-none absolute inset-0 z-20 h-full w-full overflow-visible', tono(actual.s.area).texto)}>
                    {sitios.map((b, j) => (
                      <path key={j} d={`M${r2(punta.x)},${r2(punta.y)} Q${r2(codo.x)},${r2(codo.y)} ${r2(b.base.x)},${r2(b.base.y)}`} fill="none" stroke="currentColor"
                        strokeWidth={0.45} strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={abierta ? 0 : 1} opacity={0.7}
                        style={{ transition: 'stroke-dashoffset 500ms cubic-bezier(0.22,1,0.36,1)', transitionDelay: abierta ? `${40 + j * 60}ms` : '0ms' }} />
                    ))}
                  </svg>
                  {actual.s.filas.map((fila, j) => (
                    <Proyecto key={`${actual.s.id}-${fila.id}`} fila={fila} j={j} sitio={sitios[j]} desde={punta} area={actual.s.area}
                      abierta={abierta} destino={destino} nombreFila={nombreFila} estadoDe={estadoDe} textosDe={textosDe} />
                  ))}
                </>);
              })()}

              {/* The centre */}
              <Centro modo={modo} logo={logo} marca={marca} principios={lista} titulo={principios?.titulo}
                alPulsar={() => { if (elegida) elegir(null); else setVerPrincipios(v => !v); }} />
            </div>
          </div>
        </div>

        {/* Where you are, in a corner: nothing beside the flower */}
        <Rotulo modo={modo} s={actual?.s || null} secciones={secciones.length} total={total} principios={principios} volver={() => { elegir(null); setVerPrincipios(false); }} />
      </section>
      {!!beneficiarias?.length && <div className="pb-10"><Beneficiarias grupos={beneficiarias} destino={destino} nombreFila={nombreFila} /></div>}
    </div>
  );
}

// ── A petal: the area's scene through a petal-shaped window, its name near the tip ──
function Petalo({ l, modo, esta, elegir }: {
  l: ReturnType<typeof colocar>[number]; modo: Modo; esta: boolean; elegir: (id: string | null) => void;
}) {
  const g = modo === 'principios' ? GEO.principios : GEO.reposo;
  const largo = esta ? g.largo + 2 : g.largo;
  const c = punto(g.base + largo / 2, l.angulo);
  const et = punto(g.base + largo * (modo === 'principios' ? 0.62 : 0.77), l.angulo);
  const pts = useMemo(() => petalo(l.angulo, GEO.ancho), [l.angulo]);
  const apagado = modo === 'area' && !esta;
  const t = tono(l.s.area);
  const n = l.s.filas.length;
  const etiqueta = esta ? `${l.s.nombre}: cerrar y volver a toda la flor` : `${l.s.nombre}: ver ${n} ${n === 1 ? 'proyecto' : 'proyectos'}`;
  const empuje = { '--dx': `${r2(Math.cos(rad(l.angulo)) * 1.6)}%`, '--dy': `${r2(Math.sin(rad(l.angulo)) * 1.6)}%` } as CSSProperties;
  return (
    <>
      {/* The box is square and overlaps its neighbours, so only the petal itself takes the pointer: the clip-path is on
          the button (clipping its hit area too) and the shadow on the box around it (a filter on the button would be
          cut away by its own clip). */}
      <div className={cn('pointer-events-none absolute aspect-square -translate-x-1/2 -translate-y-1/2 [filter:drop-shadow(0_6px_12px_rgb(15_23_42/0.16))]', MOVIMIENTO, esta ? 'z-20' : 'z-10')}
        style={{ left: `${c.x}%`, top: `${c.y}%`, width: `${largo}%`, opacity: apagado ? 0.72 : 1 }}>
        <button type="button" onClick={() => elegir(esta ? null : l.s.id)} aria-label={etiqueta} aria-expanded={esta} data-petalo={l.s.area}
          className={cn('group pointer-events-auto absolute inset-0 block outline-none transition-[transform,filter] duration-300 hover:[transform:translate(var(--dx),var(--dy))_scale(1.04)] focus-visible:[transform:translate(var(--dx),var(--dy))_scale(1.04)] motion-reduce:transition-none motion-reduce:hover:transform-none',
            FONDO_ESCENA[l.s.area] || FONDO_ESCENA.informatica, apagado && 'saturate-[0.55]')}
          style={{ ...empuje, clipPath: recorte(pts) }}>
          <EscenaArea area={l.s.area} />
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden className="pointer-events-none absolute inset-0 h-full w-full">
            <polygon points={pts.map(p => p.join(',')).join(' ')} fill="none" vectorEffect="non-scaling-stroke"
              className={cn('stroke-white group-focus-visible:stroke-slate-900', esta && 'stroke-slate-900')} strokeWidth={esta ? 5 : 4} />
          </svg>
        </button>
      </div>
      {/* The name, near the tip: horizontal, so it reads the same on every petal */}
      <button type="button" tabIndex={-1} aria-hidden onClick={() => elegir(esta ? null : l.s.id)}
        className={cn('absolute z-20 inline-flex -translate-x-1/2 -translate-y-1/2 items-center gap-[0.35em] whitespace-nowrap rounded-full bg-white/95 py-[0.25em] pl-[0.3em] pr-[0.7em] font-extrabold shadow-md ring-1 ring-black/5', MOVIMIENTO, t.texto)}
        style={{ left: `${et.x}%`, top: `${et.y}%`, opacity: apagado ? 0.8 : 1, ...letra(9, modo === 'principios' ? 1.25 : 1.55, 15) }}>
        <IconoArea area={l.s.area} className="h-[1.5em] w-[1.5em] shrink-0" />{modo === 'principios' || l.s.corto.length > 12 ? l.s.corto : l.s.nombre}
      </button>
    </>
  );
}

// ── A project of the open area: a smaller petal from the tip of the area's petal ──
function Proyecto({ fila, j, sitio, desde, area, abierta, destino, nombreFila, estadoDe, textosDe }: {
  fila: FilaPortada; j: number; sitio: ReturnType<typeof brotes>[number]; desde: { x: number; y: number }; area: string; abierta: boolean;
  destino: (f: FilaPortada) => Destino | null; nombreFila: (f: FilaPortada) => string; estadoDe?: EstadoDe; textosDe?: TextosDe;
}) {
  const { phi, largo, c, etiqueta: et } = sitio;
  const punta = desde;
  const pts = useMemo(() => petalo(phi, ANCHO_BROTE), [phi]);

  const h = HERRAMIENTAS[fila.id];
  const tx = textosDe?.(fila);
  const titulo = tx?.titulo || h?.titulo || nombreFila(fila);
  const estado = estadoDe?.(fila) || null;
  const img = fila.pagina?.imagen || null;
  const enc = fila.pagina?.encuadre;
  const espera = abierta ? `${80 + j * 70}ms` : '0ms';
  const caja: CSSProperties = abierta
    ? { left: `${r2(c.x)}%`, top: `${r2(c.y)}%`, width: `${largo}%`, opacity: 1, transitionDelay: espera }
    : { left: `${r2(punta.x)}%`, top: `${r2(punta.y)}%`, width: '0%', opacity: 0 };
  const dibujo: ReactNode = h
    ? <span className={cn('absolute inset-0', h.fondo)}><span className="absolute inset-y-0 left-[-75%] w-[250%]"><h.Visual /></span></span>
    : img
      ? <img src={miniatura(img, 480)} alt="" decoding="async" draggable={false} className="absolute inset-0 h-full w-full object-cover" style={{ objectPosition: `${enc?.x ?? 50}% ${enc?.y ?? 40}%` }} />
      : <span className={cn('absolute inset-0 grid place-items-center', FONDO_ESCENA[area])}><IconoArea area={area} className="h-1/3 w-1/3" /></span>;
  const d = destino(fila);
  const etiqueta = `${titulo}${estado ? ` (${estado.label})` : ''}`;
  return (
    <>
      <div className={cn('pointer-events-none absolute z-30 aspect-square -translate-x-1/2 -translate-y-1/2 [filter:drop-shadow(0_5px_10px_rgb(15_23_42/0.2))]', MOVIMIENTO)} style={caja}>
        <Enlace destino={d} etiqueta={etiqueta} titulo={tx?.frase || h?.texto || fila.pagina?.descripcion || undefined} recorte={recorte(pts)}
          className="group pointer-events-auto absolute inset-0 block overflow-hidden outline-none transition-transform duration-300 hover:scale-[1.08] focus-visible:scale-[1.08] motion-reduce:transition-none motion-reduce:hover:scale-100">
          {dibujo}
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden className="pointer-events-none absolute inset-0 h-full w-full">
            <polygon points={pts.map(p => p.join(',')).join(' ')} fill="none" vectorEffect="non-scaling-stroke" className="stroke-white group-focus-visible:stroke-slate-900" strokeWidth={4} />
          </svg>
        </Enlace>
      </div>
      <span aria-hidden className={cn('pointer-events-none absolute z-30 w-max max-w-[17%] -translate-x-1/2 -translate-y-1/2 rounded-xl bg-white/95 px-[0.55em] py-[0.25em] text-center font-bold leading-tight text-slate-800 shadow-md ring-1 ring-black/5', MOVIMIENTO)}
        style={{ left: `${r2(abierta ? et.x : punta.x)}%`, top: `${r2(abierta ? et.y : punta.y)}%`, opacity: abierta ? 1 : 0, transitionDelay: espera, ...letra(8, 1.2, 13) }}>
        <span className="line-clamp-2">
          {estado && <span className="mr-[0.3em] inline-block h-[0.6em] w-[0.6em] rounded-full align-[0.05em]" style={{ background: estado.color || '#94a3b8' }} />}
          {titulo}
        </span>
      </span>
    </>
  );
}

function Enlace({ destino, etiqueta, titulo, recorte: clip, className, children }: { destino: Destino | null; etiqueta: string; titulo?: string; recorte?: string; className?: string; children: ReactNode }) {
  const style = clip ? { clipPath: clip } : undefined;
  if (!destino) return <span className={className} style={style} title={titulo} aria-label={etiqueta} role="img">{children}</span>;
  return destino.fuera
    ? <a href={destino.href} className={className} style={style} aria-label={`${etiqueta}: ver más`} title={titulo}>{children}</a>
    : <Link to={destino.href} className={className} style={style} aria-label={`${etiqueta}: ver más`} title={titulo}>{children}</Link>;
}

// ── The centre: the logo and «Principios»; pressed, it grows and shows the four principles ──
function Centro({ modo, logo, marca, principios, titulo, alPulsar }: {
  modo: Modo; logo?: string | null; marca: string; principios: { id: string; icono?: string; titulo: string; resumen?: string }[]; titulo?: string; alPulsar: () => void;
}) {
  const abierto = modo === 'principios';
  const r = abierto ? GEO.principios.centro : GEO.reposo.centro;
  const imagen = logo && /^(https?:|\/)/.test(logo) ? miniatura(logo, 256) : null;
  const marcaLogo = imagen
    ? <img src={imagen} alt="" className="h-full w-full object-contain" draggable={false} />
    : <span className="font-black text-slate-900" style={letra(10, 2.4, 22)}>{logo || marca}</span>;
  // Quarters clockwise from the top left, the reading order of the list.
  const cuartos = [{ x: 30, y: 31 }, { x: 70, y: 31 }, { x: 70, y: 69 }, { x: 30, y: 69 }];
  const tintes = ['fill-sky-50', 'fill-emerald-50', 'fill-amber-50', 'fill-violet-50'];
  return (
    <div className={cn('absolute left-1/2 top-1/2 z-40 aspect-square -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow-xl ring-1 ring-slate-200', MOVIMIENTO)}
      style={{ width: `${r * 2}%` }} data-centro={modo}>
      {/* At rest (and with an area open): the logo and the way into the principles, or back to the whole flower */}
      <button type="button" onClick={alPulsar} tabIndex={abierto ? -1 : 0} aria-hidden={abierto || undefined}
        aria-label={modo === 'area' ? 'Volver a toda la flor' : `${titulo || 'Nuestros principios'}: abrir`}
        className={cn('absolute inset-0 flex flex-col items-center justify-center gap-[5%] rounded-full outline-none transition-opacity duration-300 focus-visible:ring-4 focus-visible:ring-slate-900',
          abierto ? 'pointer-events-none opacity-0' : 'opacity-100')}>
        <span className="block aspect-square w-[52%]">{marcaLogo}</span>
        <span className="inline-flex items-center gap-[0.4em] rounded-full bg-slate-900 px-[0.8em] py-[0.3em] font-bold text-white shadow" style={letra(8.5, 1.35, 14)}>
          {modo === 'area' ? <><ArrowLeft className="h-[1.1em] w-[1.1em]" />Toda la flor</> : 'Principios'}
        </span>
      </button>

      {/* Open: the four principles, each in its quarter */}
      <div className={cn('absolute inset-0 overflow-hidden rounded-full transition-opacity duration-500', abierto ? 'opacity-100 delay-200' : 'pointer-events-none opacity-0')} aria-hidden={!abierto || undefined}>
        <svg viewBox="0 0 100 100" aria-hidden className="absolute inset-0 h-full w-full">
          {[0, 1, 2, 3].map(k => {
            const a0 = -180 + k * 90, a1 = a0 + 90;
            const p0 = { x: 50 + 50 * Math.cos(rad(a0)), y: 50 + 50 * Math.sin(rad(a0)) }, p1 = { x: 50 + 50 * Math.cos(rad(a1)), y: 50 + 50 * Math.sin(rad(a1)) };
            return <path key={k} d={`M50,50 L${r2(p0.x)},${r2(p0.y)} A50,50 0 0 1 ${r2(p1.x)},${r2(p1.y)}z`} className={tintes[k]} />;
          })}
          <path d="M50,0 V100 M0,50 H100" className="stroke-white" strokeWidth={1.2} />
        </svg>
        <h2 className="sr-only">{titulo || 'Nuestros principios'}</h2>
        <ol className="list-none p-0">
          {principios.slice(0, 4).map((p, k) => {
            const { Dibujo, numero } = DIBUJOS[p.icono || ''] || DIBUJOS.escalas;
            return (
              <li key={p.id || k} className="absolute flex w-[34%] -translate-x-1/2 -translate-y-1/2 flex-col items-center text-center"
                style={{ left: `${cuartos[k].x}%`, top: `${cuartos[k].y}%` }} data-principio={p.icono}>
                <span className="block aspect-[320/128] w-full"><Dibujo /></span>
                <span className={cn('mt-[4%] font-black leading-tight', numero)} style={letra(8.5, 1.45, 17)}>{p.titulo}</span>
                {p.resumen && <span className="mt-[3%] hidden leading-snug text-slate-600 @min-[34rem]:line-clamp-3" style={letra(8, 1.05, 13.5)}>{p.resumen}</span>}
              </li>
            );
          })}
        </ol>
        {/* The small logo in the middle closes them */}
        <button type="button" onClick={alPulsar} tabIndex={abierto ? 0 : -1} aria-label="Cerrar los principios"
          className="group absolute left-1/2 top-1/2 grid aspect-square w-[20%] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white shadow-lg ring-1 ring-slate-200 outline-none transition-transform hover:scale-105 focus-visible:ring-4 focus-visible:ring-slate-900">
          <span className="block aspect-square w-[64%] transition-opacity group-hover:opacity-0">{marcaLogo}</span>
          <X className="absolute h-[40%] w-[40%] text-slate-700 opacity-0 transition-opacity group-hover:opacity-100" aria-hidden />
        </button>
      </div>
    </div>
  );
}

// ── The caption in the corner: at rest a hint, with an area open its name and vision, with the principles their title ──
function Rotulo({ modo, s, secciones, total, principios, volver }: {
  modo: Modo; s: Seccion | null; secciones: number; total: number; principios?: ConfigPrincipios | null; volver: () => void;
}) {
  const caja = 'pointer-events-auto max-w-sm rounded-2xl bg-white/90 px-4 py-3 shadow-lg ring-1 ring-slate-200 backdrop-blur';
  return (
    <div className="pointer-events-none absolute inset-x-3 bottom-3 z-50 flex justify-center sm:inset-x-auto sm:bottom-5 sm:left-5 sm:justify-start" aria-live="polite">
      {modo === 'area' && s ? (
        <div className={caja} data-rotulo="area">
          <p className={cn('flex items-center gap-2 text-lg font-extrabold tracking-tight', tono(s.area).texto)}>
            <IconoArea area={s.area} className="h-7 w-7 shrink-0" />{s.nombre}
            <span className="text-sm font-semibold text-slate-400">· {s.filas.length} {s.filas.length === 1 ? 'proyecto' : 'proyectos'}</span>
          </p>
          {(s.vision?.texto || s.lema) && <p className="mt-1 line-clamp-3 text-sm leading-snug text-slate-600">{s.vision?.texto || s.lema}</p>}
          <button type="button" onClick={volver} className="mt-2 inline-flex items-center gap-1.5 rounded-full text-sm font-bold text-slate-700 underline-offset-2 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-slate-900">
            <ArrowLeft className="h-4 w-4" />Toda la flor
          </button>
        </div>
      ) : modo === 'principios' ? (
        <div className={caja} data-rotulo="principios">
          <p className="text-lg font-extrabold tracking-tight text-slate-900">{principios?.titulo || 'Nuestros principios'}</p>
          {principios?.texto && <p className="mt-1 line-clamp-3 text-sm leading-snug text-slate-600">{principios.texto}</p>}
          <button type="button" onClick={volver} className="mt-2 inline-flex items-center gap-1.5 text-sm font-bold text-slate-700 underline-offset-2 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-slate-900">
            <ArrowLeft className="h-4 w-4" />Toda la flor
          </button>
        </div>
      ) : (
        <p className="rounded-full bg-white/80 px-3 py-1.5 text-center text-[13px] font-semibold text-slate-500 shadow-sm ring-1 ring-slate-200 backdrop-blur" data-rotulo="reposo">
          {secciones} áreas, {total} proyectos · pulsa un pétalo para ver sus proyectos
        </p>
      )}
    </div>
  );
}
