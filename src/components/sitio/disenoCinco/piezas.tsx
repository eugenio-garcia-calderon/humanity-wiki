import { createContext, useContext, useEffect, useMemo, useRef, type ReactNode } from 'react';
import { useFrame } from '@react-three/fiber';
import { Select } from '@react-three/postprocessing';
import * as THREE from 'three';
import { areasDePieza, type IdArea, type IdEscala } from './escalas';

// ============================================================================
// DISEÑO 5 — THE PIECES OF THE MAP (2026-12-12; made more natural on 2026-12-13)
// ============================================================================
// A diorama on a floating island. Everything is drawn here in code (no model files to download): houses, trees,
// panels, vehicles, people. `Punto` is what makes a piece clickable: the yellow outline on hover and the jump to its
// area on click. It no longer draws a marker of its own: since 2026-12-13 (13:34, Eugenio: «tiene que aparecer solo
// una vez cada área… ninguna área que se tape con la otra… solo la palabra junto al elemento») one label per area is
// laid out by `PortadaDisenoCinco` in screen space, so labels never overlap; a piece only tells it where it stands.
//
// 2026-12-13, «más realistas y menos muñecos infantiles, más profesional»: colours are toned down in `mat()` (less
// saturation), surfaces are smooth-shaded unless a piece asks for facets, the ground has a grain, trees are layered,
// clouds are soft, and the scene is lit by an environment (see `PortadaDisenoCinco`).

export type Ancla = { pos: THREE.Vector3; normal: THREE.Vector3 | null; etiqueta: string; movil: boolean };

/** What the association does not work on yet is drawn as a white architect's model (evaluator, round 1, 2026-12-13:
 *  «lo pendiente no se ve ni en el mapa»): the same shapes, no colour, so the map itself shows the road still to walk. */
// A cool base so the warm sun leaves it a neutral white, not cream (round 3).
export const MAQUETA = new THREE.MeshStandardMaterial({ color: new THREE.Color('rgb(238,240,244)'), roughness: 0.9, metalness: 0 });
/** Round 2: white alone lost the shapes (a pending car looked like a bar of soap). Each piece of the model gets its own
 *  thin grey edges, like an architect's model; small parts (wheels, glass) a light grey. */
const ARISTA = new THREE.LineBasicMaterial({ color: new THREE.Color('rgb(120,124,130)') });
const MAQUETA_GRIS = new THREE.MeshStandardMaterial({ color: new THREE.Color('rgb(190,190,190)'), roughness: 0.6, metalness: 0 });
type Ctx = {
  escala: IdEscala;
  /** Is anything on this piece already worked on by the association (a project behind it)? */
  enMarcha: (pieza: string) => boolean;
  encima: string | null; setEncima: (id: string | null) => void;
  /** The area whose label the pointer is on: all its pieces light up. */
  areaEncima: IdArea | null;
  area: IdArea | null; pieza: string | null;
  elegir: (pieza: string) => void;
  registrar: (id: string, a: Ancla) => void;
  /** The same test for another scale: the Russian doll colours its copies as their own scale. */
  enMarchaEn?: (escala: IdEscala, pieza: string) => boolean;
  /** Go to a scale: a click on a copy of the previous scale enters it. */
  irEscala?: (escala: IdEscala) => void;
  /** In an area's system mode, its components light up too, even those of another area (the forest's firewood). */
  resaltar?: Set<string> | null;
};
export const ContextoMapa = createContext<Ctx | null>(null);

// ── The Russian doll (2026-12-15, 12:13, Eugenio: «haz que una escala esté dentro de la siguiente, como si fuese una
// muñeca rusa… en el perímetro aparece la escala anterior… en el centro cosas nuevas») ──
/** Inside a smaller scale drawn around the next one: its pieces are not clickable one by one (the whole doll is, and
 *  leads to its scale), it registers no labels, its island is a plot on the bigger island and its sky has no clouds. */
export const EnMiniatura = createContext(false);
/** How much wider the main ground is than its scene, to make room for the ring of smaller scales around it. */
export const Ampliar = createContext(0);
/** Inside a doll: the radius of the place that is kept (its plot is drawn to that size). */
export const Recorte = createContext(Infinity);

