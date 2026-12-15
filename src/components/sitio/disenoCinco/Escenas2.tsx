import { useContext, useLayoutEffect, useMemo, useRef, type ReactNode } from 'react';
import { useFrame } from '@react-three/fiber';
import { Stars } from '@react-three/drei';
import * as THREE from 'three';
import {
  Punto, Isla, Camino, Caja, Tejado2, Ventanas, Casa, Humo, Arbol, Arbusto, Coche, Velomovil, EnRuta, Persona, Nube,
  LuzParpadeo, mat, matGrano, suave, COLORES, EnMiniatura, Ampliar,
} from './piezas';
import { Banco, Torre, Fuego, Cruz, Puesto, Triciclo, Domo } from './Escenas';

// ============================================================================
// DISEÑO 5 — THE OTHER SIX MAPS (2026-12-12, 22:49, Eugenio: «desarrolla en 3D la ciudad, país, continente, familia
// e individuo… mete la escala también de planeta»)
// ============================================================================
// From the smallest to the largest: one person on a small island with what one person can do; a family's house and
// garden; a city on a river; a country with its mountains, rails and coast; a continent in its sea; the planet in
// space. The same low-poly language as the aldea and the town (`Escenas.tsx`), and the same rule: every solution of
// `escalas.ts` has its piece here (`Punto`), and every piece has a marker with its area's name. Things that repeat
// by the hundred (buildings, trees, panels) are instanced: one draw call each.

const rad = (g: number) => (g * Math.PI) / 180;
const rng = (semilla: number) => { let s = semilla; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; };
const anillo = (n: number, r: number, cx = 0, cz = 0, a0 = 0): Array<[number, number]> =>
  Array.from({ length: n }, (_, i) => { const a = a0 + (i / n) * Math.PI * 2; return [cx + Math.cos(a) * r, cz + Math.sin(a) * r] as [number, number]; });

// ── Repeated things, one draw call each ──
type Bloque = { x: number; z: number; w: number; d: number; h: number; color: string; y?: number; rot?: number };
function Bloques({ items }: { items: Bloque[] }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = ref.current; if (!m) return;
    const o = new THREE.Object3D(), c = new THREE.Color();
    items.forEach((b, i) => {
      o.position.set(b.x, (b.y ?? 0) + b.h / 2, b.z); o.rotation.set(0, b.rot ?? 0, 0); o.scale.set(b.w, b.h, b.d); o.updateMatrix();
      m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.copy(suave(b.color)));
    });
    m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.computeBoundingSphere();
  }, [items]);
  if (!items.length) return null;
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, items.length]} castShadow receiveShadow>
      <boxGeometry /><meshStandardMaterial roughness={0.85} flatShading />
    </instancedMesh>
  );
}
/** Trees by the hundred: a trunk and a two-part crown (layered cones for conifers, clustered balls for the rest), each
 *  a little different in size and shade. */
function Arboleda({ puntos, color = COLORES.pino, conos = true, s = 1 }: { puntos: Array<[number, number, number?]>; color?: string; conos?: boolean; s?: number }) {
  const tronco = useRef<THREE.InstancedMesh>(null), copa = useRef<THREE.InstancedMesh>(null), copa2 = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const o = new THREE.Object3D(), base = suave(color), c = new THREE.Color(), hsl = { h: 0, s: 0, l: 0 };
    base.getHSL(hsl);
    const r = rng(puntos.length * 31 + 7);
    puntos.forEach(([x, z, k = 1], i) => {
      const e = s * k * (0.85 + r() * 0.3), giro = r() * 6.28;
      o.rotation.set(0, giro, 0);
      o.position.set(x, 0.7 * e, z); o.scale.set(e, e, e); o.updateMatrix(); tronco.current?.setMatrixAt(i, o.matrix);
      if (conos) {
        o.position.set(x, 1.95 * e, z); o.scale.set(e, e, e); o.updateMatrix(); copa.current?.setMatrixAt(i, o.matrix);
        o.position.set(x, 3.05 * e, z); o.updateMatrix(); copa2.current?.setMatrixAt(i, o.matrix);
      } else {
        o.position.set(x, 1.85 * e, z); o.scale.set(e, e * 0.82, e); o.updateMatrix(); copa.current?.setMatrixAt(i, o.matrix);
        o.position.set(x + Math.cos(giro) * 0.5 * e, 2.25 * e, z + Math.sin(giro) * 0.5 * e); o.scale.set(e * 0.62, e * 0.55, e * 0.62); o.updateMatrix(); copa2.current?.setMatrixAt(i, o.matrix);
      }
      c.setHSL(hsl.h + (r() - 0.5) * 0.03, hsl.s * (0.85 + r() * 0.3), hsl.l * (0.86 + r() * 0.28));
      copa.current?.setColorAt(i, c);
      c.offsetHSL(0, 0, 0.03); copa2.current?.setColorAt(i, c);
    });
    for (const m of [tronco, copa, copa2]) if (m.current) { m.current.instanceMatrix.needsUpdate = true; if (m.current.instanceColor) m.current.instanceColor.needsUpdate = true; m.current.computeBoundingSphere(); }
  }, [puntos, s, conos, color]);
  if (!puntos.length) return null;
  const hoja = mat('#ffffff', { flatShading: conos, roughness: 0.92 });
  return (
    <group>
      <instancedMesh ref={tronco} args={[undefined, undefined, puntos.length]} castShadow material={mat('#5d4532')}><cylinderGeometry args={[0.13, 0.22, 1.4, 6]} /></instancedMesh>
      <instancedMesh ref={copa} args={[undefined, undefined, puntos.length]} castShadow receiveShadow material={hoja}>
        {conos ? <coneGeometry args={[1.25, 2.3, 9]} /> : <icosahedronGeometry args={[1.05, 1]} />}
      </instancedMesh>
      <instancedMesh ref={copa2} args={[undefined, undefined, puntos.length]} castShadow receiveShadow material={hoja}>
        {conos ? <coneGeometry args={[0.85, 1.9, 9]} /> : <icosahedronGeometry args={[1.05, 1]} />}
      </instancedMesh>
    </group>
  );
}
/** Solar panels by the hundred, in rows. */
function Placas({ centro, filas, columnas, paso = 2.2, separacion = 3, rot = 0 }: { centro: [number, number]; filas: number; columnas: number; paso?: number; separacion?: number; rot?: number }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const n = filas * columnas;
  useLayoutEffect(() => {
    const m = ref.current; if (!m) return;
    const o = new THREE.Object3D(), base = new THREE.Object3D();
    base.position.set(centro[0], 0, centro[1]); base.rotation.y = rot; base.updateMatrix();
    let i = 0;
    for (let f = 0; f < filas; f++) for (let c = 0; c < columnas; c++) {
      o.position.set((c - (columnas - 1) / 2) * paso, 0.9, (f - (filas - 1) / 2) * separacion); o.rotation.set(-0.5, 0, 0); o.updateMatrix();
      m.setMatrixAt(i++, base.matrix.clone().multiply(o.matrix));
    }
    m.instanceMatrix.needsUpdate = true; m.computeBoundingSphere();
  }, [centro[0], centro[1], filas, columnas, paso, separacion, rot]);
  return <instancedMesh ref={ref} args={[undefined, undefined, n]} castShadow material={mat('#34558c', { roughness: 0.3, metalness: 0.35 })}><boxGeometry args={[paso * 0.92, 0.08, 1.6]} /></instancedMesh>;
}

