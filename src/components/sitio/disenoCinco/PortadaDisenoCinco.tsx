import { Suspense, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { CameraControls, CameraControlsImpl } from '@react-three/drei';
import { EffectComposer, Outline, Selection, ToneMapping } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import * as THREE from 'three';
import { ArrowUp, ArrowUpRight, Check, Clock, Hand, Home as Casa, MapPin, Minus, Plus, Users, X } from 'lucide-react';
import { CONTENIDO, ESCALAS, NOMBRE_AREA, ORDEN_AREAS, SIN_MAPA, type Escala3D, type IdArea, type IdEscala, type Solucion } from './escalas';
import { ContextoMapa, ICONO_AREA, areasDePieza } from './piezas';
import { Comunidad3D, Pueblo3D } from './Escenas';
import type { DatosPortada, ProyectoPortada } from '../portadaEscaparate';

// ============================================================================
// DISEÑO 5 — THE MAP OF SOLUTIONS, SCALE BY SCALE (2026-12-12, 22:08 and 22:12, Eugenio)
// ============================================================================
// «Un mapa 3D… que el usuario clique en vivienda, en las placas solares… en la flota de vehículos… en el bosque
// comestible… Hazlo todo para que sea como lo más interactivo y parecido a un videojuego posible.» A small world you
// can turn and fly over: the community (5–100 people, drawn from his photo of a finca) and the town. Every piece is a
// hotspot; a click flies the camera there and opens its area: the solutions at that scale, which of them the
// association already works on (a project of its own, matched by title in `escalas.ts`) and which are still «Pendiente
// de trabajar», what to do when the problem needs the scale above, and the people of the area. The seven scales sit in
// a level ladder; the five without a map yet say what is already known and that the rest is still road to walk.
//
// Cost: one WebGL canvas, only drawn while it is on screen (`frameloop`), no models to download (every piece is a
// handful of boxes and cones in `piezas.tsx`), postprocessing limited to the hover outline.

export type PersonaMapa = { id: string; nombre: string; foto: string | null; rol?: string; areas: string[]; proyectos: string[] };

const sinTildes = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
/** A person's area name (from the Sistemas table) as an area of the map, or null. «Comunidad» is the wheel's other
 *  name for Vivienda (2026-12-12). */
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

// Where the camera looks from, per map: far enough to see the whole island, low enough to feel like a game.
const VISTA: Record<Escala3D, { pos: [number, number, number]; cerca: number; lejos: number; foco: number; sombra: number }> = {
  comunidad: { pos: [60, 50, 70], cerca: 14, lejos: 170, foco: 1, sombra: 46 },
  pueblo: { pos: [104, 88, 120], cerca: 20, lejos: 280, foco: 1.7, sombra: 76 },
};

type Mando = { volar: (id: string) => void; inicio: () => void; zoom: (k: number) => void };

/** The camera: CameraControls with the page's wheel left alone, a slow idle turn, and flights to pieces. */
function Camara({ escala, posiciones, mando, girar }: {
  escala: Escala3D; posiciones: React.MutableRefObject<Map<string, THREE.Vector3>>; mando: React.MutableRefObject<Mando | null>; girar: boolean;
}) {
  const ref = useRef<CameraControls>(null);
  const { gl, size } = useThree();
  const quieto = useRef(0);
  // A portrait screen sees less sideways: start farther so the whole island fits.
  const lejos = size.width < size.height ? 1.3 : 1;
  const base = VISTA[escala];
  const v = { ...base, pos: base.pos.map(n => n * lejos) as [number, number, number] };
  useEffect(() => {
    const c = ref.current; if (!c) return;
    // The wheel scrolls the page; zoom is on the buttons and the pinch.
    c.mouseButtons.wheel = CameraControlsImpl.ACTION.NONE;
    // One finger: a horizontal drag turns the world, a vertical one scrolls the page.
    const t = setTimeout(() => { gl.domElement.style.touchAction = 'pan-y'; }, 0);
    const despertar = () => { quieto.current = 0; };
    c.addEventListener('controlstart', despertar);
    return () => { clearTimeout(t); c.removeEventListener('controlstart', despertar); };
  }, [gl]);
  useEffect(() => {
    const c = ref.current; if (!c) return;
    c.minDistance = v.cerca; c.maxDistance = v.lejos;
    c.setLookAt(v.pos[0], v.pos[1], v.pos[2], 0, 0, 0, true);
  }, [escala]);
  mando.current = {
    volar: id => {
      const p = posiciones.current.get(id), c = ref.current;
      if (!p || !c) return;
      quieto.current = 0;
      const k = v.foco;
      c.setLookAt(p.x + 20 * k * lejos, p.y + 21 * k * lejos, p.z + 25 * k * lejos, p.x, p.y + 1, p.z, true);
    },
    inicio: () => { quieto.current = 0; ref.current?.setLookAt(v.pos[0], v.pos[1], v.pos[2], 0, 0, 0, true); },
    zoom: k => { quieto.current = 0; ref.current?.dolly(k * (escala === 'pueblo' ? 22 : 12), true); },
  };
  useFrame((_, d) => {
    quieto.current += d;
    if (girar && quieto.current > 4 && ref.current) ref.current.rotate(d * 0.05, 0, false);
  });
  return <CameraControls ref={ref} makeDefault maxPolarAngle={1.32} minPolarAngle={0.35} smoothTime={0.6} dollyToCursor={false} />;
}

/** On wide screens the panel covers the right of the map: move the picture's centre left by that much, so the camera
 *  still frames what it flies to in the free part. A view offset, not a moved camera: turning still pivots on the piece. */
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

function Mundo({ escala, suave }: { escala: Escala3D; suave: boolean }) {
  const s = VISTA[escala].sombra;
  return (
    <>
      <color attach="background" args={['#cfe7f6']} />
      <fog attach="fog" args={['#cfe7f6', escala === 'pueblo' ? 260 : 170, escala === 'pueblo' ? 520 : 330]} />
      <hemisphereLight args={['#eaf6ff', '#6f8f4a', 0.95]} />
      <directionalLight position={[40, 70, 30]} intensity={2.3} color="#fff3dc" castShadow
        shadow-mapSize={suave ? [1024, 1024] : [2048, 2048]} shadow-bias={-0.0004}
        shadow-camera-left={-s} shadow-camera-right={s} shadow-camera-top={s} shadow-camera-bottom={-s} shadow-camera-far={220} />
      <ambientLight intensity={0.25} />
      {escala === 'pueblo' ? <Pueblo3D /> : <Comunidad3D />}
    </>
  );
}

/** Is the box on screen and the tab visible? Nothing is drawn otherwise. */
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

function hayWebGL() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
}