/** A clickable piece: hover outline, its area on click, and the point where a label may stand (its top). */
export function Punto({ id, en, alto = 5, marca, marcaEn, fijo, normal, etiqueta, children }: {
  id: string; en: [number, number, number]; alto?: number; etiqueta: string; children: ReactNode;
  /** Where the label stands, relative to `en`, for pieces that move (the bus, the velomóviles): default straight above. */
  marca?: [number, number];
  /** The label's whole position relative to `en`, for pieces on a sphere (the planet), where «above» is outwards. */
  marcaEn?: [number, number, number];
  /** Where the label stands, relative to `en`, for a still piece whose measured top would be a poor spot. */
  fijo?: [number, number, number];
  /** Outwards, for pieces on a sphere: the label hides while the piece is on the far side. */
  normal?: [number, number, number];
}) {
  const c = useContext(ContextoMapa)!;
  const mini = useContext(EnMiniatura);
  const areas = areasDePieza(c.escala, id);
  const grupo = useRef<THREE.Group>(null);
  const mx = marcaEn ? marcaEn[0] : marca?.[0] ?? 0, mz = marcaEn ? marcaEn[2] : marca?.[1] ?? 0;
  const my = marcaEn ? marcaEn[1] : alto * 0.8;
  useEffect(() => {
    const g = grupo.current; if (!g || mini) return;
    g.updateWorldMatrix(true, true);
    let pos: THREE.Vector3;
    if (fijo) pos = g.localToWorld(new THREE.Vector3(...fijo));
    else if (marca || marcaEn) pos = g.localToWorld(new THREE.Vector3(mx, my, mz));
    else {
      // The label stands on the piece itself: the middle of its top, measured, in world space (so a piece inside a
      // moved group, like the astronaut, is found where it really is).
      const caja = new THREE.Box3().setFromObject(g);
      pos = caja.isEmpty() ? g.localToWorld(new THREE.Vector3(0, my, 0)) : new THREE.Vector3((caja.min.x + caja.max.x) / 2, caja.max.y + 0.15, (caja.min.z + caja.max.z) / 2);
    }
    c.registrar(id, { pos, normal: normal ? new THREE.Vector3(...normal).normalize() : null, etiqueta, movil: !!marca });
  }, [id, en[0], en[1], en[2], mx, my, mz, normal?.[0], normal?.[1], normal?.[2], etiqueta]);
  const pendiente = !c.enMarcha(id);
  useEffect(() => {
    const g = grupo.current; if (!g) return;
    g.traverse(o => {
      const m = o as THREE.Mesh & { instanceColor?: THREE.InstancedBufferAttribute | null };
      if (!m.isMesh) return;
      const instanciada = (m as unknown as THREE.InstancedMesh).isInstancedMesh;
      if (pendiente) {
        if (m.userData.material0) return;
        m.userData.material0 = m.material; m.userData.color0 = m.instanceColor ?? null;
        // Small parts (wheels, windows, lamps) stay a light grey so a model car still reads as a car.
        const geo = m.geometry; if (!geo.boundingSphere) geo.computeBoundingSphere();
        const pequena = (geo.boundingSphere?.radius ?? 1) * Math.max(m.scale.x, m.scale.y, m.scale.z) < 0.5;
        m.material = pequena ? MAQUETA_GRIS : MAQUETA;
        if (instanciada) m.instanceColor = null;
        else if ((geo.attributes.position?.count ?? 0) < 3000) {
          const aristas = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 35), ARISTA);
          aristas.raycast = () => {};
          m.add(aristas); m.userData.aristas = aristas;
        }
      } else if (m.userData.material0) {
        m.material = m.userData.material0;
        if (m.userData.color0) m.instanceColor = m.userData.color0;
        const a = m.userData.aristas as THREE.LineSegments | undefined;
        if (a) { m.remove(a); a.geometry.dispose(); }
        delete m.userData.material0; delete m.userData.color0; delete m.userData.aristas;
      }
    });
  }, [pendiente]);
  const encendido = c.encima === id || (!!c.area && areas.includes(c.area)) || (!!c.areaEncima && areas.includes(c.areaEncima)) || !!c.resaltar?.has(id);
  // An area chosen (2026-12-15, 17:17, Eugenio: «se tienen que sombrear y poner en un segundo plano de colores, hacer
  // como más grises y apagados el resto de sistemas para que se vea perfectamente todo lo que conlleva ese modelo»):
  // the pieces that are not part of it turn grey. The cleanup restores them before any other swap runs again.
  const apagado = !mini && !!c.area && !areas.includes(c.area) && !c.resaltar?.has(id);
  useEffect(() => {
    const g = grupo.current; if (!g || !apagado) return;
    apagar(g, true);
    return () => apagar(g, false);
  }, [apagado, pendiente]);
  if (mini) return <group ref={grupo} position={en}>{children}</group>;
  return (
    <group ref={grupo} position={en}
      onPointerOver={e => { e.stopPropagation(); if (e.pointerType === 'mouse') c.setEncima(id); document.body.style.cursor = 'pointer'; }}
      onPointerOut={() => { c.setEncima(null); document.body.style.cursor = ''; }}
      onClick={e => { e.stopPropagation(); c.elegir(id); }}>
      <Select enabled={encendido}>{children}</Select>
    </group>
  );
}