// ── Small pieces ──
/** A bar from a to b (cables, rails seen from afar, the superred). */
function Barra({ a, b, r = 0.08, color = '#333', brillo = false }: { a: [number, number, number]; b: [number, number, number]; r?: number; color?: string; brillo?: boolean }) {
  const { pos, quat, largo } = useMemo(() => {
    const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b), dir = vb.clone().sub(va);
    return { pos: va.clone().add(vb).multiplyScalar(0.5), quat: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize()), largo: dir.length() };
  }, [a[0], a[1], a[2], b[0], b[1], b[2]]);
  return <mesh position={pos} quaternion={quat} material={mat(color, brillo ? { emissive: color, emissiveIntensity: 1.2 } : {})}><cylinderGeometry args={[r, r, largo, 6]} /></mesh>;
}
function Turbina({ en, alto = 16, s = 1, rot = 0 }: { en: [number, number, number]; alto?: number; s?: number; rot?: number }) {
  const rotor = useRef<THREE.Group>(null);
  useFrame((_, d) => { if (rotor.current) rotor.current.rotation.z += d * 0.9; });
  return (
    <group position={en} scale={s} rotation-y={rot}>
      <mesh position={[0, alto / 2, 0]} castShadow material={mat('#f2f4f5')}><cylinderGeometry args={[0.2, 0.4, alto, 8]} /></mesh>
      <mesh position={[0, alto, 0.2]} material={mat('#e8ecef')}><boxGeometry args={[0.6, 0.6, 1.4]} /></mesh>
      <group ref={rotor} position={[0, alto, 0.95]}>
        {[0, 1, 2].map(i => (
          <group key={i} rotation-z={(i * 2 * Math.PI) / 3}>
            <mesh position={[0, alto * 0.2, 0]} castShadow material={mat('#ffffff')}><boxGeometry args={[0.45, alto * 0.4, 0.08]} /></mesh>
          </group>
        ))}
      </group>
    </group>
  );
}
function Pilon({ en, alto = 10 }: { en: [number, number, number]; alto?: number }) {
  return (
    <group position={en}>
      <mesh position={[0, alto / 2, 0]} rotation-y={Math.PI / 4} material={mat('#9aa3ad', { wireframe: true })}><cylinderGeometry args={[0.25, 1.4, alto, 4, 4]} /></mesh>
      <mesh position={[0, alto * 0.86, 0]} material={mat('#8a939d')}><boxGeometry args={[4, 0.18, 0.18]} /></mesh>
    </group>
  );
}
function Tren({ coches = 4, color = '#f7f7f7', franja = '#e63946' }: { coches?: number; color?: string; franja?: string }) {
  return (
    <group>
      {Array.from({ length: coches }, (_, i) => (
        <group key={i} position={[-i * 4.6, 0, 0]}>
          <mesh position={[0, 1.2, 0]} castShadow material={mat(color)}><boxGeometry args={[4.4, 1.9, 1.9]} /></mesh>
          <mesh position={[0, 1.5, 0]} material={mat('#1d3557', { roughness: 0.2 })}><boxGeometry args={[4, 0.55, 1.95]} /></mesh>
          <mesh position={[0, 0.65, 0]} material={mat(franja)}><boxGeometry args={[4.42, 0.25, 1.92]} /></mesh>
        </group>
      ))}
      <mesh position={[2.9, 1.15, 0]} rotation-z={-Math.PI / 2} castShadow material={mat(color)}><coneGeometry args={[0.95, 1.6, 8]} /></mesh>
    </group>
  );
}
function BarcoVela({ color = '#ffffff' }: { color?: string }) {
  return (
    <group>
      <mesh position={[0, 0.5, 0]} castShadow material={mat('#5c4330')}><boxGeometry args={[6, 1.2, 1.8]} /></mesh>
      <mesh position={[3.4, 0.5, 0]} rotation-z={-Math.PI / 2} material={mat('#5c4330')}><coneGeometry args={[0.9, 1.2, 4]} /></mesh>
      {[-1.6, 0.4, 2.2].map((x, i) => (
        <group key={x} position={[x, 1.1, 0]}>
          <Caja tam={[0.12, 5 - i * 0.6, 0.12]} color="#6b4a32" />
          <mesh position={[0.05, 2.6 - i * 0.3, 0]} rotation-y={Math.PI / 2} material={mat(color, { side: THREE.DoubleSide })}><planeGeometry args={[1.6, 3.4 - i * 0.5]} /></mesh>
        </group>
      ))}
    </group>
  );
}
function Barco({ contenedores = true }: { contenedores?: boolean }) {
  return (
    <group>
      <mesh position={[0, 0.6, 0]} castShadow material={mat('#2b3a55')}><boxGeometry args={[9, 1.4, 2.6]} /></mesh>
      <mesh position={[5, 0.6, 0]} rotation-z={-Math.PI / 2} material={mat('#2b3a55')}><coneGeometry args={[1.3, 1.6, 4]} /></mesh>
      <Caja en={[-3.6, 1.3, 0]} tam={[1.6, 2.2, 2.2]} color="#f2f2ee" />
      {contenedores && ['#e76f51', '#2a9d8f', '#e9c46a', '#457b9d', '#e63946', '#8ab17d'].map((c, i) => (
        <Caja key={c} en={[-1.8 + (i % 3) * 1.9, 1.3 + Math.floor(i / 3) * 0.9, 0]} tam={[1.8, 0.85, 2.2]} color={c} />
      ))}
    </group>
  );
}
function Cupula({ r = 3, color = '#f4f1ea', y = 0 }: { r?: number; color?: string; y?: number }) {
  return <mesh position={[0, y, 0]} castShadow material={mat(color)}><sphereGeometry args={[r, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>;
}
function Columnas({ n = 6, ancho = 10, alto = 4, z = 0, color = '#f3efe6' }: { n?: number; ancho?: number; alto?: number; z?: number; color?: string }) {
  return (
    <group>
      {Array.from({ length: n }, (_, i) => (
        <mesh key={i} position={[-ancho / 2 + (i * ancho) / (n - 1), alto / 2, z]} castShadow material={mat(color)}><cylinderGeometry args={[0.32, 0.36, alto, 8]} /></mesh>
      ))}
      <Caja en={[0, alto, z]} tam={[ancho + 1, 0.6, 1.2]} color={color} />
    </group>
  );
}
/** A public building with columns and a dome: town halls, parliaments. */
function Palacio({ ancho = 14, fondo = 9, alto = 7, cupula = 3.5, color = '#efe6d6', tejado = '#a4492f' }: { ancho?: number; fondo?: number; alto?: number; cupula?: number; color?: string; tejado?: string }) {
  return (
    <group>
      <Caja tam={[ancho, alto, fondo]} color={color} />
      <Ventanas ancho={ancho} fondo={fondo} pisos={2} alto={alto} />
      <group position={[0, 0, fondo / 2 + 0.9]}><Columnas n={6} ancho={ancho * 0.6} alto={alto * 0.8} color="#fbf7ee" /></group>
      <Caja en={[0, alto, 0]} tam={[ancho * 0.45, 1.4, fondo * 0.5]} color={color} />
      <Cupula r={cupula} y={alto + 1.4} color={tejado} />
      <Caja en={[0, alto + 1.4 + cupula, 0]} tam={[0.12, 2.4, 0.12]} color="#888" />
      <mesh position={[0.65, alto + 3.3 + cupula, 0]} material={mat('#f2c230')}><boxGeometry args={[1.2, 0.7, 0.04]} /></mesh>
    </group>
  );
}
function Banderas({ n = 7, r = 6 }: { n?: number; r?: number }) {
  const colores = ['#e63946', '#f4a261', '#2a9d8f', '#457b9d', '#e9c46a', '#8338ec', '#06d6a0', '#ffffff'];
  return (
    <group>
      {Array.from({ length: n }, (_, i) => {
        const a = (i / n) * Math.PI * 2;
        return (
          <group key={i} position={[Math.cos(a) * r, 0, Math.sin(a) * r]}>
            <Caja tam={[0.12, 4.5, 0.12]} color="#c9ced6" />
            <mesh position={[0.6, 4, 0]} material={mat(colores[i % colores.length], { side: THREE.DoubleSide })}><planeGeometry args={[1.2, 0.75]} /></mesh>
          </group>
        );
      })}
    </group>
  );
}
function Gente({ n, r, cx = 0, cz = 0 }: { n: number; r: number; cx?: number; cz?: number }) {
  const r0 = rng(n * 7 + Math.round(r * 13));
  const colores = ['#e07a5f', '#3d405b', '#81b29a', '#f2cc8f', '#6d597a', '#355070', '#b56576', '#eaac8b'];
  return (
    <group>
      {Array.from({ length: n }, (_, i) => {
        const a = r0() * Math.PI * 2, d = Math.sqrt(r0()) * r;
        return (
          <group key={i} position={[cx + Math.cos(a) * d, 0, cz + Math.sin(a) * d]} scale={0.8}>
            <mesh position={[0, 0.65, 0]} castShadow material={mat(colores[i % colores.length])}><capsuleGeometry args={[0.28, 0.6, 3, 6]} /></mesh>
            <mesh position={[0, 1.35, 0]} material={mat('#f1c9a5')}><sphereGeometry args={[0.26, 8, 6]} /></mesh>
          </group>
        );
      })}
    </group>
  );
}
function Agua({ radio, y = -1.2 }: { radio: number; y?: number }) {
  // A country drawn inside its continent stands on land: no sea of its own.
  const mini = useContext(EnMiniatura);
  radio += useContext(Ampliar);
  if (mini) return null;
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[0, y, 0]} receiveShadow material={mat(COLORES.agua, { roughness: 0.1, metalness: 0.15 })}><circleGeometry args={[radio, 96]} /></mesh>
      <mesh position={[0, y - 3, 0]} material={mat('#2f6f9f')}><cylinderGeometry args={[radio, radio * 0.97, 6, 72, 1, true]} /></mesh>
      <mesh position={[0, y - 6.5, 0]} material={mat('#c9b48a')}><cylinderGeometry args={[radio * 0.97, radio * 0.9, 1.2, 72]} /></mesh>
    </group>
  );
}
type Forma = (t: number) => number;
const forma = (base: number, armonicos: Array<[number, number, number]>): Forma => t => base * (1 + armonicos.reduce((s, [k, a, f]) => s + a * Math.sin(k * t + f), 0));
export const dentro = (r: Forma, x: number, z: number, margen = 0) => Math.hypot(x, z) < r(Math.atan2(z, x)) - margen;
/** A landmass: a flat-topped extruded shape, top at y = 0, standing in the sea. */
function Tierra({ r: forma0, alto = 4 }: { r: Forma; alto?: number }) {
  const mini = useContext(EnMiniatura), extra = useContext(Ampliar);
  // The main land grows by the ring of smaller scales around it (the Russian doll); a doll keeps its own coast.
  const r = useMemo<Forma>(() => (extra ? t => forma0(t) + extra : forma0), [forma0, extra]);
  const borde = useMemo(() => (mini ? Array.from({ length: 73 }, (_, i) => { const t = (i / 72) * Math.PI * 2; return [r(t) * Math.cos(t), r(t) * Math.sin(t)] as [number, number]; }) : null), [mini, r]);
  const geo = useMemo(() => {
    const s = new THREE.Shape();
    const N = 180;
    for (let i = 0; i <= N; i++) {
      const t = (i / N) * Math.PI * 2, R = r(t), x = R * Math.cos(t), z = R * Math.sin(t);
      if (i === 0) s.moveTo(x, -z); else s.lineTo(x, -z);
    }
    const g = new THREE.ExtrudeGeometry(s, { depth: alto, bevelEnabled: false, curveSegments: 1 });
    g.rotateX(-Math.PI / 2); g.translate(0, -alto, 0);
    return g;
  }, [r, alto]);
  // A country inside its continent: its coast becomes a border, a light line like the continent's own frontiers.
  if (borde) return <group><mesh geometry={geo} receiveShadow material={[matGrano(COLORES.hierba2, 1 / 14, 13), mat('#b39d78')]} /><Camino puntos={borde} ancho={7} color="#f4efe0" /></group>;
  return <mesh geometry={geo} receiveShadow castShadow material={[matGrano(COLORES.hierba, 1 / 14), mat('#b39d78')]} />;
}
function Montana({ en, alto, radio, nieve = true }: { en: [number, number, number]; alto: number; radio: number; nieve?: boolean }) {
  return (
    <group position={en}>
      <mesh position={[0, alto / 2, 0]} castShadow receiveShadow material={mat('#7d8f6a')}><coneGeometry args={[radio, alto, 7]} /></mesh>
      {nieve && <mesh position={[0, alto * 0.82, 0]} material={mat('#f6f7f8')}><coneGeometry args={[radio * 0.36, alto * 0.36, 7]} /></mesh>}
    </group>
  );
}
/** A flat river through points. */
function Rio({ puntos, ancho = 4, y = 0.06 }: { puntos: Array<[number, number]>; ancho?: number; y?: number }) {
  const geo = useMemo(() => {
    const c = new THREE.CatmullRomCurve3(puntos.map(([x, z]) => new THREE.Vector3(x, 0, z)));
    const g = new THREE.TubeGeometry(c, 80, ancho / 2, 6, false);
    g.scale(1, 0.02, 1); g.translate(0, y, 0);
    return g;
  }, [puntos, ancho, y]);
  return <mesh geometry={geo} material={mat(COLORES.agua, { roughness: 0.1, metalness: 0.15 })} />;
}
/** A city as instanced blocks round a centre, taller in the middle. */
function ciudadEn(cx: number, cz: number, radio: number, n: number, semilla: number, altura = 10): Bloque[] {
  const r = rng(semilla), out: Bloque[] = [];
  const colores = ['#e2d6be', '#dcc7a5', '#e6d6b8', '#d2bfa0', '#c9c2b8', '#d8c09a'];
  for (let i = 0; i < n; i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * radio;
    const w = 1.6 + r() * 2.2;
    out.push({ x: cx + Math.cos(a) * d, z: cz + Math.sin(a) * d, w, d: w * (0.8 + r() * 0.5), h: 1.5 + r() * altura * (1 - d / radio) + r() * 2, color: colores[i % colores.length], rot: r() * 0.4 });
  }
  return out;
}

// ============================================================================
// 1 · THE INDIVIDUAL
// ============================================================================

const VIDRIO = new THREE.MeshStandardMaterial({ color: '#fff4d8', emissive: '#ffd27a', emissiveIntensity: 0.55, roughness: 0.15, metalness: 0.1 });
/** The minimal viable home of one person (2026-12-15, 17:17, Eugenio: «una vivienda… que sea cuadrada, en vez de
 *  yurta, que sea como una especie de tiny house, como muy luminosa. Cógete de las mejores referencias»). After the
 *  Nordic micro-cabins: one square volume in light timber on a low plinth, a single-slope roof with two panels, a
 *  whole wall of glass lit warm from inside, a strip of high windows at the back, and a small deck with steps. Its
 *  front (the glass) is local +z; about 4.4 × 2.6 × 3.2, a person beside it is 1.9. */
