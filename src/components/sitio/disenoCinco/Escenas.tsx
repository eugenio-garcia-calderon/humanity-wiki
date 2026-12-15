import { useContext, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  Punto, Isla, Parche, Camino, Caja, Tejado4, Tejado2, Ventanas, Casa, Panel, Humo, LuzParpadeo, Pino, Arbol, Arbusto,
  Coche, Velomovil, EnRuta, Persona, Nube, mat, COLORES, EnMiniatura,
} from './piezas';

// ============================================================================
// DISEÑO 5 — THE TWO MAPS: A COMMUNITY AND A TOWN (2026-12-12)
// ============================================================================
// The community is drawn from the photo Eugenio shared (a white house with a grey four-sided roof, a shed with a green
// roof, a yellow machine, a white polytunnel, olive rows, pines, ploughed fields) and laid out as the association's
// «Modelo urbanístico orgánico» does: the productive things up (north: energy, the edible forest, the greenhouse),
// life and care down (south: the nests, the school, the clinic), the social centre and the water in the middle,
// neighbours at the sides. The town: ten communities round a square, with the town hall, the market, the health
// centre and the solar roofs of an energy community. 1 unit ≈ 1 m.

const rng = (semilla: number) => { let s = semilla; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; };

// ── Small extra pieces ──
export function Banco({ en, rot = 0 }: { en: [number, number, number]; rot?: number }) {
  return (
    <group position={en} rotation-y={rot}>
      <Caja en={[0, 0.4, 0]} tam={[1.8, 0.12, 0.5]} color={COLORES.madera} />
      {[-0.7, 0.7].map(x => <Caja key={x} en={[x, 0, 0]} tam={[0.1, 0.4, 0.45]} color="#5c4330" />)}
    </group>
  );
}
export function Valla({ desde, hasta }: { desde: [number, number]; hasta: [number, number] }) {
  const dx = hasta[0] - desde[0], dz = hasta[1] - desde[1], largo = Math.hypot(dx, dz), n = Math.max(2, Math.round(largo / 2));
  const ang = -Math.atan2(dz, dx);
  return (
    <group>
      {Array.from({ length: n + 1 }, (_, i) => <Caja key={i} en={[desde[0] + (dx * i) / n, 0, desde[1] + (dz * i) / n]} tam={[0.15, 1.1, 0.15]} color="#8a6a48" />)}
      {[0.45, 0.85].map(y => (
        <mesh key={y} position={[(desde[0] + hasta[0]) / 2, y, (desde[1] + hasta[1]) / 2]} rotation-y={ang} material={mat('#a07a52')}><boxGeometry args={[largo, 0.08, 0.06]} /></mesh>
      ))}
    </group>
  );
}
export function Tunel({ largo = 12, radio = 2.4 }: { largo?: number; radio?: number }) {
  return (
    <group>
      <mesh rotation-z={Math.PI / 2} position={[0, 0, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[radio, radio, largo, 20, 1, true, 0, Math.PI]} />
        <meshStandardMaterial color="#e9f2f2" transparent opacity={0.78} side={THREE.DoubleSide} roughness={0.3} />
      </mesh>
      {Array.from({ length: 7 }, (_, i) => (
        <mesh key={i} position={[-largo / 2 + (i * largo) / 6, 0, 0]} rotation-y={Math.PI / 2} material={mat('#b8c2c4')}>
          <torusGeometry args={[radio, 0.06, 6, 20, Math.PI]} />
        </mesh>
      ))}
      {[[-largo / 2, 0], [largo / 2, 0]].map(([x], i) => (
        <mesh key={i} position={[x, 0, 0]} rotation-y={Math.PI / 2} material={mat('#dfe9ea', { side: THREE.DoubleSide })}><circleGeometry args={[radio, 20, 0, Math.PI]} /></mesh>
      ))}
    </group>
  );
}
export function Domo({ radio = 3.2, color = '#f4f1ea' }: { radio?: number; color?: string }) {
  return (
    <group>
      <mesh position={[0, 0, 0]} castShadow material={mat(color)}>
        <sphereGeometry args={[radio, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2]} />
      </mesh>
      <mesh position={[0, 0.01, 0]} material={mat('#7a6a8a', { wireframe: true })}>
        <icosahedronGeometry args={[radio * 1.002, 1]} />
      </mesh>
    </group>
  );
}
export function Contenedor({ color = '#f2f2ee', franja = '#3aa76d' }: { color?: string; franja?: string }) {
  return (
    <group>
      <Caja tam={[4.2, 2.4, 2.2]} color={color} />
      <Caja en={[0, 1.6, 1.12]} tam={[4.2, 0.35, 0.02]} color={franja} />
      <mesh position={[0, 1.0, 1.13]} material={mat('#f2c230', { emissive: '#f2c230', emissiveIntensity: 0.4 })}><boxGeometry args={[0.35, 0.7, 0.02]} /></mesh>
    </group>
  );
}
export function Torre({ alto = 14 }: { alto?: number }) {
  return (
    <group>
      {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z], i) => (
        <mesh key={i} position={[x * 0.5, alto / 2, z * 0.5]} rotation={[z * -0.03, 0, x * 0.03]} material={mat('#9aa3ad')}><boxGeometry args={[0.16, alto, 0.16]} /></mesh>
      ))}
      {Array.from({ length: Math.floor(alto / 2) }, (_, i) => (
        <mesh key={i} position={[0, 1 + i * 2, 0]} material={mat('#c6ccd2')}><boxGeometry args={[1.1, 0.1, 1.1]} /></mesh>
      ))}
      <mesh position={[0.6, alto - 1.5, 0]} material={mat('#e8ecef')}><boxGeometry args={[0.2, 1.4, 0.5]} /></mesh>
      <LuzParpadeo en={[0, alto + 0.3, 0]} />
    </group>
  );
}
export function Vigia() {
  return (
    <group>
      {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z], i) => <Caja key={i} en={[x * 0.9, 0, z * 0.9]} tam={[0.22, 6, 0.22]} color={COLORES.madera} />)}
      <Caja en={[0, 6, 0]} tam={[2.6, 0.2, 2.6]} color="#8a6a48" />
      <Caja en={[0, 6.2, 1.25]} tam={[2.6, 0.8, 0.1]} color="#a07a52" />
      <Tejado4 ancho={3} fondo={3} alto={1.2} color="#7a4a2e" y={7.6} />
      {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z], i) => <Caja key={`p${i}`} en={[x * 1.2, 6.2, z * 1.2]} tam={[0.12, 1.4, 0.12]} color={COLORES.madera} />)}
    </group>
  );
}
export function Tractor({ color = '#c0392b' }: { color?: string }) {
  return (
    <group>
      <Caja en={[0.4, 0.5, 0]} tam={[2.2, 1, 1.4]} color={color} />
      <Caja en={[-0.6, 1.2, 0]} tam={[1.2, 1.3, 1.3]} color="#2c3e50" />
      <mesh position={[-0.9, 0.85, 0.85]} rotation-x={Math.PI / 2} material={mat('#222')}><cylinderGeometry args={[0.85, 0.85, 0.4, 14]} /></mesh>
      <mesh position={[-0.9, 0.85, -0.85]} rotation-x={Math.PI / 2} material={mat('#222')}><cylinderGeometry args={[0.85, 0.85, 0.4, 14]} /></mesh>
      <mesh position={[1.1, 0.45, 0.75]} rotation-x={Math.PI / 2} material={mat('#222')}><cylinderGeometry args={[0.45, 0.45, 0.3, 12]} /></mesh>
      <mesh position={[1.1, 0.45, -0.75]} rotation-x={Math.PI / 2} material={mat('#222')}><cylinderGeometry args={[0.45, 0.45, 0.3, 12]} /></mesh>
    </group>
  );
}
export function Generador() {
  return (
    <group>
      <Caja en={[0, 0.35, 0]} tam={[2.6, 1.4, 1.4]} color={COLORES.amarillo} />
      <Caja en={[0, 1.75, 0]} tam={[2.4, 0.2, 1.3]} color="#d9a91f" />
      <mesh position={[0.9, 2.2, 0.3]} material={mat('#555')}><cylinderGeometry args={[0.12, 0.12, 0.8, 8]} /></mesh>
      {[[-0.9, 0.7], [0.9, 0.7], [-0.9, -0.7], [0.9, -0.7]].map(([x, z], i) => (
        <mesh key={i} position={[x, 0.3, z]} rotation-x={Math.PI / 2} material={mat('#222')}><cylinderGeometry args={[0.3, 0.3, 0.2, 10]} /></mesh>
      ))}
    </group>
  );
}
export function Fuego() {
  const m = useRef<THREE.PointLight>(null);
  const llama = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (m.current) m.current.intensity = 6 + Math.sin(t * 13) * 1.5 + Math.sin(t * 7) * 1;
    if (llama.current) llama.current.scale.y = 1 + Math.sin(t * 11) * 0.15;
  });
  return (
    <group>
      {Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2; return <mesh key={i} position={[Math.cos(a) * 1.1, 0.15, Math.sin(a) * 1.1]} material={mat('#8f8f8f')}><dodecahedronGeometry args={[0.3, 0]} /></mesh>; })}
      <mesh ref={llama} position={[0, 0.6, 0]} material={mat('#ff9f1c', { emissive: '#ff7a00', emissiveIntensity: 2.5 })}><coneGeometry args={[0.5, 1.2, 6]} /></mesh>
      <pointLight ref={m} position={[0, 1.4, 0]} color="#ff9a3c" intensity={6} distance={10} />
    </group>
  );
}
export function Cruz({ y, z }: { y: number; z: number }) {
  return (
    <group position={[0, y, z]}>
      <mesh material={mat(COLORES.rojo, { emissive: COLORES.rojo, emissiveIntensity: 0.3 })}><boxGeometry args={[0.9, 0.28, 0.06]} /></mesh>
      <mesh material={mat(COLORES.rojo, { emissive: COLORES.rojo, emissiveIntensity: 0.3 })}><boxGeometry args={[0.28, 0.9, 0.06]} /></mesh>
    </group>
  );
}
export function Puesto({ color = '#e76f51' }: { color?: string }) {
  return (
    <group>
      <Caja tam={[3, 1, 1.6]} color={COLORES.madera} />
      {[[-1.4, -0.7], [1.4, -0.7], [-1.4, 0.7], [1.4, 0.7]].map(([x, z], i) => <Caja key={i} en={[x, 0, z]} tam={[0.1, 2.6, 0.1]} color="#6b4a32" />)}
      {Array.from({ length: 6 }, (_, i) => (
        <mesh key={i} position={[-1.25 + i * 0.5, 2.7, 0]} rotation-x={0.2} material={mat(i % 2 ? '#ffffff' : color)}><boxGeometry args={[0.5, 0.08, 2]} /></mesh>
      ))}
      {['#e63946', '#f4a261', '#2a9d8f', '#e9c46a'].map((c, i) => <mesh key={c} position={[-1 + i * 0.65, 1.15, 0.2]} material={mat(c)}><sphereGeometry args={[0.22, 8, 6]} /></mesh>)}
    </group>
  );
}
export function Fuente() {
  return (
    <group>
      <mesh position={[0, 0.35, 0]} material={mat('#cfc6b8')}><cylinderGeometry args={[3, 3.2, 0.7, 20]} /></mesh>
      <mesh position={[0, 0.6, 0]} material={mat('#5aa9e6', { roughness: 0.15, metalness: 0.1, flatShading: false })}><cylinderGeometry args={[2.7, 2.7, 0.15, 20]} /></mesh>
      <mesh position={[0, 1.3, 0]} material={mat('#cfc6b8')}><cylinderGeometry args={[0.35, 0.5, 1.6, 10]} /></mesh>
      <mesh position={[0, 2.15, 0]} material={mat('#cfc6b8')}><cylinderGeometry args={[1, 0.8, 0.3, 14]} /></mesh>
    </group>
  );
}
export function Bus({ color = '#2a9d8f' }: { color?: string }) {
  return (
    <group>
      <mesh position={[0, 1.4, 0]} castShadow material={mat(color)}><boxGeometry args={[7, 2.4, 2.4]} /></mesh>
      <mesh position={[0, 1.8, 0]} material={mat('#1d3557', { roughness: 0.2 })}><boxGeometry args={[6.4, 0.8, 2.45]} /></mesh>
      <mesh position={[0, 2.75, 0]} material={mat(COLORES.panel, { roughness: 0.2, metalness: 0.6 })}><boxGeometry args={[5.5, 0.12, 2]} /></mesh>
      {[-2.3, 2.3].map(x => [-1.2, 1.2].map(z => <mesh key={`${x}${z}`} position={[x, 0.45, z]} rotation-x={Math.PI / 2} material={mat('#222')}><cylinderGeometry args={[0.45, 0.45, 0.3, 12]} /></mesh>))}
    </group>
  );
}
export function Triciclo() {
  return (
    <group>
      <Caja en={[-0.5, 0.4, 0]} tam={[1.4, 1.1, 1.1]} color="#f4a261" />
      <mesh position={[0.6, 0.9, 0]} material={mat('#2a9d8f')}><capsuleGeometry args={[0.22, 0.5, 4, 8]} /></mesh>
      <mesh position={[0.6, 1.5, 0]} material={mat('#f1c9a5', { flatShading: false })}><sphereGeometry args={[0.22, 10, 8]} /></mesh>
      <mesh position={[-0.5, 1.62, 0]} material={mat(COLORES.panel, { metalness: 0.6, roughness: 0.2 })}><boxGeometry args={[1.5, 0.06, 1.2]} /></mesh>
      {[[0.9, 0], [-1, 0.5], [-1, -0.5]].map(([x, z], i) => <mesh key={i} position={[x, 0.3, z]} rotation-x={Math.PI / 2} material={mat('#222')}><cylinderGeometry args={[0.3, 0.3, 0.1, 10]} /></mesh>)}
    </group>
  );
}

