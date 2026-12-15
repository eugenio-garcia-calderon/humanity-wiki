import { memo, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactElement, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { CameraControls, CameraControlsImpl, Environment, Lightformer, Line } from '@react-three/drei';
import { EffectComposer, N8AO, Outline, Selection, ToneMapping } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import * as THREE from 'three';
import { ArrowLeft, ArrowUp, ArrowUpRight, Check, Clock, Home as Casa, MapPin, Minus, Plus, Users } from 'lucide-react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { CONTENIDO, ESCALAS, NOMBRE_AREA, ORDEN_AREAS, areasDePieza, type IdArea, type IdEscala } from './escalas';
import { esNivel, nivelesDe, type Nivel } from './saber';
import { BloqueAprender, Lector, useDocumentos } from './Saber';
import { IconoEscala } from './iconosEscala';
import { Ampliar, ContextoMapa, type Ancla } from './piezas';
import { Munecas, alejamiento, ampliacion, esMuneca, sitiosDe } from './munecas';
import { FLUJOS, derivarSistema, sistemaDe, type Sistema } from './sistemas';
import { PanelSistema } from './PanelSistema';
import { AreasPorEscala } from './AreasPorEscala';
import { Aldea3D, Pueblo3D } from './Escenas';
import { Individuo3D, Hogar3D, Ciudad3D, Pais3D, Continente3D, Planeta3D } from './Escenas2';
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
const ORDEN_CIRCULO: IdArea[] = ['energia', 'movilidad', 'informatica', 'educacion', 'economia', 'politica', 'seguridad', 'conciencia', 'relaciones', 'salud', 'agricultura', 'vivienda'];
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
  if (/concien|cultura|arte/.test(t)) return 'conciencia';
  if (/educa/.test(t)) return 'educacion';
  return null;
}

/** The site's bar in the colour at the top of the sky (measured on the rendered map: rgb 219 211 235), with no line. */
function BarraCielo() {
  useEffect(() => {
    document.documentElement.classList.add('luz-cielo');
    return () => document.documentElement.classList.remove('luz-cielo');
  }, []);
  return <style>{'html.luz-cielo [data-cabecera-sitio] { background-color: rgb(219 211 235 / 0.97) !important; border-bottom-color: transparent !important; }'}</style>;
}

/** `aldea/energia/esencial` → its parts, or null if any is unknown. «familia» is the old name of «hogar». */
function leerSaber(v: string | null): { escala: IdEscala; area: IdArea; nivel: Nivel } | null {
  const [e0, a, n] = (v || '').split('/');
  const e = e0 === 'familia' ? 'hogar' : e0;
  if (!ESCALAS.some(x => x.id === e) || !ORDEN_AREAS.includes(a as IdArea) || !esNivel(n || null)) return null;
  return { escala: e as IdEscala, area: a as IdArea, nivel: n as Nivel };
}

// Where the camera stands for each map: the whole world in view, a little from above, like a game board.
type Vista = { pos: [number, number, number]; cerca: number; lejos: number; sombra: number; niebla?: [number, number]; espacio?: boolean };
const VISTA0: Record<IdEscala, Vista> = {
  individuo: { pos: [20, 17, 24], cerca: 8, lejos: 70, sombra: 18, niebla: [80, 160] },
  hogar: { pos: [35, 31, 41], cerca: 12, lejos: 130, sombra: 28, niebla: [130, 260] },
  aldea: { pos: [69, 57, 80], cerca: 14, lejos: 200, sombra: 46, niebla: [200, 380] },
  pueblo: { pos: [118, 100, 137], cerca: 20, lejos: 320, sombra: 76, niebla: [300, 600] },
  ciudad: { pos: [172, 152, 198], cerca: 40, lejos: 480, sombra: 118, niebla: [440, 880] },
  pais: { pos: [218, 200, 262], cerca: 60, lejos: 640, sombra: 170, niebla: [600, 1150] },
  continente: { pos: [276, 252, 328], cerca: 90, lejos: 820, sombra: 230, niebla: [800, 1500] },
  planeta: { pos: [0, 36, 150], cerca: 55, lejos: 320, sombra: 45, espacio: true },
};
// The Russian doll (2026-12-15, 12:13; at one scale since 13:34): each map's ground grows by a ring of copies of the
// previous scale at their real size, so the camera, its zoom limits and the haze move out by the scale's factor
// (`munecas.tsx`): the copies behind are seen in the background, those in front are cut by the bottom edge.
const VISTA = Object.fromEntries(Object.entries(VISTA0).map(([e, v]) => {
  const f = alejamiento(e as IdEscala);
  // The sun's shadow box covers the whole ring, so the copies cast and receive shadows like the centre.
  const sombra = Math.max(v.sombra * f, v.sombra + ampliacion(e as IdEscala));
  return [e, { ...v, pos: v.pos.map(x => x * f) as Vista['pos'], cerca: v.cerca * f, lejos: v.lejos * f, sombra, niebla: v.niebla && [v.niebla[0] * f, v.niebla[1] * f] }];
})) as Record<IdEscala, Vista>;
// Round 1 of the evaluator (2026-12-13): the cold grey-blue sky had nothing to do with the purple and gold column.
// A soft lilac at the top fading to cream at the horizon ties the two halves together.
const CIELO = '#f1ebf2', ESPACIO = '#0b1026';
let cieloTextura: THREE.Texture | null = null;
function cielo() {
  if (cieloTextura) return cieloTextura;
  const cv = document.createElement('canvas'); cv.width = 4; cv.height = 256;
  const g = cv.getContext('2d')!, gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, '#e4dcf4'); gr.addColorStop(0.55, '#f1ebf2'); gr.addColorStop(1, '#fbf5e8');
  g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
  cieloTextura = new THREE.CanvasTexture(cv); cieloTextura.colorSpace = THREE.SRGBColorSpace;
  return cieloTextura;
}

type Mando = { inicio: () => void; zoom: (k: number) => void };

/** The camera stands still: no idle turn, no flights. It moves only when someone drags it or presses zoom. */
function Camara({ escala, mando, enfoque }: { escala: IdEscala; mando: React.MutableRefObject<Mando | null>; enfoque: Sistema['enfoque'] | null }) {
  const ref = useRef<CameraControls>(null);
  const { gl, size } = useThree();
  // A portrait screen sees less sideways: start farther, so the whole world fits across. When the map's shape changes
  // (on a phone, choosing an area halves its height) the world is framed again, once, without travelling.
  const aspecto = size.width / Math.max(1, size.height);
  // On a portrait screen the camera does not also step back for the whole ring of the Russian doll (2026-12-15): the
  // side copies are cut by the edges, the ones in front and behind stay, and the scale's own centre keeps its labels
  // apart (measured: with the full step, two labels of the aldea touched on a 390-px phone).
  const anillo = aspecto < 1 ? 1 / (1 + 0.7 * (alejamiento(escala) - 1)) : 1;
  const lejos = Math.round((aspecto < 1 ? Math.min(1.8, Math.max(1, 0.8 / aspecto)) : 1) * anillo * 20) / 20;
  const v = VISTA[escala];
  const pos = v.pos.map(n => n * lejos) as [number, number, number];
  // An area's system mode (2026-12-15, 11:39, «que la vista de la aldea se gire para que se vea mejor lo de la energía y
  // que se amplíe un poquito»): the camera travels, once and smoothly, to look at the system's pieces; leaving it, it
  // travels back to the map's own view. The portrait correction applies to the distance, as for the map's view.
  const desde = enfoque ? enfoque.desde.map((x, i) => enfoque.mirar[i] + (x - enfoque.mirar[i]) * lejos) as [number, number, number] : null;
  const enfocada = useRef(false);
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
  useEffect(() => {
    const c = ref.current; if (!c) return;
    if (enfoque && desde) { c.setLookAt(desde[0], desde[1], desde[2], enfoque.mirar[0], enfoque.mirar[1], enfoque.mirar[2], true); enfocada.current = true; }
    else if (enfocada.current) { c.setLookAt(pos[0], pos[1], pos[2], 0, 0, 0, true); enfocada.current = false; }
  }, [enfoque, lejos]);
  mando.current = {
    inicio: () => {
      if (enfoque && desde) ref.current?.setLookAt(desde[0], desde[1], desde[2], enfoque.mirar[0], enfoque.mirar[1], enfoque.mirar[2], true);
      else ref.current?.setLookAt(pos[0], pos[1], pos[2], 0, 0, 0, false);
    },
    zoom: k => { ref.current?.dolly(k * v.cerca * 0.9, true); },
  };
  return <CameraControls ref={ref} makeDefault smoothTime={0.35} dollyToCursor={false} />;
}