/** Every mesh under `o` in grey (on) or back to its colours (off). A grey twin is made once per material and kept. */
export function apagar(o: THREE.Object3D, on: boolean) {
  o.traverse(x => {
    const m = x as THREE.Mesh & { instanceColor?: THREE.InstancedBufferAttribute | null };
    if (!m.isMesh) return;
    if (on) {
      if (m.userData.apagado0) return;
      m.userData.apagado0 = m.material; m.userData.apagadoColor0 = m.instanceColor ?? null;
      m.material = Array.isArray(m.material) ? m.material.map(gris) : gris(m.material);
      if ((m as unknown as THREE.InstancedMesh).isInstancedMesh) m.instanceColor = null;
    } else if (m.userData.apagado0) {
      m.material = m.userData.apagado0;
      if (m.userData.apagadoColor0) m.instanceColor = m.userData.apagadoColor0;
      delete m.userData.apagado0; delete m.userData.apagadoColor0;
    }
  });
}
const grises = new Map<string, THREE.Material>();
function gris(m: THREE.Material): THREE.Material {
  let g = grises.get(m.uuid);
  if (g) return g;
  g = m.clone();
  const col = (g as THREE.MeshStandardMaterial).color;
  if (col) {
    // Almost no colour, and lighter: a pale stone shade that keeps each piece's light and dark.
    const hsl = { h: 0, s: 0, l: 0 }; col.getHSL(hsl);
    col.setHSL(hsl.h, hsl.s * 0.1, Math.min(0.86, 0.5 + hsl.l * 0.42));
  }
  const em = (g as THREE.MeshStandardMaterial).emissive;
  if (em) em.setRGB(0, 0, 0);
  grises.set(m.uuid, g);
  return g;
}

// ── Materials ──
const mats = new Map<string, THREE.MeshStandardMaterial>();
/** A colour toned down: 22 % less saturation, so a scene of bright primaries reads as a place, not a toy. */
export function suave(color: string) {
  const c = new THREE.Color(color), hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);
  return c.setHSL(hsl.h, hsl.s * 0.78, Math.min(0.94, hsl.l * 0.97 + 0.01));
}
export function mat(color: string, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) {
  const k = color + JSON.stringify(extra);
  let m = mats.get(k);
  if (!m) { m = new THREE.MeshStandardMaterial({ roughness: 0.82, metalness: 0, flatShading: false, ...extra, color: suave(color) }); mats.set(k, m); }
  return m;
}
export const COLORES = {
  hierba: '#7f9f58', hierba2: '#71914d', tierra: '#8f6c4c', tierraOscura: '#6a5038', camino: '#cdb896', blanco: '#efe9dd', tejado: '#7f858c',
  madera: '#8a6244', pino: '#2f5a3a', pino2: '#3c6b45', olivo: '#8a9c78', panel: '#1d2f52', marco: '#c9ced6', amarillo: '#e6b93a', rojo: '#c4483c',
  agua: '#4a86a8',
};