// ── THE ALDEA (called «comunidad» until 2026-12-12, 22:49) ──
export function Aldea3D() {
  // The Russian doll at one scale (2026-12-15, 13:34): «siete hogares forman la aldea», and on the aldea's own map they
  // stand round it at their real size (`munecas.tsx`), so its homes («los nidos») are drawn only when the aldea is
  // itself a copy inside a town, where its hogares are not.
  const mini = useContext(EnMiniatura);
  const pinos = useMemo(() => {
    const r = rng(11), out: Array<{ x: number; z: number; s: number }> = [];
    for (let i = 0; i < 70; i++) {
      const a = r() * Math.PI * 2;
      if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.22) continue; // the road out, east
      const d = 33 + r() * 6;
      out.push({ x: Math.cos(a) * d, z: Math.sin(a) * d, s: 0.9 + r() * 0.8 });
    }
    return out;
  }, []);
  const bosque = useMemo(() => {
    const out: Array<{ x: number; z: number; tipo: number }> = [];
    for (let fila = 0; fila < 5; fila++) for (let k = 0; k < 7; k++) out.push({ x: 4 + k * 3.8 + (fila % 2) * 1.6, z: -13 - fila * 3.6, tipo: (fila + k) % 4 });
    return out;
  }, []);
  const nidos: Array<[number, number, number]> = [[-15, 13, 0.3], [-10, 18, -0.2], [-4, 21, 0.1], [-17, 20, 0.5], [-11, 25, -0.4], [-5, 27, 0.2]];
  const ruta: Array<[number, number]> = [[12, 0], [9, 9], [0, 12], [-9, 9], [-12, 0], [-9, -9], [0, -12], [9, -9]];
  return (
    <group>
      <Isla radio={40} />
      {/* Ploughed fields and dirt paths */}
      <Parche en={[-27, 0, -22]} ancho={14} largo={10} color="#b48a5e" rot={0.4} rayas={9} />
      <Parche en={[10, 0, -33]} ancho={16} largo={6} color="#c49a6c" rot={-0.1} rayas={10} />
      <Parche en={[20, 0, 26]} ancho={10} largo={7} color="#9fc46c" rot={0.6} />
      <Camino puntos={[[0, 4], [0, 9], [-8, 15], [-10, 22]]} />
      <Camino puntos={[[5, 0], [14, -2], [24, 1], [39, 0]]} ancho={3} />
      <Camino puntos={[[0, -4], [-2, -12], [-4, -18], [-12, -22]]} />
      <Camino puntos={[[-5, 0], [-12, 2], [-18, 4]]} />
      <Camino puntos={[[3, 6], [8, 14], [15, 9], [21, 17]]} />
      <Camino puntos={ruta.concat([ruta[0]])} ancho={1.6} color="#e3d2ad" />

      {/* CENTRE: the social centre (the white house of the photo) and its heating */}
      <Punto id="casa" en={[0, 0, 0]} alto={10.5} etiqueta="Centro social">
        <Caja tam={[10, 6, 8]} color={COLORES.blanco} />
        <Ventanas ancho={10} fondo={8} pisos={2} alto={6} />
        <mesh position={[0, 1.1, 4.04]} material={mat('#6b4a32')}><boxGeometry args={[1.4, 2.2, 0.08]} /></mesh>
        <Tejado4 ancho={11} fondo={9} alto={2.6} y={6} />
      </Punto>
      <Punto id="calefaccion" en={[6.6, 0, -1.5]} alto={4} etiqueta="Calefacción sol y leña">
        <Caja tam={[1.6, 1.3, 0.9]} color="#e6e9ec" />
        <mesh position={[0, 0.65, 0.46]} rotation-x={Math.PI / 2} material={mat('#6b7078')}><cylinderGeometry args={[0.45, 0.45, 0.04, 16]} /></mesh>
        <Caja en={[-7.6, 6, 0.5]} tam={[0.7, 3.4, 0.7]} color="#b8b2a8" />
      </Punto>
      <Humo en={[-1, 10, -1]} cantidad={4} />
      <Punto id="agua" en={[-7.5, 0, 6]} alto={8.5} etiqueta="Agua potable">
        {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z], i) => <Caja key={i} en={[x * 0.8, 0, z * 0.8]} tam={[0.18, 4.4, 0.18]} color="#6b7078" />)}
        <mesh position={[0, 5.3, 0]} castShadow material={mat('#8fb8d8')}><cylinderGeometry args={[1.5, 1.5, 1.8, 14]} /></mesh>
        <mesh position={[0, 6.45, 0]} material={mat('#6b8fae')}><coneGeometry args={[1.6, 0.6, 14]} /></mesh>
      </Punto>

      {/* NORTH, the productive side: energy, the edible forest, the greenhouse, the garden */}
      <Punto id="fotovoltaica" en={[-17, 0, -6]} alto={7} etiqueta="Campo solar">
        <Caja tam={[9, 3.2, 5]} color="#d8d2c4" />
        <mesh position={[0, 4.1, 0.4]} rotation-x={-0.28} castShadow material={mat(COLORES.panel, { roughness: 0.2, metalness: 0.7 })}><boxGeometry args={[9.4, 0.12, 5.8]} /></mesh>
        {[0, 1, 2].map(f => [0, 1, 2, 3, 4].map(k => <Panel key={`${f}${k}`} en={[-4.5 + k * 2.3, 0, -6 - f * 2.6]} />))}
      </Punto>
      <Punto id="baterias" en={[-8.5, 0, -8]} alto={5} etiqueta="Baterías">
        <Contenedor />
      </Punto>
      <Punto id="biomasa" en={[-13, 0, 5]} alto={6.5} etiqueta="Biomasa">
        <Casa ancho={3} fondo={2.6} alto={2.4} color="#c9b79c" tejado="#6d4c35" />
        <Caja en={[1, 2.4, -0.6]} tam={[0.5, 2.6, 0.5]} color="#6f6a64" />
        {[0, 1, 2].map(f => [0, 1, 2, 3, 4, 5].map(k => (
          <mesh key={`${f}${k}`} position={[-1.2 + k * 0.42, 0.22 + f * 0.4, 2.2]} rotation-z={Math.PI / 2} material={mat(k % 2 ? '#8b5e3c' : '#a0704a')}><cylinderGeometry args={[0.2, 0.2, 1.4, 7]} /></mesh>
        )))}
      </Punto>
      <Humo en={[-12, 6, 4.4]} cantidad={5} color="#d6d1c9" />
      <Punto id="generador" en={[-20, 0, 4]} alto={4.5} etiqueta="Generador de respaldo">
        <Generador />
      </Punto>
      <Punto id="bosque" en={[16, 0, -20]} alto={6} etiqueta="Bosque comestible">
        {bosque.map((b, i) => b.tipo === 0
          ? <Arbol key={i} en={[b.x - 16, 0, b.z + 20]} color={COLORES.olivo} s={1.1} />
          : b.tipo === 1 ? <Arbol key={i} en={[b.x - 16, 0, b.z + 20]} color="#9cc97a" fruta="#f4a3b4" s={0.95} />
          : b.tipo === 2 ? <Arbol key={i} en={[b.x - 16, 0, b.z + 20]} color="#6fae5a" fruta="#e76f51" s={1} />
          : <group key={i} position={[b.x - 16, 0, b.z + 20]}><Caja tam={[0.15, 1.2, 0.15]} color="#6b4a32" /><mesh position={[0, 1.2, 0]} material={mat('#5d8f3d')}><boxGeometry args={[1.8, 0.7, 0.5]} /></mesh></group>)}
      </Punto>
      <Punto id="invernadero" en={[-3, 0, -19]} alto={4.5} etiqueta="Invernadero">
        <Tunel />
      </Punto>
      <Punto id="huerta" en={[-15, 0, -16]} alto={4} etiqueta="Huerta y gallinero">
        {[0, 1, 2, 3].map(i => (
          <group key={i} position={[-3 + i * 2, 0, 0]}>
            <Caja tam={[1.4, 0.45, 4]} color="#7a5a3a" />
            {[-1.3, -0.4, 0.5, 1.4].map(z => <mesh key={z} position={[0, 0.7, z]} material={mat(i % 2 ? '#5cae4a' : '#8ccf4d')}><icosahedronGeometry args={[0.35, 0]} /></mesh>)}
          </group>
        ))}
        <group position={[5, 0, 0]}><Casa ancho={2.4} fondo={2} alto={1.6} color="#c08552" tejado="#8a3b2f" /></group>
        {[[6.5, 1.8], [7.2, 1.2], [6.2, 2.6]].map(([x, z], i) => <mesh key={i} position={[x, 0.3, z]} material={mat('#f7f3ea')}><sphereGeometry args={[0.28, 8, 6]} /></mesh>)}
      </Punto>

      {/* SOUTH, life and care: the nests, the school, the clinic, the dome, the fire */}
      {mini && <Punto id="nidos" en={[-10, 0, 19]} alto={6} etiqueta="Los nidos">
        {nidos.map(([x, z, r], i) => (
          <group key={i} position={[x + 10, 0, z - 19]} rotation-y={r}>
            <Casa ancho={3.6} fondo={3} alto={2.6} color={['#f3efe6', '#efe3cf', '#f6eadb'][i % 3]} tejado={['#b5523b', '#9c6b43', '#7a8b5a'][i % 3]} placas={i % 2 === 0} />
            <Arbol en={[2.6, 0, 1.4]} s={0.6} color="#7fae5c" fruta="#f4a261" />
          </group>
        ))}
      </Punto>}
      <Punto id="escuela" en={[8, 0, 19]} alto={6.5} etiqueta="Escuela">
        <Casa ancho={6} fondo={4} alto={3} color="#f6d36b" tejado="#e07a5f" />
        <group position={[4.2, 0, 1.5]}>
          <Caja tam={[0.12, 2.2, 0.12]} color="#e63946" /><Caja en={[0, 2.2, 0]} tam={[2, 0.12, 0.12]} color="#e63946" /><Caja en={[1.9, 0, 0]} tam={[0.12, 2.2, 0.12]} color="#e63946" />
          <Caja en={[0.95, 1.2, 0]} tam={[0.5, 0.06, 0.3]} color="#457b9d" />
        </group>
      </Punto>
      <Punto id="consulta" en={[17, 0, 9]} alto={5.5} etiqueta="Consulta y primeros auxilios">
        <Casa ancho={4} fondo={3.4} alto={2.8} color="#ffffff" tejado="#9aa3ad" />
        <Cruz y={2.2} z={1.75} />
      </Punto>
      <Punto id="domo" en={[25, 0, 17]} alto={5.5} etiqueta="Espacio de conciencia">
        <Domo />
      </Punto>
      <Punto id="hoguera" en={[3, 0, 10]} alto={4} etiqueta="El fuego del encuentro">
        <Fuego />
        <Banco en={[0, 0, -2.2]} /><Banco en={[0, 0, 2.2]} /><Banco en={[-2.2, 0, 0]} rot={Math.PI / 2} /><Banco en={[2.2, 0, 0]} rot={Math.PI / 2} />
      </Punto>
      <Punto id="asamblea" en={[-24, 0, 14]} alto={4} etiqueta="Asamblea en círculo">
        {Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2; return (
          <mesh key={i} position={[Math.cos(a) * 3, 0.3, Math.sin(a) * 3]} rotation-y={-a} rotation-z={Math.PI / 2} material={mat('#8b5e3c')}><cylinderGeometry args={[0.3, 0.3, 1.6, 7]} /></mesh>
        ); })}
        <mesh rotation-x={-Math.PI / 2} position={[0, 0.05, 0]} material={mat('#d8c19a')}><circleGeometry args={[2.4, 20]} /></mesh>
      </Punto>

      {/* EAST and WEST, the neighbours' side: shop, workshop, the fleet; the mast and the lookout */}
      <Punto id="tienda" en={[11, 0, -5]} alto={5} etiqueta="Tienda y cuentas">
        <Puesto />
      </Punto>
      <Punto id="taller" en={[19, 0, -8]} alto={6} etiqueta="Taller">
        <Caja tam={[6, 3.4, 4]} color="#b9c1c9" />
        <Tejado2 ancho={6} fondo={4} alto={1.3} color="#5f6b78" y={3.4} />
        <mesh position={[0, 1.4, 2.02]} material={mat('#3d4a57')}><boxGeometry args={[3, 2.8, 0.05]} /></mesh>
      </Punto>
      <Punto id="flota" en={[25, 0, 4]} alto={4.5} etiqueta="Coches compartidos">
        <group position={[-2, 0, 0]} rotation-y={Math.PI / 2}><Coche color="#e8edf2" /></group>
        <group position={[1.2, 0, 0]} rotation-y={Math.PI / 2}><Coche color="#7fb3d5" /></group>
        <group position={[4.4, 0, 0]} rotation-y={Math.PI / 2}><Coche color="#f2f2f2" /></group>
        {[-2, 1.2, 4.4].map(x => <group key={x} position={[x, 0, -2.6]}><Caja tam={[0.3, 1.3, 0.3]} color="#3a3f45" /><mesh position={[0, 1.15, 0.16]} material={mat('#2ecc71', { emissive: '#2ecc71', emissiveIntensity: 1.5 })}><boxGeometry args={[0.18, 0.18, 0.02]} /></mesh></group>)}
      </Punto>
      <Punto id="aeromovil" en={[30, 0, -4]} alto={3.5} etiqueta="Aeromóvil (L6e)">
        <group rotation-y={-0.4}><Velomovil color="#ffffff" /></group>
      </Punto>
      <Punto id="lanzadera" en={[34, 0, 4]} alto={4.5} etiqueta="Lanzadera al pueblo">
        <group rotation-y={Math.PI}><Coche color="#f4a261" largo={5} furgoneta /></group>
      </Punto>
      <Punto id="pesado" en={[-28, 0, -12]} alto={4} etiqueta="Vehículo pesado">
        <group rotation-y={0.8}><Tractor /></group>
      </Punto>
      <Punto id="antena" en={[-29, 0, -2]} alto={16} etiqueta="Nodo de red">
        <Torre alto={14} />
      </Punto>
      <Punto id="vigia" en={[-30, 0, 8]} alto={9.5} etiqueta="Vigía y protección civil">
        <Vigia />
      </Punto>
      <Punto id="cercado" en={[33, 0, 14]} alto={3} etiqueta="Cercado y accesos">
        <Valla desde={[-6, -8]} hasta={[0, 0]} />
        <Valla desde={[0, 0]} hasta={[-6, 8]} />
      </Punto>

      {/* The velomóviles going round the centre, and people walking */}
      <Punto id="velomovil" en={[0, 0, 0]} alto={3.5} marca={[-9, -9]} etiqueta="Velomóviles">
        <EnRuta puntos={ruta} velocidad={4.5}><Velomovil color="#4ea8de" /></EnRuta>
        <EnRuta puntos={ruta} velocidad={4.5} desfase={0.5}><Velomovil color="#e9c46a" /></EnRuta>
      </Punto>
      {[0, 0.2, 0.45, 0.7].map((d, i) => (
        <EnRuta key={i} puntos={[[3, 6], [8, 14], [15, 9], [21, 17], [8, 14]]} velocidad={1.2} desfase={d}><Persona color={['#e07a5f', '#3d405b', '#81b29a', '#f2cc8f'][i]} /></EnRuta>
      ))}
      {[0, 0.33, 0.66].map((d, i) => (
        <EnRuta key={`b${i}`} puntos={[[0, -4], [-2, -12], [-4, -16], [-12, -21], [-4, -16], [-2, -12]]} velocidad={1} desfase={d}><Persona color={['#6d597a', '#b56576', '#355070'][i]} /></EnRuta>
      ))}

      {/* Pines on the rim, bushes */}
      {/* The ring of pines walled the aldea off from its hogares (2026-12-15, 17:17, Eugenio: «los hogares… no están del
          todo integrados y los árboles tienen que estar alrededor»): on its own map each hogar brings its own trees;
          as a copy inside a town, the aldea keeps its pines. */}
      {mini && pinos.map((p, i) => <Pino key={i} en={[p.x, 0, p.z]} s={p.s} />)}
      {[[6, 4], [-6, -5], [14, 13], [-20, -6], [22, -14], [-6, 13], [28, 10]].map(([x, z], i) => <Arbusto key={i} en={[x, 0, z]} s={1 + (i % 3) * 0.3} />)}
      {/* Sky */}
      <Nube en={[-20, 26, -10]} s={1.4} velocidad={0.8} />
      <Nube en={[15, 30, 12]} s={1.1} velocidad={0.6} />
      <Nube en={[40, 24, -25]} s={1.6} velocidad={0.7} />
    </group>
  );
}

