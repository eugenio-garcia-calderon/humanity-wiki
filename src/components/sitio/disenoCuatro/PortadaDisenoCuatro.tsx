import { lazy, Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as EventoPuntero, type ReactNode, type RefObject } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight, Plus } from 'lucide-react';
import { cn } from '../../../utils/cn';
import { miniatura } from '../../../utils/miniatura';
import { HERRAMIENTAS, AREAS, areaDeIcono } from '../disenoUno/herramientas';
import { plano, sinInnovacion, type Destino, type FilaPortada, type GrupoPortada, type TextosTarjeta, type VisionArea } from '../disenoUno/PortadaDisenoUno';
import type { ConfigPrincipios } from '../PrincipiosSitio';
import type { EstadoTarjeta } from '../../tablas/TarjetaPortada';
import type { DatosPortada, ProyectoPortada } from '../portadaEscaparate';
import { EmblemaArea, EmblemaPrincipio } from '../disenoTres/emblemas';
import { MARCA } from '../disenoTres/marca';
import { Ajustado } from '../disenoTres/ajustado';
import { ANILLO, radioDe, Geometria, GeometriaInterior } from './geometria';

// The communities map is the same as Diseño 3's, and loads on its own after the circles.
const MapaComunidades = lazy(() => import('../disenoTres/MapaComunidades'));

// ============================================================================
// DISEÑO 4 · THE AREAS AS CIRCLES OF SACRED GEOMETRY (2026-12-12, Eugenio)
// ============================================================================
// «Haz un rediseño de la flor y que esta vez, en vez de ser pétalos, sean círculos. Hazlo en un nuevo diseño que se
// llame diseño 4 y que haya que pinchar en él para que se muestre, y así lo comparamos con el diseño 3. [A picture:
// gold string art on black, a quatrefoil of circles, circles inside circles.] Haz que sea la mayor geometría sagrada
// posible. Y… cuando se adentra uno en economía o en energía o en algún círculo, se queda en pequeñito lo demás, pero
// se sigue viendo la completa geometría… se infla un círculo… es que se hace un zoom, pero ves todo el camino de
// donde estás… dentro de la geometría.»
//
// How it reads that:
//  · Night purple and gold hairlines, as in the picture, with the logo's yellow for what you choose. Behind the
//    areas, the figure of `geometria.tsx`: a string-art mesh, the complete star joining every area to every other,
//    halos making vesicae between neighbours, the seed of life round the logo.
//  · The ten areas are ten equal circles on one ring, in the order of affinity of Diseño 3 (`ORDEN`). Each has its
//    word and its emblem, drawn in gold.
//  · The centre is the logo, with «Principios» curved above it. Resting on it (or tapping it) opens the principles
//    as a quatrefoil: four circles through the centre, like the picture.
//  · Choosing an area: its circle inflates into a large circle, and the whole geometry (logo, ring, the other areas)
//    shrinks beside it, turned so that the chosen area's empty place faces the large circle. A beam joins that
//    place to the large circle: the way from where you were to where you are. Inside, the area's projects are
//    circles on a ring round the area's heart, joined by their own star. Tapping the small geometry, its logo or
//    another of its areas goes back or moves on; Escape goes back.
//  · Tapping a project (2026-12-12, later) inflates it in place, from its own circle to the whole area's circle, with
//    its picture, state, year, line and «Conocer más» to its page. Escape or «← área» closes it.
//  · Wide screens put the small geometry at the left and the large circle at the right; tall ones put it on top.
//
// Units: `cqmin`, 1% of the stage's shorter side, measured from the stage's centre. The geometry itself is drawn in a
// 0–100 square of 98 cqmin.

type EstadoDe = (f: FilaPortada) => EstadoTarjeta | null;
type TextosDe = (f: FilaPortada) => TextosTarjeta;
type Seccion = { id: string; area: string; nombre: string; corto: string; lema: string; vision: VisionArea | null; filas: FilaPortada[]; angulo: number };
type Modo = 'reposo' | 'principios' | 'area';
type Pt = { x: number; y: number };

/** The order round the ring: Diseño 3's pairs of affinity, one after another, so neighbours are related. */
const ORDEN = ['energia', 'movilidad', 'informatica', 'educacion', 'economia', 'politica', 'seguridad', 'conciencia', 'relaciones', 'salud', 'agricultura', 'vivienda'];

/** The logo's purple as the night, a deeper one, and gold, on top of the logo's inks. 2026-12-12 (later), Eugenio: «el fondo
 *  oscuro tiene que ser el morado y todo tiene ese fondo oscuro de morado» (it was a near-black night). */
const NOCHE = { ...MARCA, '--noche': 'rgb(46 34 92)', '--noche-2': 'rgb(30 22 62)', '--oro': 'rgb(236 210 130)' } as CSSProperties;
/** The emblems of Diseño 3 drawn in gold: their purple becomes gold, their yellow a gold veil. */
const TINTAS_ORO = { '--morado': 'rgb(236 210 130)', '--amarillo': 'rgb(236 210 130 / 0.28)', '--verde': 'rgb(236 210 130 / 0.8)' } as CSSProperties;

const MOV = 'duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none';
const rad = (g: number) => (g * Math.PI) / 180;
const r2 = (n: number) => Math.round(n * 100) / 100;
const en = (r: number, g: number, c: Pt = { x: 50, y: 50 }): Pt => ({ x: c.x + r * Math.cos(rad(g)), y: c.y + r * Math.sin(rad(g)) });
const normal = (g: number) => { const a = ((g % 360) + 540) % 360 - 180; return a === -180 ? 180 : a; };
/** 98 cqmin is the geometry's 100: a length of the geometry in cqmin. */
const CQ = 0.98;

/** Where things go with an area open, for a stage `w`×`h` px. */
function enfoque(w: number, h: number) {
  const m = Math.max(1, Math.min(w, h));
  const hx = (50 * w) / m, hy = (50 * h) / m;
  const ancho = w >= h;
  const largo = 2 * (ancho ? hx : hy) - 6, corto = 2 * (ancho ? hy : hx) - 6;
  const miniMin = 13;
  const R = Math.min(47, corto / 2, (largo - 4 - 2 * miniMin) / 2);
  const mini = Math.max(miniMin, Math.min(21, (largo - 4 - 2 * R) / 2));
  const total = 2 * mini + 4 + 2 * R;
  // Wide: centred across, and the small geometry level with the large circle, centre to centre (2026-12-12, 21:05,
  // Eugenio: «que el círculo de la izquierda y el círculo de la derecha están alineados por el centro»; it used to sit
  // up at the top to leave room for a caption, which is gone). Tall: from the top.
  const inicio = ancho ? -total / 2 : -hy + 3;
  const a = inicio + mini, b = inicio + 2 * mini + 4 + R;
  const pequena = ancho ? { x: a, y: 0 } : { x: 0, y: a };
  const burbuja = ancho ? { x: b, y: 0 } : { x: 0, y: b };
  // The empty place faces the large circle, whichever way it lies.
  const dir = (Math.atan2(burbuja.y - pequena.y, burbuja.x - pequena.x) * 180) / Math.PI;
  // Wide: the caption under the small geometry, as wide as the gap to the large circle allows.
  const rotulo = ancho ? { x: a - mini, y: pequena.y + mini + 3, ancho: Math.max(2 * mini, b - R - (a - mini) - 3) } : null;
  return { ancho, k: mini / 49, R, dir, mini: pequena, burbuja, rotulo };
}