// ── Textures made here, not downloaded: the grain of grass and soil, a soft cloud ──
const texturas = new Map<string, THREE.Texture>();
function lienzo(n: number, pintar: (g: CanvasRenderingContext2D, n: number) => void) {
  const cv = document.createElement('canvas'); cv.width = cv.height = n;
  pintar(cv.getContext('2d')!, n);
  return cv;
}
const azar = (semilla: number) => { let s = semilla; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; };
/** Grass, soil or field: a base colour with soft blotches and fine speckles, tiling. */
export function grano(base: string, repetir: number, semilla = 7) {
  const k = `${base}|${repetir}|${semilla}`;
  let t = texturas.get(k);
  if (t) return t;
  const r = azar(semilla), c = suave(base);
  const cv = lienzo(256, (g, n) => {
    g.fillStyle = `#${c.getHexString()}`; g.fillRect(0, 0, n, n);
    for (let i = 0; i < 46; i++) {
      const x = r() * n, y = r() * n, rad = 12 + r() * 46, claro = r() > 0.5;
      for (const [dx, dy] of [[0, 0], [n, 0], [-n, 0], [0, n], [0, -n]]) {
        const gr = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, rad);
        gr.addColorStop(0, claro ? 'rgba(255,255,230,0.10)' : 'rgba(20,30,10,0.12)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = gr; g.fillRect(x + dx - rad, y + dy - rad, rad * 2, rad * 2);
      }
    }
    for (let i = 0; i < 5200; i++) {
      const v = r();
      g.fillStyle = v > 0.5 ? `rgba(255,255,220,${0.05 + r() * 0.12})` : `rgba(10,20,5,${0.06 + r() * 0.14})`;
      g.fillRect(Math.floor(r() * n), Math.floor(r() * n), 1 + Math.floor(r() * 2), 1 + Math.floor(r() * 2));
    }
  });
  t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repetir, repetir); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  texturas.set(k, t);
  return t;
}
const matsTex = new Map<string, THREE.MeshStandardMaterial>();
/** A material with a grain: the ground of every map. `repetir` tiles per UV unit. */
export function matGrano(base: string, repetir: number, semilla = 7) {
  const k = `${base}|${repetir}|${semilla}`;
  let m = matsTex.get(k);
  if (!m) { m = new THREE.MeshStandardMaterial({ map: grano(base, repetir, semilla), roughness: 0.95 }); matsTex.set(k, m); }
  return m;
}
function texturaNube() {
  let t = texturas.get('nube');
  if (t) return t;
  const cv = lienzo(128, (g, n) => {
    const gr = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
    gr.addColorStop(0, 'rgba(255,255,255,0.95)'); gr.addColorStop(0.45, 'rgba(255,255,255,0.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, n, n);
  });
  t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  texturas.set('nube', t);
  return t;
}

// ── Ground ──
export function Isla({ radio, alto = 5 }: { radio: number; alto?: number }) {
  const mini = useContext(EnMiniatura), recorte = useContext(Recorte);
  radio += useContext(Ampliar);
  if (mini) return <Parcela radio={Math.min(radio, recorte)} />;
  return (
    <group>
      <mesh position={[0, -alto / 2 - 0.01, 0]} receiveShadow castShadow material={matGrano(COLORES.tierra, 3, 11)}>
        <cylinderGeometry args={[radio, radio * 0.86, alto, 72, 1]} />
      </mesh>
      <mesh position={[0, -alto - 1.2, 0]} material={mat(COLORES.tierraOscura)}>
        <coneGeometry args={[radio * 0.86, 4, 72]} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.01, 0]} receiveShadow material={matGrano(COLORES.hierba, Math.max(2, radio / 7))}>
        <circleGeometry args={[radio, 96]} />
      </mesh>
    </group>
  );
}
/** The ground of a scale drawn inside the next one: a plot of a slightly deeper green with a light rim, so each doll
 *  reads as one place on the bigger island. */