/** The flows of a system (2026-12-15, «que aparezcan todos los flujos de energía»): an arc from piece to piece, in the
 *  colour of what runs through it, its dashes moving the way it runs. Drawn only in the system's mode. */
function Flujos({ sistema, escala, donde }: { sistema: Sistema; escala: IdEscala; donde: (id: string) => [number, number] | null }) {
  const lineas = useRef<Array<{ material: { dashOffset: number } } | null>>([]);
  // Each end where its piece is drawn (or where the system places it); `hogares` is the ring of copies. A flow whose
  // ends are not on the map, or are the same spot (the battery inside the backpack), is drawn only in the circle.
  const curvas = useMemo(() => sistema.flujos.flatMap(f => {
    const de = donde(f.de);
    const destinos = f.a === 'hogares' ? sitiosDe(escala) : [donde(f.a)];
    return destinos.flatMap(a => (de && a && Math.hypot(a[0] - de[0], a[1] - de[1]) > 2 ? [{ tipo: f.tipo, de, a }] : []));
  }).map(f => {
    const [x1, z1] = f.de, [x2, z2] = f.a, d = Math.hypot(x2 - x1, z2 - z1);
    const c = new THREE.QuadraticBezierCurve3(new THREE.Vector3(x1, 1.4, z1), new THREE.Vector3((x1 + x2) / 2, 2.6 + d * 0.24, (z1 + z2) / 2), new THREE.Vector3(x2, 1.4, z2));
    return { puntos: c.getPoints(40), color: FLUJOS[f.tipo].color };
  }), [sistema, escala]);
  useFrame((_, dt) => { for (const l of lineas.current) if (l) l.material.dashOffset -= dt * 2.4; });
  return (
    <group>
      {curvas.map((c, i) => (
        <Line key={i} ref={el => { lineas.current[i] = el as unknown as { material: { dashOffset: number } } | null; }} points={c.puntos} color={c.color}
          lineWidth={4.6} dashed dashSize={1.6} gapSize={0.8} toneMapped={false} />
      ))}
    </group>
  );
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
  individuo: Individuo3D, hogar: Hogar3D, aldea: Aldea3D, pueblo: Pueblo3D, ciudad: Ciudad3D, pais: Pais3D, continente: Continente3D, planeta: Planeta3D,
};
/** Memoised: the world must not re-render when an area is chosen. A re-render re-ran the environment's one-off cube
 *  render, which left a transparent band across the map on the next frame (seen 2026-12-13 on a phone-sized screen). */
const Mundo = memo(function Mundo({ escala, suave }: { escala: IdEscala; suave: boolean }) {
  const v = VISTA[escala], s = v.sombra, Escena = ESCENA[escala];
  return (
    <>
      {v.espacio ? <color attach="background" args={[ESPACIO]} /> : <primitive attach="background" object={cielo()} />}
      {v.niebla && <fog attach="fog" args={[CIELO, v.niebla[0], v.niebla[1]]} />}
      {/* Light from an environment made here (no picture downloaded): a bright sky overhead, a cool horizon, a warm
          side. It gives every surface soft fill light and glass, water and panels their reflections. */}
      <Environment resolution={128} frames={1} environmentIntensity={v.espacio ? 0.5 : 0.75}>
        <Lightformer form="rect" intensity={2.2} color="#ffffff" scale={[60, 60, 1]} position={[0, 40, 0]} rotation-x={Math.PI / 2} />
        <Lightformer form="rect" intensity={0.9} color="#cfe3f2" scale={[90, 18, 1]} position={[0, 6, -45]} />
        <Lightformer form="rect" intensity={1.1} color="#ffe2bd" scale={[50, 20, 1]} position={[45, 10, 20]} rotation-y={-Math.PI / 2} />
        <Lightformer form="rect" intensity={0.5} color="#b9d6a0" scale={[90, 10, 1]} position={[0, -12, 30]} rotation-x={-Math.PI / 6} />
      </Environment>
      <hemisphereLight args={v.espacio ? ['#d6e0ff', '#2a3260', 0.6] : ['#eaf4ff', '#5f7a44', 0.45]} />
      <directionalLight position={v.espacio ? [80, 50, 90] : [s * 1.1, s * 1.25, s * 0.55]} intensity={v.espacio ? 2.6 : 2.6} color="#fff0d6" castShadow
        shadow-mapSize={suave ? [1024, 1024] : [2048, 2048]} shadow-bias={-0.0004} shadow-radius={suave ? 2 : 5} shadow-blurSamples={12}
        shadow-camera-left={-s} shadow-camera-right={s} shadow-camera-top={s} shadow-camera-bottom={-s} shadow-camera-far={s * 6} />
      <ambientLight intensity={v.espacio ? 0.1 : 0.05} />
      <Ampliar.Provider value={ampliacion(escala)}>
        <Escena />
      </Ampliar.Provider>
      <Munecas escala={escala} />
    </>
  );
});

/** Lays out the areas' labels every frame, in screen pixels: each stands on one visible, still piece of its area, with
 *  a short line and a dot down to it. Labels are placed one by one (the chosen area first, then top to bottom) in the
 *  nearest free spot, never on another label, on a control or on another label's dot. The camera is still, so the
 *  layout is the same frame after frame and nothing trembles. */
