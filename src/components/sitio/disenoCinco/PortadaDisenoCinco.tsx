import { Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactElement } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { CameraControls, CameraControlsImpl } from '@react-three/drei';
import { EffectComposer, Outline, Selection, ToneMapping } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import * as THREE from 'three';
import { ArrowLeft, ArrowUp, ArrowUpRight, Check, Clock, Hand, Home as Casa, MapPin, Minus, Plus, Users } from 'lucide-react';
import { CONTENIDO, ESCALAS, NOMBRE_AREA, areasDePieza, type IdArea, type IdEscala } from './escalas';
import { ContextoMapa } from './piezas';
import { Aldea3D, Pueblo3D } from './Escenas';
import { Individuo3D, Familia3D, Ciudad3D, Pais3D, Continente3D, Planeta3D } from './Escenas2';
import { Geometria, ANILLO, radioDe } from '../disenoCuatro/geometria';
import { EmblemaArea } from '../disenoTres/emblemas';
import { MARCA } from '../disenoTres/marca';
import { Ajustado } from '../disenoTres/ajustado';
import { miniatura } from '../../../utils/miniatura';
import type { DatosPortada, ProyectoPortada } from '../portadaEscaparate';

// ============================================================================
// DISEÑO 5 — THE MAP OF SOLUTIONS, SCALE BY SCALE (2026-12-12, Eugenio)
// ============================================================================
// 22:08: «Un mapa 3D… que el usuario clique en vivienda, en las placas solares… en la flota de vehículos… en el
// bosque comestible… parecido a un videojuego.» 22:49, on the first version: «haz que la imagen 3D sea estática y no
// esté continuamente cambiando la cámara… para que no maree. Pon en el mapa el nombre, no solo el icono de cada área…
// en vez de comunidad llámalo aldea… el título son soluciones para comunidades humanas. Debajo el logo… bien grande…
// la escala… mete… planeta… como si fuese parte de un menú superior… que ocupe la pantalla entera… lo de 16 de 27
// soluciones en marcha… quítalo… en vez de poner abajo lo de energía, movilidad… ponlo… como en el diseño 4, en forma
// de círculos dentro de un círculo… en la parte derecha… la pestaña que se abre a la derecha, que sea más grande y los
// proyectos sean más grandes… quita el contador de soluciones.»
//
// So: a title and the logo, then a world filling the screen. The eight scales are the menu along its top. The camera
// never moves on its own: it stands still until you drag it, and a click lights the piece and its area instead of
// flying there. On the right, Diseño 4's circle of areas (its geometry, emblems and gold); choosing an area there or
// on the map turns that column into the area's panel: the solutions at that scale, «En marcha» with their projects
// in large or «Pendiente de trabajar», what to do when it needs the scale above, and the people of the area. No
// counters anywhere.
//
// Cost: one WebGL canvas, drawn only while on screen; no models to download; postprocessing limited to the outline.

export type PersonaMapa = { id: string; nombre: string; foto: string | null; rol?: string; areas: string[]; proyectos: string[] };

/** Diseño 4's order round the ring: neighbours are related. */
const ORDEN_CIRCULO: IdArea[] = ['energia', 'movilidad', 'informatica', 'economia', 'politica', 'seguridad', 'conciencia', 'relaciones', 'salud', 'agricultura', 'vivienda'];
const NOCHE = { ...MARCA, '--noche': 'rgb(46 34 92)', '--noche-2': 'rgb(30 22 62)', '--oro': 'rgb(236 210 130)' } as CSSProperties;
const TINTAS_ORO = { '--morado': 'rgb(236 210 130)', '--amarillo': 'rgb(236 210 130 / 0.28)', '--verde': 'rgb(236 210 130 / 0.8)' } as CSSProperties;

const sinTildes = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
/** A person's area name (from the Sistemas table) as an area of the map, or null. «Comunidad» is the wheel's other
 *  name for Vivienda. */
function areaDeNombre(nombre: string): IdArea | null {
  const t = sinTildes(nombre);
  if (/salud|medicin/.test(t)) return 'salud';
  if (/seguridad|defensa/.test(t)) return 'seguridad';
  if (/relacion/.test(t)) return 'relaciones';
  if (/energ/.test(t)) return 'energia';
  if (/movilidad/.test(t)) return 'movilidad';
  if (/politic/.test(t)) return 'politica';
  if (/econom/.test(t)) return 'economia';
  if (/vivienda|comunidad/.test(t)) return 'vivienda';
  if (/agricult|alimenta/.test(t)) return 'agricultura';
  if (/informat/.test(t)) return 'informatica';
  if (/concien|educa|cultura|arte/.test(t)) return 'conciencia';
  return null;
}