/** The projects of an open area, on a ring round its heart (in the large circle's 0–100 box). */
const NUCLEO = 14.5;
function anilloProyectos(n: number) {
  const D = 32, rho = n <= 1 ? 15 : Math.min(15, 0.93 * D * Math.sin(Math.PI / n));
  return Array.from({ length: n }, (_, j) => ({ ...en(D, -90 + (j * 360) / Math.max(n, 1)), rho }));
}

/** The beam from the empty place in the small geometry (`c1`, `r1`) to the large circle (centre 50,50, radius 50):
 *  the region between their two outer tangents. */
function haz(c1: Pt, r1: number) {
  const c2 = { x: 50, y: 50 }, r2c = 50;
  const dx = c2.x - c1.x, dy = c2.y - c1.y, d = Math.hypot(dx, dy);
  if (d <= r2c - r1 + 0.5) return null;
  const u = { x: dx / d, y: dy / d }, p = { x: -u.y, y: u.x };
  const a = (r1 - r2c) / d, b = Math.sqrt(Math.max(0, 1 - a * a));
  const T = (c: Pt, r: number, s: number) => ({ x: c.x + r * (u.x * a + p.x * b * s), y: c.y + r * (u.y * a + p.y * b * s) });
  const t1 = T(c1, r1, 1), t2 = T(c2, r2c, 1), t3 = T(c2, r2c, -1), t4 = T(c1, r1, -1);
  const f = (q: Pt) => `${r2(q.x)},${r2(q.y)}`;
  return { area: `M${f(t1)}L${f(t2)}L${f(t3)}L${f(t4)}Z`, lineas: `M${f(t1)}L${f(t2)}M${f(t4)}L${f(t3)}`, desde: c1 };
}

/** The stage's size in px, kept up to date. */
function useMedida(ref: RefObject<HTMLElement | null>) {
  const [t, setT] = useState(() => ({ w: typeof window !== 'undefined' ? window.innerWidth : 1200, h: typeof window !== 'undefined' ? Math.max(440, window.innerHeight - 96) : 800 }));
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const medir = () => setT(p => (Math.abs(p.w - el.clientWidth) > 1 || Math.abs(p.h - el.clientHeight) > 1 ? { w: el.clientWidth, h: el.clientHeight } : p));
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return t;
}