function Parcela({ radio }: { radio: number }) {
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.02, 0]} receiveShadow material={matGrano(COLORES.hierba2, Math.max(2, radio / 7), 13)}>
        <circleGeometry args={[radio, 72]} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.05, 0]} receiveShadow material={mat(COLORES.camino)}>
        <ringGeometry args={[radio * 0.985, radio * 1.03, 72]} />
      </mesh>
    </group>
  );
}
export function Parche({ en, ancho, largo, color, rot = 0, rayas = 0 }: { en: [number, number, number]; ancho: number; largo: number; color: string; rot?: number; rayas?: number }) {
  return (
    <group position={en} rotation-y={rot}>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.03, 0]} receiveShadow material={mat(color)}>
        <planeGeometry args={[ancho, largo]} />
      </mesh>
      {Array.from({ length: rayas }, (_, i) => (
        <mesh key={i} rotation-x={-Math.PI / 2} position={[-ancho / 2 + (i + 0.5) * (ancho / rayas), 0.05, 0]} material={mat('#8d6844')}>
          <planeGeometry args={[ancho / rayas * 0.35, largo * 0.96]} />
        </mesh>
      ))}
    </group>
  );
}
/** A dirt path through points (flat ribbons). */
export function Camino({ puntos, ancho = 2.2, color = COLORES.camino }: { puntos: Array<[number, number]>; ancho?: number; color?: string }) {
  return (
    <group>
      {puntos.slice(0, -1).map((a, i) => {
        const b = puntos[i + 1];
        const dx = b[0] - a[0], dz = b[1] - a[1], largo = Math.hypot(dx, dz);
        return (
          <group key={i}>
            <mesh rotation-x={-Math.PI / 2} rotation-z={-Math.atan2(dz, dx)} position={[(a[0] + b[0]) / 2, 0.04, (a[1] + b[1]) / 2]} receiveShadow material={mat(color)}>
              <planeGeometry args={[largo + ancho * 0.6, ancho]} />
            </mesh>
            <mesh rotation-x={-Math.PI / 2} position={[b[0], 0.045, b[1]]} material={mat(color)}><circleGeometry args={[ancho / 2, 16]} /></mesh>
          </group>
        );
      })}
    </group>
  );
}

// ── Buildings ──
export function Caja({ en = [0, 0, 0], tam, color, rot = 0 }: { en?: [number, number, number]; tam: [number, number, number]; color: string; rot?: number }) {
  return (
    <mesh position={[en[0], en[1] + tam[1] / 2, en[2]]} rotation-y={rot} castShadow receiveShadow material={mat(color)}>
      <boxGeometry args={tam} />
    </mesh>
  );
}
/** Four-sided roof over a w × d footprint (like the white house of the photo). */
export function Tejado4({ ancho, fondo, alto, color = COLORES.tejado, y }: { ancho: number; fondo: number; alto: number; color?: string; y: number }) {
  return (
    <mesh position={[0, y + alto / 2, 0]} scale={[ancho / Math.SQRT2, 1, fondo / Math.SQRT2]} rotation-y={Math.PI / 4} castShadow material={mat(color)}>
      <coneGeometry args={[1, alto, 4, 1]} />
    </mesh>
  );
}
/** Two-sided roof along X. */
export function Tejado2({ ancho, fondo, alto, color = COLORES.tejado, y }: { ancho: number; fondo: number; alto: number; color?: string; y: number }) {
  const forma = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-fondo / 2 - 0.3, 0); s.lineTo(fondo / 2 + 0.3, 0); s.lineTo(0, alto); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: ancho + 0.6, bevelEnabled: false });
    g.translate(0, 0, -(ancho + 0.6) / 2);
    g.rotateY(Math.PI / 2);
    return g;
  }, [ancho, fondo, alto]);
  return <mesh geometry={forma} position={[0, y, 0]} castShadow material={mat(color)} />;
}
export function Ventanas({ ancho, fondo, pisos, alto, color = '#2f4255' }: { ancho: number; fondo: number; pisos: number; alto: number; color?: string }) {
  const out: ReactNode[] = [];
  const porPiso = Math.max(1, Math.floor(ancho / 2.4));
  for (let p = 0; p < pisos; p++) for (let k = 0; k < porPiso; k++) {
    const x = -ancho / 2 + (k + 0.5) * (ancho / porPiso), y = (p + 0.55) * (alto / pisos);
    out.push(<mesh key={`f${p}${k}`} position={[x, y, fondo / 2 + 0.03]} material={mat(color, { roughness: 0.12, metalness: 0.45 })}><boxGeometry args={[0.9, 1.05, 0.06]} /></mesh>);
    out.push(<mesh key={`b${p}${k}`} position={[x, y, -fondo / 2 - 0.03]} material={mat(color, { roughness: 0.12, metalness: 0.45 })}><boxGeometry args={[0.9, 1.05, 0.06]} /></mesh>);
  }
  return <>{out}</>;
}
export function Casa({ ancho = 4, fondo = 3.5, alto = 2.8, pisos = 1, color = COLORES.blanco, tejado = '#b5523b', cuatro = false, placas = false }: {
  ancho?: number; fondo?: number; alto?: number; pisos?: number; color?: string; tejado?: string; cuatro?: boolean; placas?: boolean;
}) {
  const altoTejado = Math.min(ancho, fondo) * 0.42;
  return (
    <group>
      <Caja tam={[ancho, alto, fondo]} color={color} />
      <Ventanas ancho={ancho} fondo={fondo} pisos={pisos} alto={alto} />
      <mesh position={[0, 0.9, fondo / 2 + 0.04]} material={mat('#6b4a32')}><boxGeometry args={[0.95, 1.8, 0.06]} /></mesh>
      {cuatro ? <Tejado4 ancho={ancho + 0.6} fondo={fondo + 0.6} alto={altoTejado} color={tejado} y={alto} /> : <Tejado2 ancho={ancho} fondo={fondo} alto={altoTejado} color={tejado} y={alto} />}
      {placas && (
        <mesh position={[0, alto + altoTejado * 0.5 + 0.08, fondo * 0.22]} rotation-x={Math.atan2(altoTejado, fondo / 2 + 0.3) * -1 + 0} material={mat(COLORES.panel, { roughness: 0.25, metalness: 0.6 })} castShadow>
          <boxGeometry args={[ancho * 0.8, 0.08, fondo * 0.42]} />
        </mesh>
      )}
    </group>
  );
}