// Where the camera stands for each map: the whole world in view, a little from above, like a game board.
type Vista = { pos: [number, number, number]; cerca: number; lejos: number; sombra: number; niebla?: [number, number]; espacio?: boolean };
const VISTA: Record<IdEscala, Vista> = {
  individuo: { pos: [20, 17, 24], cerca: 8, lejos: 70, sombra: 18, niebla: [80, 160] },
  familia: { pos: [35, 31, 41], cerca: 12, lejos: 130, sombra: 28, niebla: [130, 260] },
  aldea: { pos: [69, 57, 80], cerca: 14, lejos: 200, sombra: 46, niebla: [200, 380] },
  pueblo: { pos: [118, 100, 137], cerca: 20, lejos: 320, sombra: 76, niebla: [300, 600] },
  ciudad: { pos: [172, 152, 198], cerca: 40, lejos: 480, sombra: 118, niebla: [440, 880] },
  pais: { pos: [218, 200, 262], cerca: 60, lejos: 640, sombra: 170, niebla: [600, 1150] },
  continente: { pos: [276, 252, 328], cerca: 90, lejos: 820, sombra: 230, niebla: [800, 1500] },
  planeta: { pos: [0, 36, 150], cerca: 55, lejos: 320, sombra: 45, espacio: true },
};
const CIELO = '#cfe7f6', ESPACIO = '#0b1026';

type Mando = { inicio: () => void; zoom: (k: number) => void };

/** The camera stands still: no idle turn, no flights. It moves only when someone drags it or presses zoom. */
function Camara({ escala, mando }: { escala: IdEscala; mando: React.MutableRefObject<Mando | null> }) {
  const ref = useRef<CameraControls>(null);
  const { gl, size } = useThree();
  // A portrait screen sees less sideways: start farther, so the whole world fits across.
  const aspecto = size.width / Math.max(1, size.height);
  const lejos = aspecto < 1 ? Math.min(1.8, 0.8 / aspecto) : 1;
  const v = VISTA[escala];
  const pos = v.pos.map(n => n * lejos) as [number, number, number];
  useEffect(() => {
    const c = ref.current; if (!c) return;
    // The wheel scrolls the page; zoom is on the buttons and the pinch.
    c.mouseButtons.wheel = CameraControlsImpl.ACTION.NONE;
    // One finger: a horizontal drag turns the world, a vertical one scrolls the page.
    const t = setTimeout(() => { gl.domElement.style.touchAction = 'pan-y'; }, 0);
    return () => clearTimeout(t);
  }, [gl]);
  useEffect(() => {
    const c = ref.current; if (!c) return;
    c.minDistance = v.cerca; c.maxDistance = v.lejos * lejos;
    c.maxPolarAngle = v.espacio ? Math.PI - 0.15 : 1.32;
    c.minPolarAngle = v.espacio ? 0.15 : 0.35;
    // A new map: the camera is simply there, no travelling.
    c.setLookAt(pos[0], pos[1], pos[2], 0, 0, 0, false);
  }, [escala, lejos]);
  mando.current = {
    inicio: () => { ref.current?.setLookAt(pos[0], pos[1], pos[2], 0, 0, 0, false); },
    zoom: k => { ref.current?.dolly(k * v.cerca * 0.9, true); },
  };
  return <CameraControls ref={ref} makeDefault smoothTime={0.35} dollyToCursor={false} />;
}

/** On wide screens the right column covers part of the map: the picture's centre moves left by its width. */
function Desplazar({ px }: { px: number }) {
  const { camera, size } = useThree();
  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera;
    if (px > 0) {
      cam.aspect = (size.width + px) / size.height;
      cam.setViewOffset(size.width + px, size.height, px, 0, size.width, size.height);
    } else {
      cam.aspect = size.width / size.height;
      cam.clearViewOffset();
    }
    cam.updateProjectionMatrix();
  }, [camera, size.width, size.height, px]);
  return null;
}

