import { createContext, useContext, useEffect, useMemo, useRef, type ReactNode } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { Select } from '@react-three/postprocessing';
import * as THREE from 'three';
import { Zap, Car, Home, Sprout, HeartPulse, Shield, Coins, Wifi, Landmark, Sparkles, HeartHandshake, type LucideIcon } from 'lucide-react';
import { NOMBRE_AREA, areasDePieza, type IdArea, type IdEscala } from './escalas';

// ============================================================================
// DISEÑO 5 — THE PIECES OF THE MAP (2026-12-12)
// ============================================================================
// Low-poly, flat colours, a diorama on a floating island, so it reads like a game board. Everything is drawn here in
// code (no model files to download): houses, trees, panels, vehicles, people. `Punto` is what makes a piece
// clickable: the yellow outline on hover, the floating marker with its area's icon, and the jump to its area.

export const ICONO_AREA: Record<IdArea, LucideIcon> = {
  energia: Zap, movilidad: Car, vivienda: Home, agricultura: Sprout, salud: HeartPulse, seguridad: Shield,
  economia: Coins, informatica: Wifi, politica: Landmark, conciencia: Sparkles, relaciones: HeartHandshake,
};

type Ctx = {
  escala: IdEscala;
  /** Is anything on this piece already worked on by the association (a project behind it)? */
  enMarcha: (pieza: string) => boolean;
  encima: string | null; setEncima: (id: string | null) => void;
  area: IdArea | null; pieza: string | null;
  elegir: (pieza: string) => void;
  registrar: (id: string, p: THREE.Vector3) => void;
};
export const ContextoMapa = createContext<Ctx | null>(null);

/** A clickable piece: hover outline, a marker floating over it, and its area on click. */
export function Punto({ id, en, alto = 5, marca, marcaEn, normal, etiqueta, children }: {
  id: string; en: [number, number, number]; alto?: number; etiqueta: string; children: ReactNode;
  /** Where the marker stands, relative to `en`, for pieces that move (the bus, the velomóviles): default straight above. */
  marca?: [number, number];
  /** The marker's whole position relative to `en`, for pieces on a sphere (the planet), where «above» is outwards. */
  marcaEn?: [number, number, number];
  /** Outwards, for pieces on a sphere: the marker hides while the piece is on the far side. */
  normal?: [number, number, number];
}) {
  const c = useContext(ContextoMapa)!;
  const areas = areasDePieza(c.escala, id);
  const area = c.area && areas.includes(c.area) ? c.area : areas[0] || null;
  const grupo = useRef<THREE.Group>(null);
  const mx = marcaEn ? marcaEn[0] : marca?.[0] ?? 0, mz = marcaEn ? marcaEn[2] : marca?.[1] ?? 0;
  const my = marcaEn ? marcaEn[1] : alto;
  useEffect(() => { c.registrar(id, new THREE.Vector3(en[0] + mx, en[1] + (marcaEn ? my : 0), en[2] + mz)); }, [id, en[0], en[1], en[2], mx, my, mz]);
  const encendido = c.encima === id || (!!c.area && areas.includes(c.area));
  const Icono = area ? ICONO_AREA[area] : Sparkles;
  const elegido = c.pieza === id;
  const enMarcha = c.enMarcha(id);
  const marcador = useRef<HTMLDivElement>(null);
  const { camera } = useThree();
  const n = useMemo(() => (normal ? new THREE.Vector3(...normal).normalize() : null), [normal?.[0], normal?.[1], normal?.[2]]);
  const tmp = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => {
    if (!n || !marcador.current) return;
    tmp.set(en[0], en[1], en[2]);
    const visto = camera.position.clone().sub(tmp).normalize().dot(n) > 0.12;
    const v = visto ? 'visible' : 'hidden';
    if (marcador.current.style.visibility !== v) marcador.current.style.visibility = v;
  });
  return (
    <group ref={grupo} position={en}
      onPointerOver={e => { e.stopPropagation(); c.setEncima(id); document.body.style.cursor = 'pointer'; }}
      onPointerOut={() => { c.setEncima(null); document.body.style.cursor = ''; }}
      onClick={e => { e.stopPropagation(); c.elegir(id); }}>
      <Select enabled={encendido}>{children}</Select>
      <Html position={[mx, my, mz]} center zIndexRange={[30, 0]} style={{ pointerEvents: 'none' }}>
        {/* 2026-12-12 (22:49), Eugenio: «pon en el mapa el nombre, no solo el icono de cada área». Always the area's
            name; the piece's own name joins it on hover or when chosen. */}
        <div ref={marcador} className="flex select-none flex-col items-center" style={{ transform: 'translateY(-50%)' }}>
          <button type="button" onClick={() => c.elegir(id)} aria-label={`${etiqueta}${area ? ` · ${NOMBRE_AREA[area]}` : ''}${enMarcha ? '' : ' · pendiente de trabajar'}`}
            onPointerEnter={() => c.setEncima(id)} onPointerLeave={() => c.setEncima(null)}
            className={`luz5-marcador pointer-events-auto flex items-center gap-1 whitespace-nowrap rounded-full border-2 py-0.5 pl-0.5 pr-2 text-[11px] font-black leading-none shadow-[0_3px_10px_rgb(0_0_0/0.3)] transition-[transform,background-color] duration-200 ${enMarcha ? 'border-white' : 'border-dashed border-white/90'} ${encendido || elegido ? 'z-10 scale-110 bg-[rgb(252_228_56)] text-[rgb(46_34_92)]' : enMarcha ? 'bg-[rgb(46_34_92)] text-white' : 'bg-slate-500/95 text-white'}`}>
            <span className={`grid h-5 w-5 shrink-0 place-items-center rounded-full ${encendido || elegido ? 'bg-[rgb(46_34_92)] text-[rgb(252_228_56)]' : enMarcha ? 'bg-[rgb(252_228_56)] text-[rgb(46_34_92)]' : 'bg-white/90 text-slate-600'}`}>
              <Icono className="h-3 w-3" strokeWidth={2.75} />
            </span>
            {area ? NOMBRE_AREA[area] : etiqueta}
          </button>
          <span aria-hidden className={`mt-1 whitespace-nowrap rounded-full bg-white/95 px-2 py-0.5 text-[11px] font-black text-[rgb(46_34_92)] shadow transition-opacity duration-200 ${c.encima === id || elegido ? 'opacity-100' : 'opacity-0'}`}>
            {etiqueta}{!enMarcha && <span className="ml-1 font-bold text-slate-500">· pendiente</span>}
          </span>
        </div>
      </Html>
    </group>
  );
}