export default function PortadaDisenoCuatro({ grupos, beneficiarias, destino, nombreFila, estadoDe, textosDe, logo, marca, principios, portada }: {
  grupos: GrupoPortada[];
  beneficiarias?: GrupoPortada[] | null;
  destino: (f: FilaPortada) => Destino | null;
  nombreFila: (f: FilaPortada) => string;
  estadoDe?: EstadoDe;
  textosDe?: TextosDe;
  logo?: string | null;
  marca: string;
  principios?: ConfigPrincipios | null;
  portada?: DatosPortada | null;
}) {
  const secciones: Seccion[] = useMemo(() => {
    const lista = grupos.map(g => {
      const area = areaDeIcono(g.icono || '', g.titulo);
      const info = AREAS[area];
      const filas = [...g.filas].sort((a, b) => (HERRAMIENTAS[a.id]?.orden ?? 99) - (HERRAMIENTAS[b.id]?.orden ?? 99) || a.orden - b.orden);
      const nombre = info?.nombre || sinInnovacion(g.titulo);
      return { id: `area-${plano(nombre)}`, area, nombre, corto: info?.corto || nombre, lema: info?.lema || '', vision: g.vision || null, filas, angulo: 0 };
    });
    const pos = (s: Seccion) => { const i = ORDEN.indexOf(s.area); return i < 0 ? 99 : i; };
    lista.sort((a, b) => pos(a) - pos(b));
    return lista.map((s, i) => ({ ...s, angulo: -90 + (i * 360) / Math.max(lista.length, 1) }));
  }, [grupos]);
  const angulos = useMemo(() => secciones.map(s => s.angulo), [secciones]);
  // What the home page knows of each project (year, state, description, picture), by its row: for the project that
  // inflates inside its area (2026-12-12, Eugenio: «sin cambiar de pantalla… se expanda de nuevo el círculo y me
  // muestre la información más relevante de ese proyecto»).
  const infoDe = useMemo(() => new Map((portada?.proyectos || []).filter(p => p.fila).map(p => [p.fila!, p])), [portada]);
  const radio = radioDe(secciones.length);
  const lista = (principios?.lista || []).filter(p => p && p.titulo);

  const [elegida, setElegida] = useState<string | null>(() => {
    const h = typeof window === 'undefined' ? '' : decodeURIComponent(window.location.hash.slice(1));
    return secciones.some(s => s.id === h) ? h : null;
  });
  const [verPrincipios, setVerPrincipios] = useState(false);
  const modo: Modo = elegida ? 'area' : verPrincipios ? 'principios' : 'reposo';
  // The last area opened: its large circle stays to shrink back into its place when you go back.
  const [ultima, setUltima] = useState<string | null>(elegida);
  useEffect(() => { if (elegida) setUltima(elegida); }, [elegida]);

  // One frame after choosing, so the large circle starts exactly on the small one and inflates from there.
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

  // The pictures of the projects, ready before they are asked for.
  useEffect(() => {
    const urls = secciones.flatMap(s => s.filas).filter(f => !HERRAMIENTAS[f.id] && f.pagina?.imagen).map(f => miniatura(f.pagina!.imagen!, 400));
    if (!urls.length) return;
    const ir = () => { for (const u of urls) { const im = new Image(); im.decoding = 'async'; im.src = u; } };
    const ric = (window as any).requestIdleCallback as ((f: () => void, o?: object) => number) | undefined;
    const id = ric ? ric(ir, { timeout: 1500 }) : window.setTimeout(ir, 300);
    return () => { const c = (window as any).cancelIdleCallback; if (ric && c) c(id); else window.clearTimeout(id); };
  }, [secciones]);

  const escena = useRef<HTMLElement>(null);
  const tam = useMedida(escena);
  const E = useMemo(() => enfoque(tam.w, tam.h), [tam.w, tam.h]);
  const actual = secciones.find(s => s.id === elegida) || null;
  const previa = secciones.find(s => s.id === ultima) || null;
  const total = secciones.reduce((n, s) => n + s.filas.length, 0);

  // The turn of the geometry: with an area open, its place faces the large circle; the shortest way round.
  const [giro, setGiro] = useState(0);
  useEffect(() => {
    setGiro(g => (actual ? g + normal(E.dir - actual.angulo - g) : g - normal(g)));
  }, [actual?.id, E.dir]);

  const capa: CSSProperties = {
    left: `calc(50% - ${49}cqmin)`, top: `calc(50% - ${49}cqmin)`, width: '98cqmin', height: '98cqmin',
    transform: actual
      ? `translate(${r2(E.mini.x)}cqmin, ${r2(E.mini.y)}cqmin) rotate(${r2(giro)}deg) scale(${r2(E.k)})`
      : `translate(0cqmin, 0cqmin) rotate(${r2(giro)}deg) scale(1)`,
  };
  const derecho: CSSProperties = { transform: `rotate(${r2(-giro)}deg)` };

  // The large circle: on its area's place at rest, inflated beside the small geometry when open.
  const enfocada = !!(actual && abierta);
  const burbuja = previa && (() => {
    const g = previa.angulo;
    const c = enfocada ? E.burbuja : { x: CQ * ANILLO * Math.cos(rad(g)), y: CQ * ANILLO * Math.sin(rad(g)) };
    const R = enfocada ? E.R : CQ * radio;
    return { c, R };
  })();
  // The empty place in the small geometry, seen from inside the large circle.
  const rayo = useMemo(() => {
    const lugar = { x: E.mini.x + E.k * CQ * ANILLO * Math.cos(rad(E.dir)), y: E.mini.y + E.k * CQ * ANILLO * Math.sin(rad(E.dir)) };
    const s = 50 / E.R;
    return haz({ x: 50 + (lugar.x - E.burbuja.x) * s, y: 50 + (lugar.y - E.burbuja.y) * s }, E.k * CQ * radio * 1.3 * s);
  }, [E, radio]);

  return (
    <div data-diseno="4" style={NOCHE}>
      <style>{'.luz-oro .fill-white{fill:rgb(236 210 130 / .1)}'}</style>
      {/* The tone of the projects' pictures: their dark to the night, their light to gold — mixed back with their own
          colours, 40 % tone and 60 % picture (2026-12-12, 21:05, Eugenio: «el filtro… amarillo… redúcelo un poco, es
          todo demasiado amarillo»; it was 100 % tone). */}
      <svg width="0" height="0" aria-hidden className="absolute">
        <filter id="luz-oro-duotono" colorInterpolationFilters="sRGB">
          <feColorMatrix in="SourceGraphic" type="matrix" values="0.2126 0.7152 0.0722 0 0 0.2126 0.7152 0.0722 0 0 0.2126 0.7152 0.0722 0 0 0 0 0 1 0" result="gris" />
          <feComponentTransfer in="gris" result="oro">
            <feFuncR type="table" tableValues="0.067 0.55 0.96" />
            <feFuncG type="table" tableValues="0.047 0.45 0.88" />
            <feFuncB type="table" tableValues="0.141 0.33 0.62" />
          </feComponentTransfer>
          <feComposite in="oro" in2="SourceGraphic" operator="arithmetic" k1="0" k2="0.4" k3="0.6" k4="0" />
        </filter>
      </svg>

      <section ref={escena} aria-label="Áreas de innovación" data-modo={modo}
        className="relative ml-[calc(50%-50vw)] h-[calc(100svh-96px)] min-h-[440px] w-screen select-none overflow-hidden bg-[var(--noche)] [container-type:size]">
        <Fondo />

        {/* The whole geometry: at rest in the middle; with an area open, small and turned beside it */}
        <div className={cn('absolute z-10 transition-transform', MOV)} style={capa} data-geometria={actual ? 'pequena' : 'entera'}>
          <Geometria angulos={angulos} semilla={modo !== 'principios'} />
          {secciones.map(s => (
            <CirculoArea key={s.id} s={s} radio={radio} modo={modo} esta={actual?.id === s.id} derecho={derecho} elegir={elegir} />
          ))}
          <Centro modo={modo} logo={logo} marca={marca} principios={lista} titulo={principios?.titulo} derecho={derecho}
            abrir={() => setVerPrincipios(true)} cerrar={() => setVerPrincipios(false)} volver={() => elegir(null)} />
        </div>

        {/* The chosen area, inflated */}
        {previa && burbuja && (
          <div className={cn('absolute z-20 aspect-square -translate-x-1/2 -translate-y-1/2 transition-[left,top,width,opacity]', MOV,
            !actual && 'pointer-events-none opacity-0 [transition-delay:0ms,0ms,0ms,650ms]')}
            style={{ left: `calc(50% + ${r2(burbuja.c.x)}cqmin)`, top: `calc(50% + ${r2(burbuja.c.y)}cqmin)`, width: `${r2(burbuja.R * 2)}cqmin` }}
            data-burbuja={previa.area}>
            <Burbuja s={previa} abierta={enfocada} rayo={enfocada ? rayo : null} volver={() => elegir(null)} dir={E.dir}
              destino={destino} nombreFila={nombreFila} estadoDe={estadoDe} textosDe={textosDe} infoDe={infoDe} />
          </div>
        )}

        <Rotulo modo={modo} s={actual} secciones={secciones.length} total={total} principios={principios} vertical={!E.ancho}
          lugar={actual ? E.rotulo : null} volver={() => { elegir(null); setVerPrincipios(false); }} />
      </section>

      {!!beneficiarias?.length && (
        <div className="pb-10">
          <Suspense fallback={<div className="mt-14 aspect-[1000/600] rounded-[2.25rem] bg-[rgb(30_22_62)] sm:mt-20" aria-hidden />}>
            <MapaComunidades grupos={beneficiarias} portada={portada} destino={destino} nombreFila={nombreFila} oscuro />
          </Suspense>
        </div>
      )}
    </div>
  );
}

/** The night behind it all: a faint flower of life over the whole stage and a glow at the middle. */
function Fondo() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      <div className="absolute inset-0" style={{ background: 'radial-gradient(ellipse at 50% 50%, rgb(82 64 150 / 0.7) 0%, rgb(46 34 92 / 0) 62%)' }} />
      <svg className="absolute inset-0 h-full w-full opacity-[0.05]">
        <defs>
          <pattern id="luz-flor-vida" width="56" height="97" patternUnits="userSpaceOnUse">
            {[[0, 0], [56, 0], [28, 48.5], [0, 97], [56, 97]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={28} fill="none" stroke="rgb(236 210 130)" strokeWidth={0.8} />)}
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#luz-flor-vida)" />
      </svg>
    </div>
  );
}