const ESCENA: Record<IdEscala, () => ReactElement> = {
  individuo: Individuo3D, familia: Familia3D, aldea: Aldea3D, pueblo: Pueblo3D, ciudad: Ciudad3D, pais: Pais3D, continente: Continente3D, planeta: Planeta3D,
};
function Mundo({ escala, suave }: { escala: IdEscala; suave: boolean }) {
  const v = VISTA[escala], s = v.sombra, Escena = ESCENA[escala];
  return (
    <>
      <color attach="background" args={[v.espacio ? ESPACIO : CIELO]} />
      {v.niebla && <fog attach="fog" args={[CIELO, v.niebla[0], v.niebla[1]]} />}
      <hemisphereLight args={v.espacio ? ['#c9d6ff', '#1a2140', 0.55] : ['#eaf6ff', '#6f8f4a', 0.95]} />
      <directionalLight position={v.espacio ? [80, 50, 90] : [s * 0.9, s * 1.5, s * 0.7]} intensity={v.espacio ? 2.6 : 2.3} color="#fff3dc" castShadow
        shadow-mapSize={suave ? [1024, 1024] : [2048, 2048]} shadow-bias={-0.0004}
        shadow-camera-left={-s} shadow-camera-right={s} shadow-camera-top={s} shadow-camera-bottom={-s} shadow-camera-far={s * 6} />
      <ambientLight intensity={v.espacio ? 0.15 : 0.25} />
      <Escena />
    </>
  );
}

function useEnPantalla(ref: React.RefObject<HTMLElement | null>) {
  const [si, setSi] = useState(false);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    let visto = false;
    const io = new IntersectionObserver(([e]) => { visto = e.isIntersecting; setSi(visto && !document.hidden); }, { rootMargin: '120px' });
    io.observe(el);
    const vis = () => setSi(visto && !document.hidden);
    document.addEventListener('visibilitychange', vis);
    return () => { io.disconnect(); document.removeEventListener('visibilitychange', vis); };
  }, [ref]);
  return si;
}
function useAncho(min: number) {
  const [si, setSi] = useState(() => typeof window !== 'undefined' && window.matchMedia(`(min-width: ${min}px)`).matches);
  useEffect(() => {
    const m = window.matchMedia(`(min-width: ${min}px)`);
    const f = () => setSi(m.matches);
    m.addEventListener('change', f);
    return () => m.removeEventListener('change', f);
  }, [min]);
  return si;
}
/** The page sits inside a container with CSS `zoom` (0.9 on luzhumanidad.com). Inside it, 100vw is 90 % of the screen
 *  and the canvas measures itself in one unit while the pointer arrives in another. The map undoes it on itself:
 *  `zoom: 1 / k`, so everything inside it is at 1 again (checked in production on 2026-12-12: full width, exact height). */
function useZoomPadres(ref: React.RefObject<HTMLElement | null>) {
  const [k, setK] = useState(1);
  useLayoutEffect(() => {
    let z = 1, el = ref.current?.parentElement || null;
    while (el) { const v = parseFloat(getComputedStyle(el).zoom || '1'); if (v > 0 && Number.isFinite(v)) z *= v; el = el.parentElement; }
    if (Math.abs(z - 1) > 0.01) setK(z);
  }, []);
  return k;
}
function hayWebGL() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
}

