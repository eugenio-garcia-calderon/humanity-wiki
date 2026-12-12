import { lazy, Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as EventoPuntero, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { cn } from '../../../utils/cn';
import { miniatura } from '../../../utils/miniatura';
import { HERRAMIENTAS, AREAS, areaDeIcono } from '../disenoUno/herramientas';
import { plano, sinInnovacion, type Destino, type FilaPortada, type GrupoPortada, type TextosTarjeta, type VisionArea } from '../disenoUno/PortadaDisenoUno';
import type { ConfigPrincipios } from '../PrincipiosSitio';
import type { EstadoTarjeta } from '../../tablas/TarjetaPortada';
import { EmblemaArea, EmblemaPrincipio } from './emblemas';
import type { DatosPortada } from '../portadaEscaparate';

// The communities map carries d3-geo and the dot map: it loads on its own, after the flower.
const MapaComunidades = lazy(() => import('./MapaComunidades'));

// ============================================================================
// DISEÑO 3 DE LA PORTADA DE luzhumanidad.com: LA FLOR DE LAS ÁREAS (2026-12-12, Eugenio)
// ============================================================================
// First version (morning): a permaculture wheel as the model, the centre with the principles, a petal that opens
// into its projects with a zoom, the areas in pairs of affinity, «que ocupe toda la pantalla».
// Second version (afternoon), on what he saw:
//  · «al hacer hover sobre el centro, en principios, se expanda y que el círculo sea concéntrico con el logo…
//    principios tiene que ir encima del logo… el logo un poco más grande» → the logo sits exactly in the middle,
//    bigger, with «Principios» curved above it; hovering (or tapping) the centre grows the circle round the logo.
//  · «colores acordes a los colores del logo… menos colores… morado y amarillo… el verde de forma más simple» →
//    three inks taken from the logo's own pixels (`MARCA`), and one green for the leaves.
//  · «ilustraciones mucho más simples… que no aparezcan cortadas por la forma del pétalo» → `emblemas.tsx`.
//  · «que los pétalos no se superpongan… cada uno tenga su espacio» → each petal is a drop: a round head and a tail
//    to the centre, sized so neighbours never touch (two heads of a pair are 31° apart: 2·36.5·sin 15.5° = 19.5 >
//    2·8.5). A round head also means its content can stand upright whichever way the petal points.
//  · «no pongas el icono, pon solo la palabra… más grande y centrada… el dibujo alrededor… que al traducirlo funcione
//    bien» → the word is HTML in the middle of the head, shrinking to fit when a translation is longer (`Ajustado`).
//  · «los subpétalos más grandes y que nazcan como algo biológico… como una nueva flor que se abre» → the chosen
//    head becomes the heart of a new flower: its projects open round it as drops, from small and turned to full
//    size, one after another; no lines. Their pictures are whole (fitted inside the round head, never cropped) and
//    toned in the logo's purple and cream so they belong to the same drawing.
//
// Geometry in % of a square stage (left/top/width), so it is one drawing at any size; text in `cqi`/`cqw`.

type EstadoDe = (f: FilaPortada) => EstadoTarjeta | null;
type TextosDe = (f: FilaPortada) => TextosTarjeta;
type Seccion = { id: string; area: string; nombre: string; corto: string; lema: string; vision: VisionArea | null; filas: FilaPortada[] };
type Modo = 'reposo' | 'principios' | 'area';
type Pt = { x: number; y: number };

/** The inks, sampled from the logo (`config.icono` of the root page): its purple rgb(46 34 92) and yellow rgb(252 228 56),
 *  a cream and a lavender made from them, and one green. Set once on the design's root; everything inside uses them. */
const MARCA = {
  '--morado': 'rgb(46 34 92)',
  '--amarillo': 'rgb(252 228 56)',
  '--amarillo-claro': 'rgb(254 243 170)',
  '--crema': 'rgb(255 251 234)',
  '--lavanda': 'rgb(240 237 250)',
  '--verde': 'rgb(92 164 108)',
  '--verde-claro': 'rgb(208 232 200)',
} as CSSProperties;

/** The pairs of affinity, round the flower from the top, clockwise. Neighbours across a gap are related too. */
const RAMILLETES: string[][] = [
  ['energia', 'movilidad'],
  ['informatica', 'economia'],
  ['politica', 'seguridad'],
  ['conciencia', 'salud'],
  ['agricultura', 'vivienda'],
];

const GEO = {
  centro: 12.5,        // the centre's radius at rest
  centroAbierto: 31,   // …and with the principles open
  logo: 7.6,           // the logo's radius: the same in both, so the circle grows round it
  cabeza: 36.5,        // where a petal's head is centred
  radio: 8.5,          // a petal's head
  punta: 14,           // where its tail ends, under the centre
  paso: 31,            // degrees between the two petals of a pair
  fuera: 43.5,         // with the principles open: heads step out to here…
  escalaFuera: 0.48,   // …this much smaller
  nucleo: 9.8,         // the chosen head, as the heart of its new flower
  foco: 44,            // with an area open the camera centres here, along the petal…
  zoom: 1.36,          // …this close
  zoomVertical: 1.28,  // a phone held upright: a little less, so the centre stays on screen
};
const rad = (g: number) => (g * Math.PI) / 180;
const r2 = (n: number) => Math.round(n * 100) / 100;
const punto = (r: number, g: number, c: Pt = { x: 50, y: 50 }): Pt => ({ x: c.x + r * Math.cos(rad(g)), y: c.y + r * Math.sin(rad(g)) });

/** A drop from its tail `P` to its round head (centre `H`, radius `rho`), drawn in a square box centred on `C` with
 *  side `lado` (box coordinates 0–100). The sides are tangent to the head and a little hollow, like a petal's. */
function gota(P: Pt, H: Pt, rho: number, C: Pt, lado: number): string {
  const k = 100 / lado;
  const loc = (q: Pt) => `${r2(50 + (q.x - C.x) * k)},${r2(50 + (q.y - C.y) * k)}`;
  const dx = H.x - P.x, dy = H.y - P.y, L = Math.hypot(dx, dy);
  const u = { x: dx / L, y: dy / L }, n = { x: -u.y, y: u.x };
  const g = Math.asin(Math.min(0.97, rho / L));
  const tangente = (s: number): Pt => ({ x: H.x - rho * Math.sin(g) * u.x + s * rho * Math.cos(g) * n.x, y: H.y - rho * Math.sin(g) * u.y + s * rho * Math.cos(g) * n.y });
  const T1 = tangente(1), T2 = tangente(-1);
  const hueco = (T: Pt): Pt => {
    const M = { x: (P.x + T.x) / 2, y: (P.y + T.y) / 2 };
    const a = (M.x - P.x) * u.x + (M.y - P.y) * u.y;
    const E = { x: P.x + u.x * a, y: P.y + u.y * a };
    return { x: E.x + (M.x - E.x) * 0.78, y: E.y + (M.y - E.y) * 0.78 };
  };
  const rr = r2(rho * k);
  return `M${loc(P)} Q${loc(hueco(T1))} ${loc(T1)} A${rr},${rr} 0 1 0 ${loc(T2)} Q${loc(hueco(T2))} ${loc(P)} Z`;
}
/** The square box that holds a drop: centred between its tail and the far side of its head. */
function cajaDe(P: Pt, H: Pt, rho: number) {
  const L = Math.hypot(H.x - P.x, H.y - P.y);
  const u = { x: (H.x - P.x) / L, y: (H.y - P.y) / L };
  const F = { x: H.x + u.x * rho, y: H.y + u.y * rho };
  return { c: { x: (P.x + F.x) / 2, y: (P.y + F.y) / 2 }, lado: (L + rho) * 1.04 };
}

/** Where each area goes: pairs evenly spaced, the two of a pair `paso` degrees apart. An area outside the pairs (a new
 *  one, some day) gets a place of its own, so the flower stays symmetric with whatever there is. */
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
type Lugar = ReturnType<typeof colocar>[number];

/** The new flower of an open area: its projects round the chosen head. Up to four open outwards like a fan; five or
 *  more go most of the way round, never towards the centre of the big flower. Spaced so their heads never touch. */
function nuevaFlor(H: Pt, angulo: number, n: number) {
  const rho = n <= 1 ? 12 : n === 2 ? 11.5 : n === 3 ? 11 : n === 4 ? 10.3 : n === 5 ? 9.5 : n === 6 ? 8.8 : 8.2;
  const paso = n <= 1 ? 0 : n <= 4 ? 58 : 240 / (n - 1);
  const d = Math.max(GEO.nucleo + rho + 1.6, n <= 1 ? 0 : (2 * rho + 1.4) / (2 * Math.sin(rad(paso / 2))));
  return Array.from({ length: n }, (_, j) => {
    const phi = angulo + (j - (n - 1) / 2) * paso;
    const Hj = punto(d, phi, H), P = punto(GEO.nucleo * 0.45, phi, H);
    return { phi, rho, H: Hj, P, ...cajaDe(P, Hj, rho) };
  });
}

const MOVIMIENTO = 'transition-[left,top,width,opacity] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none';

/** A word that shrinks to fit its box, now and whenever its text changes (the site's translator replaces text in
 *  place) or its box changes size. `base` is its size when it fits; `lineas`, how many lines it may take. */
function Ajustado({ children, base, lineas = 1, className }: { children: ReactNode; base: string; lineas?: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ajustar = () => {
      let k = 1;
      el.style.setProperty('--k', '1');
      for (let i = 0; i < 14; i++) {
        const lh = parseFloat(getComputedStyle(el).lineHeight) || 16;
        if (el.scrollWidth <= el.clientWidth + 1 && el.scrollHeight <= lh * lineas + 2) break;
        k *= 0.9; el.style.setProperty('--k', String(r2(k)));
      }
    };
    ajustar();
    const ro = new ResizeObserver(ajustar);
    if (el.parentElement) ro.observe(el.parentElement);
    const mo = new MutationObserver(ajustar);
    mo.observe(el, { characterData: true, childList: true, subtree: true });
    return () => { ro.disconnect(); mo.disconnect(); };
  }, []);
  return (
    <span ref={ref} className={cn('block w-full [overflow-wrap:normal] [text-wrap:balance]', className)}
      style={{ fontSize: `calc(${base} * var(--k, 1))`, lineHeight: 1.08 }}>{children}</span>
  );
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

export default function PortadaDisenoTres({ grupos, beneficiarias, destino, nombreFila, estadoDe, textosDe, logo, marca, principios, portada }: {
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
  /** The home-page data (`/api/sitio/portada`): where each community is, for the map. */
  portada?: DatosPortada | null;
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

  // The new flower opens one frame after the area is chosen, so its petals start small at the heart and unfold.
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
  // without a drawing, at the size the new flower asks for, as soon as the flower is on screen.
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

  // The camera: bring the point `foco` along the open petal to the middle of the stage, `zoom` times closer.
  const vertical = useVertical();
  const zoom = vertical ? GEO.zoomVertical : GEO.zoom;
  const f = actual ? punto(GEO.foco, actual.angulo) : { x: 50, y: 50 };
  const camara: CSSProperties = actual
    ? { transform: `translate(${r2(-zoom * (f.x - 50))}%, ${r2(-zoom * (f.y - 50))}%) scale(${zoom})` }
    : { transform: 'translate(0%, 0%) scale(1)' };

  return (
    <div data-diseno="3" style={MARCA}>
      {/* The tone of the projects' pictures: their light to cream, their dark to the logo's purple. */}
      <svg width="0" height="0" aria-hidden className="absolute">
        <filter id="luz-duotono" colorInterpolationFilters="sRGB">
          <feColorMatrix type="matrix" values="0.2126 0.7152 0.0722 0 0 0.2126 0.7152 0.0722 0 0 0.2126 0.7152 0.0722 0 0 0 0 0 1 0" />
          <feComponentTransfer>
            <feFuncR type="table" tableValues="0.18 0.62 1" />
            <feFuncG type="table" tableValues="0.133 0.5 0.985" />
            <feFuncB type="table" tableValues="0.36 0.62 0.92" />
          </feComponentTransfer>
        </filter>
      </svg>
      <section aria-label="Áreas de innovación" className="relative ml-[calc(50%-50vw)] h-[calc(100svh-96px)] min-h-[440px] w-screen overflow-hidden [container-type:size]">
        <div className="absolute inset-0 grid place-items-center">
          <div className="relative aspect-square w-[min(calc(100cqw-1rem),calc(100cqh-1.5rem))] select-none [container-type:inline-size]">
            <div className="absolute inset-0 transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none" style={camara}>
              {/* The leaves: one behind each pair, the green kept simple */}
              {[...new Map(lugares.filter(l => l.enGrupo > 1).map(l => [l.grupo, l])).values()].map(l => (
                <Hoja key={`hoja-${l.grupo}`} angulo={l.centroGrupo} modo={modo} />
              ))}

              {lugares.map(l => <Petalo key={l.s.id} l={l} modo={modo} esta={actual?.s.id === l.s.id} elegir={elegir} />)}

              {actual && nuevaFlor(punto(GEO.cabeza, actual.angulo), actual.angulo, actual.s.filas.length).map((sitio, j) => (
                <Proyecto key={`${actual.s.id}-${actual.s.filas[j].id}`} fila={actual.s.filas[j]} j={j} sitio={sitio} nucleo={punto(GEO.cabeza, actual.angulo)}
                  abierta={abierta} destino={destino} nombreFila={nombreFila} estadoDe={estadoDe} textosDe={textosDe} />
              ))}

              <Centro modo={modo} logo={logo} marca={marca} principios={lista} titulo={principios?.titulo}
                abrir={() => setVerPrincipios(true)} cerrar={() => setVerPrincipios(false)} volver={() => elegir(null)} />
            </div>
          </div>
        </div>

        {/* Where you are, in a corner: nothing beside the flower */}
        <Rotulo modo={modo} s={actual?.s || null} secciones={secciones.length} total={total} principios={principios} volver={() => { elegir(null); setVerPrincipios(false); }} />
      </section>
      {!!beneficiarias?.length && (
        <div className="pb-10">
          <Suspense fallback={<div className="mt-14 aspect-[1000/600] rounded-[2.25rem] bg-[var(--morado)]/90 sm:mt-20" aria-hidden />}>
            <MapaComunidades grupos={beneficiarias} portada={portada} destino={destino} nombreFila={nombreFila} />
          </Suspense>
        </div>
      )}
    </div>
  );
}

/** A leaf behind a pair: a drop a little wider than the gap between them, in the one light green. */
function Hoja({ angulo, modo }: { angulo: number; modo: Modo }) {
  const fuera = modo === 'principios';
  const H = punto(fuera ? GEO.fuera - 1 : GEO.cabeza - 3, angulo), rho = (fuera ? GEO.escalaFuera : 1) * 11.5;
  const P = punto(fuera ? GEO.centroAbierto - 0.5 : GEO.punta + 1, angulo);
  const { c, lado } = cajaDe(P, H, rho);
  const d = useMemo(() => gota(P, H, rho, c, lado), [P.x, P.y, H.x, H.y, rho]);
  return (
    <div aria-hidden className={cn('pointer-events-none absolute aspect-square -translate-x-1/2 -translate-y-1/2', MOVIMIENTO, modo === 'area' && 'opacity-40', fuera && 'opacity-0')}
      style={{ left: `${r2(c.x)}%`, top: `${r2(c.y)}%`, width: `${r2(lado)}%` }}>
      <svg viewBox="0 0 100 100" className="h-full w-full overflow-visible"><path d={d} className="fill-[var(--verde-claro)]" /></svg>
    </div>
  );
}

// ── A petal: a drop whose round head holds the area's word and its emblem ──
function Petalo({ l, modo, esta, elegir }: { l: Lugar; modo: Modo; esta: boolean; elegir: (id: string | null) => void }) {
  // The drop is computed once at rest; with the principles open the same drop is placed further out and smaller.
  const H0 = punto(GEO.cabeza, l.angulo), P0 = punto(GEO.punta, l.angulo);
  const caja0 = cajaDe(P0, H0, GEO.radio);
  const d = useMemo(() => gota(P0, H0, GEO.radio, caja0.c, caja0.lado), [l.angulo]);
  const fuera = modo === 'principios';
  const k = fuera ? GEO.escalaFuera : 1;
  const H = fuera ? punto(GEO.fuera, l.angulo) : H0;
  const c = { x: H.x + (caja0.c.x - H0.x) * k, y: H.y + (caja0.c.y - H0.y) * k };
  const lado = caja0.lado * k;
  const radio = esta ? GEO.nucleo : GEO.radio * k;
  const apagado = modo === 'area' && !esta;
  const n = l.s.filas.length;
  const etiqueta = esta ? `${l.s.nombre}: cerrar y volver a toda la flor` : `${l.s.nombre}: ver ${n} ${n === 1 ? 'proyecto' : 'proyectos'}`;
  const empuje = { '--dx': `${r2(Math.cos(rad(l.angulo)) * 1.3)}%`, '--dy': `${r2(Math.sin(rad(l.angulo)) * 1.3)}%` } as CSSProperties;
  const pulsar = () => elegir(esta ? null : l.s.id);
  const nombre = l.s.nombre.length > 14 ? l.s.corto : l.s.nombre;
  return (
    <div className={cn('group pointer-events-none absolute inset-0', esta ? 'z-30' : 'z-10')} style={empuje} data-area={l.s.area}>
      <div className={cn('absolute aspect-square -translate-x-1/2 -translate-y-1/2 transition-[left,top,width,opacity,transform] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:[transform:translate(var(--dx),var(--dy))] motion-reduce:transition-none',
        apagado && 'opacity-35')}
        style={{ left: `${r2(c.x)}%`, top: `${r2(c.y)}%`, width: `${r2(lado)}%` }}>
        <svg viewBox="0 0 100 100" className="h-full w-full overflow-visible [filter:drop-shadow(0_4px_8px_rgb(46_34_92/0.12))]">
          <path d={d} onClick={pulsar} className={cn('pointer-events-auto cursor-pointer stroke-[var(--morado)] transition-colors duration-300',
            esta ? 'fill-[var(--amarillo)]' : 'fill-[var(--crema)] group-hover:fill-[var(--amarillo-claro)]')} strokeWidth={1.4} vectorEffect="non-scaling-stroke" />
        </svg>
      </div>
      {/* The head: the word in the middle, the emblem round it. The whole circle is the button. */}
      <button type="button" onClick={pulsar} aria-label={etiqueta} aria-expanded={esta} data-petalo={l.s.area}
        className={cn('pointer-events-auto absolute aspect-square -translate-x-1/2 -translate-y-1/2 rounded-full outline-none [container-type:inline-size] transition-[left,top,width,opacity,transform,box-shadow] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:[transform:translate(var(--dx),var(--dy))] focus-visible:ring-4 focus-visible:ring-[var(--morado)] motion-reduce:transition-none',
          esta && 'bg-[var(--amarillo)] shadow-xl ring-2 ring-[var(--morado)]', apagado && 'opacity-35')}
        style={{ left: `${r2(H.x)}%`, top: `${r2(H.y)}%`, width: `${r2(radio * 2)}%` }}>
        <span className="absolute inset-[7%]"><EmblemaArea area={l.s.area} /></span>
        <span className="absolute inset-x-[9%] top-1/2 -translate-y-1/2 text-center font-black tracking-tight text-[var(--morado)]">
          <Ajustado base="16cqi" lineas={2}>{nombre}</Ajustado>
        </span>
      </button>
    </div>
  );
}

// ── A project of the open area: a drop of the new flower, opening from its heart ──
function Proyecto({ fila, j, sitio, nucleo, abierta, destino, nombreFila, estadoDe, textosDe }: {
  fila: FilaPortada; j: number; sitio: ReturnType<typeof nuevaFlor>[number]; nucleo: Pt; abierta: boolean;
  destino: (f: FilaPortada) => Destino | null; nombreFila: (f: FilaPortada) => string; estadoDe?: EstadoDe; textosDe?: TextosDe;
}) {
  const d = useMemo(() => gota(sitio.P, sitio.H, sitio.rho, sitio.c, sitio.lado), [sitio.phi, sitio.rho]);
  const h = HERRAMIENTAS[fila.id];
  const tx = textosDe?.(fila);
  const titulo = tx?.titulo || h?.titulo || nombreFila(fila);
  const estado = estadoDe?.(fila) || null;
  const img = fila.pagina?.imagen || null;
  const enc = fila.pagina?.encuadre;
  const dest = destino(fila);
  // Inside the round head: the picture whole, as a band (2.5 : 1) in the upper half, and the name below it — both
  // within the circle, so nothing is ever cut by the petal.
  const dibujo: ReactNode = h
    ? <span className={cn('absolute inset-0', h.fondo)}><h.Visual /></span>
    : img
      ? <img src={miniatura(img, 480)} alt="" decoding="async" draggable={false} className="absolute inset-0 h-full w-full object-cover" style={{ objectPosition: `${enc?.x ?? 50}% ${enc?.y ?? 40}%` }} />
      : null;
  // Opening: from small and turned at the heart of the flower to full size, one after another, with a little give.
  const brote: CSSProperties = {
    transformOrigin: `${r2(nucleo.x)}% ${r2(nucleo.y)}%`,
    transform: abierta ? 'scale(1) rotate(0deg)' : 'scale(0.15) rotate(-38deg)',
    opacity: abierta ? 1 : 0,
    transition: 'transform 720ms cubic-bezier(0.34,1.45,0.64,1), opacity 380ms ease-out',
    transitionDelay: abierta ? `${60 + j * 85}ms` : '0ms',
  };
  const contenido = (
    <>
      {dibujo && (
        <span className="absolute left-1/2 top-[20%] block aspect-[5/2] w-[76%] -translate-x-1/2 overflow-hidden rounded-[0.6rem] ring-1 ring-[var(--morado)]/20" style={{ filter: 'url(#luz-duotono)' }}>
          {dibujo}
        </span>
      )}
      <span className={cn('absolute inset-x-[13%] text-center font-extrabold text-[var(--morado)]', dibujo ? 'top-[54%]' : 'top-1/2 -translate-y-1/2')}>
        <Ajustado base="10.5cqi" lineas={dibujo ? 2 : 3}>
          {estado && <span aria-hidden className="mr-[0.3em] inline-block h-[0.55em] w-[0.55em] rounded-full align-[0.06em] ring-1 ring-[var(--morado)]" style={{ background: estado.color || 'var(--amarillo)' }} />}
          {titulo}
        </Ajustado>
      </span>
    </>
  );
  const clases = 'pointer-events-auto absolute aspect-square -translate-x-1/2 -translate-y-1/2 rounded-full outline-none [container-type:inline-size] transition-transform duration-300 hover:scale-[1.06] focus-visible:ring-4 focus-visible:ring-[var(--morado)]';
  const lugar = { left: `${r2(sitio.H.x)}%`, top: `${r2(sitio.H.y)}%`, width: `${r2(sitio.rho * 2)}%` };
  const etiqueta = `${titulo}${estado ? ` (${estado.label})` : ''}: ver más`;
  const resumen = tx?.frase || h?.texto || fila.pagina?.descripcion || undefined;
  return (
    <div className="group pointer-events-none absolute inset-0 z-20" style={brote} data-proyecto={fila.id}>
      <div className="absolute aspect-square -translate-x-1/2 -translate-y-1/2" style={{ left: `${r2(sitio.c.x)}%`, top: `${r2(sitio.c.y)}%`, width: `${r2(sitio.lado)}%` }}>
        <svg viewBox="0 0 100 100" className="h-full w-full overflow-visible [filter:drop-shadow(0_5px_10px_rgb(46_34_92/0.18))]">
          <path d={d} className="fill-[var(--lavanda)] stroke-[var(--morado)] transition-colors group-hover:fill-white" strokeWidth={1.4} vectorEffect="non-scaling-stroke" />
        </svg>
      </div>
      {!dest ? <span className={clases} style={lugar} title={resumen} role="img" aria-label={etiqueta}>{contenido}</span>
        : dest.fuera ? <a href={dest.href} className={clases} style={lugar} title={resumen} aria-label={etiqueta}>{contenido}</a>
        : <Link to={dest.href} className={clases} style={lugar} title={resumen} aria-label={etiqueta}>{contenido}</Link>}
    </div>
  );
}

// ── The centre: the logo, bigger, exactly in the middle; «Principios» curved above it. Hovering it (or tapping it)
//    grows the circle round the logo and shows the four principles ──
function Centro({ modo, logo, marca, principios, titulo, abrir, cerrar, volver }: {
  modo: Modo; logo?: string | null; marca: string; principios: { id: string; icono?: string; titulo: string; resumen?: string }[]; titulo?: string;
  abrir: () => void; cerrar: () => void; volver: () => void;
}) {
  const abierto = modo === 'principios';
  const r = abierto ? GEO.centroAbierto : GEO.centro;
  const imagen = logo && /^(https?:|\/)/.test(logo) ? miniatura(logo, 256) : null;
  const espera = useRef(0);
  const porRaton = useRef(0);
  const limpiar = () => { window.clearTimeout(espera.current); espera.current = 0; };
  useEffect(() => limpiar, []);
  // A mouse opens it by resting on the centre, and closes it by leaving the big circle; a finger taps.
  const entrar = (e: EventoPuntero) => {
    if (e.pointerType !== 'mouse' || modo === 'area') return;
    limpiar(); espera.current = window.setTimeout(() => { porRaton.current = Date.now(); abrir(); }, 140);
  };
  const salir = (e: EventoPuntero) => {
    if (e.pointerType !== 'mouse') return;
    limpiar(); if (abierto) espera.current = window.setTimeout(cerrar, 260);
  };
  const pulsar = () => {
    if (modo === 'area') { volver(); return; }
    if (abierto && Date.now() - porRaton.current < 900) return; // the click that follows the hover that opened it
    if (abierto) cerrar(); else abrir();
  };
  const cuartos = [{ x: 29, y: 31 }, { x: 71, y: 31 }, { x: 71, y: 69 }, { x: 29, y: 69 }];
  const curva = (radio: number) => `M${50 - radio},50 A${radio},${radio} 0 0 1 ${50 + radio},50`;
  return (
    <>
      <div onPointerEnter={entrar} onPointerLeave={salir} data-centro={modo}
        className={cn('absolute left-1/2 top-1/2 z-40 aspect-square -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-full bg-white shadow-xl ring-2 ring-[var(--morado)]', MOVIMIENTO)}
        style={{ width: `${r * 2}%` }}>
        <button type="button" onClick={pulsar} aria-expanded={modo === 'area' ? undefined : abierto}
          aria-label={modo === 'area' ? 'Volver a toda la flor' : abierto ? 'Cerrar los principios' : `${titulo || 'Nuestros principios'}: abrir`}
          className="absolute inset-0 rounded-full outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-[var(--morado)]" />
        {/* The quarters and the four principles */}
        <div className={cn('pointer-events-none absolute inset-0 transition-opacity duration-500', abierto ? 'opacity-100 delay-200' : 'opacity-0')} aria-hidden={!abierto || undefined}>
          <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full" aria-hidden>
            <path d="M50,0 A50,50 0 0 1 100,50 H50z M50,100 A50,50 0 0 1 0,50 H50z" className="fill-[var(--crema)]" />
            <path d="M50,0 A50,50 0 0 0 0,50 H50z M50,100 A50,50 0 0 0 100,50 H50z" className="fill-[var(--lavanda)]" />
            <path d="M50,0 V100 M0,50 H100" className="stroke-[var(--morado)]" strokeWidth={0.35} opacity={0.35} />
          </svg>
          <h2 className="sr-only">{titulo || 'Nuestros principios'}</h2>
          <ol className="list-none p-0">
            {principios.slice(0, 4).map((p, k) => (
              <li key={p.id || k} className="absolute flex w-[28%] -translate-x-1/2 -translate-y-1/2 flex-col items-center text-center [container-type:inline-size]"
                style={{ left: `${cuartos[k].x}%`, top: `${cuartos[k].y}%` }} data-principio={p.icono}>
                <span className="block aspect-[100/56] w-[74%]"><EmblemaPrincipio icono={p.icono} /></span>
                <span className="mt-[4%] w-full font-black text-[var(--morado)]"><Ajustado base="10.5cqi" lineas={3}>{p.titulo}</Ajustado></span>
                {p.resumen && <span className="mt-[4%] hidden leading-snug text-[var(--morado)]/75 @min-[11rem]:line-clamp-3" style={{ fontSize: '7.6cqi' }}>{p.resumen}</span>}
              </li>
            ))}
          </ol>
        </div>
        {/* «Principios», curved above the logo: one line at rest, one when open, each sized for its circle */}
        <svg viewBox="0 0 100 100" className="pointer-events-none absolute inset-0 h-full w-full overflow-visible" aria-hidden>
          <defs>
            <path id="luz-curva-cerrada" d={curva(39)} />
            <path id="luz-curva-abierta" d={curva(45.5)} />
          </defs>
          <text className={cn('fill-[var(--morado)] font-black uppercase transition-opacity duration-300', abierto || modo === 'area' ? 'opacity-0' : 'opacity-100')} style={{ fontSize: 10.5, letterSpacing: '0.18em' }}>
            <textPath href="#luz-curva-cerrada" startOffset="50%" textAnchor="middle">Principios</textPath>
          </text>
          <text className={cn('fill-[var(--morado)] font-black uppercase transition-opacity duration-300', abierto ? 'opacity-100 delay-200' : 'opacity-0')} style={{ fontSize: 3.6, letterSpacing: '0.2em' }}>
            <textPath href="#luz-curva-abierta" startOffset="50%" textAnchor="middle">{titulo || 'Nuestros principios'}</textPath>
          </text>
        </svg>
        {/* With an area open, the way back */}
        <span className={cn('pointer-events-none absolute inset-x-0 bottom-[11%] text-center font-bold text-[var(--morado)] transition-opacity duration-300', modo === 'area' ? 'opacity-100' : 'opacity-0')}
          style={{ fontSize: 'clamp(8px, 1.15cqw, 13px)' }}>
          <ArrowLeft className="mr-[0.2em] inline h-[1.1em] w-[1.1em] align-[-0.2em]" aria-hidden />Toda la flor
        </span>
      </div>
      {/* The logo: the same size and place whatever the circle does, so the circle grows round it */}
      <div aria-hidden className="pointer-events-none absolute left-1/2 top-1/2 z-40 grid aspect-square -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white"
        style={{ width: `${GEO.logo * 2}%` }}>
        {imagen
          ? <img src={imagen} alt="" className="h-full w-full object-contain" draggable={false} />
          : <span className="text-center font-black leading-tight text-[var(--morado)]" style={{ fontSize: 'clamp(9px, 1.5cqw, 18px)' }}>{logo || marca}</span>}
      </div>
    </>
  );
}

// ── The caption in the corner: at rest a hint, with an area open its name and vision, with the principles their title ──
function Rotulo({ modo, s, secciones, total, principios, volver }: {
  modo: Modo; s: Seccion | null; secciones: number; total: number; principios?: ConfigPrincipios | null; volver: () => void;
}) {
  const caja = 'pointer-events-auto max-w-sm rounded-2xl bg-white/90 px-4 py-3 shadow-lg ring-1 ring-[var(--morado)]/15 backdrop-blur';
  const atras = (
    <button type="button" onClick={volver} className="mt-2 inline-flex items-center gap-1.5 rounded-full text-sm font-bold text-[var(--morado)] underline-offset-2 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--morado)]">
      <ArrowLeft className="h-4 w-4" />Toda la flor
    </button>
  );
  return (
    <div className="pointer-events-none absolute inset-x-3 bottom-3 z-50 flex justify-center sm:inset-x-auto sm:bottom-5 sm:left-5 sm:justify-start" aria-live="polite">
      {modo === 'area' && s ? (
        <div className={caja} data-rotulo="area">
          <p className="text-lg font-black tracking-tight text-[var(--morado)]">
            {s.nombre} <span className="text-sm font-semibold text-[var(--morado)]/55">· {s.filas.length} {s.filas.length === 1 ? 'proyecto' : 'proyectos'}</span>
          </p>
          {(s.vision?.texto || s.lema) && <p className="mt-1 line-clamp-3 text-sm leading-snug text-[var(--morado)]/75">{s.vision?.texto || s.lema}</p>}
          {atras}
        </div>
      ) : modo === 'principios' ? (
        <div className={caja} data-rotulo="principios">
          <p className="text-lg font-black tracking-tight text-[var(--morado)]">{principios?.titulo || 'Nuestros principios'}</p>
          {principios?.texto && <p className="mt-1 line-clamp-3 text-sm leading-snug text-[var(--morado)]/75">{principios.texto}</p>}
          {atras}
        </div>
      ) : (
        <p className="rounded-full bg-white/85 px-3 py-1.5 text-center text-[13px] font-semibold text-[var(--morado)]/70 shadow-sm ring-1 ring-[var(--morado)]/10 backdrop-blur" data-rotulo="reposo">
          {secciones} áreas, {total} proyectos · pulsa un pétalo para ver sus proyectos
        </p>
      )}
    </div>
  );
}