// ── An area on the ring: a circle with its word and its emblem in gold ──
// 2026-12-12 (later), Eugenio: «que el hover… haga entrever que hay que hacer clic para ver más contenido. Un hover más
// potente». With the pointer on it, the circle lifts and lights up in the logo's yellow, one small bead per project
// appears on its rim and turns slowly round it (what is inside, peeking out), and «Ver N proyectos» rises under it.
function CirculoArea({ s, radio, modo, esta, derecho, elegir }: { s: Seccion; radio: number; modo: Modo; esta: boolean; derecho: CSSProperties; elegir: (id: string | null) => void }) {
  const c = en(ANILLO, s.angulo);
  const n = s.filas.length;
  const nombre = s.nombre.length > 14 ? s.corto : s.nombre;
  const otra = modo === 'area' && !esta;
  const reposo = modo !== 'area';
  return (
    <button type="button" onClick={() => elegir(esta ? null : s.id)} data-circulo={s.area} aria-expanded={esta}
      aria-label={esta ? `${s.nombre}: volver a toda la geometría` : `${s.nombre}: ver ${n} ${n === 1 ? 'proyecto' : 'proyectos'}`}
      className={cn('group absolute z-[1] aspect-square -translate-x-1/2 -translate-y-1/2 cursor-pointer rounded-full outline-none [container-type:inline-size] transition-[opacity,transform,box-shadow] duration-300 hover:z-[2] focus-visible:z-[2] focus-visible:ring-4 focus-visible:ring-[var(--amarillo)]',
        'shadow-[0_0_0_1.5px_rgb(236_210_130/0.75),0_0_24px_-6px_rgb(236_210_130/0.35)] hover:scale-[1.12] hover:shadow-[0_0_0_3px_rgb(252_228_56),0_0_0_9px_rgb(252_228_56/0.18),0_0_48px_2px_rgb(252_228_56/0.55)] focus-visible:scale-[1.12]',
        esta && 'pointer-events-none opacity-0', otra && 'opacity-80')}
      style={{ left: `${r2(c.x)}%`, top: `${r2(c.y)}%`, width: `${r2(radio * 2)}%`, background: 'radial-gradient(circle at 50% 38%, rgb(58 44 112 / 0.94), rgb(24 17 50 / 0.95) 72%)' }}>
      {/* Lit from inside on hover */}
      <span aria-hidden className="absolute inset-0 rounded-full opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100"
        style={{ background: 'radial-gradient(circle at 50% 40%, rgb(110 88 190 / 0.95), rgb(46 34 92 / 0.95) 75%)' }} />
      {/* Circles inside the circle */}
      <span aria-hidden className="absolute inset-[5%] rounded-full ring-1 ring-[var(--oro)]/25" />
      <span aria-hidden className="absolute inset-[11%] rounded-full ring-1 ring-[var(--oro)]/12" />
      {/* One bead per project on the rim, turning slowly while the pointer is on it */}
      {reposo && (
        <span aria-hidden className="pointer-events-none absolute inset-0 animate-[spin_14s_linear_infinite] [animation-play-state:paused] group-hover:[animation-play-state:running] motion-reduce:animate-none">
          {Array.from({ length: n }, (_, k) => {
            const p = en(50, -90 + (k * 360) / Math.max(n, 1));
            return <span key={k} className="absolute aspect-square w-[11%] -translate-x-1/2 -translate-y-1/2 scale-0 rounded-full bg-[var(--amarillo)] shadow-[0_0_10px_rgb(252_228_56/0.9)] ring-2 ring-[var(--noche-2)] transition-transform duration-300 ease-[cubic-bezier(0.34,1.6,0.64,1)] group-hover:scale-100 group-focus-visible:scale-100"
              style={{ left: `${r2(p.x)}%`, top: `${r2(p.y)}%`, transitionDelay: `${k * 45}ms` }} />;
          })}
        </span>
      )}
      <span className={cn('absolute inset-0 transition-transform', MOV)} style={derecho}>
        <span className="luz-oro absolute inset-[8%] transition-transform duration-300 group-hover:-translate-y-[4%]" style={TINTAS_ORO}><EmblemaArea area={s.area} /></span>
        <span className="absolute inset-x-[10%] top-1/2 -translate-y-1/2 text-center font-black tracking-tight text-[var(--crema)] [text-shadow:0_1px_6px_rgb(17_12_36/0.9)] transition-colors duration-300 group-hover:text-white">
          <Ajustado base="15.5cqi" lineas={2}>{nombre}</Ajustado>
        </span>
        {/* The invitation: what a click opens */}
        {reposo && (
          <span aria-hidden className="pointer-events-none absolute left-1/2 top-[78%] flex -translate-x-1/2 translate-y-[30%] items-center gap-[0.25em] whitespace-nowrap rounded-full bg-[var(--amarillo)] px-[0.7em] py-[0.25em] font-black text-[var(--morado)] opacity-0 shadow-lg transition-[opacity,transform] duration-300 group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100"
            style={{ fontSize: '8.5cqi' }}>
            Ver {n} {n === 1 ? 'proyecto' : 'proyectos'} <span className="text-[1.1em] leading-none">→</span>
          </span>
        )}
      </span>
    </button>
  );
}