// ── Materials ──
const mats = new Map<string, THREE.MeshStandardMaterial>();
export function mat(color: string, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) {
  const k = color + JSON.stringify(extra);
  let m = mats.get(k);
  if (!m) { m = new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0, flatShading: true, ...extra }); mats.set(k, m); }
  return m;
}
export const COLORES = {
  hierba: '#86b85a', hierba2: '#78a94e', tierra: '#a37b52', tierraOscura: '#7a5a3a', camino: '#d8c19a', blanco: '#f3efe6', tejado: '#8b8f94',
  madera: '#9c6b43', pino: '#3f7a4a', pino2: '#4f8d55', olivo: '#8aa37a', panel: '#22355e', marco: '#c9ced6', amarillo: '#f2c230', rojo: '#d94b3d',
};

// ── Ground ──
export function Isla({ radio, alto = 5 }: { radio: number; alto?: number }) {
  return (
    <group>
      <mesh position={[0, -alto / 2 - 0.01, 0]} receiveShadow castShadow material={mat(COLORES.tierra)}>
        <cylinderGeometry args={[radio, radio * 0.86, alto, 48, 1]} />
      </mesh>
      <mesh position={[0, -alto - 1.2, 0]} material={mat(COLORES.tierraOscura)}>
        <coneGeometry args={[radio * 0.86, 4, 48]} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.01, 0]} receiveShadow material={mat(COLORES.hierba)}>
        <circleGeometry args={[radio, 64]} />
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
export function Ventanas({ ancho, fondo, pisos, alto, color = '#3d5a80' }: { ancho: number; fondo: number; pisos: number; alto: number; color?: string }) {
  const out: ReactNode[] = [];
  const porPiso = Math.max(1, Math.floor(ancho / 2.4));
  for (let p = 0; p < pisos; p++) for (let k = 0; k < porPiso; k++) {
    const x = -ancho / 2 + (k + 0.5) * (ancho / porPiso), y = (p + 0.55) * (alto / pisos);
    out.push(<mesh key={`f${p}${k}`} position={[x, y, fondo / 2 + 0.03]} material={mat(color, { roughness: 0.3, metalness: 0.2 })}><boxGeometry args={[0.9, 1.05, 0.06]} /></mesh>);
    out.push(<mesh key={`b${p}${k}`} position={[x, y, -fondo / 2 - 0.03]} material={mat(color, { roughness: 0.3, metalness: 0.2 })}><boxGeometry args={[0.9, 1.05, 0.06]} /></mesh>);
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
export function Humo({ en, cantidad = 5, color = '#e9e6e0' }: { en: [number, number, number]; cantidad?: number; color?: string }) {
  const refs = useRef<Array<THREE.Mesh | null>>([]);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    refs.current.forEach((m, i) => {
      if (!m) return;
      const f = ((t * 0.35 + i / cantidad) % 1);
      m.position.set(en[0] + Math.sin(f * 4 + i) * 0.4, en[1] + f * 4, en[2] + f * 0.8);
      const s = 0.35 + f * 0.9;
      m.scale.setScalar(s);
      (m.material as THREE.MeshStandardMaterial).opacity = 0.75 * (1 - f);
    });
  });
  return <>{Array.from({ length: cantidad }, (_, i) => (
    <mesh key={i} ref={el => { refs.current[i] = el; }}>
      <icosahedronGeometry args={[0.6, 0]} />
      <meshStandardMaterial color={color} transparent opacity={0.6} flatShading depthWrite={false} />
    </mesh>
  ))}</>;
}
export function LuzParpadeo({ en, color = '#ff3b30' }: { en: [number, number, number]; color?: string }) {
  const m = useRef<THREE.MeshStandardMaterial>(null);
  useFrame(({ clock }) => { if (m.current) m.current.emissiveIntensity = Math.sin(clock.elapsedTime * 4) > 0.2 ? 3 : 0.2; });
  return <mesh position={en}><sphereGeometry args={[0.22, 10, 8]} /><meshStandardMaterial ref={m} color={color} emissive={color} emissiveIntensity={2} /></mesh>;
}