function ColocarEtiquetas({ claves, anclas, posiciones, etiquetas, lineas, aviso, encima, derecha, obstaculos, caja }: {
  /** The labels, in order: the areas, or in an area's system mode its components (2026-12-15). */
  claves: string[];
  anclas: Record<string, string[] | undefined>;
  posiciones: React.MutableRefObject<Map<string, Ancla>>;
  etiquetas: React.MutableRefObject<Record<string, HTMLButtonElement | null>>;
  lineas: React.MutableRefObject<Record<string, SVGGElement | null>>;
  aviso: React.RefObject<HTMLDivElement | null>;
  encima: string | null; derecha: number;
  obstaculos: React.MutableRefObject<Array<HTMLElement | null>>;
  caja: React.RefObject<HTMLElement | null>;
}) {
  const { camera, size } = useThree();
  const v = useMemo(() => new THREE.Vector3(), []);
  const visto = useMemo(() => new THREE.Vector3(), []);
  const ocultar = (el: HTMLElement | SVGElement | null | undefined) => { if (el && el.style.visibility !== 'hidden') el.style.visibility = 'hidden'; };
  useFrame(() => {
    const W = size.width, H = size.height, margen = 4;
    const sec = caja.current?.getBoundingClientRect();
    const fijos = (sec ? obstaculos.current : []).flatMap(o => {
      if (!o || !sec) return [];
      const r = o.getBoundingClientRect();
      return r.width > 0 ? [{ x: r.left - sec.left - 6, y: r.top - sec.top - 6, w: r.width + 12, h: r.height + 12 }] : [];
    });
    type Item = { a: string; el: HTMLButtonElement; ax: number; ay: number; x: number; y: number; w: number; h: number };
    const items: Item[] = [];
    // Which piece each label stands on: the first of its area's pieces that stands still (a moving bus or velomóvil
    // makes a poor anchor: round 1 found «Movilidad» pointing at a roof), and not already taken by another area.
    // Where each candidate piece falls on screen (or null when it is behind the globe, off the map or under the column).
    const proyectar = (id: string) => {
      const info = posiciones.current.get(id);
      if (!info) return null;
      v.copy(info.pos).project(camera);
      const ax = (v.x + 1) / 2 * W, ay = (1 - v.y) / 2 * H;
      const detras = info.normal ? visto.copy(camera.position).sub(info.pos).normalize().dot(info.normal) < 0.1 : false;
      if (v.z > 1 || detras || ax < 12 || ax > W - derecha - 12 || ay < 70 || ay > H - 12) return null;
      return { ax, ay, movil: info.movil };
    };
    // Which piece each label stands on: one that is on screen, stands still (round 1 found «Movilidad» pointing at a
    // roof because its bus had driven on) and is not taken by another area; failing that, any one on screen.
    const usadas = new Set<string>();
    for (const a of claves) {
      const el = etiquetas.current[a], ln = lineas.current[a];
      const cand = (anclas[a] || []).map(id => ({ id, p: proyectar(id) })).filter(c => c.p) as Array<{ id: string; p: { ax: number; ay: number; movil: boolean } }>;
      const c = cand.find(x => !usadas.has(x.id) && !x.p.movil) || cand.find(x => !usadas.has(x.id)) || cand[0];
      if (!el || !c) { ocultar(el); ocultar(ln); continue; }
      usadas.add(c.id);
      items.push({ a, el, ax: c.p.ax, ay: c.p.ay, x: 0, y: 0, w: el.offsetWidth, h: el.offsetHeight });
    }
    // Greedy placement, the chosen area first and then top to bottom: each label takes the free spot nearest to «just
    // above its piece», trying a ring of positions further and further out. A spot is free when it is inside the map,
    // touches no label already placed, no control (menu, card, buttons) and no other label's dot. Deterministic, so a
    // still camera gives a still layout, and with any free room left nothing overlaps.
    const libre = (x: number, y: number, w: number, h: number, puestos: Array<{ x: number; y: number; w: number; h: number }>) => {
      if (x < 8 || y < 8 || x + w > W - derecha - 8 || y + h > H - 8) return false;
      for (const r of puestos) if (x < r.x + r.w + margen && r.x < x + w + margen && y < r.y + r.h + margen && r.y < y + h + margen) return false;
      return true;
    };
    const orden = [...items].sort((p, q) => (Number(q.el.getAttribute('aria-pressed') === 'true') - Number(p.el.getAttribute('aria-pressed') === 'true')) || p.ay - q.ay);
    const puestos: Array<{ x: number; y: number; w: number; h: number }> = [...fijos];
    const rayas: Array<[number, number, number, number]> = [];
    // Does the segment a→b cross the rectangle r (shrunk by 1 px)? Liang–Barsky clipping.
    const cruza = (x1: number, y1: number, x2: number, y2: number, r: { x: number; y: number; w: number; h: number }) => {
      let t0 = 0, t1 = 1; const dx = x2 - x1, dy = y2 - y1;
      for (const [p, q] of [[-dx, x1 - (r.x + 1)], [dx, r.x + r.w - 1 - x1], [-dy, y1 - (r.y + 1)], [dy, r.y + r.h - 1 - y1]] as Array<[number, number]>) {
        if (p === 0) { if (q < 0) return false; continue; }
        const t = q / p;
        if (p < 0) { if (t > t1) return false; if (t > t0) t0 = t; } else { if (t < t0) return false; if (t < t1) t1 = t; }
      }
      return t0 < t1;
    };
    const etiquetasPuestas: Array<{ x: number; y: number; w: number; h: number }> = [];
    for (const it of orden) {
      const otrosPuntos = items.map(q => ({ x: q.ax - 8, y: q.ay - 8, w: 16, h: 16 }));
      const cerca = items.filter(q => q !== it).map(q => ({ x: q.ax - 10, y: q.ay - 10, w: 20, h: 20 }));
      const ocupado = [...puestos, ...otrosPuntos];
      const x0 = it.ax - it.w / 2, y0 = it.ay - it.h - 22;
      let mejor: { x: number; y: number } | null = null;
      buscar: for (let paso = 0; paso <= 14; paso++) {
        const d = paso * 14;
        const intentos: Array<[number, number]> = paso === 0 ? [[0, 0]] : [[0, -d], [0, d + it.h + 22], [-d - it.w / 2, -it.h / 2], [d + it.w / 2, -it.h / 2], [-d, -d], [d, -d], [-d, d], [d, d]];
        for (const [dx, dy] of intentos) {
          const x = Math.round(x0 + dx), y = Math.round(y0 + dy);
          if (!libre(x, y, it.w, it.h, ocupado)) continue;
          const bx = x + it.w / 2, by = it.ay < y ? y : y + it.h;
          if (etiquetasPuestas.some(r => cruza(it.ax, it.ay, bx, by, r))) continue;
          if (cerca.some(r => cruza(it.ax, it.ay, bx, by, r))) continue;
          const caja = { x, y, w: it.w, h: it.h };
          if (rayas.some(([x1, y1, x2, y2]) => cruza(x1, y1, x2, y2, caja))) continue;
          mejor = { x, y }; break buscar;
        }
      }
      if (!mejor) mejor = { x: Math.max(8, Math.min(W - derecha - it.w - 8, x0)), y: Math.max(8, Math.min(H - it.h - 8, y0)) };
      it.x = mejor.x; it.y = mejor.y;
      puestos.push({ x: it.x, y: it.y, w: it.w, h: it.h });
      etiquetasPuestas.push({ x: it.x, y: it.y, w: it.w, h: it.h });
      rayas.push([it.ax, it.ay, it.x + it.w / 2, it.ay < it.y ? it.y : it.y + it.h]);
    }
    for (const it of items) {
      const t = `translate(${it.x.toFixed(1)}px, ${it.y.toFixed(1)}px)`;
      if (it.el.style.transform !== t) it.el.style.transform = t;
      if (it.el.style.visibility !== 'visible') it.el.style.visibility = 'visible';
      const g = lineas.current[it.a];
      if (g) {
        const ln = g.firstElementChild as SVGLineElement, pt = g.lastElementChild as SVGCircleElement;
        const bx = it.x + it.w / 2, by = it.ay < it.y ? it.y : it.y + it.h;
        ln.setAttribute('x1', it.ax.toFixed(1)); ln.setAttribute('y1', it.ay.toFixed(1)); ln.setAttribute('x2', bx.toFixed(1)); ln.setAttribute('y2', by.toFixed(1));
        pt.setAttribute('cx', it.ax.toFixed(1)); pt.setAttribute('cy', it.ay.toFixed(1));
        if (g.style.visibility !== 'visible') g.style.visibility = 'visible';
      }
    }
    // The piece under the pointer: its name just above it.
    const av = aviso.current, info = encima ? posiciones.current.get(encima) : undefined;
    if (av && info) {
      v.copy(info.pos).project(camera);
      const ax = (v.x + 1) / 2 * W, ay = (1 - v.y) / 2 * H;
      const t = `translate(${(ax - av.offsetWidth / 2).toFixed(1)}px, ${(ay + 8).toFixed(1)}px)`;
      if (av.style.transform !== t) av.style.transform = t;
      if (av.style.visibility !== 'visible') av.style.visibility = 'visible';
    } else ocultar(av);
  });
  return null;
}