// ── The centre: the logo, «Principios» curved above it, and the principles as a quatrefoil ──
function Centro({ modo, logo, marca, principios, titulo, derecho, abrir, cerrar, volver }: {
  modo: Modo; logo?: string | null; marca: string; principios: { id: string; icono?: string; titulo: string; resumen?: string }[]; titulo?: string;
  derecho: CSSProperties; abrir: () => void; cerrar: () => void; volver: () => void;
}) {
  const abierto = modo === 'principios';
  const imagen = logo && /^(https?:|\/)/.test(logo) ? miniatura(logo, 256) : null;
  const espera = useRef(0);
  const porRaton = useRef(0);
  const limpiar = () => { window.clearTimeout(espera.current); espera.current = 0; };
  useEffect(() => limpiar, []);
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
    if (abierto && Date.now() - porRaton.current < 900) return;
    if (abierto) cerrar(); else abrir();
  };
  const LOBULO = 11.8;
  const curva = (radio: number) => `M${50 - radio},50 A${radio},${radio} 0 0 1 ${50 + radio},50`;
  return (
    <>
      {/* The circle round the logo. 2026-12-12 (later), Eugenio: «cuando se pinche en principios, que también se expanda un
          círculo»: opening the principles grows it until it holds the quatrefoil, right up to the ring of the areas. */}
      <div aria-hidden data-circulo-principios={abierto ? 'abierto' : 'cerrado'}
        className="pointer-events-none absolute left-1/2 top-1/2 aspect-square -translate-x-1/2 -translate-y-1/2 rounded-full transition-[width,box-shadow] duration-700 ease-[cubic-bezier(0.34,1.25,0.64,1)] motion-reduce:transition-none"
        style={{
          width: abierto ? '48%' : '23.5%',
          background: 'radial-gradient(circle, rgb(74 58 138 / 0.96), rgb(30 22 62 / 0.96) 72%)',
          boxShadow: abierto ? '0 0 0 2px rgb(252 228 56), 0 0 60px -6px rgb(252 228 56 / 0.45)' : '0 0 0 1.5px rgb(236 210 130 / 0.8), 0 0 28px -8px rgb(236 210 130 / 0.5)',
        }} />
      {/* The quatrefoil: four circles through the centre, one principle in the outer part of each */}
      <div className={cn('pointer-events-none absolute inset-0 transition-[transform,opacity] duration-700 ease-[cubic-bezier(0.34,1.3,0.64,1)]', abierto ? 'scale-100 opacity-100' : 'scale-[0.35] opacity-0')}
        aria-hidden={!abierto || undefined} data-principios={abierto ? 'abiertos' : 'cerrados'}>
        <h2 className="sr-only">{titulo || 'Nuestros principios'}</h2>
        <ol className="m-0 list-none p-0">
          {principios.slice(0, 4).map((p, k) => {
            const g = -135 + k * 90;
            const c = en(LOBULO, g), t = en(17.8, g, { x: 50, y: 50 });
            return (
              <li key={p.id || k} data-principio={p.icono}>
                <span aria-hidden className="absolute aspect-square -translate-x-1/2 -translate-y-1/2 rounded-full shadow-[0_0_0_1.5px_rgb(236_210_130/0.8)]"
                  style={{ left: `${r2(c.x)}%`, top: `${r2(c.y)}%`, width: `${LOBULO * 2}%`, background: 'radial-gradient(circle at 50% 50%, rgb(58 44 112 / 0.55), rgb(24 17 50 / 0.82) 70%)' }} />
                <span className="absolute flex w-[13%] -translate-x-1/2 -translate-y-1/2 flex-col items-center text-center [container-type:inline-size]"
                  style={{ left: `${r2(t.x)}%`, top: `${r2(t.y)}%` }}>
                  <span className="luz-oro block aspect-[100/56] w-[78%]" style={TINTAS_ORO}><EmblemaPrincipio icono={p.icono} /></span>
                  <span className="mt-[5%] w-full font-black text-[var(--crema)]"><Ajustado base="13cqi" lineas={3}>{p.titulo}</Ajustado></span>
                </span>
              </li>
            );
          })}
        </ol>
      </div>
      {/* Where the pointer opens and closes it, and the button */}
      <div onPointerEnter={entrar} onPointerLeave={salir} data-centro={modo}
        className="absolute left-1/2 top-1/2 z-30 aspect-square -translate-x-1/2 -translate-y-1/2 rounded-full transition-[width] duration-500"
        style={{ width: abierto ? '48%' : '23.5%' }}>
        <button type="button" onClick={pulsar} aria-expanded={modo === 'area' ? undefined : abierto}
          aria-label={modo === 'area' ? 'Volver a toda la geometría' : abierto ? 'Cerrar los principios' : `${titulo || 'Nuestros principios'}: abrir`}
          className="absolute left-1/2 top-1/2 aspect-square -translate-x-1/2 -translate-y-1/2 rounded-full outline-none focus-visible:ring-4 focus-visible:ring-[var(--amarillo)]"
          style={{ width: abierto ? '34%' : '100%' }} />
      </div>
      {/* The logo, upright whatever the turn, and «Principios» curved above it */}
      <div aria-hidden className={cn('pointer-events-none absolute inset-0 z-30 transition-transform', MOV)} style={derecho}>
        <div className="absolute left-1/2 top-1/2 grid aspect-square w-[16%] -translate-x-1/2 -translate-y-1/2 place-items-center overflow-hidden rounded-full bg-white shadow-[0_0_0_2px_rgb(236_210_130),0_0_40px_-6px_rgb(236_210_130/0.7)]">
          {imagen
            ? <img src={imagen} alt="" className="h-[92%] w-[92%] object-contain" draggable={false} />
            : <span className="text-center font-black leading-tight text-[var(--morado)]" style={{ fontSize: 'clamp(9px, 1.4cqmin, 18px)' }}>{logo || marca}</span>}
        </div>
        <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full overflow-visible">
          <defs><path id="luz4-curva" d={curva(10.2)} /></defs>
          <text className={cn('fill-[var(--oro)] font-black uppercase transition-opacity duration-300', modo === 'reposo' ? 'opacity-100' : 'opacity-0')} style={{ fontSize: 2.5, letterSpacing: '0.3em' }}>
            <textPath href="#luz4-curva" startOffset="50%" textAnchor="middle">Principios</textPath>
          </text>
        </svg>
      </div>
    </>
  );
}

