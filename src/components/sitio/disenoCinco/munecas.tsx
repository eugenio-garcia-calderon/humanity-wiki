import { useContext, useEffect, useMemo, useRef, useState, type ReactElement } from 'react';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Select } from '@react-three/postprocessing';
import { Ampliar, Camino, ContextoMapa, EnMiniatura, Parche, Recorte, apagar } from './piezas';
import { areasDePieza } from './escalas';
import { Aldea3D, Pueblo3D } from './Escenas';
import { CAPITALES, CONTINENTE, Ciudad3D, Hogar3D, Individuo3D, Pais3D, dentro } from './Escenas2';
import type { IdEscala } from './escalas';

// ============================================================================
// DISEÑO 5: EACH SCALE HOLDS THE ONE BEFORE, LIKE A RUSSIAN DOLL (2026-12-15, 12:13, Eugenio)
// ============================================================================
// «Haz que una escala esté dentro de la siguiente, como si fuese una muñeca rusa… tú das en hogar y ves el individuo,
// ese mismo setting que había en individuo… varios individuos. Pero se mantiene el diseño… en el centro… nuevos
// sistemas, pero en el perímetro aparece la escala anterior… en el país… varias ciudades… en el continente… varios
// países.» The scene of a scale stays as it was, in the centre; its ground grows by a ring (`Ampliar`), and on that
// ring stand several copies of the previous scale's own scene, drawn small (`EnMiniatura`), each turned differently so
// they read as neighbours and not as clones. One level only: a doll inside a doll would be a few pixels and would
// multiply the cost of the map; the copies show the previous scale's centre, which is what makes it that scale.
//
// A copy is one clickable thing: the pointer rings it in yellow, says what it is, and a click goes into that scale.