// ── THE TOWN ──
export function Pueblo3D() {
  // «Diez aldeas forman el pueblo» (escalas.ts): on the town's own map its aldeas stand round it at their real size
  // (`munecas.tsx`), so its houses are drawn only when the town is itself a copy inside a city; the square, the town
  // hall and the services are the town's own and always stay.
  const mini = useContext(EnMiniatura);
  const casas = useMemo(() => {
    const r = rng(23), out: Array<{ x: number; z: number; rot: number; color: string; tejado: string; placas: boolean; pisos: number; zona: string }> = [];
    const colores = ['#f3efe6', '#f2e2c4', '#e9d5b7', '#f6eadb', '#efe0d0'];
    const tejas = ['#b5523b', '#a4492f', '#c0623f', '#8f3f2b'];
    for (let anillo = 0; anillo < 2; anillo++) {
      const radio = 30 + anillo * 9, n = 18 + anillo * 6;
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2 + anillo * 0.12;
        const zona = a > 0.2 && a < 1.5 ? 'tejados' : a > 3.2 && a < 4.4 ? 'barrio' : 'resto';
        // the river runs west; the road east
        if (Math.cos(a) < -0.86) continue;
        out.push({ x: Math.cos(a) * radio, z: Math.sin(a) * radio, rot: -a + Math.PI / 2, color: colores[k % colores.length], tejado: tejas[(k + anillo) % tejas.length], placas: zona === 'tejados' || r() < 0.18, pisos: r() < 0.3 ? 2 : 1, zona });
      }
    }
    return out;
  }, []);
  const anillo: Array<[number, number]> = Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2; return [Math.cos(a) * 21, Math.sin(a) * 21] as [number, number]; });
  const plaza: Array<[number, number]> = Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2; return [Math.cos(a) * 11, Math.sin(a) * 11] as [number, number]; });
  const rio = useMemo(() => new THREE.CatmullRomCurve3([[-58, -40], [-52, -18], [-56, 4], [-48, 26], [-52, 48]].map(([x, z]) => new THREE.Vector3(x, 0.08, z))), []);
  const tubo = useMemo(() => new THREE.TubeGeometry(rio, 60, 3.4, 6, false), [rio]);
  const enTejados = casas.filter(c => c.zona === 'tejados'), enBarrio = casas.filter(c => c.zona === 'barrio'), resto = casas.filter(c => c.zona === 'resto');
  const casa = (c: typeof casas[number], i: number, dx = 0, dz = 0) => (
    <group key={i} position={[c.x - dx, 0, c.z - dz]} rotation-y={c.rot}>
      <Casa ancho={5} fondo={4.2} alto={c.pisos === 2 ? 5.6 : 3} pisos={c.pisos} color={c.color} tejado={c.tejado} placas={c.placas} />
    </group>
  );
  const tc = { x: 36, z: 22 }, bc = { x: -26, z: -26 };
  return (
    <group>
      <Isla radio={70} alto={6} />
      {/* Streets: the ring, the spokes, the road out */}
      <Camino puntos={anillo.concat([anillo[0]])} ancho={4} color="#c9c2b6" />
      {[0, 1, 2, 3, 4, 5].map(i => { const a = (i / 6) * Math.PI * 2 + 0.26; return <Camino key={i} puntos={[[Math.cos(a) * 9, Math.sin(a) * 9], [Math.cos(a) * 48, Math.sin(a) * 48]]} ancho={3} color="#c9c2b6" />; })}
      <Camino puntos={[[48, 0], [69, 4]]} ancho={4} color="#c9c2b6" />
      {/* The river with its mini-hydro and the solar boat */}
      <mesh geometry={tubo} scale={[1, 0.02, 1]} material={mat('#5aa9e6', { roughness: 0.2, flatShading: false })} />
      <Punto id="rio" en={[-52, 0, 6]} alto={6} etiqueta="Río: minihidráulica y barco solar">
        <group position={[6, 0, 0]}><Casa ancho={4} fondo={3.4} alto={3} color="#d9cbb3" tejado="#6d4c35" /></group>
        <EnRuta puntos={[[-4, -20], [-1, 0], [-3, 20], [-1, 0]]} velocidad={2.5} y={0.25}><group scale={1.2}><mesh position={[0, 0.3, 0]} material={mat('#ffffff')}><boxGeometry args={[3, 0.5, 1.2]} /></mesh><mesh position={[0, 0.9, 0]} material={mat(COLORES.panel, { metalness: 0.6, roughness: 0.2 })}><boxGeometry args={[2, 0.08, 1.1]} /></mesh></group></EnRuta>
      </Punto>

      {/* CENTRE: the square and the town hall */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.05, 0]} receiveShadow material={mat('#e3d8c4')}><circleGeometry args={[12, 40]} /></mesh>
      <Punto id="plaza" en={[0, 0, 0]} alto={6} etiqueta="La plaza y la fuente">
        <Fuente />
        {[0, 1, 2, 3, 4, 5].map(i => { const a = (i / 6) * Math.PI * 2; return <group key={i}><Banco en={[Math.cos(a) * 6, 0, Math.sin(a) * 6]} rot={-a + Math.PI / 2} /><Arbol en={[Math.cos(a + 0.5) * 8.5, 0, Math.sin(a + 0.5) * 8.5]} s={1.2} color="#6fae5a" /></group>; })}
      </Punto>
      <Punto id="ayuntamiento" en={[0, 0, -16]} alto={15} etiqueta="Ayuntamiento abierto">
        <Caja tam={[12, 6, 7]} color="#efe6d6" />
        <Ventanas ancho={12} fondo={7} pisos={2} alto={6} />
        <Tejado4 ancho={12.6} fondo={7.6} alto={2} color="#a4492f" y={6} />
        <Caja en={[0, 6, 0]} tam={[3, 5, 3]} color="#e6dbc6" />
        <mesh position={[0, 9.3, 1.52]} material={mat('#ffffff')}><circleGeometry args={[0.9, 20]} /></mesh>
        <Tejado4 ancho={3.4} fondo={3.4} alto={2} color="#8f3f2b" y={11} />
        <Caja en={[2.5, 13, 0]} tam={[0.1, 3, 0.1]} color="#999" />
        <mesh position={[3.2, 15.2, 0]} material={mat('#f2c230')}><boxGeometry args={[1.3, 0.8, 0.04]} /></mesh>
      </Punto>
      <Punto id="mercado" en={[14, 0, 8]} alto={5} etiqueta="Mercado y cooperativa">
        {[0, 1, 2, 3].map(i => <group key={i} position={[(i % 2) * 4 - 2, 0, Math.floor(i / 2) * 3.5 - 1.75]} rotation-y={0.4}><Puesto color={['#e76f51', '#2a9d8f', '#e9c46a', '#264653'][i]} /></group>)}
      </Punto>
      <Punto id="centroSalud" en={[-14, 0, 12]} alto={7} etiqueta="Centro de salud">
        <Casa ancho={8} fondo={6} alto={4} pisos={1} color="#ffffff" tejado="#9aa3ad" cuatro />
        <Cruz y={3.1} z={3.05} />
      </Punto>
      <Punto id="escuela" en={[-34, 0, 26]} alto={7} etiqueta="Escuela del pueblo">
        <Casa ancho={9} fondo={5} alto={4} pisos={1} color="#f6d36b" tejado="#e07a5f" />
      </Punto>
      <Punto id="cultura" en={[22, 0, 36]} alto={8} etiqueta="Centro cultural">
        <Domo radio={5} color="#efe3cf" />
        {[0, 1, 2].map(i => <mesh key={i} position={[0, 0.2 + i * 0.35, 8 + i * 1.2]} material={mat('#cfc6b8')}><boxGeometry args={[10 - i, 0.35, 1.2]} /></mesh>)}
      </Punto>
      <Punto id="bomberos" en={[26, 0, -36]} alto={7} etiqueta="Protección civil">
        <Casa ancho={8} fondo={5} alto={4} color="#c0392b" tejado="#7f1d1d" />
        <group position={[0, 0, 5]} rotation-y={Math.PI / 2}><Coche color="#d62828" largo={5.5} furgoneta /></group>
      </Punto>
      <Punto id="torre" en={[-45, 0, -35]} alto={22} etiqueta="Red comunitaria">
        <Torre alto={20} />
      </Punto>
      <Punto id="bateriaPueblo" en={[bc.x, 0, bc.z]} alto={6} etiqueta="Batería del pueblo">
        <Contenedor /><group position={[0, 0, 3]}><Contenedor /></group>
        <Valla desde={[-3.5, -2]} hasta={[3.5, -2]} />
      </Punto>
      <Punto id="fabrica" en={[46, 0, -20]} alto={9} etiqueta="Fábrica de casas ecológicas">
        <Caja tam={[14, 5, 9]} color="#c7cdd3" />
        {[0, 1, 2, 3].map(i => <mesh key={i} position={[-5.25 + i * 3.5, 6, 0]} rotation-z={0.5} material={mat('#8a96a3')}><boxGeometry args={[3.6, 0.15, 9]} /></mesh>)}
        {[0, 1, 2].map(i => <mesh key={`m${i}`} position={[-4 + i * 4, 0.6, 6]} material={mat('#b08a5b')}><boxGeometry args={[3, 1.2, 2]} /></mesh>)}
      </Punto>
      <Punto id="aparcamiento" en={[36, 0, 6]} alto={4.5} etiqueta="Aparcamiento y carga">
        <mesh rotation-x={-Math.PI / 2} position={[0, 0.06, 0]} material={mat('#9aa0a6')}><planeGeometry args={[12, 8]} /></mesh>
        {[-4, -1, 2, 5].map((x, i) => <group key={x} position={[x, 0, -1.5]} rotation-y={Math.PI / 2}><Coche color={['#e8edf2', '#7fb3d5', '#f4a261', '#aab7b8'][i]} largo={3.6} /></group>)}
      </Punto>
      <Punto id="huertos" en={[-20, 0, 42]} alto={4} etiqueta="Huertos comunitarios">
        {Array.from({ length: 12 }, (_, i) => <group key={i} position={[(i % 4) * 3.4 - 5, 0, Math.floor(i / 4) * 3.4 - 3.4]}><Caja tam={[2.6, 0.3, 2.6]} color="#7a5a3a" /><mesh position={[0, 0.5, 0]} material={mat(i % 3 ? '#79b94a' : '#a7d36b')}><boxGeometry args={[2.2, 0.35, 2.2]} /></mesh></group>)}
      </Punto>
      <Punto id="campos" en={[6, 0, -54]} alto={6} etiqueta="Campos en sintropía">
        {Array.from({ length: 4 }, (_, f) => Array.from({ length: 10 }, (_, k) => <Arbol key={`${f}${k}`} en={[-22 + k * 4.8 + (f % 2) * 2.4, 0, -6 + f * 4]} color={f % 2 ? COLORES.olivo : '#9cc97a'} fruta={f % 2 ? undefined : '#f4a3b4'} />))}
      </Punto>
      <Parche en={[-30, 0, -50]} ancho={20} largo={12} color="#b48a5e" rot={0.3} rayas={12} />
      <Parche en={[44, 0, -46]} ancho={16} largo={12} color="#c49a6c" rot={-0.4} rayas={10} />

      {/* The houses: an energy community's solar roofs to the north-east, the organic quarter to the south-west */}
      {mini && (
        <>
          <Punto id="tejados" en={[tc.x, 0, tc.z]} alto={9} etiqueta="Comunidad energética">
            {enTejados.map((c, i) => casa(c, i, tc.x, tc.z))}
          </Punto>
          <Punto id="barrio" en={[-26, 0, -14]} alto={9} etiqueta="Barrio orgánico">
            {enBarrio.map((c, i) => casa(c, i, -26, -14))}
          </Punto>
          {resto.map((c, i) => casa(c, i))}
        </>
      )}

      {/* Moving: the electric bus round the ring, the cargo trike round the square, people */}
      <Punto id="autobus" en={[0, 0, 0]} alto={5} marca={[15, -15]} etiqueta="Autobús eléctrico">
        <EnRuta puntos={anillo} velocidad={6}><Bus /></EnRuta>
      </Punto>
      <Punto id="triciclo" en={[0, 0, 0]} alto={4} marca={[-8, 7]} etiqueta="Reparto en triciclo solar">
        <EnRuta puntos={plaza} velocidad={3} desfase={0.3}><Triciclo /></EnRuta>
      </Punto>
      {[0, 0.12, 0.3, 0.5, 0.62, 0.8].map((d, i) => (
        <EnRuta key={i} puntos={plaza.map(([x, z]) => [x * 0.75, z * 0.75] as [number, number]).reverse()} velocidad={1.1} desfase={d}><Persona color={['#e07a5f', '#3d405b', '#81b29a', '#f2cc8f', '#6d597a', '#355070'][i]} /></EnRuta>
      ))}

      {/* Trees round the edge */}
      {Array.from({ length: 60 }, (_, i) => { const a = (i / 60) * Math.PI * 2; const d = 62 + (i % 3) * 2.5; if (Math.cos(a) < -0.7 || Math.abs(Math.sin(a)) < 0.06 && Math.cos(a) > 0) return null; return <Pino key={i} en={[Math.cos(a) * d, 0, Math.sin(a) * d]} s={1.3 + (i % 4) * 0.2} />; })}
      <Nube en={[-30, 40, -20]} s={2} velocidad={1} radio={90} />
      <Nube en={[20, 46, 30]} s={1.6} velocidad={0.8} radio={90} />
      <Nube en={[60, 38, -40]} s={2.2} velocidad={0.9} radio={90} />
    </group>
  );
}