// ── Energy ──
export function Panel({ en = [0, 0, 0], rot = 0 }: { en?: [number, number, number]; rot?: number }) {
  return (
    <group position={en} rotation-y={rot}>
      <mesh position={[0, 0.55, 0.35]} material={mat('#6b7078')}><boxGeometry args={[0.08, 1.1, 0.08]} /></mesh>
      <mesh position={[0, 1.05, 0]} rotation-x={-0.6} castShadow material={mat(COLORES.panel, { roughness: 0.2, metalness: 0.7 })}>
        <boxGeometry args={[2, 0.07, 1.3]} />
      </mesh>
      <mesh position={[0, 1.04, 0.005]} rotation-x={-0.6} material={mat(COLORES.marco, { metalness: 0.5, roughness: 0.4 })}><boxGeometry args={[2.06, 0.03, 1.36]} /></mesh>
    </group>
  );
}
/** Smoke puffs rising from a point, forever. */
/** Smoke: soft puffs that rise, grow and fade (round 3: lit spheres read as soap bubbles in a still picture). */
export function Humo({ en, cantidad = 4, color = '#e9e6e0' }: { en: [number, number, number]; cantidad?: number; color?: string }) {
  const n = Math.min(4, cantidad);
  const refs = useRef<Array<THREE.Sprite | null>>([]);
  const materiales = useMemo(() => Array.from({ length: n }, () => new THREE.SpriteMaterial({ map: texturaNube(), color, transparent: true, depthWrite: false, opacity: 0.4 })), [n, color]);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    refs.current.forEach((m, i) => {
      if (!m) return;
      const f = ((t * 0.3 + i / n) % 1);
      m.position.set(en[0] + Math.sin(f * 3 + i) * 0.35, en[1] + f * 3.2, en[2] + f * 0.6);
      m.scale.setScalar(0.9 + f * 1.8);
      materiales[i].opacity = 0.42 * (1 - f) * Math.min(1, f * 6);
    });
  });
  return <>{materiales.map((mt, i) => <sprite key={i} ref={el => { refs.current[i] = el; }} material={mt} />)}</>;
}
export function LuzParpadeo({ en, color = '#ff3b30' }: { en: [number, number, number]; color?: string }) {
  const m = useRef<THREE.MeshStandardMaterial>(null);
  useFrame(({ clock }) => { if (m.current) m.current.emissiveIntensity = Math.sin(clock.elapsedTime * 4) > 0.2 ? 3 : 0.2; });
  return <mesh position={en}><sphereGeometry args={[0.22, 10, 8]} /><meshStandardMaterial ref={m} color={color} emissive={color} emissiveIntensity={2} /></mesh>;
}