/** The slot in the site's bar where the scale menu goes on a computer (`CabeceraSitio`, 2026-12-15, 13:39). */
function useRanuraBarra(ancho: boolean) {
  const [el, setEl] = useState<HTMLElement | null>(null);
  useEffect(() => { setEl(ancho ? document.querySelector<HTMLElement>('[data-ranura-barra]') : null); }, [ancho]);
  return el;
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

export default function PortadaDisenoCinco({ portada, personas, enlaceProyecto, enlacePersona, logo, marca, participa, raizId }: {
  portada?: DatosPortada | null;
  personas?: PersonaMapa[] | null;
  enlaceProyecto: (p: ProyectoPortada) => string;
  enlacePersona: (id: string) => string;
  logo?: string | null;
  marca?: string;
  /** Where «Participa» leads (the site's own setting), for «Quiero ayudar con esto» under each pending solution. */
  participa?: string | null;
  /** The site's root page: the videos and press of an area's menu come from `/api/sitio/noticias/:raizId`. */
  raizId?: string | null;
}) {
  // The reader is in the address (`?saber=aldea/energia/esencial`), so a level can be shared and «back» closes it.
  // One parameter of its own: `?area=` already belongs to the home page of other sites.
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const saber = leerSaber(params.get('saber'));
  const [escala, setEscala] = useState<IdEscala>(() => saber?.escala || 'aldea');
  const [area, setArea] = useState<IdArea | null>(() => saber?.area || null);
  const [pieza, setPieza] = useState<string | null>(null);
  const [encima, setEncima] = useState<string | null>(null);
  const [areaEncima, setAreaEncima] = useState<IdArea | null>(null);
  const menu = useRef<HTMLOListElement>(null);
  const [masMenu, setMasMenu] = useState({ izq: false, der: false });
  const posiciones = useRef(new Map<string, Ancla>());
  const etiquetas = useRef<Record<string, HTMLButtonElement | null>>({});
  const lineas = useRef<Record<string, SVGGElement | null>>({});
  const aviso = useRef<HTMLDivElement>(null);
  const obstaculos = useRef<Array<HTMLElement | null>>([]);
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
  const enMarchaEn = useCallback((e: IdEscala, id: string) => cargando || Object.values(CONTENIDO[e]).some(a => a.soluciones.some(s => s.pieza === id && proyectosDe(s.proyecto).length > 0)), [cargando, proyectosDe]);
  const enMarcha = useCallback((id: string) => enMarchaEn(escala, id), [enMarchaEn, escala]);

  const registrar = useCallback((id: string, a: Ancla) => { posiciones.current.set(id, a); }, []);
  // One label per area (2026-12-13): it stands on one piece of the area, a different piece for each area when there is
  // one, so two names are never asked to sit on the same spot.
  const anclas = useMemo(() => {
    const out: Partial<Record<IdArea, string[]>> = {};
    for (const a of ORDEN_AREAS) {
      const d = CONTENIDO[escala][a];
      out[a] = [...new Set([d.ancla, ...d.soluciones.map(x => x.pieza)].filter(Boolean) as string[])];
    }
    return out;
  }, [escala]);
  // An area's system mode (2026-12-15, 11:39): only «Energía en la aldea» has one for now (`sistemas.ts`).
  // Hand-drawn (with flows, `SISTEMAS`) or derived from the area's solutions on the map (2026-12-15, 17:17). A new
  // scale registers its pieces as it draws: the derived system is worked out again a moment after the scale changes
  // (arriving from the list under the map, the area is chosen in the same click as the scale).
  const [dibujada, setDibujada] = useState(0);
  useEffect(() => { const t = setTimeout(() => setDibujada(v => v + 1), 900); return () => clearTimeout(t); }, [escala]);
  const sistema = useMemo(() => sistemaDe(escala, area) || (area ? derivarSistema(escala, area, id => {
    const a = posiciones.current.get(id);
    return a ? [a.pos.x, a.pos.z] : null;
  }) : null), [escala, area, dibujada]);
  /** Where a piece of the system stands on the ground: where the map drew it, or where the system places it. */
  const donde = useCallback((id: string): [number, number] | null => {
    const a = posiciones.current.get(id);
    if (a) return [a.pos.x, a.pos.z];
    return sistema?.lugares[id]?.en ?? null;
  }, [sistema]);
  // Where the camera goes: the system's own view, or one that frames its components from the map's usual side, a
  // little closer («que se haga un zoom, como hicimos ya en aldea»). Not on the globe, where «closer» is another side.
  const enfoque = useMemo(() => {
    if (!sistema) return null;
    if (sistema.enfoque) return sistema.enfoque;
    const v = VISTA[escala];
    if (v.espacio) return null;
    const pts = sistema.componentes.map(c => donde(c.pieza)).filter(Boolean) as Array<[number, number]>;
    if (!pts.length) return null;
    const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length, cz = pts.reduce((a, p) => a + p[1], 0) / pts.length;
    const r = Math.max(...pts.map(([x, z]) => Math.hypot(x - cx, z - cz))) + 6;
    const d0 = Math.hypot(...v.pos), dist = Math.min(d0 * 0.9, Math.max(d0 * 0.58, d0 * 0.3 + r * 1.6));
    const [dx, dy, dz] = v.pos.map(n => n / d0);
    return { mirar: [cx, 1, cz] as [number, number, number], desde: [cx + dx * dist, 1 + dy * dist, cz + dz * dist] as [number, number, number] };
  }, [sistema, escala, donde]);
  const claves = sistema ? sistema.componentes.map(c => `c:${c.pieza}`) : ORDEN_AREAS.filter(a => anclas[a]);
  const anclasEtiquetas = useMemo<Record<string, string[] | undefined>>(() => (sistema ? Object.fromEntries(sistema.componentes.map(c => [`c:${c.pieza}`, [c.pieza]])) : anclas), [sistema, anclas]);
  const resaltar = useMemo(() => (sistema ? new Set(sistema.componentes.map(c => c.pieza)) : null), [sistema]);
  /** A component's name on the map: its piece is chosen (the panel opens «Sistemas» on it) and the area stays. */
  const elegirComponente = (id: string) => { setPieza(p => (p === id ? null : id)); };
  const elegir = useCallback((id: string) => {
        setPieza(id);
    const suyas = areasDePieza(escala, id);
    setArea(a => (a && suyas.includes(a) ? a : suyas[0] || null));
  }, [escala]);
  /** From the list under the map: that scale, that area (and that piece), and the map back in view. */
  const irAlMapa = (e: IdEscala, a: IdArea, p?: string) => {
    irA(e); elegirArea(a);
    if (p) setPieza(p);
    raiz.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  const elegirArea = (a: IdArea | null) => {
    setArea(a); setPieza(null); setEncima(null); setAreaEncima(null);
    // On a phone the circle is under the map: when an area is chosen there, the map comes back into view so the lit
    // pieces are seen above the sheet.
    if (a && !ancho && caja.current && caja.current.getBoundingClientRect().top < -40) caja.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  const irA = (e: IdEscala) => { if (e !== escala) posiciones.current.clear(); setEscala(e); setPieza(null); setEncima(null); setAreaEncima(null); };
  useEffect(() => {
    if (!area) return;
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { setArea(null); setPieza(null); } };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [area]);

  const irEscala = useRef(irA); irEscala.current = irA;
  const ctx = useMemo(() => ({ escala, enMarcha, encima, setEncima, areaEncima, area, pieza, elegir, registrar, enMarchaEn, irEscala: (e: IdEscala) => irEscala.current(e), resaltar }),
    [escala, enMarcha, encima, areaEncima, area, pieza, elegir, registrar, enMarchaEn, resaltar]);
  const areasEncima = encima ? areasDePieza(escala, encima) : [];
  const anclaEncima = encima ? posiciones.current.get(encima) : undefined;
  const idx = ESCALAS.findIndex(x => x.id === escala);
  const medirMenu = useCallback(() => {
    const m = menu.current; if (!m) return;
    const izq = m.scrollLeft > 2, der = m.scrollLeft < m.scrollWidth - m.clientWidth - 2;
    setMasMenu(v => (v.izq === izq && v.der === der ? v : { izq, der }));
  }, []);
  useEffect(() => {
    const m = menu.current; if (!m) return;
    const b = m.querySelector('[aria-current="page"]') as HTMLElement | null;
    if (b && m.scrollWidth > m.clientWidth) m.scrollTo({ left: b.offsetLeft - m.clientWidth / 2 + b.offsetWidth / 2, behavior: 'smooth' });
    medirMenu();
    window.addEventListener('resize', medirMenu);
    return () => window.removeEventListener('resize', medirMenu);
  }, [escala, medirMenu]);
  const def = ESCALAS[idx];
  const siguiente = ESCALAS[idx + 1] || null;
  const imagenLogo = logo && /^(https?:|\/)/.test(logo) ? miniatura(logo, 400) : null;

  // ── No white band under the site's bar, and the bar in the sky's colour (2026-12-15, 11:35: «hay una franja blanca
  // debajo del menú superior y encima de ese fondo… elimínalo y haz que esté todavía más integrado») ──
  // The page leaves a gap under its sticky bar; the map is pulled up by exactly that gap, measured (the bar's height
  // changes with the width and the language), and fills the screen below it.
  const raiz = useRef<HTMLDivElement>(null);
  const [subir, setSubir] = useState(0);
  const [altoBarra, setAltoBarra] = useState(72);
  useLayoutEffect(() => {
    const cab = document.querySelector<HTMLElement>('[data-cabecera-sitio]');
    const medir = () => {
      const yo = raiz.current;
      if (!cab || !yo) return;
      const rc = cab.getBoundingClientRect();
      setAltoBarra(Math.round(rc.height));
      if (window.scrollY > 4) return; // the gap only shows at the top of the page
      const hueco = yo.getBoundingClientRect().top - rc.bottom;
      if (Math.abs(hueco) > 0.5) setSubir(v => Math.max(0, v + hueco / zoomPadres));
    };
    medir();
    const ro = new ResizeObserver(medir);
    if (cab) ro.observe(cab);
    window.addEventListener('resize', medir);
    return () => { ro.disconnect(); window.removeEventListener('resize', medir); };
  }, [zoomPadres]);

  // ── The knowledge: the three levels of the open area, and the reader ──
  const { docs, fallo } = useDocumentos(escala, area);
  // A link that names another scale or area (or «back» to one) brings the map there too.
  useEffect(() => {
    if (!saber) return;
    if (saber.escala !== escala) { posiciones.current.clear(); setEscala(saber.escala); setPieza(null); }
    if (saber.area !== area) setArea(saber.area);
  }, [params]); // eslint-disable-line react-hooks/exhaustive-deps
  const lectura: Nivel | null = saber && saber.escala === escala && saber.area === area && nivelesDe(escala, area!).includes(saber.nivel) ? saber.nivel : null;
  const abrir = (n: Nivel, e: IdEscala = escala, a: IdArea | null = area) => {
    if (!a) return;
    const q = new URLSearchParams(params); q.set('diseno', '5'); q.set('saber', `${e}/${a}/${n}`);
    if (e !== escala) { posiciones.current.clear(); setEscala(e); }
    if (a !== area) setArea(a);
        setParams(q, { state: { saber: true } });
  };
  const cambiarNivel = (n: Nivel) => {
    const q = new URLSearchParams(params); q.set('saber', `${escala}/${area}/${n}`);
    setParams(q, { replace: true, state: location.state });
  };
  const cerrar = () => {
    if ((location.state as { saber?: boolean } | null)?.saber) { navigate(-1); return; }
    const q = new URLSearchParams(params); q.delete('saber');
    setParams(q, { replace: true });
  };
  // Back on the map, the area's panel is where the reader was opened from.
  const leia = useRef(false);
  useEffect(() => {
    if (lectura) { leia.current = true; return; }
    if (!leia.current) return;
    leia.current = false;
    requestAnimationFrame(() => (ancho ? caja.current : bajo.current)?.scrollIntoView({ block: 'start' }));
  }, [lectura, ancho]);

  const columnaContenido = area
    ? <Panel {...{ escala, area, pieza, cargando, proyectosDe, enlaceProyecto, enlacePersona, personas, sistema }} participa={participa || null} raizId={raizId || null}
        aprender={<BloqueAprender escala={escala} area={area} docs={docs} abrir={n => abrir(n)} abrirOtro={(e, a) => abrir('esencial', e, a)} />}
        volver={() => elegirArea(null)} elegir={elegir} elegirPieza={id => { setPieza(id); }} subir={siguiente ? () => irA(siguiente.id) : null} siguiente={siguiente?.nombre || null} />
    : <CirculoAreas escala={escala} elegir={a => elegirArea(a)} logo={imagenLogo} marca={marca || ''} oscuro={!!VISTA[escala].espacio && ancho} />;

  const menuEscalas = (enBarra: boolean) => (
    <nav ref={el => { obstaculos.current[2] = el; }} aria-label="Escala" className={enBarra ? 'flex min-w-0 justify-center' : 'absolute inset-x-0 top-0 z-50 flex justify-center px-3 pt-3 sm:px-5 sm:pt-4'}>
      <div className="relative max-w-full">
      <ol ref={menu} onScroll={medirMenu} className={`flex max-w-full overflow-x-auto [scrollbar-width:none] ${enBarra ? 'gap-0.5 rounded-2xl bg-[rgb(252_251_252/0.9)] p-1 ring-1 ring-[rgb(91_70_170/0.12)]' : 'gap-1 rounded-2xl bg-[rgb(252_251_252)] p-1.5 shadow-[0_10px_30px_-10px_rgb(30_22_62/0.45)] ring-1 ring-[rgb(91_70_170/0.12)] lg:gap-1.5 lg:rounded-[22px] lg:p-2'}`}>
        {ESCALAS.map(e => {
          const act = e.id === escala;
          return (
            <li key={e.id} className="shrink-0">
              <button type="button" onClick={() => irA(e.id)} aria-current={act ? 'page' : undefined} aria-label={e.nombre}
                title={`${e.nombre} · ${e.personas}`}
                style={act ? ({ '--icono-relleno': '#fff' } as CSSProperties) : undefined}
                // In the bar the menu has the room left between the logo and the actions: measured in production,
                // 683 px of a 1280-px window against 889 for the whole menu. So from 1500 px it is whole; from 1280
                // a size smaller; below that only the chosen scale keeps its name, the others their icon (and title).
                className={`flex items-center leading-none transition-colors ${enBarra ? 'min-h-[36px] gap-1 rounded-xl px-2 min-[1280px]:px-1.5 min-[1500px]:gap-1.5 min-[1500px]:px-3' : 'min-h-[44px] gap-1.5 rounded-xl px-2.5 lg:min-h-[50px] lg:gap-2 lg:rounded-2xl lg:px-4 2xl:px-5'} ${act ? 'bg-[rgb(46_34_92)] text-white shadow-md' : 'text-[rgb(46_34_92)] hover:bg-[rgb(242_238_250)]'}`}>
                <IconoEscala escala={e.id} className={`shrink-0 -translate-y-px ${enBarra ? 'h-[17px] w-[17px] min-[1500px]:h-[19px] min-[1500px]:w-[19px]' : 'h-[18px] w-[18px] lg:h-[22px] lg:w-[22px]'} ${act ? 'text-[rgb(252_228_56)]' : ''}`} />
                <span className={`font-black ${enBarra ? `text-[12.5px] min-[1500px]:text-[14px] ${act ? '' : 'hidden min-[1280px]:inline'}` : 'text-[13px] sm:text-sm lg:text-[17px]'}`}>{e.nombre}</span>
              </button>
            </li>
          );
        })}
      </ol>
      {masMenu.izq && <span aria-hidden className="pointer-events-none absolute inset-y-0 left-0 flex w-[52px] items-center rounded-l-2xl bg-[linear-gradient(to_right,rgb(252_251_252)_28px,rgb(252_251_252/0))] pl-2 text-lg font-black text-[rgb(49_65_88)]">‹</span>}
      {masMenu.der && <span aria-hidden className="pointer-events-none absolute inset-y-0 right-0 flex w-[52px] items-center justify-end rounded-r-2xl bg-[linear-gradient(to_left,rgb(252_251_252)_28px,rgb(252_251_252/0))] pr-2 text-lg font-black text-[rgb(49_65_88)]">›</span>}
      </div>
    </nav>
  );
  const ranuraBarra = useRanuraBarra(ancho);

  return (
    <div ref={raiz} data-diseno="5" style={{ ...NOCHE, marginTop: subir ? -subir : undefined }}>
      {/* The bar takes the sky's top colour while the sky is light and the map is shown */}
      {gl && !lectura && !VISTA[escala].espacio && <BarraCielo />}
      {lectura && area && (
        <Lector escala={escala} area={area} nivel={lectura} docs={docs} fallo={fallo} cambiar={cambiarNivel} cerrar={cerrar}
          participa={participa || null} estilo={deshacer} />
      )}
      <style>{'.luz-oro .fill-white{fill:rgb(236 210 130 / .1)}'}</style>
      {/* 2026-12-13 (19:03), Eugenio: «quita lo de soluciones para comunidades humanas en grande y el logo… que eso ya
          está en el menú superior». The heading stays for screen readers and search engines only. */}
      <h1 className="sr-only">Soluciones para comunidades humanas</h1>

      {/* THE WORLD, filling the screen */}
      <section ref={caja} data-ancla="proyectos" aria-label="Mapa de soluciones por escala" hidden={!!lectura}
        className={`relative ml-[calc(50%-50vw)] w-screen overflow-hidden outline-none ${!ancho && area ? 'h-[52svh] min-h-[320px]' : 'min-h-[520px]'}`}
        style={{ ...deshacer, scrollMarginTop: altoBarra, height: !ancho && area ? undefined : `calc(100svh - ${altoBarra}px)`, background: VISTA[escala].espacio ? ESPACIO : CIELO }}>
        {gl ? (
          <Canvas shadows="percentage" dpr={[1, tactil ? 1.5 : 2]} frameloop={visible ? 'always' : 'never'}
            camera={{ position: VISTA.aldea.pos, fov: 36, near: 0.5, far: 3000 }}
            gl={{ antialias: false, powerPreference: 'high-performance' }}
            onPointerMissed={() => setPieza(null)}>
            <ContextoMapa.Provider value={ctx}>
              <Suspense fallback={null}>
                <Selection>
                  <EffectComposer multisampling={tactil ? 0 : 4} autoClear={false}>
                    {/* Contact shadows where things meet the ground and each other: the step from toy to place. */}
                    {!tactil ? <N8AO halfRes screenSpaceRadius aoRadius={26} distanceFalloff={0.4} intensity={2.4} quality="medium" color="#1c2433" /> : <></>}
                    <Outline blur xRay={false} visibleEdgeColor={0xfce438} hiddenEdgeColor={0xfce438} edgeStrength={8} />
                    {/* Neutral (Khronos) keeps light colours light; ACES had turned the lilac sky grey (round 2). */}
                    <ToneMapping mode={ToneMappingMode.NEUTRAL} />
                  </EffectComposer>
                  <Mundo key={escala} escala={escala} suave={tactil} />
                </Selection>
              </Suspense>
              <Desplazar px={ancho ? colW : 0} />
              {sistema && !VISTA[escala].espacio && <Flujos sistema={sistema} escala={escala} donde={donde} />}
              <ColocarEtiquetas claves={claves} anclas={anclasEtiquetas} posiciones={posiciones} etiquetas={etiquetas} lineas={lineas} aviso={aviso} encima={encima}
                derecha={ancho ? colW : 0} obstaculos={obstaculos} caja={caja} />
              <Camara escala={escala} mando={mando} enfoque={enfoque} />
            </ContextoMapa.Provider>
          </Canvas>
        ) : (
          <div className="grid h-full place-items-center p-8 text-center text-sm font-bold text-slate-600">
            Este navegador no puede dibujar el mapa en 3D. Las áreas y sus soluciones siguen a la derecha.
          </div>
        )}

        {/* THE AREAS' NAMES: one label per area, set on its piece by ColocarEtiquetas, never on top of another */}
        {gl && (
          <div className="pointer-events-none absolute inset-0 z-30 overflow-hidden" aria-label="Áreas en el mapa">
            <svg className="absolute inset-0 h-full w-full overflow-visible" aria-hidden>
              {claves.map(a => (
                <g key={a} ref={el => { lineas.current[a] = el; }} style={{ visibility: 'hidden' }}>
                  <line stroke="rgb(30 24 60 / 0.75)" strokeWidth={1.5} />
                  <circle r={3} fill="#fff" stroke="rgb(30 24 60)" strokeWidth={1.5} />
                </g>
              ))}
            </svg>
            {/* In a system's mode the map names what you need to have, not the other areas («ya no se ve salud, economía,
                relaciones… te dice… los paneles solares, la batería, el generador, la biomasa, la leña»). */}
            {sistema && sistema.componentes.map(c => {
              const k = `c:${c.pieza}`, act = pieza === c.pieza || encima === c.pieza;
              return (
                <button key={k} type="button" ref={el => { etiquetas.current[k] = el; }} data-componente={c.pieza}
                  onClick={() => elegirComponente(c.pieza)} aria-pressed={pieza === c.pieza}
                  className={`luz5-marcador pointer-events-auto absolute left-0 top-0 flex items-center gap-1.5 whitespace-nowrap rounded-md px-2 py-1 text-[12px] font-bold before:absolute before:-inset-x-1 before:-inset-y-3 before:content-[''] leading-none tracking-tight shadow-[0_2px_10px_rgb(0_0_0/0.22)] transition-colors sm:text-[13px] ${act ? 'bg-[rgb(252_228_56)] text-[rgb(30_24_60)]' : 'bg-white text-[rgb(30_24_60)] hover:bg-[rgb(255_249_214)]'}`}
                  style={{ visibility: 'hidden' }}>
                  <span aria-hidden className="h-2 w-2 shrink-0 rounded-full bg-[rgb(245_196_0)] ring-1 ring-[rgb(30_24_60/0.35)]" />{c.nombre}
                </button>
              );
            })}
            {!sistema && ORDEN_AREAS.filter(a => anclas[a]).map(a => {
              const act = area === a || areaEncima === a || areasEncima.includes(a);
              return (
                <button key={a} type="button" ref={el => { etiquetas.current[a] = el; }} data-area={a}
                  onClick={() => elegirArea(area === a ? null : a)} onPointerEnter={e => { if (e.pointerType === 'mouse') setAreaEncima(a); }} onPointerLeave={() => setAreaEncima(null)}
                  aria-pressed={area === a}
                  className={`luz5-marcador pointer-events-auto absolute left-0 top-0 whitespace-nowrap rounded-md px-2 py-1 text-[12px] font-bold before:absolute before:-inset-x-1 before:-inset-y-3 before:content-[''] leading-none tracking-tight shadow-[0_2px_10px_rgb(0_0_0/0.28)] transition-colors sm:text-[13px] ${act ? 'bg-[rgb(252_228_56)] text-[rgb(30_24_60)]' : 'bg-[rgb(30_24_60/0.86)] text-white hover:bg-[rgb(46_34_92)]'}`}
                  style={{ visibility: 'hidden' }}>
                  {NOMBRE_AREA[a]}
                </button>
              );
            })}
            {/* The piece under the pointer: its own name, for a moment */}
            <div ref={aviso} className="absolute left-0 top-0 whitespace-nowrap rounded-md bg-white px-2 py-1 text-[12px] font-bold leading-none text-[rgb(30_24_60)] shadow-lg" style={{ visibility: 'hidden' }}>
              {anclaEncima?.etiqueta}{encima && !esMuneca(encima) && !enMarcha(encima) ? <span className="ml-1 font-semibold text-slate-500">· pendiente</span> : null}
            </div>
          </div>
        )}

        {/* THE SCALES: the menu along the top. 2026-12-15 (09:59), Eugenio: «dale más protagonismo a la elección de
            individuo, familia, aldea, pueblo. Eso puede estar centrado»; and at 13:39: «quizá un poco más pequeño el
            menú… lo puedes subir arriba del todo, y se queda todo mucho más compacto». On a computer it goes up into
            the site's bar (`data-ranura-barra` in `CabeceraSitio`), a little smaller; on phones and tablets it stays
            over the map. */}
        {ranuraBarra ? createPortal(menuEscalas(true), ranuraBarra) : menuEscalas(false)}

        {/* 2026-12-15 (09:59), Eugenio: «ese mensaje de abajo a la izquierda, quítalo, no es necesario». The scale's card
            is gone; its legend went under the circle of areas. On phones, only the button down to the areas. */}
        {!ancho && !area && (
          <button ref={el => { obstaculos.current[3] = el; }} type="button" onClick={() => bajo.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
            className="absolute bottom-3 left-3 z-40 flex h-11 items-center justify-center rounded-full bg-[var(--morado)] px-5 text-[15px] font-black text-[var(--crema)] shadow-lg">Elegir un área</button>
        )}

        {/* ZOOM AND HOME */}
        {gl && (ancho || !area) && (
          <div ref={el => { obstaculos.current[1] = el; }} className="absolute bottom-3 z-40 flex flex-col gap-1.5 lg:bottom-4" style={{ right: (ancho ? colW : 0) + 12 }}>
            {[
              { icono: <Plus className="h-4 w-4" />, txt: 'Acercar', f: () => mando.current?.zoom(1) },
              { icono: <Minus className="h-4 w-4" />, txt: 'Alejar', f: () => mando.current?.zoom(-1) },
              { icono: <Casa className="h-4 w-4" />, txt: 'Ver todo', f: () => { setPieza(null); mando.current?.inicio(); } },
            ].map(b => (
              <button key={b.txt} type="button" onClick={b.f} aria-label={b.txt} title={b.txt}
                className="grid h-11 w-11 place-items-center rounded-full bg-white/95 text-slate-800 shadow-md transition-colors hover:bg-white">{b.icono}</button>
            ))}
          </div>
        )}

        {/* THE RIGHT COLUMN: the circle of areas, or the chosen area */}
        {ancho && (
          <aside ref={columna} aria-label={area ? `Área de ${NOMBRE_AREA[area]}` : 'Áreas'}
            className={`absolute bottom-3 right-3 z-40 overflow-hidden rounded-[28px] ${ranuraBarra ? 'top-3' : 'top-[92px]'} ${area ? 'w-[clamp(480px,46vw,820px)] bg-white shadow-2xl' : 'w-[clamp(440px,40vw,720px)]'}`}>
            {/* The circle fills the column and stays still (2026-12-15, 11:35: «que esté estático… que no se pueda hacer
                scroll down»); only an open area's panel scrolls. */}
            <div className={area ? 'h-full overflow-y-auto' : 'h-full overflow-hidden [container-type:size]'}>{columnaContenido}</div>
          </aside>
        )}
      </section>

      {/* On phones and tablets the circle goes under the map. Choosing an area shortens the map to half the screen and
          puts the area right under it, so its lit pieces stay in sight (round 1 of the evaluator: the page used to jump
          away from the map). Not a fixed sheet over the map: in Chrome that punched a blank band into the canvas. */}
      {!ancho && (
        <div ref={bajo} style={{ ...deshacer, background: area ? '#fff' : CIELO }} hidden={!!lectura} className="ml-[calc(50%-50vw)] w-screen scroll-mt-[72px]">
          <div className="mx-auto max-w-xl">{columnaContenido}</div>
        </div>
      )}

      {/* Under the map, every area at every scale (2026-12-15, 17:17) */}
      <AreasPorEscala orden={ORDEN_CIRCULO} proyectosDe={proyectosDe} enlaceProyecto={enlaceProyecto} cargando={cargando} irAlMapa={irAlMapa} />
    </div>
  );
}

// ── Diseño 4's circle of areas, rescued: the logo in the middle ──
// 2026-12-15 (09:59), Eugenio: «la rueda de la derecha… quita el fondo morado y deja solo morado los pequeños
// circulitos para que esté más integrado con la ilustración de la izquierda». No panel behind it: the sky of the map
// goes on under the circle, a soft halo of the same sky keeps it apart from what is drawn behind, the lines are a
// deeper gold and the words night purple. On the planet's black sky, the words go light again.
function CirculoAreas({ escala, elegir, logo, marca, oscuro }: { escala: IdEscala; elegir: (a: IdArea) => void; logo: string | null; marca: string; oscuro?: boolean }) {
  const n = ORDEN_CIRCULO.length;
  const angulos = useMemo(() => ORDEN_CIRCULO.map((_, i) => -90 + (i * 360) / n), [n]);
  const radio = radioDe(n);
  const def = ESCALAS.find(e => e.id === escala)!;
  return (
    // 2026-12-15 (11:35), Eugenio: «quítalo de áreas de innovación y cómo puede vivir mejor… esos textos de elige un área,
    // soluciones, en marcha, pendientes, eso quítalo y deja solo el círculo que esté estático». Only the circle, as large
    // as the column allows (its container is sized: `cqw`/`cqh`; under the map on phones, the screen's width).
    <div className="relative flex h-full items-center justify-center p-3 sm:p-4" style={oscuro ? undefined : ({ '--oro': 'rgb(168 132 40)' } as CSSProperties)}>
      <div aria-hidden className="pointer-events-none absolute inset-0"
        style={{ background: oscuro ? 'radial-gradient(circle at 50% 50%, rgb(46 34 92 / 0.55) 0%, rgb(11 16 38 / 0) 70%)' : 'radial-gradient(circle at 50% 50%, rgb(246 242 247 / 0.9) 0%, rgb(246 242 247 / 0.65) 48%, rgb(246 242 247 / 0) 72%)' }} />
      <div className="relative aspect-square max-w-[640px]" style={{ width: 'min(calc(100cqw - 1.5rem), calc(100cqh - 1.5rem), 100%)' }}>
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
function Panel({ escala, area, pieza, cargando, proyectosDe, enlaceProyecto, enlacePersona, personas, volver, elegir, elegirPieza, subir, siguiente, participa, aprender, sistema, raizId }: {
  escala: IdEscala; area: IdArea; pieza: string | null; cargando: boolean;
  proyectosDe: (re?: RegExp) => ProyectoPortada[];
  enlaceProyecto: (p: ProyectoPortada) => string; enlacePersona: (id: string) => string;
  personas?: PersonaMapa[] | null;
  volver: () => void; elegir: (id: string) => void; subir: (() => void) | null; siguiente: string | null;
  /** Choose a piece without leaving the area (a system's component may belong to another area, like the firewood). */
  elegirPieza: (id: string | null) => void;
  participa: string | null;
  /** «Aprendizajes»: the three levels of knowledge of this area at this scale (2026-12-15). */
  aprender: ReactNode;
  /** The area's system at this scale: the panel becomes a menu (2026-12-15, 11:39). */
  sistema: Sistema | null;
  raizId: string | null;
}) {
  const datos = CONTENIDO[escala][area];
  const def = ESCALAS.find(e => e.id === escala)!;
  // The area's people: those whose areas include it, and those working on one of its projects at this scale.
  const filas = new Set(datos.soluciones.flatMap(s => proyectosDe(s.proyecto)).map(p => p.fila).filter(Boolean) as string[]);
  const gente = (personas || []).filter(p => p.areas.some(nm => areaDeNombre(nm) === area) || p.proyectos.some(x => filas.has(x)));
  // The same project can serve two solutions of the area: its large card goes with the first one only.
  const vistos = new Set<string>();
  const [todas, setTodas] = useState(false);
  // The people and the solutions: the panel's body, or two entries of the system's menu.
  const bloqueGente = gente.length > 0 ? (
    <div className="mt-4">
      <p className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-[var(--morado)]"><Users className="h-4 w-4" />Personas de {NOMBRE_AREA[area]}</p>
      <ul className="-mx-1 mt-2 flex items-center gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none] sm:flex-wrap sm:overflow-visible">
        {(todas ? gente : gente.slice(0, 4)).map(p => (
          <li key={p.id}>
            <a href={enlacePersona(p.id)} className="flex min-h-[44px] shrink-0 items-center gap-2 whitespace-nowrap rounded-full border border-slate-200 py-1 pl-1 pr-3.5 transition-colors hover:border-[var(--morado)] hover:bg-[rgb(250_246_236)]">
              {p.foto
                ? <img src={miniatura(p.foto, 96)} alt="" loading="lazy" className="h-8 w-8 rounded-full object-cover sm:h-10 sm:w-10" />
                : <span className="grid h-8 w-8 place-items-center rounded-full bg-[rgb(236_232_245)] text-sm font-black text-[var(--morado)] sm:h-10 sm:w-10">{p.nombre.slice(0, 1)}</span>}
              <span className="text-sm font-bold text-slate-800">{p.nombre}</span>
            </a>
          </li>
        ))}
        {gente.length > 4 && !todas && (
          <li><button type="button" onClick={() => setTodas(true)} className="min-h-[44px] px-2 text-sm font-black text-[var(--morado)] underline-offset-2 hover:underline">Ver todas ({gente.length})</button></li>
        )}
      </ul>
    </div>
  ) : null;
  const listaSoluciones = (
    <ul className="mt-4 space-y-2.5">
      {datos.soluciones.map(s => {
        const todos = proyectosDe(s.proyecto);
        const suyos = todos.filter(p => !vistos.has(p.pagina));
        suyos.forEach(p => vistos.add(p.pagina));
        const si = todos.length > 0, aqui = !!pieza && s.pieza === pieza;
        return (
          <li key={s.titulo} className={`rounded-2xl border p-3 transition-colors sm:p-3.5 ${aqui ? 'border-[var(--amarillo)] bg-amber-50 ring-2 ring-[var(--amarillo)]' : si ? 'border-slate-200 bg-white' : 'border-dashed border-slate-300 bg-slate-50/70'}`}>
            <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1.5">
              <p className={`min-w-0 flex-1 basis-48 text-[15px] font-black leading-snug ${si || cargando ? 'text-slate-900' : 'text-slate-600'}`}>{s.titulo}</p>
              <Insignia si={si} cargando={cargando} />
            </div>
            <p className="mt-1 text-[13px] leading-snug text-slate-600">{s.texto}</p>
            {suyos.length > 0 && (
              <ul className="mt-2 grid gap-1.5">
                {suyos.slice(0, 3).map(p => (
                  <li key={p.pagina}>
                    <a href={enlaceProyecto(p)} className="group flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white p-1.5 pr-2.5 transition-shadow hover:shadow-md">
                      {p.portada
                        ? <img src={miniatura(p.portada, 160)} alt="" loading="lazy" className="h-11 w-16 shrink-0 rounded-lg object-cover" />
                        : <span className="luz-oro grid h-11 w-16 shrink-0 place-items-center rounded-lg bg-[var(--noche)]" style={TINTAS_ORO}><span className="h-7 w-7"><EmblemaArea area={area} /></span></span>}
                      <span className="min-w-0 flex-1">
                        <span className="block text-[14px] font-black leading-snug text-[var(--morado)]">{p.titulo}</span>
                        {p.descripcion && <span className="line-clamp-1 block text-[12px] leading-snug text-slate-600">{p.descripcion}</span>}
                      </span>
                      <ArrowUpRight className="h-4 w-4 shrink-0 text-slate-400 transition-colors group-hover:text-[var(--morado)]" />
                    </a>
                  </li>
                ))}
              </ul>
            )}
            {!si && !cargando && participa && (
              <a href={participa} className="mt-2 flex min-h-[40px] items-center justify-center rounded-xl border-[1.5px] border-[var(--morado)] px-4 text-[14px] font-black text-[var(--morado)] transition-colors hover:bg-[rgb(250_246_236)]">
                Quiero ayudar con esto
              </a>
            )}
            {s.pieza && !aqui && (
              <button type="button" onClick={() => elegir(s.pieza!)} className="mt-1 inline-flex min-h-[36px] items-center gap-1 text-[12.5px] font-black text-[var(--morado)] hover:underline">
                <MapPin className="h-4 w-4" />Señalar en el mapa
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
  /** The solutions of one piece at this scale, in any of its areas, as small cards (a component's sheet). */
  const solucionesDe = (id: string) => {
    const lista = ORDEN_AREAS.flatMap(a => CONTENIDO[escala][a].soluciones.filter(s => s.pieza === id));
    if (!lista.length) return null;
    return (
      <ul className="grid gap-2">
        {lista.map(s => {
          const todos = proyectosDe(s.proyecto), si = todos.length > 0;
          return (
            <li key={s.titulo} className="rounded-xl bg-white p-2.5 ring-1 ring-slate-200">
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <p className="text-[14px] font-black leading-snug text-slate-900">{s.titulo}</p>
                <Insignia si={si} cargando={cargando} />
              </div>
              <p className="mt-0.5 text-[12.5px] leading-snug text-slate-600">{s.texto}</p>
              {si && (
                <ul className="mt-1.5 flex flex-wrap gap-1.5">
                  {todos.slice(0, 3).map(p => (
                    <li key={p.pagina}><a href={enlaceProyecto(p)} className="inline-flex items-center gap-1 rounded-full bg-[rgb(240_236_250)] px-2.5 py-1 text-[12px] font-black text-[var(--morado)] hover:bg-[rgb(228_222_246)]">{p.titulo}<ArrowUpRight className="h-3 w-3" /></a></li>
                  ))}
                </ul>
              )}
              {!si && !cargando && participa && <a href={participa} className="mt-1 inline-block text-[12px] font-black text-[var(--morado)] hover:underline">Quiero ayudar con esto</a>}
            </li>
          );
        })}
      </ul>
    );
  };
  const proyectosArea = [...new Map(datos.soluciones.flatMap(s => proyectosDe(s.proyecto)).map(p => [p.pagina, p])).values()];
  return (
    <div>
      {/* Compact (2026-12-15, 13:39, Eugenio: «el título de arriba de la ventana un poquito más estrecho, un poquito más
          pequeño, para que se vea más información»; «el tamaño de la letra un poco más pequeña o más compacto»). */}
      <div className="sticky top-0 z-10 flex items-center gap-2.5 bg-[var(--noche)] px-4 py-2 text-white sm:px-5">
        <button type="button" onClick={volver} aria-label="Volver a las áreas" className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/10 transition-colors hover:bg-white/20"><ArrowLeft className="h-4 w-4" /></button>
        <span className="luz-oro h-9 w-9 shrink-0 rounded-full p-0.5 shadow-[0_0_0_1.5px_rgb(236_210_130/0.75)]" style={TINTAS_ORO}><EmblemaArea area={area} /></span>
        <div className="min-w-0">
          <p className="text-[10px] font-black uppercase leading-tight tracking-wider text-[var(--oro)]">{NOMBRE_AREA[area]} en {def.de}</p>
          <h3 className="text-[17px] font-black leading-tight">{NOMBRE_AREA[area]}</h3>
        </div>
      </div>
      <div className="px-4 pb-6 pt-3 sm:px-5">
        <p className="text-[16px] font-black leading-snug text-slate-900 sm:text-[17px]">{datos.lema}</p>

        {sistema ? (
          <PanelSistema sistema={sistema} nombre={def.de} area={NOMBRE_AREA[area]} aprender={aprender} personas={bloqueGente}
            proyectos={proyectosArea} enlaceProyecto={enlaceProyecto} raizId={raizId}
            pieza={pieza} elegirPieza={elegirPieza} soluciones={solucionesDe} todas={listaSoluciones} />
        ) : (
          <>
            {aprender}

            {/* The people come first (round 1: they were 2,000 px down, after every card) */}
            {bloqueGente}

            {listaSoluciones}
          </>
        )}

        {datos.subir && subir && (
          <div className="mt-5 rounded-3xl border border-[rgb(236_210_130)] bg-[rgb(250_246_234)] p-4 sm:p-5">
            <p className="text-[11px] font-black uppercase tracking-wider text-[var(--morado)]">Cuando hace falta más</p>
            <p className="mt-1 text-[15px] leading-snug text-slate-700">{datos.subir}</p>
            <button type="button" onClick={subir} className="mt-3 inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[var(--morado)] px-5 py-2 text-sm font-black text-white hover:bg-[rgb(60_45_120)]">
              <ArrowUp className="h-4 w-4" />Subir a {siguiente}
            </button>
          </div>
        )}


      </div>
    </div>
  );
}