// ── The chosen area, inflated: its heart in the middle, its projects round it ──
function Burbuja({ s, abierta, rayo, volver, dir, destino, nombreFila, estadoDe, textosDe, infoDe }: {
  s: Seccion; abierta: boolean; rayo: ReturnType<typeof haz>; volver: () => void;
  /** Where the small geometry lies, seen from it (degrees): the way back points the other way. */
  dir: number;
  destino: (f: FilaPortada) => Destino | null; nombreFila: (f: FilaPortada) => string; estadoDe?: EstadoDe; textosDe?: TextosDe;
  infoDe: Map<string, ProyectoPortada>;
}) {
  const sitios = useMemo(() => anilloProyectos(s.filas.length), [s.filas.length]);
  const nombre = s.nombre.length > 14 ? s.corto : s.nombre;
  // The project inflated inside the area, if any. Closing the area, or changing it, closes it too.
  const [abierto, setAbierto] = useState<string | null>(null);
  useEffect(() => { setAbierto(null); }, [s.id, abierta]);
  // Escape closes the project first, and only then the area (this listener runs in the capture phase, before the
  // stage's own one, and stops it).
  useEffect(() => {
    if (!abierto) return;
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopImmediatePropagation(); setAbierto(null); } };
    window.addEventListener('keydown', esc, true);
    return () => window.removeEventListener('keydown', esc, true);
  }, [abierto]);
  const jAbierto = abierto ? s.filas.findIndex(f => f.id === abierto) : -1;
  return (
    <>
      {/* The beam from its empty place in the small geometry */}
      <svg viewBox="0 0 100 100" aria-hidden className={cn('pointer-events-none absolute inset-0 h-full w-full overflow-visible transition-opacity duration-500', rayo ? 'opacity-100 delay-300' : 'opacity-0')}>
        <defs>
          <linearGradient id="luz4-haz" gradientUnits="userSpaceOnUse" x1={rayo?.desde.x ?? 0} y1={rayo?.desde.y ?? 0} x2={50} y2={50}>
            <stop offset="0" stopColor="rgb(252 228 56)" stopOpacity={0.4} />
            <stop offset="1" stopColor="rgb(236 210 130)" stopOpacity={0.04} />
          </linearGradient>
        </defs>
        {rayo && <path d={rayo.area} fill="url(#luz4-haz)" />}
        {rayo && <path d={rayo.lineas} fill="none" className="stroke-[var(--oro)]" strokeWidth={1} vectorEffect="non-scaling-stroke" opacity={0.7} />}
      </svg>
      {/* The disc */}
      <div className="absolute inset-0 rounded-full shadow-[0_0_0_2px_rgb(252_228_56),0_0_60px_-10px_rgb(236_210_130/0.55)]"
        style={{ background: 'radial-gradient(circle at 50% 45%, rgb(52 38 104 / 0.97), rgb(17 12 36 / 0.98) 75%)' }} />
      <div className={cn('absolute inset-0 transition-opacity duration-500', abierta ? 'opacity-100 delay-300' : 'opacity-0')}>
        <GeometriaInterior centros={sitios} nucleo={NUCLEO} />
      </div>
      {/* The heart: the whole circle at rest (it looks exactly like the area's circle), its middle when open */}
      <button type="button" onClick={volver} aria-label={`${s.nombre}: volver a toda la geometría`}
        className={cn('absolute left-1/2 top-1/2 z-10 aspect-square -translate-x-1/2 -translate-y-1/2 rounded-full outline-none [container-type:inline-size] transition-[width,box-shadow]', MOV,
          'focus-visible:ring-4 focus-visible:ring-[var(--amarillo)]', abierta && 'shadow-[0_0_0_1.5px_rgb(252_228_56/0.9)]')}
        style={{ width: abierta ? `${NUCLEO * 2}%` : '100%', background: abierta ? 'radial-gradient(circle, rgb(70 54 130), rgb(34 25 70) 75%)' : 'transparent' }}>
        <span className="luz-oro absolute inset-[8%]" style={TINTAS_ORO}><EmblemaArea area={s.area} /></span>
        <span className="absolute inset-x-[10%] top-1/2 -translate-y-1/2 text-center font-black tracking-tight text-[var(--crema)] [text-shadow:0_1px_6px_rgb(17_12_36/0.9)]">
          <Ajustado base="15.5cqi" lineas={2}>{nombre}</Ajustado>
        </span>
      </button>
      {s.filas.map((f, j) => (
        <ProyectoCirculo key={`${s.id}-${f.id}`} fila={f} j={j} sitio={sitios[j]} abierta={abierta && !abierto}
          destino={destino} nombreFila={nombreFila} estadoDe={estadoDe} textosDe={textosDe} abrir={() => setAbierto(f.id)} />
      ))}
      {jAbierto >= 0 && (
        <ProyectoInflado key={abierto} fila={s.filas[jAbierto]} sitio={sitios[jAbierto]} area={s.nombre} info={infoDe.get(s.filas[jAbierto].id) || null}
          destino={destino} nombreFila={nombreFila} estadoDe={estadoDe} textosDe={textosDe} />
      )}
      {/* The way back, tied to the geometry (2026-12-12, 21:05, Eugenio: «el volver atrás, que esté conectado
          geométricamente con… una flecha que apunte al círculo»): a small circle on the rim, exactly where the beam
          from the small geometry meets it, its arrow pointing back along the beam. From a project it goes back to the
          area; from the area, to the whole geometry. */}
      {(() => {
        const ang = rad(dir + 180);
        const x = 50 + 50 * Math.cos(ang), y = 50 + 50 * Math.sin(ang);
        const etiqueta = abierto ? `Volver a ${s.nombre}` : 'Volver a todas las áreas';
        return (
          <button type="button" onClick={() => (abierto ? setAbierto(null) : volver())} aria-label={etiqueta} title={etiqueta} data-volver=""
            className={cn('group absolute z-40 grid aspect-square w-[9%] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-[rgb(46_34_92)] text-[rgb(252_228_56)] outline-none [container-type:inline-size] transition-[opacity,transform,background-color] duration-300',
              'shadow-[0_0_0_2px_rgb(252_228_56),0_0_24px_-2px_rgb(252_228_56/0.6)] hover:scale-110 hover:bg-[rgb(252_228_56)] hover:text-[rgb(46_34_92)] focus-visible:ring-4 focus-visible:ring-white',
              abierta ? 'opacity-100 delay-500' : 'pointer-events-none opacity-0')}
            style={{ left: `${r2(x)}%`, top: `${r2(y)}%` }}>
            <ArrowLeft className="h-[52%] w-[52%]" strokeWidth={2.75} style={{ transform: `rotate(${r2(dir)}deg)` }} />
          </button>
        );
      })()}
    </>
  );
}