// ── Plants ──
/** A conifer: a trunk and four layered, faceted tiers, slightly irregular. */
export function Pino({ en, s = 1 }: { en: [number, number, number]; s?: number }) {
  const k = Math.abs(Math.sin(en[0] * 12.9898 + en[2] * 78.233));
  const verdes = ['#2b5236', '#335d3c', '#2f5a3a', '#3a6844'];
  return (
    <group position={en} scale={s} rotation-y={k * 6.28}>
      <mesh position={[0, 0.8, 0]} castShadow material={mat('#5d4532')}><cylinderGeometry args={[0.13, 0.22, 1.6, 8]} /></mesh>
      {[[1.55, 1.7, 1.9], [1.25, 1.55, 2.75], [0.95, 1.35, 3.5], [0.6, 1.1, 4.15]].map(([r, h, y], i) => (
        <mesh key={i} position={[0, y, 0]} rotation-y={i * 0.6} castShadow receiveShadow material={mat(verdes[(i + Math.floor(k * 4)) % 4], { flatShading: true, roughness: 0.9 })}>
          <coneGeometry args={[r * (0.92 + k * 0.16), h, 9]} />
        </mesh>
      ))}
    </group>
  );
}
/** A broad-leaved tree: olive (grey-green), almond, fruit. A clustered crown, not a ball. */
export function Arbol({ en, s = 1, color = COLORES.olivo, fruta }: { en: [number, number, number]; s?: number; color?: string; fruta?: string }) {
  const k = Math.abs(Math.sin(en[0] * 4.1 + en[2] * 9.7));
  return (
    <group position={en} scale={s} rotation-y={k * 6.28}>
      <mesh position={[0, 0.65, 0]} rotation-z={0.06} castShadow material={mat('#6b5240')}><cylinderGeometry args={[0.11, 0.2, 1.3, 7]} /></mesh>
      <mesh position={[0.18, 1.3, 0]} rotation-z={-0.5} material={mat('#6b5240')}><cylinderGeometry args={[0.05, 0.08, 0.8, 5]} /></mesh>
      {[[0, 1.9, 0, 0.82], [0.55, 1.65, 0.25, 0.6], [-0.5, 1.7, -0.2, 0.62], [0.1, 2.35, -0.35, 0.55], [-0.15, 1.55, 0.55, 0.5]].map(([x, y, z, r], i) => (
        <mesh key={i} position={[x, y, z]} castShadow receiveShadow material={mat(color, { roughness: 0.95 })}>
          <icosahedronGeometry args={[r * (0.9 + k * 0.2), 1]} />
        </mesh>
      ))}
      {fruta && [[0.7, 1.8, 0.55], [-0.6, 2, 0.45], [0.25, 1.45, -0.85], [-0.35, 2.35, -0.5]].map((p, i) => (
        <mesh key={i} position={p as [number, number, number]} material={mat(fruta)}><sphereGeometry args={[0.12, 8, 6]} /></mesh>
      ))}
    </group>
  );
}
export function Arbusto({ en, s = 1 }: { en: [number, number, number]; s?: number }) {
  return (
    <group position={en} scale={s}>
      <mesh position={[0, 0.4, 0]} castShadow material={mat('#557f45', { roughness: 0.95 })}><icosahedronGeometry args={[0.62, 1]} /></mesh>
      <mesh position={[0.45, 0.3, 0.15]} castShadow material={mat('#62894d', { roughness: 0.95 })}><icosahedronGeometry args={[0.42, 1]} /></mesh>
    </group>
  );
}