type Muneca = {
  /** The scale drawn small on the ring. */
  de: IdEscala;
  /** Their size against their own map: the same people and houses as the scene around them (13:34, «que esté toda a
   *  la misma escala»). A person is about 1.6 in every scene; a house is 9 wide in the hogar, 3.6 in the aldea. */
  s: number;
  /** The part of the copied scene that is kept: its own place, without the trees and island edge round it. */
  recorte: number;
  /** A ring round the scene… */
  n?: number;
  /** …just outside its content (the edge of what it draws, at angle `t`)… */
  borde?: (t: number) => number;
  /** …with this much air between the scene and the copies, and between copies… */
  hueco?: number;
  /** …the first copy at this angle, so none sits right behind the centre from the camera. */
  giro?: number;
  /** The radius of the scene's own island, which grows to hold the ring. */
  isla?: number;
  /** Or fixed places, inside the scene (the cities of a country, the countries of a continent). */
  sitios?: Array<[number, number]>;
  /** How much farther the camera stands. */
  camara: number;
  /** Pieces of this scale that the copies now are (the aldea's homes are its hogares): their label stands on the copy
   *  nearest to where the piece was, and their area lights the whole ring. */
  piezas?: Record<string, [number, number]>;
  /** Paths from the middle to each copy, and fields between copies (the aldea's hogares, «integrarlos un poco más»). */
  enlaces?: boolean;
};
const fijo = (r: number) => () => r;
export const MUNECAS: Partial<Record<IdEscala, Muneca>> = {
  // A family of four round its house and garden.
  hogar: { de: 'individuo', s: 0.8, recorte: 9.5, n: 4, borde: fijo(23), hueco: 1.5, giro: 0.6, isla: 24, camara: 1.3 },
  // «Siete hogares forman la aldea» (escalas.ts): the hogares are the aldea's homes, so «los nidos» leave the centre.
  // 17:17: «los hogares todavía son muy pequeños… muy lejos… cada hogar un poquito más grande»: half the hogar's size,
  // with its own ring of trees as its plot (recorte 23.5), right against the aldea's pieces, joined to its middle by
  // paths and with fields between them (`enlaces`). Clear of the road out, east.
  aldea: { de: 'hogar', s: 0.5, recorte: 23.5, n: 7, borde: fijo(33), hueco: 1, giro: 0.25, isla: 40, camara: 1.3, piezas: { nidos: [-10, 19] }, enlaces: true },
  // «Diez aldeas forman el pueblo»: the aldeas are its neighbourhoods; the centre keeps the square and the services.
  pueblo: { de: 'aldea', s: 1, recorte: 38, n: 10, borde: fijo(62), hueco: 2, giro: 0.15, isla: 70, camara: 1.35, piezas: { tejados: [36, 22], barrio: [-26, -14] } },
  // The towns round the city are its neighbourhoods; the centre keeps the downtown and the city's institutions.
  ciudad: { de: 'pueblo', s: 1, recorte: 62, n: 8, borde: fijo(107), hueco: 3, giro: 0.4, isla: 110, camara: 1.3, piezas: { barrios: [-58, 34] } },
  // A country's cities stand where its city clusters stood, all at one size; the capital is one of them.
  pais: { de: 'ciudad', s: 0.11, recorte: 100, sitios: [[0, 0], [-80, 34], [72, 42], [40, -46], [-50, -24], [98, -18], [20, 32], [-30, 50]], camara: 1, piezas: { capital: [0, 0] } },
  // A continent's countries stand on its capitals; its core keeps the continental institutions and the central capital.
  continente: { de: 'pais', s: 0.2, recorte: 175, sitios: CAPITALES.slice(1).filter(([x, z]) => dentro(CONTINENTE, x, z, 18)), camara: 1 },
};
/** Where the copies stand, in the scale's own coordinates. */
export function sitiosDe(escala: IdEscala): Array<[number, number]> {
  const m = MUNECAS[escala];
  if (!m) return [];
  if (m.sitios) return m.sitios;
  const n = m.n!, rc = m.s * m.recorte, h = m.hueco!;
  // Just outside the scene, or farther if the copies would not fit side by side.
  const lejos = (n * (2 * rc + h)) / (2 * Math.PI);
  return Array.from({ length: n }, (_, i) => {
    const t = m.giro! + (i / n) * Math.PI * 2, d = Math.max(m.borde!(t) + h + rc, lejos);
    return [Math.cos(t) * d, Math.sin(t) * d] as [number, number];
  });
}
/** How much the island of a scale grows to hold its ring (none for fixed places). */
export function ampliacion(escala: IdEscala) {
  const m = MUNECAS[escala];
  if (!m || m.sitios) return 0;
  const lejos = Math.max(...sitiosDe(escala).map(([x, z]) => Math.hypot(x, z)));
  return Math.max(0, lejos + m.s * m.recorte + m.hueco! - m.isla!);
}
/** How much farther the camera stands to take the ring in. */
export function alejamiento(escala: IdEscala) {
  return MUNECAS[escala]?.camara ?? 1;
}
/** The copy nearest to a point: where a piece that the copies now are has its label. */
function masCercana(sitios: Array<[number, number]>, [x, z]: [number, number]) {
  let k = 0, d = Infinity;
  sitios.forEach(([sx, sz], i) => { const e = Math.hypot(sx - x, sz - z); if (e < d) { d = e; k = i; } });
  return k;
}

const ESCENA: Partial<Record<IdEscala, () => ReactElement>> = {
  individuo: Individuo3D, hogar: Hogar3D, aldea: Aldea3D, pueblo: Pueblo3D, ciudad: Ciudad3D, pais: Pais3D,
};
const UNO: Partial<Record<IdEscala, string>> = {
  individuo: 'Una persona', hogar: 'Un hogar', aldea: 'Una aldea', pueblo: 'Un pueblo', ciudad: 'Una ciudad', pais: 'Un país',
};
export const esMuneca = (id: string | null) => !!id && id.startsWith('muneca:');
const nada = () => {};

export function Munecas({ escala }: { escala: IdEscala }) {
  const m = MUNECAS[escala];
  return m ? <Anillo m={m} escala={escala} /> : null;
}