export default function PortadaDisenoCinco({ portada, personas, enlaceProyecto, enlacePersona }: {
  portada?: DatosPortada | null;
  personas?: PersonaMapa[] | null;
  enlaceProyecto: (p: ProyectoPortada) => string;
  enlacePersona: (id: string) => string;
}) {
  const [nivel, setNivel] = useState<IdEscala>('comunidad');
  const [mapa, setMapa] = useState<Escala3D>('comunidad');
  const [area, setArea] = useState<IdArea | null>(null);
  const [pieza, setPieza] = useState<string | null>(null);
  const [encima, setEncima] = useState<string | null>(null);
  const [tocado, setTocado] = useState(false);
  const caja = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const visible = useEnPantalla(caja);
  const posiciones = useRef(new Map<string, THREE.Vector3>());
  const mando = useRef<Mando | null>(null);
  const [gl] = useState(() => (typeof document === 'undefined' ? true : hayWebGL()));
  const [tactil] = useState(() => typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches);
  const [calma] = useState(() => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  const ancho = useAncho(1024);

  const cargando = portada === undefined;
  const proyectos = portada?.proyectos || [];
  /** The association's projects behind a solution: matched by title, so a renamed project is found by its new name. */
  const proyectosDe = useCallback((re?: RegExp) => (re ? proyectos.filter(p => re.test(p.titulo)) : []), [proyectos]);
  const enMarchaSol = useCallback((s: { proyecto?: RegExp }) => proyectosDe(s.proyecto).length > 0, [proyectosDe]);
  const enMarcha = useCallback((id: string) => cargando || ORDEN_AREAS.some(a => CONTENIDO[mapa][a].soluciones.some(s => s.pieza === id && enMarchaSol(s))), [cargando, mapa, enMarchaSol]);

  const cuenta = useMemo(() => {
    const por: Partial<Record<IdArea, { hechas: number; total: number }>> = {};
    let hechas = 0, total = 0;
    for (const a of ORDEN_AREAS) {
      const sol = CONTENIDO[mapa][a].soluciones, h = sol.filter(enMarchaSol).length;
      por[a] = { hechas: h, total: sol.length }; hechas += h; total += sol.length;
    }
    return { por, hechas, total };
  }, [mapa, enMarchaSol]);

  const registrar = useCallback((id: string, p: THREE.Vector3) => { posiciones.current.set(id, p); }, []);
  const elegir = useCallback((id: string) => {
    setTocado(true);
    setPieza(id);
    const suyas = areasDePieza(mapa, id);
    setArea(a => (a && suyas.includes(a) ? a : suyas[0] || null));
    mando.current?.volar(id);
  }, [mapa]);
  const elegirArea = (a: IdArea | null) => {
    setTocado(true);
    setArea(a); setPieza(null);
    if (!a) { mando.current?.inicio(); return; }
    const primera = CONTENIDO[mapa][a].soluciones.find(s => s.pieza)?.pieza;
    if (primera) mando.current?.volar(primera);
  };
  const irA = (e: IdEscala) => {
    setTocado(true);
    setNivel(e); setPieza(null);
    const def = ESCALAS.find(x => x.id === e)!;
    if (def.mapa) setMapa(e as Escala3D);
  };
  // A piece chosen on the phone: bring the panel into view under the map.
  useEffect(() => {
    if (!area || !tactil || !panel.current) return;
    const r = panel.current.getBoundingClientRect();
    if (r.top > window.innerHeight) panel.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [area, pieza]);

  const ctx = useMemo(() => ({ escala: mapa, enMarcha, encima, setEncima, area, pieza, elegir, registrar }), [mapa, enMarcha, encima, area, pieza, elegir, registrar]);
  const conMapa = ESCALAS.find(x => x.id === nivel)!.mapa;
  const nivelIdx = ESCALAS.findIndex(x => x.id === nivel);

  return (
    <section data-ancla="proyectos" aria-label="Mapa de soluciones por escala" className="relative mt-2 scroll-mt-36 outline-none sm:mt-4 sm:scroll-mt-24">
      <header className="mx-auto mb-5 max-w-3xl text-center sm:mb-7">
        <p className="text-xs font-black uppercase tracking-[0.2em] text-emerald-700">Mapa de soluciones</p>
        <h2 className="mt-2 text-3xl font-black tracking-tight text-slate-900 sm:text-5xl">Comunidades que se bastan a sí mismas</h2>
        <p className="mx-auto mt-3 max-w-2xl text-base text-slate-600 sm:text-lg">
          Cada área de Luz & Humanidad, escala a escala. Pulsa en las placas, los coches, el bosque o las casas: verás lo que ya estamos haciendo y el camino que nos queda.
        </p>
      </header>

      <div ref={caja} className="relative h-[64vh] min-h-[420px] overflow-hidden rounded-[28px] border border-sky-100 bg-[#cfe7f6] shadow-[0_30px_80px_-30px_rgb(30_60_90/0.45)] sm:h-[min(84vh,820px)] sm:min-h-[560px]">
        {gl ? (
          <Canvas shadows dpr={[1, tactil ? 1.5 : 2]} frameloop={visible ? 'always' : 'never'}
            camera={{ position: VISTA.comunidad.pos, fov: 36, near: 0.5, far: 600 }}
            gl={{ antialias: false, powerPreference: 'high-performance' }}
            onPointerMissed={() => setPieza(null)}>
            <ContextoMapa.Provider value={ctx}>
              <Suspense fallback={null}>
                <Selection>
                  <EffectComposer multisampling={tactil ? 0 : 4} autoClear={false}>
                    <Outline blur visibleEdgeColor={0xfce438} hiddenEdgeColor={0xfce438} edgeStrength={8} width={900} />
                    <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
                  </EffectComposer>
                  <Mundo escala={mapa} suave={tactil} />
                </Selection>
              </Suspense>
              <Desplazar px={ancho && conMapa ? 400 : 0} />
              <Camara escala={mapa} posiciones={posiciones} mando={mando} girar={!calma && !pieza && !area && conMapa} />
            </ContextoMapa.Provider>
          </Canvas>
        ) : (
          <div className="grid h-full place-items-center p-8 text-center text-sm font-bold text-slate-600">
            Este navegador no puede dibujar el mapa en 3D. Debajo están todas las áreas y sus soluciones.
          </div>
        )}

        {/* LEVEL LADDER: the seven scales, the community lit */}
        <nav aria-label="Escala" className="absolute left-3 right-3 top-3 z-50 sm:right-auto sm:left-4 sm:top-4">
          <ol className="flex w-max max-w-full flex-row gap-1.5 overflow-x-auto rounded-2xl bg-white/85 p-1.5 shadow-lg backdrop-blur [scrollbar-width:none] sm:flex-col-reverse sm:overflow-visible">
            {ESCALAS.map((e, i) => {
              const act = e.id === nivel;
              return (
                <li key={e.id}>
                  <button type="button" onClick={() => irA(e.id)} aria-current={act ? 'step' : undefined}
                    className={`group flex w-full items-center gap-2 whitespace-nowrap rounded-xl px-2.5 py-1.5 text-left transition-colors ${act ? 'bg-[rgb(46_34_92)] text-white' : 'text-slate-700 hover:bg-slate-100'}`}>
                    <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-[11px] font-black ${act ? 'bg-[rgb(252_228_56)] text-[rgb(46_34_92)]' : e.mapa ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-500'}`}>{i + 1}</span>
                    <span className="flex flex-col leading-tight">
                      <span className="text-[13px] font-black">{e.nombre}</span>
                      <span className={`hidden text-[10px] font-semibold sm:block ${act ? 'text-white/75' : 'text-slate-500'}`}>{e.mapa ? e.personas : 'Próximamente'}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>

        {/* PROGRESS: the road walked and the road left, for the map on screen */}
        {conMapa && (
          <div className="pointer-events-none absolute right-3 top-3 z-40 hidden w-56 rounded-2xl bg-white/85 p-3 shadow-lg backdrop-blur md:block lg:right-[25.5rem]">
            <p className="text-[11px] font-black uppercase tracking-wider text-slate-500">{ESCALAS[nivelIdx].nombre}</p>
            <p className="mt-0.5 text-sm font-black text-slate-900">{cargando ? 'Contando…' : `${cuenta.hechas} de ${cuenta.total} soluciones en marcha`}</p>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200">
              <div className="h-full rounded-full bg-emerald-500 transition-[width] duration-700" style={{ width: `${cargando ? 0 : (100 * cuenta.hechas) / Math.max(1, cuenta.total)}%` }} />
            </div>
            {!cargando && <p className="mt-1.5 text-[11px] font-semibold text-slate-500">{cuenta.total - cuenta.hechas} pendientes de trabajar</p>}
          </div>
        )}

        {/* ZOOM AND HOME */}
        {conMapa && gl && (
          <div className="absolute bottom-20 right-3 z-40 flex flex-col gap-1.5 sm:bottom-24 lg:right-[25.5rem]">
            {[
              { icono: <Plus className="h-4 w-4" />, txt: 'Acercar', f: () => mando.current?.zoom(1) },
              { icono: <Minus className="h-4 w-4" />, txt: 'Alejar', f: () => mando.current?.zoom(-1) },
              { icono: <Casa className="h-4 w-4" />, txt: 'Ver todo', f: () => { setPieza(null); mando.current?.inicio(); } },
            ].map(b => (
              <button key={b.txt} type="button" onClick={b.f} aria-label={b.txt} title={b.txt}
                className="grid h-9 w-9 place-items-center rounded-full bg-white/90 text-slate-800 shadow-md backdrop-blur transition-colors hover:bg-white">{b.icono}</button>
            ))}
          </div>
        )}

        {/* AREA CHIPS */}
        {conMapa && (
          <div className="absolute inset-x-0 bottom-0 z-40 lg:right-[25rem]">
            <div className="flex gap-1.5 overflow-x-auto px-3 pb-3 pt-6 [scrollbar-width:none] sm:flex-wrap sm:justify-center sm:px-4">
              {ORDEN_AREAS.map(a => {
                const I = ICONO_AREA[a], act = area === a, c = cuenta.por[a]!;
                return (
                  <button key={a} type="button" onClick={() => elegirArea(act ? null : a)} aria-pressed={act}
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-black shadow-md backdrop-blur transition-colors ${act ? 'bg-[rgb(252_228_56)] text-[rgb(46_34_92)]' : 'bg-white/90 text-slate-800 hover:bg-white'}`}>
                    <I className="h-3.5 w-3.5" strokeWidth={2.5} />{NOMBRE_AREA[a]}
                    {!cargando && <span className={`text-[11px] font-bold ${act ? 'text-[rgb(46_34_92)]/70' : 'text-slate-400'}`}>{c.hechas}/{c.total}</span>}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* FIRST-TIME HINT */}
        {conMapa && gl && !tocado && (
          <div className="pointer-events-none absolute left-1/2 top-[38%] z-30 -translate-x-1/2 lg:left-[calc(50%-12.5rem)]">
            <p className="flex items-center gap-2 rounded-full bg-[rgb(46_34_92)]/90 px-4 py-2 text-sm font-black text-white shadow-xl">
              <Hand className="h-4 w-4 animate-bounce text-[rgb(252_228_56)]" />
              {tactil ? 'Toca un icono · desliza para girar' : 'Pulsa en cualquier cosa · arrastra para girar'}
            </p>
          </div>
        )}

        {/* A SCALE WITHOUT A MAP YET */}
        {!conMapa && <SinMapa nivel={nivel} proyectosDe={proyectosDe} enlaceProyecto={enlaceProyecto} volver={() => irA(mapa)} cargando={cargando} />}

        {/* PANEL, beside the map on wide screens */}
        {conMapa && (
          <aside className="absolute bottom-3 right-3 top-3 z-40 hidden w-[24rem] overflow-hidden rounded-3xl bg-white/95 shadow-2xl backdrop-blur lg:block">
            <div className="h-full overflow-y-auto p-5">
              <Panel {...{ mapa, area, pieza, cargando, proyectosDe, enMarchaSol, enlaceProyecto, enlacePersona, personas, cuenta }}
                elegirArea={elegirArea} elegir={elegir} subir={() => irA(ESCALAS[nivelIdx + 1].id)} />
            </div>
          </aside>
        )}
      </div>

      {/* PANEL, under the map on phones and tablets */}
      {conMapa && (
        <div ref={panel} className="mt-4 scroll-mt-24 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm lg:hidden">
          <Panel {...{ mapa, area, pieza, cargando, proyectosDe, enMarchaSol, enlaceProyecto, enlacePersona, personas, cuenta }}
            elegirArea={elegirArea} elegir={elegir} subir={() => irA(ESCALAS[nivelIdx + 1].id)} />
        </div>
      )}
    </section>
  );
}

function Insignia({ si, cargando }: { si: boolean; cargando: boolean }) {
  if (cargando) return null;
  return si
    ? <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-black text-emerald-800"><Check className="h-3 w-3" strokeWidth={3} />En marcha</span>
    : <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-dashed border-slate-300 px-2 py-0.5 text-[11px] font-black text-slate-500"><Clock className="h-3 w-3" />Pendiente de trabajar</span>;
}

function Panel({ mapa, area, pieza, cargando, proyectosDe, enMarchaSol, enlaceProyecto, enlacePersona, personas, cuenta, elegirArea, elegir, subir }: {
  mapa: Escala3D; area: IdArea | null; pieza: string | null; cargando: boolean;
  proyectosDe: (re?: RegExp) => ProyectoPortada[]; enMarchaSol: (s: Solucion) => boolean;
  enlaceProyecto: (p: ProyectoPortada) => string; enlacePersona: (id: string) => string;
  personas?: PersonaMapa[] | null;
  cuenta: { por: Partial<Record<IdArea, { hechas: number; total: number }>>; hechas: number; total: number };
  elegirArea: (a: IdArea | null) => void; elegir: (id: string) => void; subir: () => void;
}) {
  const nombreEscala = mapa === 'pueblo' ? 'un pueblo' : 'una comunidad';
  if (!area) {
    return (
      <div>
        <p className="text-[11px] font-black uppercase tracking-wider text-emerald-700">{mapa === 'pueblo' ? 'Escala 4 · Pueblo' : 'Escala 3 · Comunidad'}</p>
        <h3 className="mt-1 text-2xl font-black leading-tight text-slate-900">{mapa === 'pueblo' ? 'Lo que comparte un pueblo' : 'Lo básico de cada área, en casa'}</h3>
        <p className="mt-2 text-sm text-slate-600">
          {mapa === 'pueblo'
            ? 'Diez comunidades forman un pueblo. Aquí está lo que una comunidad sola no resuelve.'
            : 'Entre 5 y 100 personas que producen su energía, su comida y sus cuidados, y solo suben a la escala siguiente cuando de verdad lo necesitan.'}
        </p>
        <p className="mt-4 text-xs font-black uppercase tracking-wider text-slate-500">Elige un área</p>
        <ul className="mt-2 grid grid-cols-2 gap-2">
          {ORDEN_AREAS.map(a => {
            const I = ICONO_AREA[a], c = cuenta.por[a]!;
            return (
              <li key={a}>
                <button type="button" onClick={() => elegirArea(a)}
                  className="flex w-full items-center gap-2 rounded-2xl border border-slate-200 p-2.5 text-left transition-colors hover:border-[rgb(46_34_92)] hover:bg-violet-50">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[rgb(46_34_92)] text-[rgb(252_228_56)]"><I className="h-4 w-4" strokeWidth={2.5} /></span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-black text-slate-900">{NOMBRE_AREA[a]}</span>
                    {!cargando && <span className="block text-[11px] font-semibold text-slate-500">{c.hechas} de {c.total} en marcha</span>}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    );
  }

  const datos = CONTENIDO[mapa][area];
  const I = ICONO_AREA[area];
  const c = cuenta.por[area]!;
  // The area's people: those whose areas include it, and those working on one of its projects at this scale.
  const filas = new Set(datos.soluciones.flatMap(s => proyectosDe(s.proyecto)).map(p => p.fila).filter(Boolean) as string[]);
  const gente = (personas || []).filter(p => p.areas.some(n => areaDeNombre(n) === area) || p.proyectos.some(x => filas.has(x)));
  const siguiente = mapa === 'comunidad' ? 'Pueblo' : 'Ciudad';
  return (
    <div>
      <div className="flex items-start gap-3">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-[rgb(46_34_92)] text-[rgb(252_228_56)]"><I className="h-6 w-6" strokeWidth={2.5} /></span>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-black uppercase tracking-wider text-emerald-700">{NOMBRE_AREA[area]} en {nombreEscala}</p>
          <h3 className="text-lg font-black leading-snug text-slate-900">{datos.lema}</h3>
        </div>
        <button type="button" onClick={() => elegirArea(null)} aria-label="Cerrar el área" className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-slate-500 hover:bg-slate-100"><X className="h-4 w-4" /></button>
      </div>
      {!cargando && (
        <div className="mt-3">
          <div className="h-1.5 overflow-hidden rounded-full bg-slate-200"><div className="h-full rounded-full bg-emerald-500" style={{ width: `${(100 * c.hechas) / Math.max(1, c.total)}%` }} /></div>
          <p className="mt-1 text-[11px] font-semibold text-slate-500">{c.hechas} de {c.total} soluciones en marcha</p>
        </div>
      )}

      <ul className="mt-4 space-y-2.5">
        {datos.soluciones.map(s => {
          const suyos = proyectosDe(s.proyecto), si = suyos.length > 0, aqui = !!pieza && s.pieza === pieza;
          return (
            <li key={s.titulo} className={`rounded-2xl border p-3 transition-colors ${aqui ? 'border-[rgb(252_228_56)] bg-amber-50 ring-2 ring-[rgb(252_228_56)]' : si ? 'border-slate-200 bg-white' : 'border-dashed border-slate-300 bg-slate-50/70'}`}>
              <div className="flex flex-wrap items-start justify-between gap-x-2 gap-y-1">
                <p className={`min-w-0 basis-36 flex-1 text-sm font-black ${si || cargando ? 'text-slate-900' : 'text-slate-600'}`}>{s.titulo}</p>
                <Insignia si={si} cargando={cargando} />
              </div>
              <p className="mt-1 text-[13px] leading-snug text-slate-600">{s.texto}</p>
              {suyos.length > 0 && (
                <ul className="mt-2 space-y-1.5">
                  {suyos.slice(0, 3).map(p => (
                    <li key={p.pagina}>
                      <a href={enlaceProyecto(p)} className="group flex items-center gap-2 rounded-xl bg-slate-50 p-1.5 pr-2 transition-colors hover:bg-violet-50">
                        {p.portada
                          ? <img src={p.portada} alt="" loading="lazy" className="h-9 w-12 shrink-0 rounded-lg object-cover" />
                          : <span className="h-9 w-12 shrink-0 rounded-lg bg-slate-200" />}
                        <span className="min-w-0 flex-1 truncate text-[13px] font-bold text-[rgb(46_34_92)]">{p.titulo}</span>
                        <ArrowUpRight className="h-4 w-4 shrink-0 text-slate-400 group-hover:text-[rgb(46_34_92)]" />
                      </a>
                    </li>
                  ))}
                </ul>
              )}
              {s.pieza && !aqui && (
                <button type="button" onClick={() => elegir(s.pieza!)} className="mt-2 inline-flex items-center gap-1 text-[12px] font-black text-emerald-700 hover:underline">
                  <MapPin className="h-3.5 w-3.5" />Ver en el mapa
                </button>
              )}
            </li>
          );
        })}
      </ul>

      {datos.subir && (
        <div className="mt-4 rounded-2xl bg-violet-50 p-3">
          <p className="text-[11px] font-black uppercase tracking-wider text-violet-700">Cuando hace falta más</p>
          <p className="mt-1 text-[13px] leading-snug text-slate-700">{datos.subir}</p>
          <button type="button" onClick={subir} className="mt-2 inline-flex items-center gap-1 rounded-full bg-[rgb(46_34_92)] px-3 py-1.5 text-[12px] font-black text-white hover:bg-[rgb(60_45_120)]">
            <ArrowUp className="h-3.5 w-3.5" />Subir a {siguiente}
          </button>
        </div>
      )}

      {gente.length > 0 && (
        <div className="mt-4">
          <p className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-slate-500"><Users className="h-3.5 w-3.5" />Personas de {NOMBRE_AREA[area]}</p>
          <ul className="mt-2 flex flex-wrap gap-2">
            {gente.map(p => (
              <li key={p.id}>
                <a href={enlacePersona(p.id)} className="flex items-center gap-2 rounded-full border border-slate-200 py-1 pl-1 pr-3 transition-colors hover:border-[rgb(46_34_92)] hover:bg-violet-50">
                  {p.foto
                    ? <img src={p.foto} alt="" loading="lazy" className="h-7 w-7 rounded-full object-cover" />
                    : <span className="grid h-7 w-7 place-items-center rounded-full bg-slate-200 text-[11px] font-black text-slate-600">{p.nombre.slice(0, 1)}</span>}
                  <span className="text-[13px] font-bold text-slate-800">{p.nombre}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function SinMapa({ nivel, proyectosDe, enlaceProyecto, volver, cargando }: {
  nivel: IdEscala; proyectosDe: (re?: RegExp) => ProyectoPortada[]; enlaceProyecto: (p: ProyectoPortada) => string; volver: () => void; cargando: boolean;
}) {
  const def = ESCALAS.find(e => e.id === nivel)!;
  const idx = ESCALAS.findIndex(e => e.id === nivel);
  const items = SIN_MAPA[nivel] || [];
  const abajo = idx < 2;
  const texto: Partial<Record<IdEscala, ReactNode>> = {
    individuo: 'Donde empieza todo: la conciencia de cada persona, su salud y cómo se relaciona con los demás.',
    familia: 'El nido: la casa, su energía y los cuidados de cada día.',
    ciudad: 'Lo que un pueblo no resuelve solo: el hospital, el transporte entre pueblos, la universidad.',
    pais: 'Las leyes, la economía pública y la seguridad de todos.',
    continente: 'Lo que ningún país resuelve solo: el clima, la energía y la paz.',
  };
  return (
    <div className="absolute inset-0 z-40 grid place-items-center bg-[rgb(46_34_92)]/35 p-4 pt-20 backdrop-blur-md sm:pt-4">
      <div className="max-h-full w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl">
        <p className="text-[11px] font-black uppercase tracking-wider text-emerald-700">Escala {idx + 1} · {def.personas}</p>
        <h3 className="mt-1 text-3xl font-black text-slate-900">{def.nombre}</h3>
        <p className="mt-2 text-sm text-slate-600">{texto[nivel]}</p>
        <p className="mt-4 rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-3 text-[13px] font-semibold text-slate-600">
          Esta escala todavía no tiene mapa. {abajo ? 'Empezamos por las comunidades, la escala de arriba.' : 'Ahora nos centramos en dominar las comunidades; después, el pueblo.'}
        </p>
        {items.length > 0 && (
          <>
            <p className="mt-4 text-xs font-black uppercase tracking-wider text-slate-500">Lo que ya sabemos de esta escala</p>
            <ul className="mt-2 space-y-2">
              {items.map(it => {
                const I = ICONO_AREA[it.area], suyos = proyectosDe(it.proyecto);
                return (
                  <li key={it.titulo} className={`rounded-2xl border p-3 ${suyos.length ? 'border-slate-200' : 'border-dashed border-slate-300 bg-slate-50/70'}`}>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[rgb(46_34_92)] text-[rgb(252_228_56)]"><I className="h-3.5 w-3.5" strokeWidth={2.5} /></span>
                      <span className="min-w-0 flex-1 basis-40 text-sm font-black text-slate-900">{it.titulo}</span>
                      <Insignia si={suyos.length > 0} cargando={cargando} />
                    </div>
                    {suyos.slice(0, 2).map(p => (
                      <a key={p.pagina} href={enlaceProyecto(p)} className="mt-1.5 flex items-center gap-1 pl-9 text-[13px] font-bold text-[rgb(46_34_92)] hover:underline">
                        {p.titulo}<ArrowUpRight className="h-3.5 w-3.5" />
                      </a>
                    ))}
                  </li>
                );
              })}
            </ul>
          </>
        )}
        <p className="mt-4 text-[13px] font-semibold text-slate-500">Todo lo demás de esta escala está pendiente de trabajar: es el camino que nos queda por recorrer.</p>
        <button type="button" onClick={volver} className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[rgb(46_34_92)] px-4 py-2 text-sm font-black text-white hover:bg-[rgb(60_45_120)]">
          <MapPin className="h-4 w-4" />Volver al mapa
        </button>
      </div>
    </div>
  );
}