// ── Vehicles ──
export function Coche({ color = '#e8edf2', largo = 4, alto = 1.5, furgoneta = false }: { color?: string; largo?: number; alto?: number; furgoneta?: boolean }) {
  return (
    <group>
      <mesh position={[0, 0.65, 0]} castShadow material={mat(color)}><boxGeometry args={[largo, 0.8, 1.8]} /></mesh>
      <mesh position={[furgoneta ? 0.2 : -0.2, furgoneta ? 1.45 : 1.25, 0]} castShadow material={mat(furgoneta ? color : '#2c3e50', { roughness: 0.3 })}>
        <boxGeometry args={[furgoneta ? largo * 0.8 : largo * 0.55, furgoneta ? alto : 0.7, 1.7]} />
      </mesh>
      {[[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([x, z]) => (
        <mesh key={`${x}${z}`} position={[x * largo * 0.32, 0.32, z * 0.9]} rotation-x={Math.PI / 2} material={mat('#222')}><cylinderGeometry args={[0.32, 0.32, 0.25, 12]} /></mesh>
      ))}
    </group>
  );
}
/** The aeromóvil: a white teardrop on three wheels. */
export function Velomovil({ color = '#f7f7f7' }: { color?: string }) {
  return (
    <group>
      <mesh position={[0, 0.75, 0]} scale={[1.9, 0.62, 0.62]} castShadow material={mat(color, { flatShading: false, roughness: 0.35 })}><sphereGeometry args={[1, 18, 12]} /></mesh>
      <mesh position={[0.3, 1.05, 0]} scale={[0.7, 0.32, 0.45]} material={mat('#1f3b57', { flatShading: false, roughness: 0.2 })}><sphereGeometry args={[1, 14, 10]} /></mesh>
      {[[1.1, 0], [-1.1, 0.45], [-1.1, -0.45]].map(([x, z], i) => (
        <mesh key={i} position={[x, 0.25, z]} rotation-x={Math.PI / 2} material={mat('#222')}><cylinderGeometry args={[0.25, 0.25, 0.12, 12]} /></mesh>
      ))}
    </group>
  );
}
/** Something that goes round a loop of points, forever (the aeromóvil, the bus, people). */
export function EnRuta({ puntos, velocidad = 4, desfase = 0, y = 0, children }: { puntos: Array<[number, number]>; velocidad?: number; desfase?: number; y?: number; children: ReactNode }) {
  const g = useRef<THREE.Group>(null);
  const curva = useMemo(() => new THREE.CatmullRomCurve3(puntos.map(p => new THREE.Vector3(p[0], y, p[1])), true, 'centripetal'), [puntos, y]);
  const largo = useMemo(() => curva.getLength(), [curva]);
  useFrame(({ clock }) => {
    if (!g.current) return;
    const u = ((clock.elapsedTime * velocidad) / largo + desfase) % 1;
    const p = curva.getPointAt(u), q = curva.getPointAt((u + 0.002) % 1);
    g.current.position.copy(p);
    g.current.rotation.y = Math.atan2(-(q.z - p.z), q.x - p.x);
  });
  return <group ref={g}>{children}</group>;
}
/** A person: legs, torso, head and hair, in muted clothes; a slight step as they walk. */
export function Persona({ color = '#e07a5f', piel = '#e8bf9c' }: { color?: string; piel?: string }) {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => { if (g.current) g.current.position.y = Math.abs(Math.sin(clock.elapsedTime * 6 + color.length)) * 0.05; });
  return (
    <group ref={g} scale={0.92}>
      {[-0.11, 0.11].map(z => <mesh key={z} position={[0, 0.38, z]} castShadow material={mat('#3b3f4a')}><cylinderGeometry args={[0.08, 0.07, 0.76, 6]} /></mesh>)}
      <mesh position={[0, 0.98, 0]} castShadow material={mat(color)}><capsuleGeometry args={[0.2, 0.42, 4, 10]} /></mesh>
      <mesh position={[0, 1.5, 0]} castShadow material={mat(piel)}><sphereGeometry args={[0.15, 14, 12]} /></mesh>
      <mesh position={[-0.02, 1.56, 0]} material={mat('#4a3426')}><sphereGeometry args={[0.155, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2.3]} /></mesh>
    </group>
  );
}

// ── Sky ──
/** A cloud: soft billboards, drifting slowly. */
export function Nube({ en, s = 1, velocidad = 0.6, radio = 60 }: { en: [number, number, number]; s?: number; velocidad?: number; radio?: number }) {
  const mini = useContext(EnMiniatura);
  const g = useRef<THREE.Group>(null);
  const material = useMemo(() => new THREE.SpriteMaterial({ map: texturaNube(), transparent: true, depthWrite: false, opacity: 0.9, fog: false }), []);
  useFrame(({ clock }) => { if (g.current) g.current.position.x = ((en[0] + clock.elapsedTime * velocidad + radio) % (radio * 2)) - radio; });
  if (mini) return null;
  return (
    <group ref={g} position={en} scale={s}>
      {[[0, 0, 0, 6], [3.4, -0.4, 0.5, 4.6], [-3.2, -0.5, -0.3, 4.4], [1.2, 1, -0.4, 4.2], [-1.4, 0.8, 0.6, 3.8], [5.6, -0.7, 0, 3.2]].map(([x, y, z, r], i) => (
        <sprite key={i} position={[x, y, z]} scale={[r, r * 0.62, 1]} material={material} />
      ))}
    </group>
  );
}