function Anillo({ m, escala }: { m: Muneca; escala: IdEscala }) {
  const c = useContext(ContextoMapa)!;
  const Escena = ESCENA[m.de]!;
  const rc = m.s * m.recorte;
  const sitios = useMemo(() => sitiosDe(escala).map(([x, z], i) => {
    // Each copy turned differently, so they read as neighbours and not as clones; a hair higher each, so the land of
    // two countries that touch never flickers.
    const giro = i * 1.7 + 0.4, y = 0.06 + i * 0.015;
    const matriz = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), giro), new THREE.Vector3(m.s, m.s, m.s));
    return { id: `muneca:${i}`, x, z, matriz };
  }), [m, escala]);
  // The pieces the copies now are: their labels stand on the nearest copy, and their area lights the whole ring.
  const piezas = useMemo(() => Object.entries(m.piezas || {}).map(([id, p]) => ({ id, k: masCercana(sitios.map(q => [q.x, q.z] as [number, number]), p) })), [m, sitios]);
  const areasPiezas = useMemo(() => new Set(piezas.flatMap(p => areasDePieza(escala, p.id))), [piezas, escala]);
  const encendido = (!!c.area && areasPiezas.has(c.area)) || (!!c.areaEncima && areasPiezas.has(c.areaEncima)) || piezas.some(p => c.resaltar?.has(p.id) || c.pieza === p.id);
  // The copies are coloured as their own scale is: what the association works on there, in colour; the rest, a model.
  const ctxMini = useMemo(() => ({
    escala: m.de, enMarcha: (id: string) => (c.enMarchaEn ? c.enMarchaEn(m.de, id) : true),
    encima: null, setEncima: nada, areaEncima: null, area: null, pieza: null, elegir: nada, registrar: nada,
  }), [m.de, c.enMarchaEn]);
  // Where the pointer's note stands: above the middle of each copy; and the labels of the pieces they now are.
  useEffect(() => {
    for (const p of sitios) {
      c.registrar(p.id, { pos: new THREE.Vector3(p.x, Math.min(rc * 0.3, 6), p.z), normal: null, etiqueta: `${UNO[m.de]} · entrar`, movil: false });
    }
    for (const p of piezas) {
      const q = sitios[p.k];
      c.registrar(p.id, { pos: new THREE.Vector3(q.x, Math.min(rc * 0.3, 6), q.z), normal: null, etiqueta: UNO[m.de] || '', movil: false });
    }
  }, [sitios, piezas, rc, m.de]);

  // Drawn once, hidden, and repeated: the previous scale is mounted as an invisible template; two frames later (so the
  // pieces that place themselves in their first frame have done so) its meshes are merged by material and repeated
  // with instancing, one instance per copy. Measured on 2026-12-15 in the test harness: drawing the copies one by one
  // cost up to 15,000 draw calls a frame in the city (against 250 for a plain map); repeated, a few hundred. The price:
  // the copies are still (no smoke rising, no bus moving), which at their size nobody sees.
  const molde = useRef<THREE.Group>(null), salida = useRef<THREE.Group>(null);
  const [hechasVersion, setHechasVersion] = useState(0);
  useEffect(() => {
    let vivo = true, hechas: THREE.InstancedMesh[] = [];
    let f2 = 0;
    const f1 = requestAnimationFrame(() => {
      f2 = requestAnimationFrame(() => {
        if (!vivo || !molde.current || !salida.current) return;
        hechas = repetir(molde.current, sitios.map(p => p.matriz), m.recorte);
        for (const o of hechas) salida.current.add(o);
        setHechasVersion(v => v + 1);
      });
    });
    return () => {
      vivo = false; cancelAnimationFrame(f1); cancelAnimationFrame(f2);
      for (const o of hechas) { o.removeFromParent(); if (o.userData.propia) o.geometry.dispose(); o.dispose(); }
    };
  }, [sitios, ctxMini]);

  // With an area chosen that the copies are not part of, they go grey like the other pieces (`apagar`, piezas.tsx).
  const apagadas = !!c.area && !encendido;
  useEffect(() => {
    const g = salida.current; if (!g || !apagadas) return;
    apagar(g, true);
    return () => apagar(g, false);
  }, [apagadas, hechasVersion]);

  return (
    <>
      <group ref={molde} visible={false}>
        <EnMiniatura.Provider value>
          <Ampliar.Provider value={0}>
            <Recorte.Provider value={m.recorte}>
              <ContextoMapa.Provider value={ctxMini}>
                <Escena />
              </ContextoMapa.Provider>
            </Recorte.Provider>
          </Ampliar.Provider>
        </EnMiniatura.Provider>
      </group>
      <Select enabled={encendido}><group ref={salida} /></Select>
      {m.enlaces && <Enlaces sitios={sitios.map(p => [p.x, p.z] as [number, number])} rc={rc} />}
      {/* One invisible drum per copy takes the pointer: cheaper than testing every triangle of every copy, and the
          whole copy is one thing to click. On hover, a yellow ring round its plot (the outline would light them all). */}
      {sitios.map(p => (
        <group key={p.id} position={[p.x, 0, p.z]}>
          <mesh position-y={rc * 0.3} material={TOQUE}
            onPointerOver={e => { e.stopPropagation(); if (e.pointerType === 'mouse') c.setEncima(p.id); document.body.style.cursor = 'pointer'; }}
            onPointerOut={() => { c.setEncima(null); document.body.style.cursor = ''; }}
            onClick={e => { e.stopPropagation(); document.body.style.cursor = ''; c.irEscala?.(m.de); }}>
            <cylinderGeometry args={[rc * 1.03, rc * 1.03, rc * 0.6, 24]} />
          </mesh>
          {c.encima === p.id && (
            <mesh rotation-x={-Math.PI / 2} position-y={0.14} material={ARO}><ringGeometry args={[rc * 1.04, rc * 1.12, 72]} /></mesh>
          )}
        </group>
      ))}
    </>
  );
}