function TinyHouse() {
  const madera = '#d2a272', oscuro = '#2f3236';
  return (
    <group>
      {/* Plinth and body */}
      <mesh position={[0, 0.17, 0]} castShadow receiveShadow material={mat('#55585c')}><boxGeometry args={[4.5, 0.34, 2.7]} /></mesh>
      <mesh position={[0, 1.55, -0.05]} castShadow receiveShadow material={mat(madera)}><boxGeometry args={[4.4, 2.42, 2.5]} /></mesh>
      {/* Vertical boards, a hint of cladding on the sides */}
      {[-1.6, -0.8, 0, 0.8, 1.6].map(x => (
        <mesh key={x} position={[x, 1.55, -1.31]} material={mat('#bf8f61')}><boxGeometry args={[0.05, 2.42, 0.02]} /></mesh>
      ))}
      {/* The single-slope roof, higher over the glass, with its overhang and two panels */}
      <group position={[0, 2.98, 0.05]} rotation-x={-0.16}>
        <mesh castShadow receiveShadow material={mat(oscuro)}><boxGeometry args={[4.9, 0.14, 3.2]} /></mesh>
        {[-1.05, 1.05].map(x => (
          <mesh key={x} position={[x, 0.1, -0.1]} rotation-x={-Math.PI / 2} material={mat('#1d3b6e')}><planeGeometry args={[1.8, 2.3]} /></mesh>
        ))}
      </group>
      {/* The glass wall: three panes and a glass door, in thin dark frames, warm inside */}
      <mesh position={[0, 1.5, 1.21]} material={VIDRIO}><planeGeometry args={[3.9, 2.1]} /></mesh>
      {[-1.97, -0.65, 0.65, 1.97].map(x => (
        <mesh key={x} position={[x, 1.5, 1.23]} material={mat(oscuro)}><boxGeometry args={[0.07, 2.16, 0.05]} /></mesh>
      ))}
      {[0.45, 2.56].map(y => (
        <mesh key={y} position={[0, y, 1.23]} material={mat(oscuro)}><boxGeometry args={[4.0, 0.07, 0.05]} /></mesh>
      ))}
      {/* High windows at the back */}
      <mesh position={[0, 2.45, -1.32]} rotation-y={Math.PI} material={VIDRIO}><planeGeometry args={[3.4, 0.38]} /></mesh>
      {/* The deck, its steps and a plant */}
      <mesh position={[0, 0.3, 1.95]} castShadow receiveShadow material={mat('#b07d4c')}><boxGeometry args={[4.4, 0.12, 1.4]} /></mesh>
      {[0, 1].map(i => (
        <mesh key={i} position={[1.3, 0.2 - i * 0.12, 2.8 + i * 0.3]} receiveShadow material={mat('#a07045')}><boxGeometry args={[1.1, 0.1, 0.32]} /></mesh>
      ))}
      <mesh position={[-1.6, 0.55, 2.2]} castShadow material={mat('#8a5a3c')}><cylinderGeometry args={[0.22, 0.18, 0.38, 10]} /></mesh>
      <mesh position={[-1.6, 0.95, 2.2]} castShadow material={mat('#5f9a4a')}><sphereGeometry args={[0.36, 10, 8]} /></mesh>
    </group>
  );
}
export function Individuo3D() {
  const en = (g: number, r = 7.2): [number, number, number] => [Math.cos(rad(g)) * r, 0, Math.sin(rad(g)) * r];
  // Eleven places around the person since 2026-12-15 (Educación's books joined the ring).
  const A = (i: number) => (i * 360) / 11;
  const bob = useRef<THREE.Group>(null);
  useFrame(({ clock }) => { if (bob.current) bob.current.position.y = 4.1 + Math.sin(clock.elapsedTime * 1.6) * 0.18; });
  const pinos = useMemo(() => anillo(22, 12.2).map(([x, z], i) => [x, z, 0.7 + (i % 3) * 0.2] as [number, number, number]), []);
  const escalones = ['#5b3fa0', '#6c4fb0', '#7d62bd', '#9a7cc4', '#c3a2b0', '#e8c97a', '#fce438'];
  return (
    <group>
      <Isla radio={14} alto={3} />
      <Camino puntos={[...anillo(18, 7.2), anillo(18, 7.2)[0]]} ancho={1.2} />
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.03, 0]} material={mat('#d8c19a')}><circleGeometry args={[2.6, 24]} /></mesh>

      {/* The person, meditating, and the ladder of consciousness rising behind */}
      <Punto id="persona" en={[0, 0, 0]} alto={5.2} etiqueta="La persona: su conciencia">
        <mesh position={[0, 0.15, 0]} castShadow material={mat('#5a46a0')}><cylinderGeometry args={[1.05, 1.1, 0.3, 24]} /></mesh>
        <group scale={1.5}>
          {/* crossed legs */}
          {[-1, 1].map(k => (
            <group key={k}>
              <mesh position={[k * 0.2, 0.3, 0.02]} rotation={[0, k * 0.35, Math.PI / 2]} castShadow material={mat('#ece6da')}><capsuleGeometry args={[0.1, 0.28, 4, 10]} /></mesh>
              <mesh position={[-k * 0.04, 0.27, 0.2]} rotation={[0, -k * 1.15, Math.PI / 2]} castShadow material={mat('#ece6da')}><cylinderGeometry args={[0.06, 0.095, 0.42, 10]} /></mesh>
              <mesh position={[-k * 0.24, 0.25, 0.3]} castShadow material={mat('#c48c70', { roughness: 0.9 })}><sphereGeometry args={[0.055, 10, 8]} /></mesh>
            </group>
          ))}
          {/* torso with shoulders, neck, head with hair */}
          <mesh position={[0, 0.72, 0]} castShadow material={mat('#ece6da')}><capsuleGeometry args={[0.17, 0.4, 4, 14]} /></mesh>
          <mesh position={[0, 0.97, 0]} castShadow material={mat('#ece6da')}><capsuleGeometry args={[0.09, 0.3, 4, 10]} /></mesh>
          <mesh position={[0, 1.04, 0]} material={mat('#c48c70', { roughness: 0.9 })}><cylinderGeometry args={[0.05, 0.06, 0.1, 10]} /></mesh>
          <mesh position={[0, 1.2, 0]} castShadow material={mat('#c48c70', { roughness: 0.9 })}><sphereGeometry args={[0.125, 20, 16]} /></mesh>
          <mesh position={[0, 1.24, -0.015]} material={mat('#3b2a20')}><sphereGeometry args={[0.13, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2.1]} /></mesh>
          {/* arms resting on the knees */}
          {[-1, 1].map(k => <group key={k}>
            <mesh position={[k * 0.22, 0.78, 0.04]} rotation={[0.3, 0, k * 0.25]} material={mat('#ece6da')}><capsuleGeometry args={[0.05, 0.26, 3, 8]} /></mesh>
            <mesh position={[k * 0.28, 0.55, 0.16]} rotation={[1.1, 0, k * 0.4]} material={mat('#c48c70', { roughness: 0.9 })}><capsuleGeometry args={[0.04, 0.22, 3, 8]} /></mesh>
          </group>)}
        </group>
        <mesh rotation-x={-Math.PI / 2} position={[0, 0.05, 0]} material={mat('#fce438', { emissive: '#fce438', emissiveIntensity: 0.5, transparent: true, opacity: 0.45 })}><ringGeometry args={[1.15, 1.35, 32]} /></mesh>
        {escalones.map((c, i) => <Caja key={i} en={[0, 0, -2.1 - i * 0.62]} tam={[2.1, 0.34 * (i + 1), 0.62]} color={c} />)}
      </Punto>

      <Punto id="mochila" en={en(A(0))} alto={3} etiqueta="Panel y batería portátiles">
        <Caja en={[0, 0, 0]} tam={[0.9, 1.2, 0.55]} color="#e76f51" />
        <Caja en={[0, 0.25, 0.3]} tam={[0.6, 0.45, 0.12]} color="#c4553d" />
        <mesh position={[0.9, 0.62, -0.2]} rotation={[0, 0.3, -0.9]} castShadow material={mat(COLORES.panel, { roughness: 0.2, metalness: 0.6 })}><boxGeometry args={[1.4, 0.05, 1.1]} /></mesh>
        <Caja en={[-0.8, 0, 0.3]} tam={[0.5, 0.3, 0.35]} color="#2b2d42" />
        <mesh position={[-0.8, 0.31, 0.3]} material={mat('#2ecc71', { emissive: '#2ecc71', emissiveIntensity: 1.5 })}><boxGeometry args={[0.1, 0.02, 0.1]} /></mesh>
      </Punto>
      <Punto id="bici" en={en(A(1))} alto={3} etiqueta="Velomóvil personal">
        <group rotation-y={-rad(A(1) + 90)} scale={0.8}><Velomovil color="#4ea8de" /></group>
      </Punto>
      <Punto id="portatil" en={en(A(2))} alto={2.6} etiqueta="Conocimiento abierto">
        <mesh position={[0, 0.4, 0]} castShadow material={mat('#8b5e3c')}><cylinderGeometry args={[0.6, 0.7, 0.8, 9]} /></mesh>
        <Caja en={[0, 0.8, 0.05]} tam={[0.9, 0.05, 0.6]} color="#2b2d42" />
        <mesh position={[0, 1.1, -0.24]} rotation-x={-0.25} material={mat('#2b2d42')}><boxGeometry args={[0.9, 0.6, 0.04]} /></mesh>
        <mesh position={[0, 1.1, -0.215]} rotation-x={-0.25} material={mat('#8ecae6', { emissive: '#8ecae6', emissiveIntensity: 0.9 })}><planeGeometry args={[0.8, 0.5]} /></mesh>
      </Punto>
      {/* Educación: a stack of books with one open on top */}
      <Punto id="libros" en={en(A(3))} alto={2.4} etiqueta="Libros: aprender a aprender">
        <group rotation-y={-rad(A(3))}>
          {['#5b3fa0', '#e9c46a', '#2a9d8f', '#e76f51'].map((c, i) => <Caja key={c} en={[0, i * 0.2, 0]} tam={[1.15 - i * 0.06, 0.2, 0.82 - i * 0.04]} color={c} rot={(i % 2 ? 1 : -1) * 0.12} />)}
          <group position={[0, 0.82, 0]}>
            {[-1, 1].map(k => <mesh key={k} position={[k * 0.33, 0.05, 0]} rotation-z={-k * 0.16} castShadow material={mat('#fbf7ee')}><boxGeometry args={[0.64, 0.05, 0.78]} /></mesh>)}
            <mesh position={[0, 0.0, 0]} material={mat('#8b5e3c')}><boxGeometry args={[1.36, 0.04, 0.84]} /></mesh>
          </group>
        </group>
      </Punto>
      <Punto id="hucha" en={en(A(4))} alto={2.4} etiqueta="Las cuentas personales">
        <group position={[0, 0.7, 0]}>
          <mesh scale={[1.3, 1, 1]} castShadow material={mat('#f4a3b4', { flatShading: false })}><sphereGeometry args={[0.55, 14, 10]} /></mesh>
          <mesh position={[0.75, 0, 0]} rotation-z={Math.PI / 2} material={mat('#f28ca2')}><cylinderGeometry args={[0.2, 0.2, 0.15, 10]} /></mesh>
          {[[-0.4, -0.3], [0.4, -0.3], [-0.4, 0.3], [0.4, 0.3]].map(([x, z], i) => <mesh key={i} position={[x, -0.5, z]} material={mat('#f28ca2')}><cylinderGeometry args={[0.1, 0.1, 0.3, 6]} /></mesh>)}
          <mesh position={[0, 0.56, 0]} material={mat('#3b2a20')}><boxGeometry args={[0.35, 0.03, 0.06]} /></mesh>
        </group>
        {[0, 1, 2].map(i => <mesh key={i} position={[-1, 0.06 + i * 0.12, 0.4]} material={mat('#f2c230', { metalness: 0.5, roughness: 0.3 })}><cylinderGeometry args={[0.25, 0.25, 0.1, 14]} /></mesh>)}
      </Punto>
      <Punto id="maceta" en={en(A(5))} alto={2.6} etiqueta="Macetas y germinados">
        {[[-0.7, 0, 1], [0.4, 0.3, 0.8], [0.2, -0.7, 0.65]].map(([x, z, s], i) => (
          <group key={i} position={[x, 0, z]} scale={s}>
            <mesh position={[0, 0.4, 0]} castShadow material={mat('#c96f4a')}><cylinderGeometry args={[0.45, 0.32, 0.8, 10]} /></mesh>
            <mesh position={[0, 1.05, 0]} material={mat(['#5cae4a', '#8ccf4d', '#3f8f3a'][i])}><icosahedronGeometry args={[0.55, 0]} /></mesh>
          </group>
        ))}
      </Punto>
      <Punto id="esterilla" en={en(A(6))} alto={2.4} etiqueta="Armonía, movimiento y buena comida">
        <Caja tam={[2.4, 0.06, 0.95]} color="#2a9d8f" />
        <mesh position={[1.6, 0.35, 0.5]} material={mat('#8ecae6', { transparent: true, opacity: 0.8 })}><cylinderGeometry args={[0.13, 0.13, 0.7, 10]} /></mesh>
        <group position={[1.6, 0, -0.5]}>
          <mesh position={[0, 0.25, 0]} rotation-x={Math.PI} material={mat('#9c6b43')}><sphereGeometry args={[0.45, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>
          {['#e63946', '#f4a261', '#8ccf4d'].map((c, i) => <mesh key={c} position={[-0.15 + i * 0.15, 0.32, (i % 2) * 0.12 - 0.05]} material={mat(c)}><sphereGeometry args={[0.15, 8, 6]} /></mesh>)}
        </group>
      </Punto>
      <Punto id="botiquin" en={en(A(7))} alto={2.4} etiqueta="Primeros auxilios">
        <Caja tam={[1, 0.65, 0.55]} color="#ffffff" />
        <group position={[0, 0.33, 0]}><Cruz y={0} z={0.29} /></group>
        <mesh position={[-1.1, 0, 0]} castShadow material={mat('#e63946')}><sphereGeometry args={[0.45, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>
      </Punto>
      <Punto id="refugio" en={en(A(8), 8.2)} alto={4.6} etiqueta="Vivienda mínima">
        {/* Its glass wall faces the person in the middle. */}
        <group rotation-y={Math.atan2(-Math.cos(rad(A(8))), -Math.sin(rad(A(8))))} scale={0.82}><TinyHouse /></group>
      </Punto>
      <Punto id="urna" en={en(A(9))} alto={2.8} etiqueta="Entender la política">
        <Caja tam={[1.2, 0.5, 1]} color="#8b5e3c" />
        <mesh position={[0, 0.95, 0]} material={mat('#dff3ff', { transparent: true, opacity: 0.45, roughness: 0.1 })}><boxGeometry args={[0.85, 0.9, 0.85]} /></mesh>
        <mesh position={[0, 0.8, 0]} rotation-z={0.3} material={mat('#ffffff')}><boxGeometry args={[0.45, 0.02, 0.6]} /></mesh>
        <Caja en={[0, 1.4, 0]} tam={[0.5, 0.04, 0.08]} color="#2b2d42" />
      </Punto>
      <Punto id="corazon" en={en(A(10))} alto={5.6} etiqueta="La pirámide del amor">
        {Array.from({ length: 8 }, (_, i) => {
          const c = new THREE.Color('#f8c6d0').lerp(new THREE.Color('#d62845'), i / 7).getStyle();
          return <Caja key={i} en={[0, i * 0.34, 0]} tam={[2.6 - i * 0.3, 0.34, 2.6 - i * 0.3]} color={c} />;
        })}
        <group ref={bob}>
          <group scale={0.9}>
            {[-1, 1].map(k => <mesh key={k} position={[k * 0.32, 0.18, 0]} material={mat('#e63946', { emissive: '#e63946', emissiveIntensity: 0.4, flatShading: false })}><sphereGeometry args={[0.45, 14, 10]} /></mesh>)}
            <mesh position={[0, -0.32, 0]} rotation-z={Math.PI} material={mat('#e63946', { emissive: '#e63946', emissiveIntensity: 0.4 })}><coneGeometry args={[0.66, 0.95, 16]} /></mesh>
          </group>
        </group>
      </Punto>

      <Arboleda puntos={pinos} />
      {anillo(9, 10.2, 0, 0, 0.3).map(([x, z], i) => <Arbusto key={i} en={[x, 0, z]} s={0.7} />)}
      <Nube en={[-8, 16, -6]} s={0.8} velocidad={0.3} radio={30} />
    </group>
  );
}

// ============================================================================
// 2 · THE FAMILY
// ============================================================================
export function Hogar3D() {
  const pinos = useMemo(() => {
    const r = rng(5), out: Array<[number, number, number]> = [];
    for (let i = 0; i < 40; i++) { const a = r() * Math.PI * 2; if (Math.abs(Math.sin(a) - 1) < 0.08) continue; const d = 20 + r() * 3; out.push([Math.cos(a) * d, Math.sin(a) * d, 0.8 + r() * 0.5]); }
    return out;
  }, []);
  return (
    <group>
      <Isla radio={24} alto={3.5} />
      <Camino puntos={[[0, 1.5], [0, 8], [1, 14], [0, 23]]} ancho={1.8} />
      <Camino puntos={[[3, 2], [6, 5]]} ancho={1.4} />
      {/* The garden's low wall */}
      {anillo(36, 17.5).map(([x, z], i) => (i % 9 === 0 ? null : <Caja key={i} en={[x, 0, z]} tam={[2.4, 0.6, 0.35]} rot={-Math.atan2(z, x) + Math.PI / 2} color="#cdbfa6" />))}

      <Punto id="casaFamilia" en={[0, 0, -2]} alto={10} etiqueta="La casa">
        <Casa ancho={9} fondo={6.5} alto={5.6} pisos={2} color="#f3efe6" tejado="#b5523b" />
        <mesh position={[0, 1.1, 3.28]} material={mat('#6b4a32')}><boxGeometry args={[1.3, 2.2, 0.06]} /></mesh>
      </Punto>
      <Punto id="estufa" en={[-2.5, 0, -6.5]} alto={9.6} etiqueta="Calefacción sol y leña">
        <Caja en={[0.6, 5.6, 1.4]} tam={[0.8, 2.8, 0.8]} color="#a39c92" />
        <Caja en={[0, 0, -1.4]} tam={[3, 2, 1.2]} color="#7a5a3a" />
        {[0, 1, 2].map(f => [0, 1, 2, 3, 4].map(k => (
          <mesh key={`${f}${k}`} position={[-1.1 + k * 0.55, 0.22 + f * 0.42, -0.6]} rotation-z={Math.PI / 2} material={mat(k % 2 ? '#8b5e3c' : '#a0704a')}><cylinderGeometry args={[0.2, 0.2, 1, 7]} /></mesh>
        )))}
      </Punto>
      <Humo en={[-1.9, 8.6, -5.1]} cantidad={4} />
      <Punto id="pergolaSolar" en={[7, 0, 1.5]} alto={4.6} etiqueta="Pérgola solar">
        {[[-2, -1.6], [2, -1.6], [-2, 1.6], [2, 1.6]].map(([x, z], i) => <Caja key={i} en={[x, 0, z]} tam={[0.2, 2.8, 0.2]} color={COLORES.madera} />)}
        <mesh position={[0, 3, 0]} rotation-x={-0.18} castShadow material={mat(COLORES.panel, { roughness: 0.2, metalness: 0.7 })}><boxGeometry args={[4.6, 0.1, 3.8]} /></mesh>
        <Banco en={[0, 0, 0]} />
      </Punto>
      <Punto id="bateriaCasa" en={[-5.4, 0, 0]} alto={3.6} etiqueta="Batería doméstica">
        <Caja tam={[1, 1.8, 0.6]} color="#f2f2ee" />
        <Caja en={[0, 1.3, 0.31]} tam={[1, 0.18, 0.02]} color="#3aa76d" />
      </Punto>
      <Punto id="deposito" en={[6.5, 0, -10.5]} alto={4.6} etiqueta="Agua de lluvia y extintor">
        <mesh position={[0, 1.4, 0]} castShadow material={mat('#5d7a8c')}><cylinderGeometry args={[1.2, 1.2, 2.8, 14]} /></mesh>
        <mesh position={[0, 2.85, 0]} material={mat('#4b6474')}><coneGeometry args={[1.25, 0.4, 14]} /></mesh>
        <mesh position={[1.6, 0.4, 0.6]} material={mat('#d62828')}><cylinderGeometry args={[0.2, 0.2, 0.8, 10]} /></mesh>
      </Punto>
      <Punto id="antenaFam" en={[-6, 0, -10]} alto={8.6} etiqueta="Conexión y servidor">
        <Caja en={[0.6, 0, 0.6]} tam={[0.9, 1.2, 0.6]} color="#3a3f45" />
        <mesh position={[0.6, 0.9, 0.92]} material={mat('#2ecc71', { emissive: '#2ecc71', emissiveIntensity: 1.2 })}><boxGeometry args={[0.5, 0.06, 0.02]} /></mesh>
        <Caja tam={[0.18, 7, 0.18]} color="#9aa3ad" />
        <mesh position={[0.6, 6, 0]} rotation-z={-Math.PI / 2.4} material={mat('#e8ecef', { side: THREE.DoubleSide })}><sphereGeometry args={[1.4, 16, 8, 0, Math.PI * 2, 0, Math.PI / 3.5]} /></mesh>
        <LuzParpadeo en={[0, 7.2, 0]} />
      </Punto>
      <Punto id="velomovilFam" en={[8.5, 0, -6]} alto={3.4} etiqueta="Velomóvil del hogar">
        <group rotation-y={0.4}><Velomovil color="#e9c46a" /></group>
      </Punto>
      <Punto id="cocheFam" en={[11.5, 0, -1]} alto={4.4} etiqueta="Coche compartido">
        {[[-2.2, -1.4], [2.2, -1.4], [-2.2, 1.4], [2.2, 1.4]].map(([x, z], i) => <Caja key={i} en={[x, 0, z]} tam={[0.18, 2.4, 0.18]} color="#6b7078" />)}
        <mesh position={[0, 2.5, 0]} castShadow material={mat(COLORES.panel, { roughness: 0.2, metalness: 0.7 })}><boxGeometry args={[5, 0.1, 3.4]} /></mesh>
        <group rotation-y={Math.PI / 2}><Coche color="#7fb3d5" largo={3.8} /></group>
        <group position={[2.4, 0, -1.6]}><Caja tam={[0.3, 1.3, 0.3]} color="#3a3f45" /></group>
      </Punto>
      <Punto id="huertoFam" en={[-10, 0, 7]} alto={4.4} etiqueta="Huerto, frutales y gallinas">
        {[0, 1, 2, 3].map(i => (
          <group key={i} position={[-2.2 + i * 1.5, 0, -0.5]}>
            <Caja tam={[1.1, 0.4, 3.2]} color="#7a5a3a" />
            {[-1, 0, 1].map(z => <mesh key={z} position={[0, 0.65, z]} material={mat(i % 2 ? '#5cae4a' : '#8ccf4d')}><icosahedronGeometry args={[0.32, 0]} /></mesh>)}
          </group>
        ))}
        <Arbol en={[3.2, 0, -2.4]} s={0.9} color="#7fae5c" fruta="#e63946" />
        <Arbol en={[3.8, 0, 1.2]} s={0.85} color="#9cc97a" fruta="#f4a261" />
        <group position={[-1, 0, 3]}><Casa ancho={2} fondo={1.6} alto={1.3} color="#c08552" tejado="#8a3b2f" /></group>
        {[[0.6, 3.6], [1.2, 3], [0.2, 2.6]].map(([x, z], i) => <mesh key={i} position={[x, 0.25, z]} material={mat('#f7f3ea')}><sphereGeometry args={[0.24, 8, 6]} /></mesh>)}
      </Punto>
      <Punto id="horno" en={[-4, 0, 8.5]} alto={3.6} etiqueta="Cocina sana">
        <Caja tam={[2.4, 0.9, 2]} color="#c9b79c" />
        <mesh position={[0, 0.9, 0]} castShadow material={mat('#d9c3a5')}><sphereGeometry args={[0.95, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>
        <mesh position={[0, 1.15, 0.85]} material={mat('#3b2a20')}><circleGeometry args={[0.35, 12, 0, Math.PI]} /></mesh>
        <Caja en={[0.4, 1.6, -0.3]} tam={[0.3, 0.8, 0.3]} color="#8a8178" />
      </Punto>
      <Humo en={[-3.6, 2.6, 8.2]} cantidad={3} color="#ece8e2" />
      <Punto id="mesa" en={[5, 0, 7]} alto={3.6} etiqueta="La mesa del hogar">
        <Caja en={[0, 0.8, 0]} tam={[3.6, 0.12, 1.3]} color={COLORES.madera} />
        {[-1.6, 1.6].map(x => [-0.5, 0.5].map(z => <Caja key={`${x}${z}`} en={[x, 0, z]} tam={[0.1, 0.8, 0.1]} color="#6b4a32" />))}
        <Banco en={[0, 0, -1.3]} /><Banco en={[0, 0, 1.3]} />
        {[[-1, -1.3], [0.9, -1.3], [-0.6, 1.3], [1.1, 1.3]].map(([x, z], i) => <group key={i} position={[x, 0.15, z]} scale={i === 3 ? 0.7 : 0.95}><Persona color={['#e07a5f', '#3d405b', '#81b29a', '#f2cc8f'][i]} /></group>)}
        {['#e63946', '#8ccf4d', '#f4a261'].map((c, i) => <mesh key={c} position={[-0.8 + i * 0.8, 0.95, 0]} material={mat(c)}><sphereGeometry args={[0.18, 8, 6]} /></mesh>)}
      </Punto>
      <Punto id="hogueraFam" en={[2, 0, 13]} alto={3} etiqueta="Consejo del hogar">
        <group scale={0.7}><Fuego /></group>
        {Array.from({ length: 5 }, (_, i) => { const a = (i / 5) * Math.PI * 2; return (
          <group key={i} position={[Math.cos(a) * 1.8, 0, Math.sin(a) * 1.8]} rotation-y={-a - Math.PI / 2}>
            <Caja tam={[0.6, 0.45, 0.6]} color="#2a9d8f" /><Caja en={[0, 0.45, -0.28]} tam={[0.6, 0.6, 0.08]} color="#2a9d8f" />
          </group>
        ); })}
      </Punto>
      <Punto id="columpio" en={[-13, 0, -2]} alto={4.4} etiqueta="Juego y aprendizaje">
        {[-1.2, 1.2].map(x => <group key={x}><mesh position={[x, 1.25, -0.6]} rotation-x={0.25} material={mat('#e63946')}><cylinderGeometry args={[0.08, 0.08, 2.6, 6]} /></mesh><mesh position={[x, 1.25, 0.6]} rotation-x={-0.25} material={mat('#e63946')}><cylinderGeometry args={[0.08, 0.08, 2.6, 6]} /></mesh></group>)}
        <mesh position={[0, 2.5, 0]} rotation-z={Math.PI / 2} material={mat('#e63946')}><cylinderGeometry args={[0.08, 0.08, 2.6, 6]} /></mesh>
        <Caja en={[0, 0.7, 0]} tam={[0.7, 0.06, 0.35]} color="#457b9d" />
        {[-0.3, 0.3].map(x => <mesh key={x} position={[x, 1.6, 0]} material={mat('#555')}><cylinderGeometry args={[0.02, 0.02, 1.8, 4]} /></mesh>)}
        <group position={[1.8, 0, 1.2]}>{['#e63946', '#2a9d8f', '#f4a261'].map((c, i) => <Caja key={c} en={[0, i * 0.18, 0]} tam={[0.6, 0.16, 0.45]} color={c} />)}</group>
      </Punto>
      {/* Educación (2026-12-15): a bookshelf and a small table with an open book, facing the camera */}
      <Punto id="estudio" en={[-11, 0, -7.5]} alto={3.8} etiqueta="Rincón de estudio">
        <group rotation-y={Math.PI / 4}>
          <Caja en={[0, 0, -0.32]} tam={[2.4, 2.2, 0.1]} color="#8b5e3c" />
          {[-1.15, 1.15].map(x => <Caja key={x} en={[x, 0, 0]} tam={[0.1, 2.2, 0.62]} color="#7a5232" />)}
          {[0, 0.72, 1.44, 2.14].map(y => <Caja key={y} en={[0, y, 0]} tam={[2.4, 0.08, 0.62]} color="#7a5232" />)}
          {[0.08, 0.8, 1.52].map((y, f) => Array.from({ length: 8 }, (_, i) => (
            <Caja key={`${f}${i}`} en={[-0.95 + i * 0.26, y, 0.02]} tam={[0.2, 0.42 + ((i * 7 + f * 3) % 4) * 0.06, 0.46]}
              color={['#5b3fa0', '#e9c46a', '#2a9d8f', '#e76f51', '#457b9d', '#f4a261', '#8ccf4d', '#c3a2b0'][(i + f * 3) % 8]} />
          )))}
          <Caja en={[0, 0, 1.45]} tam={[1.5, 0.78, 0.85]} color={COLORES.madera} />
          {[-1, 1].map(k => <mesh key={k} position={[k * 0.26, 0.82, 1.45]} rotation-z={-k * 0.14} castShadow material={mat('#fbf7ee')}><boxGeometry args={[0.5, 0.04, 0.62]} /></mesh>)}
        </group>
      </Punto>
      <Punto id="tallerFam" en={[11, 0, 9]} alto={5.4} etiqueta="Taller y presupuesto">
        <Caja tam={[4.4, 2.8, 3.2]} color="#b9c1c9" />
        <Tejado2 ancho={4.4} fondo={3.2} alto={1.2} color="#5f6b78" y={2.8} />
        <mesh position={[0, 1.1, 1.62]} material={mat('#3d4a57')}><boxGeometry args={[2, 2.2, 0.04]} /></mesh>
        <Caja en={[0, 0, 2.6]} tam={[2, 0.9, 0.8]} color={COLORES.madera} />
      </Punto>

      <Arboleda puntos={pinos} />
      {[[13, -12], [-16, 10], [15, 13], [-14, -12]].map(([x, z], i) => <Arbol key={i} en={[x, 0, z]} s={1.1} color="#6fae5a" />)}
      <Nube en={[-10, 22, -8]} s={1} velocidad={0.4} radio={40} />
    </group>
  );
}

// ============================================================================
// 5 · THE CITY
// ============================================================================
const RIO_CIUDAD: Array<[number, number]> = [[-118, -30], [-70, -14], [-30, -2], [10, 6], [50, 22], [85, 34], [118, 40]];
function distSegmento(px: number, pz: number, a: [number, number], b: [number, number]) {
  const vx = b[0] - a[0], vz = b[1] - a[1], t = Math.max(0, Math.min(1, ((px - a[0]) * vx + (pz - a[1]) * vz) / (vx * vx + vz * vz)));
  return Math.hypot(px - a[0] - t * vx, pz - a[1] - t * vz);
}
const cercaDe = (linea: Array<[number, number]>, x: number, z: number, d: number) => linea.some((a, i) => i < linea.length - 1 && distSegmento(x, z, a, linea[i + 1]) < d);

export function Ciudad3D() {
  // The Russian doll (2026-12-15, 13:34): on the city's own map its towns stand round it at their real size as its
  // neighbourhoods (`munecas.tsx`), so the residential blocks and «Barrios verdes» are drawn only when the city is
  // itself a copy inside a country; the downtown, the institutions and the rings stay.
  const mini = useContext(EnMiniatura);
  const R = 110;
  const zonas: Array<[number, number, number]> = [
    [0, 0, 16], [26, -26, 11], [48, 12, 14], [-34, 44, 16], [20, 26, 10], [-28, -18, 19], [-8, 26, 9], [-56, -4, 9], [58, -44, 12],
    [0, -85, 14], [-58, 34, 20], [44, 48, 14], [8, -26, 10], [-72, -58, 22], [-66, 56, 12],
  ];
  const bloques = useMemo(() => {
    const r = rng(42), out: Bloque[] = [];
    // Warmer than the white of a pending model (round 2), with a few roofs of brick and slate.
    const colores = ['#e2d6be', '#dcc7a5', '#e6d6b8', '#d2bfa0', '#c9c2b8', '#d8c09a', '#c4ad8c', '#e0cdb0'];
    for (let x = -96; x <= 96; x += 12) for (let z = -96; z <= 96; z += 12) {
      const d = Math.hypot(x, z);
      if (d > 94) continue;
      if (zonas.some(([zx, zz, zr]) => Math.hypot(x - zx, z - zz) < zr + 5)) continue;
      if (cercaDe(RIO_CIUDAD, x, z, 10)) continue;
      if (Math.abs(d - 36) < 5 || Math.abs(d - 85) < 6 || Math.abs(x) < 4 || Math.abs(z) < 4) continue;
      for (const [ox, oz] of [[-2.6, -2.6], [2.6, -2.6], [-2.6, 2.6], [2.6, 2.6]]) {
        if (r() < 0.12) continue;
        const alto = 3 + r() * 5 + Math.max(0, 60 - d) * 0.32 * (0.5 + r());
        out.push({ x: x + ox, z: z + oz, w: 4.2, d: 4.2, h: alto, color: colores[Math.floor(r() * colores.length)] });
      }
    }
    return out;
  }, []);
  const arboles = useMemo(() => {
    const out: Array<[number, number, number]> = [];
    for (let k = -92; k <= 92; k += 7) if (Math.abs(k) > 18 && !cercaDe(RIO_CIUDAD, k, 3, 7)) { out.push([k, 3.2, 0.7], [k, -3.2, 0.7], [3.2, k, 0.7], [-3.2, k, 0.7]); }
    const r = rng(9);
    for (let i = 0; i < 40; i++) { const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 13; out.push([-28 + Math.cos(a) * d, -18 + Math.sin(a) * d, 0.9 + r() * 0.5]); }
    for (let i = 0; i < 60; i++) { const a = r() * Math.PI * 2, d = 97 + r() * 10; out.push([Math.cos(a) * d, Math.sin(a) * d, 1 + r() * 0.6]); }
    return out.filter(([x, z]) => !(Math.hypot(x + 28, z + 18) < 7) && !zonas.some(([zx, zz, zr]) => zr < 18 && Math.hypot(x - zx, z - zz) < zr));
  }, []);
  const tranvia = useMemo(() => anillo(24, 36), []);
  const via = useMemo(() => anillo(40, 85), []);
  const plaza = useMemo(() => anillo(12, 13), []);
  return (
    <group>
      <Isla radio={R} alto={8} />
      <Rio puntos={RIO_CIUDAD} ancho={8} />
      {[[-30, -2], [50, 22]].map(([x, z], i) => <Caja key={i} en={[x, 0, z]} tam={[5, 0.6, 12]} rot={0.3} color="#c9c2b6" />)}
      <Camino puntos={[[-100, 0], [100, 0]]} ancho={6} color="#bdb6aa" />
      <Camino puntos={[[0, -100], [0, 100]]} ancho={6} color="#bdb6aa" />
      <Bloques items={mini ? bloques : bloques.filter(b => Math.hypot(b.x, b.z) < 46)} />
      <Arboleda puntos={arboles} conos={false} color="#5f9a4f" />

      <mesh rotation-x={-Math.PI / 2} position={[0, 0.05, 0]} material={mat('#e3d8c4')}><circleGeometry args={[15, 40]} /></mesh>
      <Punto id="ayuntamientoCiudad" en={[0, 0, -3]} alto={17} etiqueta="Ayuntamiento">
        <Palacio ancho={16} fondo={9} alto={8} cupula={4} />
      </Punto>
      <Punto id="reparto" en={[0, 0, 0]} alto={3.5} marca={[9, 9]} etiqueta="Reparto en triciclo solar">
        <EnRuta puntos={plaza} velocidad={4}><group scale={1.3}><Triciclo /></group></EnRuta>
      </Punto>
      <Punto id="bancoCiudad" en={[26, 0, -26]} alto={50} etiqueta="Banca ética">
        {[[0, 0, 7, 44], [-6, 6, 6, 32], [6, 5, 5, 38]].map(([x, z, w, h], i) => (
          <group key={i} position={[x, 0, z]}>
            <mesh position={[0, h / 2, 0]} castShadow material={mat(['#7fa7c9', '#9bb8d3', '#6c95b8'][i], { roughness: 0.25, metalness: 0.35 })}><boxGeometry args={[w, h, w]} /></mesh>
            {Array.from({ length: Math.floor(h / 4) }, (_, k) => <mesh key={k} position={[0, 2 + k * 4, 0]} material={mat('#e8eef3')}><boxGeometry args={[w + 0.1, 0.3, w + 0.1]} /></mesh>)}
          </group>
        ))}
      </Punto>
      <Punto id="hospital" en={[48, 0, 12]} alto={20} etiqueta="Hospital">
        <Caja tam={[20, 10, 12]} color="#ffffff" />
        <Ventanas ancho={20} fondo={12} pisos={3} alto={10} />
        <Caja en={[-6, 0, 0]} tam={[8, 15, 8]} color="#f4f7f9" />
        <group position={[-6, 15, 0]}>
          <mesh rotation-x={-Math.PI / 2} position={[0, 0.05, 0]} material={mat('#3a3f45')}><circleGeometry args={[3.2, 20]} /></mesh>
          <Caja en={[-0.8, 0.06, 0]} tam={[0.35, 0.02, 2.2]} color="#ffffff" /><Caja en={[0.8, 0.06, 0]} tam={[0.35, 0.02, 2.2]} color="#ffffff" /><Caja en={[0, 0.06, 0]} tam={[1.6, 0.02, 0.35]} color="#ffffff" />
        </group>
        <group position={[4, 7.5, 0]} scale={3}><Cruz y={0} z={2.02} /></group>
      </Punto>
      <Punto id="universidad" en={[-34, 0, 44]} alto={14} etiqueta="Universidad">
        <mesh rotation-x={-Math.PI / 2} position={[0, 0.05, 0]} material={mat('#7cc06a')}><planeGeometry args={[20, 20]} /></mesh>
        {[[0, -12, 0], [0, 12, Math.PI], [-12, 0, Math.PI / 2], [12, 0, -Math.PI / 2]].map(([x, z, r], i) => (
          <group key={i} position={[x, 0, z]} rotation-y={r}><Caja tam={[22, 7, 5]} color="#c46a4a" /><Ventanas ancho={22} fondo={5} pisos={2} alto={7} /></group>
        ))}
        <group position={[0, 0, -9]}><Columnas n={6} ancho={9} alto={6} color="#f3efe6" /></group>
        <group position={[0, 7, -12]}><Cupula r={3} color="#e9d8a6" /></group>
      </Punto>
      <Punto id="teatro" en={[20, 0, 26]} alto={18} etiqueta="Teatro y festival">
        <Caja tam={[12, 8, 12]} color="#e9d8a6" />
        <Caja en={[0, 8, -2]} tam={[7, 6, 7]} color="#d4c08e" />
        {['#e63946', '#2a9d8f', '#f4a261', '#8338ec'].map((c, i) => <mesh key={c} position={[-4.5 + i * 3, 5, 6.05]} material={mat(c, { side: THREE.DoubleSide })}><planeGeometry args={[1.4, 5]} /></mesh>)}
      </Punto>
      <Punto id="parque" en={[-28, 0, -18]} alto={8} etiqueta="Parque central">
        <mesh rotation-x={-Math.PI / 2} position={[0, 0.04, 0]} material={mat('#7cc06a')}><circleGeometry args={[18, 32]} /></mesh>
        <mesh rotation-x={-Math.PI / 2} position={[0, 0.08, 0]} material={mat('#5aa9e6', { roughness: 0.15, flatShading: false })}><circleGeometry args={[6.5, 24]} /></mesh>
        <Camino puntos={[...anillo(16, 10), anillo(16, 10)[0]]} ancho={1.6} color="#e3d2ad" />
        <Gente n={14} r={14} />
      </Punto>
      <Punto id="mercadoCiudad" en={[-8, 0, 26]} alto={10} etiqueta="Mercado de la comarca">
        <mesh position={[0, 0, 0]} rotation-z={Math.PI / 2} castShadow material={mat('#cfe3ea', { transparent: true, opacity: 0.85, side: THREE.DoubleSide })}><cylinderGeometry args={[4.5, 4.5, 16, 16, 1, true, 0, Math.PI]} /></mesh>
        {[0, 1, 2, 3].map(i => <group key={i} position={[-5.5 + i * 3.7, 0, 0]} scale={0.8}><Puesto color={['#e76f51', '#2a9d8f', '#e9c46a', '#264653'][i]} /></group>)}
      </Punto>
      <Punto id="bomberosCiudad" en={[-56, 0, -4]} alto={10} etiqueta="Bomberos">
        <Casa ancho={11} fondo={7} alto={6} color="#c0392b" tejado="#7f1d1d" />
        <group position={[0, 0, 6]} rotation-y={Math.PI / 2}><Coche color="#d62828" largo={6} furgoneta /></group>
      </Punto>
      <Punto id="datos" en={[58, 0, -44]} alto={10} etiqueta="Centro de datos verde">
        <Caja tam={[16, 5, 10]} color="#b8c0c8" />
        {[-5, -1.5, 2, 5.5].map(x => <mesh key={x} position={[x, 5.5, -2]} material={mat('#6b7078')}><cylinderGeometry args={[1.1, 1.1, 1, 12]} /></mesh>)}
        <group position={[0, 5, 0]}><Placas centro={[0, 2.5]} filas={2} columnas={6} paso={2.2} separacion={2} /></group>
      </Punto>
      {/* The tram ring and the rail ring */}
      <Camino puntos={[...tranvia, tranvia[0]]} ancho={2.2} color="#8f9399" />
      <Punto id="tranvia" en={[0, 0, 0]} alto={5} marca={[25.5, 25.5]} etiqueta="Tranvía">
        <EnRuta puntos={tranvia} velocidad={8}><Tren coches={3} color="#f2f2ee" franja="#2a9d8f" /></EnRuta>
      </Punto>
      <Camino puntos={[...via, via[0]]} ancho={2.4} color="#6b6f75" />
      <Punto id="estacion" en={[0, 0, -85]} alto={10} etiqueta="Estación de tren">
        <Caja en={[0, 0, -6]} tam={[22, 7, 7]} color="#d9cbb3" />
        <Tejado2 ancho={22} fondo={7} alto={2.4} color="#5f6b78" y={7} />
        <group position={[0, 0, -6]}><Ventanas ancho={22} fondo={7} pisos={1} alto={7} /></group>
        <mesh position={[0, 4.5, 0]} castShadow material={mat('#cfe3ea', { transparent: true, opacity: 0.8 })}><boxGeometry args={[26, 0.2, 5]} /></mesh>
      </Punto>
      <EnRuta puntos={via} velocidad={14} desfase={0.2}><Tren coches={5} /></EnRuta>
      {mini && <Punto id="barrios" en={[-58, 0, 34]} alto={12} etiqueta="Barrios verdes">
        {[[-15, -7], [0, -7], [15, -7], [-15, 8], [0, 8], [15, 8]].map(([x, z], i) => (
          <group key={i} position={[x, 0, z]}>
            {[[0, -4.6, 12, 2.8], [0, 4.6, 12, 2.8], [-4.6, 0, 2.8, 6.4], [4.6, 0, 2.8, 6.4]].map(([bx, bz, w, d], k) => (
              <group key={k}><Caja en={[bx, 0, bz]} tam={[w, 7 + (i % 3), d]} color={['#efe0d0', '#e9d5b7', '#f3efe6'][i % 3]} />
                <Caja en={[bx, 7 + (i % 3), bz]} tam={[w, 0.3, d]} color="#7cc06a" /></group>
            ))}
            <Arbol en={[0, 0, 0]} s={1.3} color="#6fae5a" />
          </group>
        ))}
      </Punto>}
      <Punto id="rehabilitacion" en={[44, 0, 48]} alto={34} etiqueta="Rehabilitar edificios">
        {[[-6, 0], [2, -4], [7, 5]].map(([x, z], i) => (
          <group key={i} position={[x, 0, z]}>
            <Caja tam={[6, 9 + i * 2, 6]} color="#d9c7a9" />
            <mesh position={[0, (9 + i * 2) / 2, 0]} material={mat('#f4a261', { wireframe: true })}><boxGeometry args={[6.8, 9 + i * 2, 6.8, 3, 4, 3]} /></mesh>
          </group>
        ))}
        <group position={[-2, 0, 8]}>
          <Torre alto={28} />
          <mesh position={[6, 28.5, 0]} material={mat('#f2c230')}><boxGeometry args={[18, 0.7, 0.7]} /></mesh>
          <Caja en={[-3, 27.5, 0]} tam={[2, 1.6, 1.4]} color="#6b7078" />
        </group>
      </Punto>
      <Punto id="azoteas" en={[8, 0, -26]} alto={16} etiqueta="Huertos en las azoteas">
        {[[-4, -4], [4, -4], [-4, 4], [4, 4]].map(([x, z], i) => (
          <group key={i} position={[x, 0, z]}>
            <Caja tam={[7, 9 + i, 7]} color="#e9d5b7" />
            <Caja en={[0, 9 + i, 0]} tam={[6.4, 0.5, 6.4]} color="#79b94a" />
            {[-1.5, 1.5].map(k => <mesh key={k} position={[k, 9.9 + i, k * 0.6]} material={mat('#5cae4a')}><icosahedronGeometry args={[0.8, 0]} /></mesh>)}
          </group>
        ))}
      </Punto>
      <Punto id="eolica" en={[-72, 0, -58]} alto={30} etiqueta="Eólica y solar">
        {[[-10, -6, 7], [6, -10, 6], [0, 8, 5]].map(([x, z, h], i) => <mesh key={i} position={[x, h / 2, z]} receiveShadow material={mat('#8fbf5f')}><coneGeometry args={[12, h, 9]} /></mesh>)}
        <Turbina en={[-10, 7, -6]} alto={20} />
        <Turbina en={[6, 6, -10]} alto={20} />
        <Turbina en={[0, 5, 8]} alto={20} />
        <Turbina en={[14, 0, 6]} alto={18} />
        <Placas centro={[16, -6]} filas={4} columnas={6} />
      </Punto>
      <Punto id="redCalor" en={[-66, 0, 56]} alto={30} etiqueta="Red de calor urbana">
        <Caja tam={[12, 8, 10]} color="#c7cdd3" />
        <mesh position={[4, 13, -2]} castShadow material={mat('#b05a4a')}><cylinderGeometry args={[1.1, 1.5, 26, 10]} /></mesh>
        {[0, 1].map(i => <mesh key={i} position={[12, 1.2 + i * 1.2, -2 + i * 2]} rotation-z={Math.PI / 2} material={mat('#9aa3ad')}><cylinderGeometry args={[0.4, 0.4, 14, 8]} /></mesh>)}
      </Punto>
      <Humo en={[-62, 26, 54]} cantidad={5} color="#eeeae4" />
      <Nube en={[-40, 70, -30]} s={4} velocidad={1.2} radio={160} />
      <Nube en={[50, 80, 40]} s={3.5} velocidad={1} radio={160} />
    </group>
  );
}

// ============================================================================
// 6 · THE COUNTRY
// ============================================================================
export const PAIS = forma(150, [[2, 0.08, 0.3], [3, 0.1, 1.2], [5, 0.05, 2], [7, 0.035, 0.7], [11, 0.02, 1.9]]);
export function Pais3D() {
  const mini = useContext(EnMiniatura);
  const r = PAIS;
  const montes = useMemo(() => {
    const g = rng(3), out: Array<{ x: number; z: number; h: number; r: number }> = [];
    for (let i = 0; i < 16; i++) { const x = -100 + i * 13 + g() * 6, z = -82 + Math.sin(i * 0.8) * 10 + g() * 8; if (dentro(r, x, z, 16)) out.push({ x, z, h: 16 + g() * 16, r: 10 + g() * 6 }); }
    return out;
  }, [r]);
  const ciudades = useMemo(() => [
    ...ciudadEn(0, 0, 14, 46, 1, 12), ...ciudadEn(-80, 34, 9, 16, 2), ...ciudadEn(72, 42, 9, 18, 3), ...ciudadEn(40, -46, 8, 14, 4),
    ...ciudadEn(-50, -24, 8, 12, 5), ...ciudadEn(98, -18, 7, 12, 6), ...ciudadEn(20, 32, 6, 10, 7), ...ciudadEn(-30, 50, 6, 10, 8),
  ], []);
  const campos = useMemo(() => {
    const g = rng(11), out: Bloque[] = [];
    const c = ['#e9c46a', '#d4b15a', '#9fc46c', '#b5d27a', '#c49a6c', '#e6d38a', '#8fb85a'];
    for (let i = 0; i < 70; i++) {
      const x = -95 + g() * 80, z = 40 + g() * 70;
      if (!dentro(r, x, z, 10)) continue;
      out.push({ x, z, w: 9 + g() * 8, d: 7 + g() * 7, h: 0.12, color: c[i % c.length], rot: g() * 0.6 });
    }
    return out;
  }, [r]);
  const bosque = useMemo(() => {
    const g = rng(17), out: Array<[number, number, number]> = [];
    for (let i = 0; i < 200; i++) { const x = 40 + g() * 75, z = -95 + g() * 60; if (dentro(r, x, z, 8)) out.push([x, z, 1.4 + g() * 1.2]); }
    for (let i = 0; i < 80; i++) { const x = -120 + g() * 60, z = -60 + g() * 40; if (dentro(r, x, z, 8)) out.push([x, z, 1.3 + g() * 1]); }
    return out;
  }, [r]);
  const linea: Array<[number, number]> = [[-45, -50], [-35, -38], [-24, -26], [-12, -14], [0, -2], [10, 14], [20, 30], [28, 46], [34, 62], [40, 80]];
  const tren: Array<[number, number]> = [[-80, 30], [-52, -18], [-6, -10], [40, -48], [96, -20], [74, 40], [22, 30], [-30, 48]];
  // The port and the boats stand on the coast as it is drawn: wider by the ring of cities round the country (the
  // Russian doll, `munecas.tsx`), so they are not left on dry land.
  const extra = useContext(Ampliar), mar = (t: number) => r(t) + extra;
  const t0 = rad(8), puerto: [number, number] = [mar(t0) * Math.cos(t0) - 6, mar(t0) * Math.sin(t0)];
  const costa = useMemo(() => Array.from({ length: 10 }, (_, i) => { const t = rad(-10 + i * 6); return [(mar(t) + 14) * Math.cos(t), (mar(t) + 14) * Math.sin(t)] as [number, number]; }), [r, extra]);
  return (
    <group>
      <Agua radio={250} />
      <Tierra r={r} alto={3} />
      <Rio puntos={[[-45, -62], [-60, -30], [-75, 0], [-100, 40], [-125, 70]]} ancho={4} />
      <Rio puntos={[[50, -70], [70, -40], [100, 0], [140, 20]]} ancho={4} />
      {montes.map((m, i) => <Montana key={i} en={[m.x, 0, m.z]} alto={m.h} radio={m.r} />)}
      <Bloques items={campos} />
      <Arboleda puntos={bosque} s={1.6} />

      {/* The Russian doll: on the country's own map its cities are copies of the city (`munecas.tsx`), standing where
          these clusters stood; the clusters are drawn only when the country is itself a copy inside a continent. */}
      {mini && (
        <Punto id="capital" en={[0, 0, 0]} alto={20} etiqueta="Ciudades vivas">
          <Bloques items={ciudades} />
        </Punto>
      )}
      <Punto id="parlamento" en={[20, 0, -8]} alto={16} etiqueta="Parlamento">
        <group scale={0.8}><Palacio ancho={14} fondo={9} alto={7} cupula={3.5} color="#f3efe6" tejado="#7d8f9a" /></group>
      </Punto>
      <Punto id="hacienda" en={[-18, 0, 10]} alto={12} etiqueta="Economía pública">
        <Caja tam={[10, 6, 8]} color="#d9d4ca" />
        <group position={[0, 0, 4.6]}><Columnas n={5} ancho={7} alto={5} color="#efeae0" /></group>
        <Tejado2 ancho={10} fondo={8} alto={2} color="#8a8f94" y={6} />
      </Punto>
      <Punto id="hospitalPais" en={[8, 0, 20]} alto={12} etiqueta="Sanidad pública">
        <Caja tam={[10, 6, 7]} color="#ffffff" />
        <group position={[0, 3.6, 0]} scale={2}><Cruz y={0} z={1.78} /></group>
      </Punto>
      <Punto id="universidadPais" en={[-10, 0, -20]} alto={11} etiqueta="Educación pública">
        <Caja tam={[12, 5, 5]} color="#c46a4a" /><Caja en={[0, 0, 6]} tam={[5, 4, 7]} color="#c46a4a" />
        <group position={[0, 5, 0]}><Cupula r={1.8} color="#e9d8a6" /></group>
      </Punto>
      <Punto id="aldeasPais" en={[-98, 0, 4]} alto={9} etiqueta="Repoblar el campo">
        {[[0, 0], [12, -10], [-6, 14], [14, 12]].map(([x, z], k) => (
          <group key={k} position={[x, 0, z]}>
            {anillo(5, 2.6).map(([hx, hz], i) => <group key={i} position={[hx, 0, hz]} scale={0.7}><Casa ancho={2.4} fondo={2} alto={1.6} tejado={['#b5523b', '#9c6b43'][i % 2]} /></group>)}
          </group>
        ))}
      </Punto>
      <Punto id="camposPais" en={[-55, 0, 75]} alto={6} etiqueta="Agricultura regenerativa">
        <Arboleda puntos={Array.from({ length: 36 }, (_, i) => [-8 + (i % 9) * 2.6, -4 + Math.floor(i / 9) * 2.6, 0.55] as [number, number, number])} conos={false} color={COLORES.olivo} />
      </Punto>
      <Punto id="bosquesPais" en={[78, 0, -62]} alto={10} etiqueta="Bosques">
        <Arboleda puntos={anillo(10, 5).map(([x, z]) => [x, z, 2] as [number, number, number])} color="#3f7a4a" />
      </Punto>
      <Punto id="presa" en={[-45, 0, -62]} alto={12} etiqueta="Hidroeléctrica">
        <mesh rotation-x={-Math.PI / 2} position={[2, 0.08, -8]} material={mat('#5aa9e6', { roughness: 0.15 })}><circleGeometry args={[10, 20]} /></mesh>
        <mesh position={[0, 3, 2]} rotation-y={0.2} castShadow material={mat('#cfc8bc')}><boxGeometry args={[18, 6, 2.4]} /></mesh>
        <Caja en={[5, 0, 6]} tam={[5, 3, 4]} color="#d9d4ca" />
      </Punto>
      <Punto id="redElectrica" en={[0, 0, 0]} alto={15} marca={[-24, -26]} etiqueta="Red eléctrica nacional">
        {linea.map(([x, z], i) => <Pilon key={i} en={[x, 0, z]} alto={11} />)}
        {linea.slice(0, -1).map(([x, z], i) => [-1.7, 1.7].map(k => <Barra key={`${i}${k}`} a={[x + k, 9.4, z]} b={[linea[i + 1][0] + k, 9.4, linea[i + 1][1]]} r={0.07} color="#3a3f45" />))}
      </Punto>
      <Punto id="plantaSolar" en={[44, 0, 96]} alto={8} etiqueta="Planta solar">
        <Placas centro={[0, 0]} filas={8} columnas={14} paso={2.2} separacion={3} />
      </Punto>
      <Camino puntos={[...tren, tren[0]]} ancho={1.6} color="#5b5f66" />
      <Punto id="trenPais" en={[0, 0, 0]} alto={6} marca={[-30, 48]} etiqueta="Tren de alta velocidad">
        <EnRuta puntos={tren} velocidad={18}><group scale={1.3}><Tren coches={5} /></group></EnRuta>
      </Punto>
      <Punto id="puerto" en={[puerto[0], 0, puerto[1]]} alto={12} etiqueta="Puerto y barcos solares">
        <Caja en={[8, -1, 0]} tam={[14, 1.2, 4]} color="#b8b0a4" />
        <Caja en={[8, -1, 10]} tam={[14, 1.2, 4]} color="#b8b0a4" />
        {[0, 1].map(i => <group key={i} position={[4 + i * 7, 0, 2.6]}><Caja tam={[0.6, 8, 0.6]} color="#e76f51" /><Caja en={[1.6, 8, 0]} tam={[5, 0.6, 0.6]} color="#e76f51" /></group>)}
        <group position={[-4, 0, -6]}>{['#e76f51', '#2a9d8f', '#e9c46a', '#457b9d'].map((c, i) => <Caja key={c} en={[(i % 2) * 2.2, Math.floor(i / 2) * 1, 0]} tam={[2, 1, 4.4]} color={c} />)}</group>
      </Punto>
      <group position={[0, -1.2, 0]}>
        {!mini && <EnRuta puntos={costa.concat([...costa].reverse().map(([x, z]) => [x + 8, z] as [number, number]))} velocidad={6}><group scale={1.4}><Barco contenedores={false} /></group></EnRuta>}
      </group>
      <Punto id="baseMilitar" en={[86, 0, 62]} alto={10} etiqueta="Base militar a desmantelar">
        <mesh rotation-x={-Math.PI / 2} position={[0, 0.06, 8]} material={mat('#6b6f75')}><planeGeometry args={[46, 5]} /></mesh>
        {[-10, 0, 10].map(x => <mesh key={x} position={[x, 0, -4]} rotation-z={Math.PI / 2} castShadow material={mat('#6b7a52')}><cylinderGeometry args={[3.4, 3.4, 8, 12, 1, false, 0, Math.PI]} /></mesh>)}
        <Placas centro={[0, -12]} filas={2} columnas={10} />
        <Caja en={[18, 0, -2]} tam={[2.4, 7, 2.4]} color="#9aa3ad" />
      </Punto>
      <Punto id="redDatos" en={[58, 0, 2]} alto={22} fijo={[7, 18.6, 0]} etiqueta="Fibra y datos abiertos">
        <Caja tam={[10, 4, 6]} color="#b8c0c8" />
        <group position={[7, 0, 0]}><Torre alto={18} /></group>
      </Punto>
      {/* Conciencia (2026-12-15, when Educación took the university): a dome for silence in the country */}
      <Punto id="domoPais" en={[60, 0, 70]} alto={9} etiqueta="Espacios de silencio">
        <Domo radio={5} color="#f4f1ea" />
        {anillo(7, 8.5).map(([x, z], i) => <Arbol key={i} en={[x, 0, z]} s={1.4} color="#6fae5a" />)}
      </Punto>
      <Punto id="fiesta" en={[-34, 0, 24]} alto={9} etiqueta="Cultura y fiestas">
        <Caja en={[0, 0, -4]} tam={[10, 1.2, 6]} color="#3d405b" />
        <Caja en={[0, 1.2, -6.6]} tam={[10, 5, 0.6]} color="#2b2d42" />
        {['#e63946', '#f4a261', '#2a9d8f', '#fce438'].map((c, i) => <mesh key={c} position={[-3.6 + i * 2.4, 6.6, -6]} material={mat(c, { emissive: c, emissiveIntensity: 1.5 })}><sphereGeometry args={[0.45, 8, 6]} /></mesh>)}
        <Gente n={26} r={5} cz={3} />
        {[[-8, 6], [8, 6]].map(([x, z], i) => <mesh key={i} position={[x, 1.5, z]} material={mat(['#e76f51', '#e9c46a'][i])}><coneGeometry args={[2.2, 3, 4]} /></mesh>)}
      </Punto>
      <Nube en={[-60, 60, -40]} s={5} velocidad={1.5} radio={220} />
      <Nube en={[80, 70, 50]} s={4.5} velocidad={1.2} radio={220} />
    </group>
  );
}

// ============================================================================
// 7 · THE CONTINENT
// ============================================================================
export const CONTINENTE = forma(185, [[2, 0.06, 0.5], [3, 0.12, 2.2], [4, 0.08, 0.4], [6, 0.07, 1.1], [9, 0.05, 2.7], [13, 0.03, 0.2]]);
export const CAPITALES: Array<[number, number]> = [[0, 0], [-92, -40], [-70, 72], [72, 62], [104, -40], [10, -108], [-132, 12], [40, 120]];
export function Continente3D() {
  const mini = useContext(EnMiniatura);
  const r = CONTINENTE;
  const capitales = useMemo(() => CAPITALES.filter(([x, z]) => dentro(r, x, z, 18)), [r]);
  const ciudades = useMemo(() => capitales.flatMap(([x, z], i) => ciudadEn(x, z, i === 0 ? 9 : 6, i === 0 ? 22 : 12, 30 + i, i === 0 ? 10 : 7)), [capitales]);
  const montes = useMemo(() => {
    const out: Array<[number, number, number, number]> = [];
    const g = rng(23);
    for (let i = 0; i < 14; i++) { const x = -40 + i * 9 + g() * 4, z = 26 + Math.sin(i) * 8; if (dentro(r, x, z, 14)) out.push([x, z, 20 + g() * 16, 10 + g() * 5]); }
    for (let i = 0; i < 8; i++) { const x = -150 + i * 9, z = -70 + g() * 12; if (dentro(r, x, z, 14)) out.push([x, z, 14 + g() * 10, 8 + g() * 4]); }
    return out;
  }, [r]);
  const bosque = useMemo(() => {
    const g = rng(29), out: Array<[number, number, number]> = [];
    for (let i = 0; i < 260; i++) { const a = g() * Math.PI * 2, d = 40 + g() * 150, x = Math.cos(a) * d, z = Math.sin(a) * d - 40; if (z < -40 && dentro(r, x, z, 10) && !capitales.some(([cx, cz]) => Math.hypot(x - cx, z - cz) < 14)) out.push([x, z, 2 + g() * 1.2]); }
    return out;
  }, [r, capitales]);
  const campos = useMemo(() => {
    const g = rng(31), out: Bloque[] = [];
    for (let i = 0; i < 60; i++) { const x = 100 + g() * 70, z = -10 + g() * 70; if (dentro(r, x, z, 10)) out.push({ x, z, w: 12 + g() * 10, d: 10 + g() * 8, h: 0.12, color: ['#e9c46a', '#d4b15a', '#e6d38a', '#b5d27a'][i % 4], rot: g() * 0.5 }); }
    return out;
  }, [r]);
  const fronteras = useMemo(() => {
    const out: Array<Array<[number, number]>> = [];
    for (let k = 0; k < 7; k++) {
      const t = rad(20 + k * 51), g = rng(50 + k), pts: Array<[number, number]> = [];
      for (let i = 0; i <= 8; i++) { const d = 36 + (i / 8) * (r(t) - 36); pts.push([Math.cos(t + (g() - 0.5) * 0.12) * d, Math.sin(t + (g() - 0.5) * 0.12) * d]); }
      out.push(pts);
    }
    return out;
  }, [r]);
  // The superred: the central capital to every other, and each to its neighbour round the continent.
  const red = useMemo(() => {
    const otras = capitales.slice(1).sort((a, b) => Math.atan2(a[1], a[0]) - Math.atan2(b[1], b[0]));
    return [...otras.map(c => [capitales[0], c] as const), ...otras.map((c, i) => [c, otras[(i + 1) % otras.length]] as const)];
  }, [capitales]);
  const tren = capitales.filter((_, i) => i > 0).sort((a, b) => Math.atan2(a[1], a[0]) - Math.atan2(b[1], b[0])).map(([x, z]) => [x * 0.98, z * 0.98] as [number, number]);
  // What stands at sea or on the coast follows the coast as drawn, wider by the ring of countries (the Russian doll).
  const extra = useContext(Ampliar), orilla = (t: number) => r(t) + extra;
  const norte = rad(-90), mar = orilla(norte);
  const vuelta = useMemo(() => Array.from({ length: 30 }, (_, i) => { const t = (i / 30) * Math.PI * 2; return [(orilla(t) + 34) * Math.cos(t), (orilla(t) + 34) * Math.sin(t)] as [number, number]; }), [r, extra]);
  // The cables' landing and the data centre stay on the old west coast: pushed out with the ring they fell off a
  // phone's screen and Informática lost its label there.
  const oeste = Math.PI, costaO = r(oeste);
  return (
    <group>
      <Agua radio={330} />
      <Tierra r={r} alto={3} />
      {/* The Russian doll: the continent's countries are copies of the country (`munecas.tsx`) standing on its
          capitals, with their own mountains, forests and fields; the continent keeps its core. */}
      {mini && fronteras.map((pts, i) => <Camino key={i} puntos={pts} ancho={0.9} color="#f4efe0" />)}
      <Camino puntos={[...anillo(14, 36), anillo(14, 36)[0]]} ancho={0.9} color="#f4efe0" />
      {mini && montes.map(([x, z, h, rr], i) => <Montana key={i} en={[x, 0, z]} alto={h} radio={rr} />)}
      {mini && <Arboleda puntos={bosque} s={1.7} />}
      {mini && <Bloques items={campos} />}

      <Punto id="capitales" en={[0, 0, 0]} alto={20} etiqueta="Capitales verdes">
        <Bloques items={mini ? ciudades : ciudades.filter(b => Math.hypot(b.x, b.z) < 14)} />
        {capitales.map(([x, z], i) => <mesh key={i} position={[x, 14, z]} material={mat('#fce438', { emissive: '#fce438', emissiveIntensity: 1.2 })}><octahedronGeometry args={[1.4, 0]} /></mesh>)}
      </Punto>
      <Punto id="superred" en={[0, 0, 0]} alto={8} marca={red[0] ? [(red[0][0][0] + red[0][1][0]) / 2, (red[0][0][1] + red[0][1][1]) / 2] : [30, 30]} etiqueta="Superred eléctrica">
        {red.map(([a, b], i) => <Barra key={i} a={[a[0], 4, a[1]]} b={[b[0], 4, b[1]]} r={0.45} color="#38bdf8" brillo />)}
      </Punto>
      <Camino puntos={[...tren, tren[0]]} ancho={1.8} color="#5b5f66" />
      <Punto id="trenCont" en={[0, 0, 0]} alto={7} marca={[tren[2]?.[0] ?? -90, tren[2]?.[1] ?? 0]} etiqueta="Tren continental">
        <EnRuta puntos={tren} velocidad={22}><group scale={1.6}><Tren coches={6} color="#ffffff" franja="#5b3fa0" /></group></EnRuta>
      </Punto>
      <Punto id="parlamentoCont" en={[18, 0, 14]} alto={14} etiqueta="Parlamento continental">
        <mesh position={[0, 2.5, 0]} castShadow material={mat('#e9e4da')}><cylinderGeometry args={[8, 9, 5, 24, 1, false, Math.PI / 2, Math.PI]} /></mesh>
        <group position={[0, 5, 0]}><Cupula r={3.4} color="#bfe0ef" /></group>
        <group position={[0, 0, 4]}><Banderas n={8} r={9} /></group>
      </Punto>
      <Punto id="eolicaMar" en={[0, -1.2, -(mar + 34)]} alto={26} etiqueta="Eólica marina">
        {Array.from({ length: 12 }, (_, i) => <Turbina key={i} en={[-50 + (i % 6) * 20, 0, Math.floor(i / 6) * 18 - 9]} alto={22} s={1.2} />)}
      </Punto>
      <group position={[0, -1.2, 0]}>
        <Punto id="barcosCont" en={[0, 0, 0]} alto={8} marca={[vuelta[8][0], vuelta[8][1]]} etiqueta="Barcos de carga a vela">
          {[0, 0.33, 0.66].map(d => <EnRuta key={d} puntos={vuelta} velocidad={10} desfase={d}><group scale={1.8}><BarcoVela /></group></EnRuta>)}
        </Punto>
      </group>
      <Punto id="graneros" en={[132, 0, 26]} alto={8} etiqueta="Graneros regenerativos">
        <Bloques items={[{ x: 0, z: 0, w: 6, d: 4, h: 4, color: '#c0392b' }, { x: 5, z: -1, w: 3, d: 3, h: 9, color: '#e8e2d6' }]} />
      </Punto>
      <Punto id="investigacion" en={[-44, 0, -76]} alto={14} etiqueta="Investigación médica">
        <Caja tam={[14, 5, 8]} color="#f4f7f9" />
        <group position={[-8, 0, 0]}><Domo radio={4} color="#ffffff" /></group>
        <group position={[2, 5, 0]} scale={1.8}><Cruz y={0} z={2.25} /></group>
      </Punto>
      <Punto id="paz" en={[44, 0, -38]} alto={16} etiqueta="Paz y desarme">
        <Caja tam={[4, 4, 4]} color="#e9e4da" />
        <group position={[0, 8, 0]} scale={2.2}>
          <mesh scale={[1.6, 0.8, 0.8]} material={mat('#ffffff')}><sphereGeometry args={[0.8, 10, 8]} /></mesh>
          <mesh position={[1.3, 0.35, 0]} material={mat('#ffffff')}><sphereGeometry args={[0.45, 8, 6]} /></mesh>
          <mesh position={[1.75, 0.3, 0]} rotation-z={-Math.PI / 2} material={mat('#f2c230')}><coneGeometry args={[0.14, 0.4, 6]} /></mesh>
          {[-1, 1].map(k => <mesh key={k} position={[-0.1, 0.5, k * 0.9]} rotation={[k * 0.6, 0, 0.2]} material={mat('#f4f1ea', { side: THREE.DoubleSide })}><planeGeometry args={[1.6, 1.1]} /></mesh>)}
          <mesh position={[-1.4, 0, 0]} rotation-z={Math.PI / 2} material={mat('#ffffff')}><coneGeometry args={[0.5, 0.9, 4]} /></mesh>
        </group>
        {anillo(8, 7).map(([x, z], i) => <Arbol key={i} en={[x, 0, z]} s={0.9} color={COLORES.olivo} />)}
      </Punto>
      <Punto id="mercadoComun" en={[-32, 0, 44]} alto={10} etiqueta="Mercado común">
        <Caja tam={[14, 5, 8]} color="#d9cbb3" />
        <Tejado2 ancho={14} fondo={8} alto={2.4} color="#a4492f" y={5} />
        <group position={[0, 0, 10]}>{['#e76f51', '#2a9d8f', '#e9c46a', '#457b9d', '#e63946', '#8ab17d'].map((c, i) => <Caja key={c} en={[-5 + (i % 3) * 5, Math.floor(i / 3) * 1.6, 0]} tam={[4.6, 1.5, 2.4]} color={c} />)}</group>
      </Punto>
      <Punto id="cables" en={[-(costaO - 8), 0, 6]} alto={10} etiqueta="Cables y nube pública">
        <Caja tam={[8, 4, 6]} color="#b8c0c8" />
        {[-2, 2].map(k => <Barra key={k} a={[-2, -0.6, k]} b={[-70, -0.9, k * 6]} r={0.5} color="#a78bfa" brillo />)}
      </Punto>
      <Punto id="intercambio" en={[66, 0, -84]} alto={11} etiqueta="Intercambio de estudiantes">
        {[[0, -6, 0], [0, 6, Math.PI], [-6, 0, Math.PI / 2]].map(([x, z, rr], i) => <group key={i} position={[x, 0, z]} rotation-y={rr}><Caja tam={[12, 5, 3]} color="#c46a4a" /></group>)}
        <group position={[3, 0, 0]}><Banderas n={6} r={3} /></group>
        <Gente n={10} r={3} />
      </Punto>
      <Punto id="domoCont" en={[-20, 0, 92]} alto={11} etiqueta="Diálogo entre tradiciones">
        <Domo radio={6.5} color="#f4f1ea" />
        {anillo(8, 11).map(([x, z], i) => <Arbol key={i} en={[x, 0, z]} s={1.8} color="#6fae5a" />)}
      </Punto>
      <Punto id="encuentro" en={[-104, 0, 58]} alto={10} etiqueta="Festivales entre culturas">
        {[0, 1, 2].map(i => <mesh key={i} position={[0, 0.6 + i * 1.1, 0]} material={mat('#d9cbb3')}><cylinderGeometry args={[14 - i * 2.6, 14 - i * 2.6, 1.2, 24, 1, false, -Math.PI / 2, Math.PI]} /></mesh>)}
        <Caja en={[4, 0, 0]} tam={[4, 1, 8]} color="#3d405b" />
        <Gente n={30} r={7} cx={-4} />
      </Punto>
      <Nube en={[-80, 80, -60]} s={6} velocidad={1.6} radio={300} />
      <Nube en={[100, 90, 60]} s={5} velocidad={1.3} radio={300} />
    </group>
  );
}

// ============================================================================
// 8 · THE PLANET
// ============================================================================
const RP = 30;
const DIRS = Array.from({ length: 9 }, (_, i) => {
  const g = rng(100 + i);
  const v = new THREE.Vector3(g() - 0.5, g() - 0.5, g() - 0.5).normalize();
  return { v, f: 1.4 + i * 0.55, p: g() * 6.28, a: 1 / (1 + i * 0.45) };
});
/** Land where this is above zero: a fixed sum of waves over the sphere. */
function relieve(d: THREE.Vector3) {
  let s = 0, n = 0;
  for (const { v, f, p, a } of DIRS) { s += a * Math.sin(d.dot(v) * f * 3 + p); n += a; }
  return s / n + 0.04;
}
const sobreTierra = (lat: number, lon: number) => new THREE.Vector3(Math.cos(rad(lat)) * Math.cos(rad(lon)), Math.sin(rad(lat)), Math.cos(rad(lat)) * Math.sin(rad(lon)));
/** The nearest spot of land (or sea) to a latitude and longitude, its point on the surface and its «up». */
function lugar(lat: number, lon: number, tierra = true) {
  let mejor = sobreTierra(lat, lon);
  outer: for (let paso = 0; paso < 40; paso++) {
    for (let k = 0; k < 12; k++) {
      const d = sobreTierra(lat + Math.sin((k / 12) * 6.28) * paso * 2.5, lon + Math.cos((k / 12) * 6.28) * paso * 2.5);
      if ((relieve(d) > 0.05) === tierra) { mejor = d; break outer; }
    }
  }
  const h = relieve(mejor);
  const radio = RP * (1 + (h > 0 ? 0.012 + h * 0.06 : -0.004));
  const pos = mejor.clone().multiplyScalar(radio);
  const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), mejor);
  return { pos: pos.toArray() as [number, number, number], quat, normal: mejor.toArray() as [number, number, number], arriba: (k: number) => pos.clone().add(mejor.clone().multiplyScalar(k)).sub(pos).toArray() as [number, number, number] };
}
function EnGlobo({ sitio, s = 1, children }: { sitio: ReturnType<typeof lugar>; s?: number; children: ReactNode }) {
  return <group quaternion={sitio.quat} scale={s}>{children}</group>;
}

export function Planeta3D() {
  const globo = useMemo(() => {
    let g: THREE.BufferGeometry = new THREE.IcosahedronGeometry(1, 32);
    if (g.index) g = g.toNonIndexed();
    const pos = g.attributes.position as THREE.BufferAttribute;
    const v = new THREE.Vector3();
    const alturas: number[] = [];
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).normalize();
      const h = relieve(v); alturas.push(h);
      v.multiplyScalar(RP * (1 + (h > 0 ? 0.012 + h * 0.06 : -0.004)));
      pos.setXYZ(i, v.x, v.y, v.z);
    }
    g.computeVertexNormals();
    return g;
  }, []);
  // Round 3: colours per vertex still drew coasts in steps the size of a triangle. Now the land, sea, coast, desert and
  // snow are decided per pixel in the shader, from the same waves as the relief, so the coast is a smooth line.
  const materialGlobo = useMemo(() => {
    const m = new THREE.MeshStandardMaterial({ roughness: 0.82 });
    m.onBeforeCompile = sh => {
      sh.uniforms.uDirs = { value: DIRS.map(d => d.v) };
      sh.uniforms.uF = { value: DIRS.map(d => d.f) };
      sh.uniforms.uP = { value: DIRS.map(d => d.p) };
      sh.uniforms.uA = { value: DIRS.map(d => d.a) };
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vDirG;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvDirG = normalize(position);');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', `#include <common>
varying vec3 vDirG; uniform vec3 uDirs[${DIRS.length}]; uniform float uF[${DIRS.length}]; uniform float uP[${DIRS.length}]; uniform float uA[${DIRS.length}];
float relieveG(vec3 d) { float s = 0.0, n = 0.0; for (int i = 0; i < ${DIRS.length}; i++) { s += uA[i] * sin(dot(d, uDirs[i]) * uF[i] * 3.0 + uP[i]); n += uA[i]; } return s / n + 0.04; }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
{
  vec3 d = normalize(vDirG); float h = relieveG(d); float lat = abs(asin(clamp(d.y, -1.0, 1.0))) * 57.2958;
  vec3 mar = mix(vec3(0.165, 0.353, 0.557), vec3(0.204, 0.408, 0.624), smoothstep(-0.25, -0.02, h));
  vec3 costa = vec3(0.886, 0.808, 0.627);
  vec3 verde = mix(vec3(0.588, 0.706, 0.431), vec3(0.416, 0.561, 0.322), smoothstep(0.10, 0.25, h));
  verde = mix(verde, vec3(0.333, 0.498, 0.298), smoothstep(46.0, 54.0, lat));
  float desierto = smoothstep(12.0, 18.0, lat) * (1.0 - smoothstep(28.0, 34.0, lat)) * (1.0 - smoothstep(0.15, 0.22, h));
  vec3 tierra = mix(verde, vec3(0.839, 0.745, 0.549), desierto);
  tierra = mix(tierra, vec3(0.62, 0.57, 0.50), smoothstep(0.30, 0.36, h));
  tierra = mix(tierra, vec3(0.957, 0.965, 0.973), smoothstep(0.38, 0.44, h) * step(40.0, lat));
  vec3 col = mix(mar, costa, smoothstep(-0.004, 0.004, h));
  col = mix(col, tierra, smoothstep(0.025, 0.05, h));
  col = mix(col, vec3(0.957, 0.965, 0.973), smoothstep(68.0, 71.0, lat));
  diffuseColor.rgb = pow(col, vec3(2.2));
}`);
    };
    return m;
  }, []);
  const sitios = useMemo(() => ({
    // All on the hemisphere the camera first sees (longitude 20°–160°); the rest of the world is a drag away.
    solar: lugar(22, 40), barco: lugar(5, 70, false), comercio: lugar(30, 150, false), ballena: lugar(-40, 118, false),
    salud: lugar(8, 95), desarme: lugar(45, 60), naciones: lugar(35, 125), biblioteca: lugar(-28, 100),
    ciudades: [lugar(48, 85), lugar(25, 140), lugar(-20, 60), lugar(-30, 150), lugar(55, 30)],
    selvas: [lugar(-5, 75), lugar(0, 120), lugar(-10, 40)],
  }), []);
  const orbita1 = useRef<THREE.Group>(null), orbita2 = useRef<THREE.Group>(null), astro = useRef<THREE.Group>(null);
  useFrame((_, d) => {
    if (orbita1.current) orbita1.current.rotation.y += d * 0.12;
    if (orbita2.current) orbita2.current.rotation.y -= d * 0.09;
  });
  useFrame(({ clock }) => { if (astro.current) astro.current.position.y = 22 + Math.sin(clock.elapsedTime * 0.8) * 0.6; });
  const anilloR = 38, inclinacion = 0.38;
  const enAnillo = (a: number) => new THREE.Vector3(Math.cos(a) * anilloR, 0, Math.sin(a) * anilloR).applyAxisAngle(new THREE.Vector3(1, 0, 0), inclinacion);
  const m0 = enAnillo(Math.PI / 2.4);
  const s = sitios;
  const marca = (st: ReturnType<typeof lugar>, k = 1.6) => st.arriba(k);
  return (
    <group>
      <Stars radius={240} depth={80} count={2600} factor={5} saturation={0} fade speed={0} />
      <mesh geometry={globo} material={materialGlobo} castShadow receiveShadow />
      <mesh><sphereGeometry args={[RP * 1.09, 48, 32]} /><meshBasicMaterial color="#8fd3ff" transparent opacity={0.12} side={THREE.BackSide} /></mesh>

      <Punto id="solarPlaneta" en={s.solar.pos} marcaEn={marca(s.solar)} normal={s.solar.normal} etiqueta="Energía 100 % renovable">
        <EnGlobo sitio={s.solar} s={0.35}>{[-1.2, 0, 1.2].map(z => [-1.4, 0, 1.4].map(x => <mesh key={`${x}${z}`} position={[x, 0.5, z]} rotation-x={-0.5} material={mat(COLORES.panel, { metalness: 0.6, roughness: 0.2 })}><boxGeometry args={[1.2, 0.08, 0.9]} /></mesh>))}</EnGlobo>
      </Punto>
      <Punto id="barcoVela" en={s.barco.pos} marcaEn={marca(s.barco)} normal={s.barco.normal} etiqueta="Transporte limpio">
        <EnGlobo sitio={s.barco} s={0.32}><BarcoVela /></EnGlobo>
      </Punto>
      <Punto id="comercio" en={s.comercio.pos} marcaEn={marca(s.comercio)} normal={s.comercio.normal} etiqueta="Comercio justo">
        <EnGlobo sitio={s.comercio} s={0.3}><Barco /></EnGlobo>
      </Punto>
      <Punto id="oceanos" en={s.ballena.pos} marcaEn={marca(s.ballena)} normal={s.ballena.normal} etiqueta="Océanos vivos">
        <EnGlobo sitio={s.ballena} s={0.5}>
          <mesh scale={[2.2, 0.7, 0.9]} position={[0, 0.1, 0]} material={mat('#3d5a80', { flatShading: false })}><sphereGeometry args={[1, 12, 8]} /></mesh>
          <mesh position={[-2.4, 0.5, 0]} rotation-x={Math.PI / 2} material={mat('#3d5a80')}><coneGeometry args={[0.7, 0.3, 3]} /></mesh>
          <mesh position={[0.8, 1.2, 0]} material={mat('#e0f2ff', { transparent: true, opacity: 0.85 })}><coneGeometry args={[0.25, 1, 6]} /></mesh>
        </EnGlobo>
      </Punto>
      <Punto id="saludGlobal" en={s.salud.pos} marcaEn={marca(s.salud)} normal={s.salud.normal} etiqueta="Salud global">
        <EnGlobo sitio={s.salud} s={0.35}><Caja tam={[2.4, 1.6, 1.8]} color="#ffffff" /><group position={[0, 1, 0]}><Cruz y={0} z={0.92} /></group></EnGlobo>
      </Punto>
      <Punto id="desarme" en={s.desarme.pos} marcaEn={marca(s.desarme)} normal={s.desarme.normal} etiqueta="Desarme nuclear">
        <EnGlobo sitio={s.desarme} s={0.4}>
          <mesh position={[-0.9, 0.35, 0]} rotation-z={Math.PI / 2} material={mat('#9aa3ad')}><cylinderGeometry args={[0.35, 0.35, 2, 10]} /></mesh>
          <mesh position={[1.2, 0.35, 0.3]} rotation={[0, 0.5, -Math.PI / 2]} material={mat('#9aa3ad')}><coneGeometry args={[0.35, 1, 10]} /></mesh>
          {[[0.2, -0.6], [-0.4, 0.7], [0.8, 0.9]].map(([x, z], i) => <mesh key={i} position={[x, 0.3, z]} material={mat(['#e63946', '#fce438', '#f4a3b4'][i])}><sphereGeometry args={[0.2, 6, 5]} /></mesh>)}
        </EnGlobo>
      </Punto>
      <Punto id="bibliotecaPlaneta" en={s.biblioteca.pos} marcaEn={marca(s.biblioteca)} normal={s.biblioteca.normal} etiqueta="El conocimiento de la humanidad">
        <EnGlobo sitio={s.biblioteca} s={0.34}>
          <Caja tam={[4.4, 0.35, 3]} color="#e9e2d2" />
          <group position={[0, 0.35, 0.9]}><Columnas n={5} ancho={3.4} alto={2.4} color="#fbf7ee" /></group>
          <Caja en={[0, 0.35, -0.4]} tam={[3.8, 2.4, 1.6]} color="#efe6d6" />
          <group position={[0, 3.35, 0.2]}><Tejado2 ancho={4.6} fondo={2.6} alto={1.1} color="#c9a74a" y={0} /></group>
        </EnGlobo>
      </Punto>
      <Punto id="naciones" en={s.naciones.pos} marcaEn={marca(s.naciones)} normal={s.naciones.normal} etiqueta="Gobernanza global">
        <EnGlobo sitio={s.naciones} s={0.32}><Caja tam={[1.4, 5, 2.6]} color="#cfe3ea" /><Banderas n={8} r={3} /></EnGlobo>
      </Punto>
      <Punto id="ciudadesPlaneta" en={[0, 0, 0]} marcaEn={s.ciudades[0].pos.map((n, i) => n + s.ciudades[0].normal[i] * 1.6) as [number, number, number]}
        normal={s.ciudades[0].normal} etiqueta="Ciudades sostenibles">
        {s.ciudades.map((st, i) => (
          <group key={i} position={st.pos}><EnGlobo sitio={st} s={0.35}>
            <Bloques items={ciudadEn(0, 0, 2.2, 9, 70 + i, 4)} />
          </EnGlobo></group>
        ))}
      </Punto>
      <Punto id="selvas" en={[0, 0, 0]} marcaEn={s.selvas[1].pos.map((n, i) => n + s.selvas[1].normal[i] * 1.6) as [number, number, number]} normal={s.selvas[1].normal} etiqueta="Reforestar">
        {s.selvas.map((st, i) => (
          <group key={i} position={st.pos}><EnGlobo sitio={st} s={0.3}>
            <Arboleda puntos={anillo(9, 2.2).concat(anillo(5, 0.9)).map(([x, z]) => [x, z, 1.1] as [number, number, number])} conos={false} color="#2f7d3a" />
          </EnGlobo></group>
        ))}
      </Punto>
      <Punto id="satelites" en={[0, 0, 0]} marcaEn={[0, 0, 44]} normal={[0, 0, 1]} etiqueta="Satélites y conocimiento abierto">
        {[orbita1, orbita2].map((ref, k) => (
          <group key={k} rotation-x={k ? 1.1 : 0.35} rotation-z={k ? 0.3 : -0.2}>
            <mesh rotation-x={Math.PI / 2}><torusGeometry args={[44 - k * 3, 0.06, 4, 96]} /><meshBasicMaterial color="#a5b4fc" transparent opacity={0.35} /></mesh>
            <group ref={ref}>
              {[0, 2.1, 4.2].map(a => (
                <group key={a} position={[Math.cos(a) * (44 - k * 3), 0, Math.sin(a) * (44 - k * 3)]}>
                  <Caja tam={[0.9, 0.9, 0.9]} color="#e8ecef" />
                  <mesh position={[0, 0.45, 0]} material={mat(COLORES.panel, { metalness: 0.6, roughness: 0.2 })}><boxGeometry args={[3.6, 0.06, 0.8]} /></mesh>
                </group>
              ))}
            </group>
          </group>
        ))}
      </Punto>
      <Punto id="humanidad" en={[0, 0, 0]} marcaEn={[m0.x, m0.y + 2.4, m0.z]} etiqueta="Una sola humanidad">
        <group rotation-x={inclinacion}>
          <mesh rotation-x={Math.PI / 2}><torusGeometry args={[anilloR, 0.09, 6, 200]} /><meshBasicMaterial color="#ecd282" transparent opacity={0.6} toneMapped={false} /></mesh>
        </group>
      </Punto>
      <group ref={astro} position={[26, 22, 30]}>
        <Punto id="concienciaPlaneta" en={[0, 0, 0]} alto={4.2} etiqueta="Conciencia planetaria">
          <group rotation-y={-2.2} rotation-z={0.25}>
            <mesh position={[0, 0, 0]} material={mat('#f4f4f4', { flatShading: false })}><capsuleGeometry args={[0.9, 1.4, 6, 12]} /></mesh>
            <mesh position={[0, 1.7, 0]} material={mat('#f4f4f4', { flatShading: false })}><sphereGeometry args={[0.85, 16, 12]} /></mesh>
            <mesh position={[0, 1.7, 0.45]} material={mat('#f2c230', { metalness: 0.8, roughness: 0.15, flatShading: false })}><sphereGeometry args={[0.6, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2.2]} /></mesh>
            <Caja en={[0, -0.4, -1]} tam={[1.2, 1.4, 0.6]} color="#cfd6dc" />
            {[-1, 1].map(k => <mesh key={k} position={[k * 1.1, 0.3, 0.2]} rotation-z={k * 0.9} material={mat('#f4f4f4')}><capsuleGeometry args={[0.3, 1, 4, 8]} /></mesh>)}
          </group>
        </Punto>
      </group>
    </group>
  );
}