// ── A project, inflated in place: it grows from its own circle until it fills the area's circle ──
// Eugenio: «al pinchar… en fábrica, casas ecológicas, que sin cambiar de pantalla, sin que cargue otra página, se
// expanda de nuevo el círculo y me muestre la información más relevante de ese proyecto… Luego obviamente tendrá que
// haber un conocer más y que ya te lleva a la página completa.» And at 21:05: «quiero ver más allá de una imagen…
// como un pétalo de imágenes alrededor de ese proyecto. Como una flor… aunque sean círculos, que rodee el proyecto…
// No hace falta que sea 360 grados». So: its pictures as a flower in the upper half — one big circle and up to six
// petals round its top — then its name, state, year, areas, its line and «Conocer más». A petal, tapped, takes the
// middle. The way back is the arrow on the rim (`Burbuja`).
const PETALO = 7.2, CENTRO_FLOR = { x: 50, y: 31, r: 15.5 };
function ProyectoInflado({ fila, sitio, area, info, destino, nombreFila, estadoDe, textosDe }: {
  fila: FilaPortada; sitio: { x: number; y: number; rho: number }; area: string; info: ProyectoPortada | null;
  destino: (f: FilaPortada) => Destino | null; nombreFila: (f: FilaPortada) => string; estadoDe?: EstadoDe; textosDe?: TextosDe;
}) {
  const [crecido, setCrecido] = useState(false);
  const conocerRef = useRef<HTMLAnchorElement>(null);
  useEffect(() => { const t = requestAnimationFrame(() => setCrecido(true)); return () => cancelAnimationFrame(t); }, []);
  useEffect(() => { if (crecido) conocerRef.current?.focus({ preventScroll: true }); }, [crecido]);
  const h = HERRAMIENTAS[fila.id];
  const tx = textosDe?.(fila);
  const titulo = tx?.titulo || h?.titulo || nombreFila(fila);
  const estado = estadoDe?.(fila) || null;
  const texto = tx?.frase || info?.descripcion || fila.pagina?.descripcion || fila.pagina?.resumen || h?.texto || '';
  const fotos = useMemo(() => {
    const xs = [...(info?.imagenes || []), info?.portada, fila.pagina?.imagen].filter((u): u is string => !!u);
    return [...new Set(xs)].slice(0, 7);
  }, [info, fila.pagina?.imagen]);
  const [enMedio, setEnMedio] = useState(0);
  const petalos = fotos.map((u, i) => ({ u, i })).filter(x => x.i !== enMedio).slice(0, 6);
  const enc = fila.pagina?.encuadre;
  const dest = destino(fila);
  const areas = (info?.areas || []).filter(a => a && a.toLowerCase() !== area.toLowerCase()).slice(0, 2);
  // From its own circle (position and size) to the whole area's circle.
  const desde = `translate(${r2(sitio.x - 50)}%, ${r2(sitio.y - 50)}%) scale(${r2(sitio.rho / 50)})`;
  const boton = 'inline-flex items-center gap-[0.35em] rounded-full font-black outline-none focus-visible:ring-4 focus-visible:ring-white';
  const conocer = <>Conocer más <ArrowUpRight className="h-[1.1em] w-[1.1em]" /></>;
  // The petals on an arc over the top of the big circle, from its left to its right.
  const dist = CENTRO_FLOR.r + PETALO + 1.2;
  const lugarPetalo = (k: number, n: number) => {
    // Five or six petals need a wider arc (from a little below the left to a little below the right) not to overlap.
    const desdeA = n >= 5 ? 165 : 190, arco = n >= 5 ? 210 : 160;
    const a = rad(n === 1 ? 300 : desdeA + (k * arco) / Math.max(1, n - 1));
    return { x: CENTRO_FLOR.x + dist * Math.cos(a), y: CENTRO_FLOR.y + dist * Math.sin(a) };
  };
  const foto = (u: string, w: number) => miniatura(u, w);
  return (
    <div role="dialog" aria-modal="false" aria-label={titulo} data-proyecto-abierto={fila.id}
      className="absolute inset-0 z-30 overflow-hidden rounded-full [container-type:inline-size] motion-reduce:transition-none"
      style={{
        transform: crecido ? 'translate(0,0) scale(1)' : desde, opacity: crecido ? 1 : 0.4,
        transition: 'transform 700ms cubic-bezier(0.22,1,0.36,1), opacity 350ms ease-out',
        background: 'radial-gradient(circle at 50% 38%, rgb(60 45 118), rgb(18 13 38) 78%)',
        boxShadow: '0 0 0 2px rgb(252 228 56), 0 0 70px -10px rgb(236 210 130 / 0.6)',
      }}>
      {/* The flower: the big circle and its petals */}
      <div className={cn('absolute inset-0 transition-opacity duration-300', crecido ? 'opacity-100 delay-200' : 'opacity-0')}>
        <span className="absolute aspect-square -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-full shadow-[0_0_0_2px_rgb(252_228_56),0_10px_40px_-10px_rgb(0_0_0/0.6)]"
          style={{ left: `${CENTRO_FLOR.x}%`, top: `${CENTRO_FLOR.y}%`, width: `${CENTRO_FLOR.r * 2}%` }}>
          {fotos.length
            ? <img key={fotos[enMedio]} src={foto(fotos[enMedio], 800)} alt="" decoding="async" draggable={false} className="absolute inset-0 h-full w-full object-cover"
                style={{ objectPosition: enMedio === 0 ? `${enc?.x ?? 50}% ${enc?.y ?? 40}%` : '50% 50%' }} />
            : h ? <span className={cn('absolute inset-0', h.fondo)}><h.Visual /></span>
            : <span className="luz-oro absolute inset-[14%]" style={TINTAS_ORO}><EmblemaArea area={areaDeIcono(area, area)} /></span>}
        </span>
        {petalos.map(({ u, i }, k) => {
          const c = lugarPetalo(k, petalos.length);
          return (
            <button key={u} type="button" onClick={() => setEnMedio(i)} aria-label={`Ver la imagen ${i + 1} de ${titulo}`}
              className="absolute aspect-square -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-full outline-none shadow-[0_0_0_1.5px_rgb(236_210_130/0.85)] transition-[transform,box-shadow] duration-300 hover:scale-110 hover:shadow-[0_0_0_2px_rgb(252_228_56),0_0_20px_rgb(252_228_56/0.5)] focus-visible:ring-4 focus-visible:ring-white"
              style={{ left: `${r2(c.x)}%`, top: `${r2(c.y)}%`, width: `${PETALO * 2}%`, transform: crecido ? undefined : 'scale(0)', transition: `transform 500ms cubic-bezier(0.34,1.4,0.64,1) ${300 + k * 70}ms` }}>
              <img src={foto(u, 300)} alt="" decoding="async" draggable={false} className="h-full w-full object-cover" />
            </button>
          );
        })}
      </div>
      {/* Its words, under the flower */}
      <div className={cn('absolute inset-x-[13%] top-[51%] flex flex-col items-center text-center transition-opacity duration-300', crecido ? 'opacity-100 delay-300' : 'opacity-0')}>
        <h3 className="w-full font-black leading-[1.05] tracking-tight text-[var(--crema)]" style={{ fontSize: titulo.length > 34 ? '4.6cqi' : '5.6cqi' }}>{titulo}</h3>
        <p className="mt-[1.4cqi] flex flex-wrap items-center justify-center gap-[1.2cqi] font-bold text-[var(--oro)]" style={{ fontSize: '2.7cqi' }}>
          {estado && <span className="inline-flex items-center gap-[0.4em] rounded-full bg-white/10 px-[0.7em] py-[0.2em] ring-1 ring-[var(--oro)]/40"><span aria-hidden className="inline-block h-[0.6em] w-[0.6em] rounded-full" style={{ background: estado.color || 'var(--amarillo)' }} />{estado.label}</span>}
          {info?.ano && <span className="rounded-full bg-white/10 px-[0.7em] py-[0.2em] ring-1 ring-[var(--oro)]/40">Desde {info.ano}</span>}
          {areas.map(a => <span key={a} className="rounded-full bg-white/10 px-[0.7em] py-[0.2em] ring-1 ring-[var(--oro)]/40">{a}</span>)}
        </p>
        {texto && <p className="mt-[1.6cqi] line-clamp-3 w-[94%] font-medium leading-snug text-[var(--crema)]/85" style={{ fontSize: '3cqi' }}>{texto}</p>}
        {dest && (
          <div className="mt-[2.4cqi]" style={{ fontSize: '3.1cqi' }}>
            {dest.fuera
              ? <a ref={conocerRef} href={dest.href} className={cn(boton, 'bg-[rgb(252_228_56)] px-[1.1em] py-[0.55em] text-[rgb(46_34_92)] hover:bg-white')}>{conocer}</a>
              : <Link ref={conocerRef} to={dest.href} className={cn(boton, 'bg-[rgb(252_228_56)] px-[1.1em] py-[0.55em] text-[rgb(46_34_92)] hover:bg-white')}>{conocer}</Link>}
          </div>
        )}
      </div>
    </div>
  );
}