/** Paths from the middle to each copy, and a field in each gap between two copies (none across the road out, east). */
function Enlaces({ sitios, rc }: { sitios: Array<[number, number]>; rc: number }) {
  const CAMPOS = ['#d9c27a', '#86ad5e', '#c9a35c', '#9cbf6a'];
  return (
    <group>
      {sitios.map(([x, z], i) => {
        const d = Math.hypot(x, z), ux = x / d, uz = z / d;
        return <Camino key={`c${i}`} puntos={[[ux * 20, uz * 20], [ux * (d - rc * 0.55), uz * (d - rc * 0.55)]]} ancho={1.6} />;
      })}
      {sitios.map(([x, z], i) => {
        const [x2, z2] = sitios[(i + 1) % sitios.length];
        let a1 = Math.atan2(z, x), a2 = Math.atan2(z2, x2);
        if (a2 < a1) a2 += Math.PI * 2;
        const a = (a1 + a2) / 2;
        if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.3) return null; // the road out
        const d = (Math.hypot(x, z) + Math.hypot(x2, z2)) / 2;
        return <Parche key={`p${i}`} en={[Math.cos(a) * d, 0, Math.sin(a) * d]} ancho={7.5} largo={11} color={CAMPOS[i % CAMPOS.length]} rot={-a} rayas={6} />;
      })}
    </group>
  );
}

const TOQUE = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false });
const ARO = new THREE.MeshBasicMaterial({ color: new THREE.Color('rgb(252,228,56)'), toneMapped: false });

/** Every visible mesh under `raiz`, repeated at each matrix of `copias`: plain meshes merged by material (and shadow
 *  flags) into one instanced mesh each; instanced meshes (trees, blocks) and multi-material ones repeated as they are. */