// ── Plants ──
export function Pino({ en, s = 1 }: { en: [number, number, number]; s?: number }) {
  return (
    <group position={en} scale={s}>
      <mesh position={[0, 0.7, 0]} castShadow material={mat(COLORES.madera)}><cylinderGeometry args={[0.18, 0.25, 1.4, 6]} /></mesh>
      <mesh position={[0, 2.4, 0]} castShadow material={mat(COLORES.pino)}><coneGeometry args={[1.5, 2.6, 7]} /></mesh>
      <mesh position={[0, 3.6, 0]} castShadow material={mat(COLORES.pino2)}><coneGeometry args={[1.1, 2, 7]} /></mesh>
    </group>
  );
}
/** A round-crowned tree: olive (grey-green), almond, fruit (with dots of fruit). */
export function Arbol({ en, s = 1, color = COLORES.olivo, fruta }: { en: [number, number, number]; s?: number; color?: string; fruta?: string }) {
  return (
    <group position={en} scale={s}>
      <mesh position={[0, 0.6, 0]} castShadow material={mat('#7d5b3e')}><cylinderGeometry args={[0.16, 0.24, 1.2, 6]} /></mesh>
      <mesh position={[0, 1.75, 0]} castShadow material={mat(color)}><icosahedronGeometry args={[1.1, 0]} /></mesh>
      {fruta && [[0.7, 1.9, 0.6], [-0.6, 2.1, 0.5], [0.2, 1.5, -0.9], [-0.4, 2.4, -0.5]].map((p, i) => (
        <mesh key={i} position={p as [number, number, number]} material={mat(fruta, { flatShading: false })}><sphereGeometry args={[0.16, 8, 6]} /></mesh>
      ))}
    </group>
  );
}
export function Arbusto({ en, s = 1 }: { en: [number, number, number]; s?: number }) {
  return <mesh position={[en[0], en[1] + 0.45 * s, en[2]]} scale={s} castShadow material={mat('#5f9a4f')}><icosahedronGeometry args={[0.7, 0]} /></mesh>;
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
/** A little person: body, head, a bob as they walk. */
export function Persona({ color = '#e07a5f', piel = '#f1c9a5' }: { color?: string; piel?: string }) {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => { if (g.current) g.current.position.y = Math.abs(Math.sin(clock.elapsedTime * 7 + color.length)) * 0.12; });
  return (
    <group ref={g}>
      <mesh position={[0, 0.65, 0]} castShadow material={mat(color)}><capsuleGeometry args={[0.28, 0.6, 4, 8]} /></mesh>
      <mesh position={[0, 1.35, 0]} castShadow material={mat(piel, { flatShading: false })}><sphereGeometry args={[0.26, 12, 10]} /></mesh>
    </group>
  );
}

// ── Sky ──
export function Nube({ en, s = 1, velocidad = 0.6, radio = 60 }: { en: [number, number, number]; s?: number; velocidad?: number; radio?: number }) {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => { if (g.current) g.current.position.x = ((en[0] + clock.elapsedTime * velocidad + radio) % (radio * 2)) - radio; });
  return (
    <group ref={g} position={en} scale={s}>
      {[[0, 0, 0, 2.2], [2, -0.3, 0.4, 1.6], [-2, -0.4, -0.2, 1.5], [0.8, 0.8, -0.3, 1.4]].map(([x, y, z, r], i) => (
        <mesh key={i} position={[x, y, z]} material={mat('#ffffff', { roughness: 1 })}><icosahedronGeometry args={[r, 1]} /></mesh>
      ))}
    </group>
  );
}