// ── A project: a circle of the open area, with its picture toned in gold and its name ──
function ProyectoCirculo({ fila, j, sitio, abierta, nombreFila, estadoDe, textosDe, abrir }: {
  fila: FilaPortada; j: number; sitio: { x: number; y: number; rho: number }; abierta: boolean;
  destino: (f: FilaPortada) => Destino | null; nombreFila: (f: FilaPortada) => string; estadoDe?: EstadoDe; textosDe?: TextosDe;
  /** Inflates it in place (`ProyectoInflado`); its page is one more tap away, «Conocer más». */
  abrir: () => void;
}) {
  const h = HERRAMIENTAS[fila.id];
  const tx = textosDe?.(fila);
  const titulo = tx?.titulo || h?.titulo || nombreFila(fila);
  const estado = estadoDe?.(fila) || null;
  const img = fila.pagina?.imagen || null;
  const enc = fila.pagina?.encuadre;
  const dibujo: ReactNode = h
    ? <span className={cn('absolute inset-0', h.fondo)}><h.Visual /></span>
    : img
      ? <img src={miniatura(img, 400)} alt="" decoding="async" draggable={false} className="absolute inset-0 h-full w-full object-cover" style={{ objectPosition: `${enc?.x ?? 50}% ${enc?.y ?? 40}%` }} />
      : null;
  // Born at the heart, small and turned, one after another.
  const brote: CSSProperties = {
    transformOrigin: '50% 50%',
    transform: abierta ? 'scale(1) rotate(0deg)' : 'scale(0.2) rotate(-50deg)',
    opacity: abierta ? 1 : 0,
    transition: 'transform 760ms cubic-bezier(0.34,1.4,0.64,1), opacity 380ms ease-out',
    transitionDelay: abierta ? `${380 + j * 80}ms` : '0ms',
  };
  const contenido = (
    <>
      <span aria-hidden className="absolute inset-[5%] rounded-full ring-1 ring-[var(--oro)]/20" />
      {/* On hover, the sign that there is more behind: a dashed ring turning on the rim and a «+ Ver» at the foot
          (Eugenio: «al hacer hover… se vea que algo hay detrás de ellos»). */}
      <span aria-hidden className="pointer-events-none absolute -inset-[4%] rounded-full border-[0.6cqi] border-dashed border-[rgb(252_228_56)] opacity-0 transition-opacity duration-300 group-hover:animate-[spin_9s_linear_infinite] group-hover:opacity-100 group-focus-visible:opacity-100 motion-reduce:group-hover:animate-none" />
      <span aria-hidden className="pointer-events-none absolute bottom-[7%] left-1/2 inline-flex -translate-x-1/2 translate-y-[30%] items-center gap-[0.25em] rounded-full bg-[rgb(252_228_56)] px-[0.7em] py-[0.25em] font-black text-[rgb(46_34_92)] opacity-0 shadow-md transition-[opacity,transform] duration-300 group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100" style={{ fontSize: '8.5cqi' }}>
        <Plus className="h-[1em] w-[1em]" strokeWidth={3} /> Ver
      </span>
      {dibujo && (
        <span className="absolute left-1/2 top-[19%] block aspect-[5/2] w-[74%] -translate-x-1/2 overflow-hidden rounded-[0.5rem] ring-1 ring-[var(--oro)]/40" style={{ filter: 'url(#luz-oro-duotono)' }}>
          {dibujo}
        </span>
      )}
      <span className={cn('absolute inset-x-[13%] text-center font-extrabold text-[var(--crema)]', dibujo ? 'top-[53%]' : 'top-1/2 -translate-y-1/2')}>
        <Ajustado base="11cqi" lineas={dibujo ? 2 : 3}>
          {estado && <span aria-hidden className="mr-[0.3em] inline-block h-[0.55em] w-[0.55em] rounded-full align-[0.06em] ring-1 ring-[var(--oro)]" style={{ background: estado.color || 'var(--amarillo)' }} />}
          {titulo}
        </Ajustado>
      </span>
    </>
  );
  const clases = 'group pointer-events-auto absolute aspect-square -translate-x-1/2 -translate-y-1/2 cursor-pointer rounded-full outline-none [container-type:inline-size] transition-[transform,box-shadow] duration-300 hover:scale-[1.1] hover:shadow-[0_0_0_2px_rgb(252_228_56),0_0_34px_-2px_rgb(252_228_56/0.75)] focus-visible:ring-4 focus-visible:ring-[var(--amarillo)] shadow-[0_0_0_1.5px_rgb(236_210_130/0.8)]';
  const lugar: CSSProperties = { left: `${r2(sitio.x)}%`, top: `${r2(sitio.y)}%`, width: `${r2(sitio.rho * 2)}%`, background: 'radial-gradient(circle at 50% 40%, rgb(48 36 96), rgb(20 14 42) 75%)' };
  const etiqueta = `${titulo}${estado ? ` (${estado.label})` : ''}: abrir aquí`;
  return (
    <div className={cn('absolute inset-0 z-20', abierta ? 'pointer-events-none' : 'pointer-events-none [&_*]:!pointer-events-none')} style={brote} data-proyecto={fila.id}>
      <button type="button" onClick={abrir} className={clases} style={lugar} aria-label={etiqueta} tabIndex={abierta ? 0 : -1}>{contenido}</button>
    </div>
  );
}

// ── The caption: at rest a hint, with an area open its name and vision, with the principles their title ──
function Rotulo({ modo, s, secciones, total, principios, vertical, lugar, volver }: {
  modo: Modo; s: Seccion | null; secciones: number; total: number; principios?: ConfigPrincipios | null; vertical: boolean;
  /** With an area open on a wide screen: right under the small geometry (cqmin from the stage's centre). */
  lugar: { x: number; y: number; ancho: number } | null; volver: () => void;
}) {
  const caja = 'pointer-events-auto max-w-sm rounded-2xl bg-[var(--noche-2)]/90 px-4 py-3 shadow-[0_0_0_1px_rgb(236_210_130/0.35)] backdrop-blur';
  const atras = (
    <button type="button" onClick={volver} className="mt-2 inline-flex items-center gap-1.5 rounded-full text-sm font-bold text-[var(--amarillo)] underline-offset-2 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--amarillo)]">
      <ArrowLeft className="h-4 w-4" />Toda la geometría
    </button>
  );
  return (
    <div className={cn('pointer-events-none absolute z-40 flex', lugar ? 'justify-start' : 'inset-x-3 bottom-3 justify-center sm:inset-x-auto sm:bottom-5 sm:left-5 sm:justify-start')} aria-live="polite"
      style={lugar ? { left: `calc(50% + ${r2(lugar.x)}cqmin)`, top: `calc(50% + ${r2(lugar.y)}cqmin)`, width: `min(24rem, ${r2(lugar.ancho)}cqmin)` } : undefined}>
      {/* No box for an open area (2026-12-12, 21:05, Eugenio, of the box with the area's name and vision: «Eso no,
          eso quítalo»). The way back is the arrow on the large circle's rim. */}
      {modo === 'principios' ? (
        <div className={caja} data-rotulo="principios">
          <p className="text-lg font-black tracking-tight text-[var(--crema)]">{principios?.titulo || 'Nuestros principios'}</p>
          {principios?.texto && <p className="mt-1 line-clamp-3 text-sm leading-snug text-[var(--crema)]/75">{principios.texto}</p>}
          {atras}
        </div>
      ) : null /* At rest, nothing: 2026-12-12, Eugenio, «elimina este mensaje de abajo a la izquierda» (the count and
                  the «pulsa un círculo» hint; the hover of each circle already invites the click). */}
    </div>
  );
}