export default function PortadaDisenoCinco({ portada, personas, enlaceProyecto, enlacePersona, logo, marca }: {
  portada?: DatosPortada | null;
  personas?: PersonaMapa[] | null;
  enlaceProyecto: (p: ProyectoPortada) => string;
  enlacePersona: (id: string) => string;
  logo?: string | null;
  marca?: string;
}) {
  const [escala, setEscala] = useState<IdEscala>('aldea');
  const [area, setArea] = useState<IdArea | null>(null);
  const [pieza, setPieza] = useState<string | null>(null);
  const [encima, setEncima] = useState<string | null>(null);
  const [tocado, setTocado] = useState(false);
  const caja = useRef<HTMLElement>(null);
  const columna = useRef<HTMLElement>(null);
  const bajo = useRef<HTMLDivElement>(null);
  const visible = useEnPantalla(caja);
  const mando = useRef<Mando | null>(null);
  const [gl] = useState(() => (typeof document === 'undefined' ? true : hayWebGL()));
  const [tactil] = useState(() => typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches);
  const ancho = useAncho(1024);
  const zoomPadres = useZoomPadres(caja);
  const deshacer = zoomPadres !== 1 ? ({ zoom: 1 / zoomPadres } as CSSProperties) : undefined;
  // The right column's width, measured: the picture's centre moves left by exactly that much.
  const [colW, setColW] = useState(0);
  useLayoutEffect(() => {
    const el = columna.current;
    if (!el || !ancho) { setColW(0); return; }
    const medir = () => setColW(el.offsetWidth + 16);
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ancho]);

  const cargando = portada === undefined;
  const proyectos = portada?.proyectos || [];
  /** The association's projects behind a solution: matched by title, so a renamed project is found by its new name. */
  const proyectosDe = useCallback((re?: RegExp) => (re ? proyectos.filter(p => re.test(p.titulo)) : []), [proyectos]);
  const enMarcha = useCallback((id: string) => cargando || Object.values(CONTENIDO[escala]).some(a => a.soluciones.some(s => s.pieza === id && proyectosDe(s.proyecto).length > 0)), [cargando, escala, proyectosDe]);

  const registrar = useCallback(() => {}, []);
  const elegir = useCallback((id: string) => {
    setTocado(true);
    setPieza(id);
    const suyas = areasDePieza(escala, id);
    setArea(a => (a && suyas.includes(a) ? a : suyas[0] || null));
  }, [escala]);
  const elegirArea = (a: IdArea | null) => { setTocado(true); setArea(a); setPieza(null); };
  const irA = (e: IdEscala) => { setTocado(true); setEscala(e); setPieza(null); };
  // On a phone the panel is under the map: bring it into view when something is chosen.
  useEffect(() => {
    if (!area || ancho || !bajo.current) return;
    const r = bajo.current.getBoundingClientRect();
    if (r.top > window.innerHeight * 0.6) bajo.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [area, pieza]);
  useEffect(() => {
    if (!area) return;
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { setArea(null); setPieza(null); } };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [area]);

  const ctx = useMemo(() => ({ escala, enMarcha, encima, setEncima, area, pieza, elegir, registrar }), [escala, enMarcha, encima, area, pieza, elegir, registrar]);
  const idx = ESCALAS.findIndex(x => x.id === escala);
  const def = ESCALAS[idx];
  const siguiente = ESCALAS[idx + 1] || null;
  const imagenLogo = logo && /^(https?:|\/)/.test(logo) ? miniatura(logo, 400) : null;

  const columnaContenido = area
    ? <Panel {...{ escala, area, pieza, cargando, proyectosDe, enlaceProyecto, enlacePersona, personas }}
        volver={() => elegirArea(null)} elegir={elegir} subir={siguiente ? () => irA(siguiente.id) : null} siguiente={siguiente?.nombre || null} />
    : <CirculoAreas escala={escala} elegir={a => elegirArea(a)} logo={imagenLogo} marca={marca || ''} />;

  return (
    <div data-diseno="5" style={NOCHE}>
      <style>{'.luz-oro .fill-white{fill:rgb(236 210 130 / .1)}'}</style>
      {/* THE TITLE AND THE LOGO, large */}
      <header className="mx-auto max-w-4xl px-4 pb-8 pt-4 text-center sm:pb-12 sm:pt-8">
        <h1 className="text-4xl font-black tracking-tight text-[var(--morado)] sm:text-6xl lg:text-7xl">Soluciones para comunidades humanas</h1>
        <div className="mt-6 flex flex-col items-center sm:mt-10">
          {imagenLogo && <img src={imagenLogo} alt={marca || 'Logo'} className="h-40 w-40 rounded-full bg-white object-contain p-2 shadow-[0_20px_60px_-20px_rgb(46_34_92/0.55)] ring-4 ring-[var(--amarillo)] sm:h-60 sm:w-60" />}
          {marca && <p className="mt-4 text-2xl font-black tracking-tight text-[var(--morado)] sm:text-4xl">{marca}</p>}
        </div>
      </header>

      {/* THE WORLD, filling the screen */}
      <section ref={caja} data-ancla="proyectos" aria-label="Mapa de soluciones por escala"
        className="relative ml-[calc(50%-50vw)] h-[calc(100svh-72px)] min-h-[520px] w-screen scroll-mt-[72px] overflow-hidden outline-none"
        style={{ ...deshacer, background: VISTA[escala].espacio ? ESPACIO : CIELO }}>
        {gl ? (
          <Canvas shadows dpr={[1, tactil ? 1.5 : 2]} frameloop={visible ? 'always' : 'never'}
            camera={{ position: VISTA.aldea.pos, fov: 36, near: 0.5, far: 3000 }}
            gl={{ antialias: false, powerPreference: 'high-performance' }}
            onPointerMissed={() => setPieza(null)}>
            <ContextoMapa.Provider value={ctx}>
              <Suspense fallback={null}>
                <Selection>
                  <EffectComposer multisampling={tactil ? 0 : 4} autoClear={false}>
                    <Outline blur visibleEdgeColor={0xfce438} hiddenEdgeColor={0xfce438} edgeStrength={8} width={900} />
                    <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
                  </EffectComposer>
                  <Mundo key={escala} escala={escala} suave={tactil} />
                </Selection>
              </Suspense>
              <Desplazar px={ancho ? colW : 0} />
              <Camara escala={escala} mando={mando} />
            </ContextoMapa.Provider>
          </Canvas>
        ) : (
          <div className="grid h-full place-items-center p-8 text-center text-sm font-bold text-slate-600">
            Este navegador no puede dibujar el mapa en 3D. Las áreas y sus soluciones siguen a la derecha.
          </div>
        )}

        {/* THE SCALES: the menu along the top */}
        <nav aria-label="Escala" className="absolute inset-x-0 top-0 z-50 flex justify-center px-3 pt-3 sm:px-5 sm:pt-4" style={{ right: ancho ? colW : 0 }}>
          <ol className="flex max-w-full gap-1 overflow-x-auto rounded-2xl bg-white/90 p-1.5 shadow-lg backdrop-blur [scrollbar-width:none]">
            {ESCALAS.map((e, i) => {
              const act = e.id === escala;
              return (
                <li key={e.id} className="shrink-0">
                  <button type="button" onClick={() => irA(e.id)} aria-current={act ? 'page' : undefined}
                    className={`flex flex-col items-center rounded-xl px-2.5 py-1.5 leading-tight transition-colors 2xl:px-3.5 ${act ? 'bg-[var(--morado)] text-white' : 'text-slate-700 hover:bg-slate-100'}`}>
                    <span className="flex items-center gap-1.5 text-[13px] font-black sm:text-sm">
                      <span className={`hidden h-5 w-5 place-items-center rounded-full text-[10px] font-black 2xl:grid ${act ? 'bg-[var(--amarillo)] text-[var(--morado)]' : 'bg-slate-100 text-slate-500'}`}>{i + 1}</span>
                      {e.nombre}
                    </span>
                    <span className={`hidden text-[10px] font-semibold 2xl:block ${act ? 'text-white/75' : 'text-slate-500'}`}>{e.personas}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>

        {/* WHAT THIS SCALE IS */}
        <div className="pointer-events-none absolute bottom-4 left-4 z-40 hidden max-w-sm rounded-2xl bg-white/85 p-4 shadow-lg backdrop-blur sm:block">
          <p className="text-[11px] font-black uppercase tracking-wider text-emerald-700">Escala {idx + 1} · {def.nombre} · {def.personas}</p>
          <p className="mt-0.5 text-lg font-black leading-snug text-slate-900">{def.titulo}</p>
          <p className="mt-1 text-[13px] leading-snug text-slate-600">{def.texto}</p>
        </div>

        {/* ZOOM AND HOME */}
        {gl && (
          <div className="absolute bottom-4 z-40 flex flex-col gap-1.5" style={{ right: (ancho ? colW : 0) + 16 }}>
            {[
              { icono: <Plus className="h-4 w-4" />, txt: 'Acercar', f: () => mando.current?.zoom(1) },
              { icono: <Minus className="h-4 w-4" />, txt: 'Alejar', f: () => mando.current?.zoom(-1) },
              { icono: <Casa className="h-4 w-4" />, txt: 'Ver todo', f: () => { setPieza(null); mando.current?.inicio(); } },
            ].map(b => (
              <button key={b.txt} type="button" onClick={b.f} aria-label={b.txt} title={b.txt}
                className="grid h-10 w-10 place-items-center rounded-full bg-white/90 text-slate-800 shadow-md backdrop-blur transition-colors hover:bg-white">{b.icono}</button>
            ))}
          </div>
        )}

        {/* FIRST-TIME HINT */}
        {gl && !tocado && (
          <div className="pointer-events-none absolute left-1/2 top-24 z-30 -translate-x-1/2" style={ancho ? { left: `calc((100% - ${colW}px) / 2)` } : undefined}>
            <p className="flex items-center gap-2 whitespace-nowrap rounded-full bg-[var(--morado)]/90 px-4 py-2 text-sm font-black text-white shadow-xl">
              <Hand className="h-4 w-4 text-[var(--amarillo)]" />
              {tactil ? 'Toca un nombre del mapa' : 'Pulsa en un nombre o en cualquier cosa del mapa'}
            </p>
          </div>
        )}

        {/* THE RIGHT COLUMN: the circle of areas, or the chosen area */}
        {ancho && (
          <aside ref={columna} aria-label={area ? `Área de ${NOMBRE_AREA[area]}` : 'Áreas'}
            className={`absolute bottom-3 right-3 top-3 z-40 w-[clamp(440px,40vw,720px)] overflow-hidden rounded-[28px] shadow-2xl ${area ? 'bg-white' : 'bg-[var(--noche)]'}`}>
            <div className="h-full overflow-y-auto">{columnaContenido}</div>
          </aside>
        )}
      </section>

      {/* On phones and tablets the column goes under the map */}
      {!ancho && (
        <div ref={bajo} style={deshacer} className={`ml-[calc(50%-50vw)] w-screen scroll-mt-[72px] ${area ? 'bg-white' : 'bg-[var(--noche)]'}`}>
          <div className="mx-auto max-w-xl">{columnaContenido}</div>
        </div>
      )}
    </div>
  );
}

// ── Diseño 4's circle of areas, rescued: gold geometry on night purple, the logo in the middle ──
function CirculoAreas({ escala, elegir, logo, marca }: { escala: IdEscala; elegir: (a: IdArea) => void; logo: string | null; marca: string }) {
  const n = ORDEN_CIRCULO.length;
  const angulos = useMemo(() => ORDEN_CIRCULO.map((_, i) => -90 + (i * 360) / n), [n]);
  const radio = radioDe(n);
  const def = ESCALAS.find(e => e.id === escala)!;
  return (
    <div className="relative flex min-h-full flex-col justify-center px-4 py-6 sm:px-6">
      <div aria-hidden className="pointer-events-none absolute inset-0" style={{ background: 'radial-gradient(ellipse at 50% 45%, rgb(82 64 150 / 0.75) 0%, rgb(46 34 92 / 0) 65%)' }} />
      <p className="relative text-center text-[11px] font-black uppercase tracking-[0.2em] text-[var(--oro)]">Áreas de innovación · {def.nombre}</p>
      <div className="relative mx-auto mt-3 aspect-square w-full max-w-[560px]">
        <Geometria angulos={angulos} />
        {ORDEN_CIRCULO.map((a, i) => {
          const g = (angulos[i] * Math.PI) / 180;
          const x = 50 + ANILLO * Math.cos(g), y = 50 + ANILLO * Math.sin(g);
          return (
            <button key={a} type="button" onClick={() => elegir(a)} data-circulo={a} aria-label={`${NOMBRE_AREA[a]}: ver sus soluciones en ${def.de}`}
              className="group absolute z-[1] aspect-square -translate-x-1/2 -translate-y-1/2 cursor-pointer rounded-full shadow-[0_0_0_1.5px_rgb(236_210_130/0.75),0_0_24px_-6px_rgb(236_210_130/0.35)] outline-none transition-[transform,box-shadow] duration-300 [container-type:inline-size] hover:z-[2] hover:scale-[1.12] hover:shadow-[0_0_0_3px_rgb(252_228_56),0_0_0_9px_rgb(252_228_56/0.18),0_0_48px_2px_rgb(252_228_56/0.55)] focus-visible:scale-[1.12] focus-visible:ring-4 focus-visible:ring-[var(--amarillo)]"
              style={{ left: `${x}%`, top: `${y}%`, width: `${radio * 2}%`, background: 'radial-gradient(circle at 50% 38%, rgb(58 44 112 / 0.94), rgb(24 17 50 / 0.95) 72%)' }}>
              <span aria-hidden className="absolute inset-0 rounded-full opacity-0 transition-opacity duration-300 group-hover:opacity-100" style={{ background: 'radial-gradient(circle at 50% 40%, rgb(110 88 190 / 0.95), rgb(46 34 92 / 0.95) 75%)' }} />
              <span aria-hidden className="absolute inset-[5%] rounded-full ring-1 ring-[var(--oro)]/25" />
              <span className="luz-oro absolute inset-[8%] transition-transform duration-300 group-hover:-translate-y-[4%]" style={TINTAS_ORO}><EmblemaArea area={a} /></span>
              <span className="absolute inset-x-[10%] top-1/2 -translate-y-1/2 text-center font-black tracking-tight text-[var(--crema)] [text-shadow:0_1px_6px_rgb(17_12_36/0.9)] group-hover:text-white">
                <Ajustado base="15.5cqi" lineas={2}>{NOMBRE_AREA[a]}</Ajustado>
              </span>
            </button>
          );
        })}
        <div className="absolute left-1/2 top-1/2 grid aspect-square w-[23.5%] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full"
          style={{ background: 'radial-gradient(circle, rgb(74 58 138 / 0.96), rgb(30 22 62 / 0.96) 72%)', boxShadow: '0 0 0 1.5px rgb(236 210 130 / 0.8), 0 0 28px -8px rgb(236 210 130 / 0.5)' }}>
          <div className="grid aspect-square w-[68%] place-items-center overflow-hidden rounded-full bg-white shadow-[0_0_0_2px_rgb(236_210_130),0_0_40px_-6px_rgb(236_210_130/0.7)]">
            {logo ? <img src={logo} alt="" className="h-[92%] w-[92%] object-contain" draggable={false} /> : <span className="px-1 text-center text-[10px] font-black text-[var(--morado)]">{marca}</span>}
          </div>
        </div>
      </div>
      <p className="relative mx-auto mt-4 max-w-sm text-center text-sm font-semibold text-[var(--crema)]/80">Elige un área, o pulsa un nombre en el mapa.</p>
    </div>
  );
}

function Insignia({ si, cargando }: { si: boolean; cargando: boolean }) {
  if (cargando) return null;
  return si
    ? <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-black text-emerald-800"><Check className="h-3.5 w-3.5" strokeWidth={3} />En marcha</span>
    : <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-dashed border-slate-300 px-2.5 py-1 text-xs font-black text-slate-500"><Clock className="h-3.5 w-3.5" />Pendiente de trabajar</span>;
}

// ── The chosen area, large ──
function Panel({ escala, area, pieza, cargando, proyectosDe, enlaceProyecto, enlacePersona, personas, volver, elegir, subir, siguiente }: {
  escala: IdEscala; area: IdArea; pieza: string | null; cargando: boolean;
  proyectosDe: (re?: RegExp) => ProyectoPortada[];
  enlaceProyecto: (p: ProyectoPortada) => string; enlacePersona: (id: string) => string;
  personas?: PersonaMapa[] | null;
  volver: () => void; elegir: (id: string) => void; subir: (() => void) | null; siguiente: string | null;
}) {
  const datos = CONTENIDO[escala][area];
  const def = ESCALAS.find(e => e.id === escala)!;
  // The area's people: those whose areas include it, and those working on one of its projects at this scale.
  const filas = new Set(datos.soluciones.flatMap(s => proyectosDe(s.proyecto)).map(p => p.fila).filter(Boolean) as string[]);
  const gente = (personas || []).filter(p => p.areas.some(nm => areaDeNombre(nm) === area) || p.proyectos.some(x => filas.has(x)));
  // The same project can serve two solutions of the area: its large card goes with the first one only.
  const vistos = new Set<string>();
  return (
    <div>
      <div className="sticky top-0 z-10 flex items-center gap-3 bg-[var(--noche)] px-5 py-4 text-white sm:px-6">
        <button type="button" onClick={volver} aria-label="Volver a las áreas" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white/10 transition-colors hover:bg-white/20"><ArrowLeft className="h-5 w-5" /></button>
        <span className="luz-oro h-12 w-12 shrink-0 rounded-full p-1 shadow-[0_0_0_1.5px_rgb(236_210_130/0.75)]" style={TINTAS_ORO}><EmblemaArea area={area} /></span>
        <div className="min-w-0">
          <p className="text-[11px] font-black uppercase tracking-wider text-[var(--oro)]">{NOMBRE_AREA[area]} en {def.de}</p>
          <h3 className="text-xl font-black leading-tight sm:text-2xl">{NOMBRE_AREA[area]}</h3>
        </div>
      </div>
      <div className="px-5 pb-8 pt-5 sm:px-6">
        <p className="text-xl font-black leading-snug text-slate-900 sm:text-2xl">{datos.lema}</p>

        <ul className="mt-5 space-y-4">
          {datos.soluciones.map(s => {
            const todos = proyectosDe(s.proyecto);
            const suyos = todos.filter(p => !vistos.has(p.pagina));
            suyos.forEach(p => vistos.add(p.pagina));
            const si = todos.length > 0, aqui = !!pieza && s.pieza === pieza;
            return (
              <li key={s.titulo} className={`rounded-3xl border p-4 transition-colors sm:p-5 ${aqui ? 'border-[var(--amarillo)] bg-amber-50 ring-2 ring-[var(--amarillo)]' : si ? 'border-slate-200 bg-white' : 'border-dashed border-slate-300 bg-slate-50/70'}`}>
                <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1.5">
                  <p className={`min-w-0 flex-1 basis-48 text-lg font-black leading-snug ${si || cargando ? 'text-slate-900' : 'text-slate-600'}`}>{s.titulo}</p>
                  <Insignia si={si} cargando={cargando} />
                </div>
                <p className="mt-1.5 text-[15px] leading-snug text-slate-600">{s.texto}</p>
                {suyos.length > 0 && (
                  <ul className="mt-3 grid gap-3">
                    {suyos.slice(0, 3).map(p => (
                      <li key={p.pagina}>
                        <a href={enlaceProyecto(p)} className="group block overflow-hidden rounded-2xl border border-slate-200 bg-white transition-shadow hover:shadow-lg">
                          {p.portada
                            ? <img src={miniatura(p.portada, 800)} alt="" loading="lazy" className="aspect-[16/9] w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
                            : <span className="block aspect-[16/9] w-full bg-gradient-to-br from-violet-100 to-amber-50" />}
                          <span className="flex items-center gap-2 p-3">
                            <span className="min-w-0 flex-1">
                              <span className="block text-base font-black leading-snug text-[var(--morado)]">{p.titulo}</span>
                              {p.descripcion && <span className="mt-0.5 line-clamp-2 block text-[13px] leading-snug text-slate-600">{p.descripcion}</span>}
                            </span>
                            <ArrowUpRight className="h-5 w-5 shrink-0 text-slate-400 transition-colors group-hover:text-[var(--morado)]" />
                          </span>
                        </a>
                      </li>
                    ))}
                  </ul>
                )}
                {s.pieza && !aqui && (
                  <button type="button" onClick={() => elegir(s.pieza!)} className="mt-3 inline-flex items-center gap-1 text-[13px] font-black text-emerald-700 hover:underline">
                    <MapPin className="h-4 w-4" />Señalar en el mapa
                  </button>
                )}
              </li>
            );
          })}
        </ul>

        {datos.subir && subir && (
          <div className="mt-5 rounded-3xl bg-violet-50 p-4 sm:p-5">
            <p className="text-[11px] font-black uppercase tracking-wider text-violet-700">Cuando hace falta más</p>
            <p className="mt-1 text-[15px] leading-snug text-slate-700">{datos.subir}</p>
            <button type="button" onClick={subir} className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[var(--morado)] px-4 py-2 text-sm font-black text-white hover:bg-[rgb(60_45_120)]">
              <ArrowUp className="h-4 w-4" />Subir a {siguiente}
            </button>
          </div>
        )}

        {gente.length > 0 && (
          <div className="mt-6">
            <p className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-slate-500"><Users className="h-4 w-4" />Personas de {NOMBRE_AREA[area]}</p>
            <ul className="mt-3 flex flex-wrap gap-2.5">
              {gente.map(p => (
                <li key={p.id}>
                  <a href={enlacePersona(p.id)} className="flex items-center gap-2.5 rounded-full border border-slate-200 py-1 pl-1 pr-4 transition-colors hover:border-[var(--morado)] hover:bg-violet-50">
                    {p.foto
                      ? <img src={miniatura(p.foto, 96)} alt="" loading="lazy" className="h-10 w-10 rounded-full object-cover" />
                      : <span className="grid h-10 w-10 place-items-center rounded-full bg-slate-200 text-sm font-black text-slate-600">{p.nombre.slice(0, 1)}</span>}
                    <span className="text-sm font-bold text-slate-800">{p.nombre}</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