function repetir(raiz: THREE.Group, copias: THREE.Matrix4[], recorte: number): THREE.InstancedMesh[] {
  raiz.updateWorldMatrix(true, true);
  const inv = raiz.matrixWorld.clone().invert(), n = copias.length;
  const grupos = new Map<string, { material: THREE.Material; sombra: boolean; recibe: boolean; geos: THREE.BufferGeometry[] }>();
  const out: THREE.InstancedMesh[] = [];
  const rel = new THREE.Matrix4(), m = new THREE.Matrix4(), mi = new THREE.Matrix4(), color = new THREE.Color(), c = new THREE.Vector3();
  // Only the copied scene's own place: what stands beyond `recorte` from its middle (its ring of trees, its island's
  // edge) is left out, so a copy is the place itself and not a second island.
  const dentroDe = (x: number, z: number) => Math.hypot(x, z) <= recorte;
  const nueva = (geo: THREE.BufferGeometry, material: THREE.Material | THREE.Material[], cuantas: number, sombra: boolean, recibe: boolean, propia: boolean) => {
    const o = new THREE.InstancedMesh(geo, material, cuantas);
    o.castShadow = sombra; o.receiveShadow = recibe; o.raycast = () => {}; o.userData.propia = propia;
    out.push(o);
    return o;
  };
  raiz.traverse(o => {
    const malla = o as THREE.Mesh;
    if (!malla.isMesh || !visible(o, raiz)) return;
    rel.multiplyMatrices(inv, malla.matrixWorld);
    const im = o as THREE.InstancedMesh;
    if (im.isInstancedMesh) {
      const quedan: number[] = [];
      for (let i = 0; i < im.count; i++) { im.getMatrixAt(i, mi); c.setFromMatrixPosition(m.multiplyMatrices(rel, mi)); if (dentroDe(c.x, c.z)) quedan.push(i); }
      const k = quedan.length;
      if (!k) return;
      const r = nueva(im.geometry, im.material, k * n, im.castShadow, im.receiveShadow, false);
      for (let j = 0; j < n; j++) quedan.forEach((i, q) => {
        im.getMatrixAt(i, mi);
        r.setMatrixAt(j * k + q, m.multiplyMatrices(copias[j], rel).multiply(mi));
        if (im.instanceColor) { im.getColorAt(i, color); r.setColorAt(j * k + q, color); }
      });
      r.computeBoundingSphere();
      return;
    }
    const geo0 = malla.geometry;
    if (!geo0.boundingSphere) geo0.computeBoundingSphere();
    c.copy(geo0.boundingSphere!.center).applyMatrix4(rel);
    if (!dentroDe(c.x, c.z)) return;
    if (Array.isArray(malla.material)) {
      const r = nueva(malla.geometry, malla.material, n, malla.castShadow, malla.receiveShadow, false);
      for (let j = 0; j < n; j++) r.setMatrixAt(j, m.multiplyMatrices(copias[j], rel));
      r.computeBoundingSphere();
      return;
    }
    const material = malla.material as THREE.Material;
    const clave = `${material.uuid}|${malla.castShadow}|${malla.receiveShadow}`;
    let g = grupos.get(clave);
    if (!g) { g = { material, sombra: malla.castShadow, recibe: malla.receiveShadow, geos: [] }; grupos.set(clave, g); }
    g.geos.push(llevar(malla.geometry, rel));
  });
  for (const g of grupos.values()) {
    const geo = mergeGeometries(g.geos);
    for (const x of g.geos) x.dispose();
    if (!geo) continue;
    const r = nueva(geo, g.material, n, g.sombra, g.recibe, true);
    for (let j = 0; j < n; j++) r.setMatrixAt(j, copias[j]);
    r.computeBoundingSphere();
  }
  return out;
}
function visible(o: THREE.Object3D, raiz: THREE.Object3D) {
  for (let x: THREE.Object3D | null = o; x && x !== raiz; x = x.parent) if (!x.visible) return false;
  return true;
}
/** A copy of a geometry with only position, normal and uv, always indexed, moved by `M` (so all can be merged). */
function llevar(geo: THREE.BufferGeometry, M: THREE.Matrix4) {
  const g = new THREE.BufferGeometry();
  const pos = geo.getAttribute('position') as THREE.BufferAttribute;
  g.setAttribute('position', pos.clone());
  const nor = geo.getAttribute('normal') as THREE.BufferAttribute | undefined;
  if (nor) g.setAttribute('normal', nor.clone());
  const uv = geo.getAttribute('uv') as THREE.BufferAttribute | undefined;
  g.setAttribute('uv', uv ? uv.clone() : new THREE.Float32BufferAttribute(new Float32Array(pos.count * 2), 2));
  let indice: number[] | Uint32Array;
  if (geo.index) indice = Uint32Array.from(geo.index.array as ArrayLike<number>);
  else indice = Uint32Array.from({ length: pos.count }, (_, i) => i);
  // A mirrored piece (negative scale) would turn its faces inside out: flip the triangles back.
  if (M.determinant() < 0) for (let i = 0; i + 2 < indice.length; i += 3) { const t = indice[i + 1]; indice[i + 1] = indice[i + 2]; indice[i + 2] = t; }
  g.setIndex(new THREE.BufferAttribute(indice, 1));
  if (!nor) g.computeVertexNormals();
  g.applyMatrix4(M);
  return g;
}
