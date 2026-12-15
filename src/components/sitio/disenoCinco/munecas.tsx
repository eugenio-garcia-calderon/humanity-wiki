import { useContext, useEffect, useMemo, useRef, type ReactElement } from 'react';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Ampliar, ContextoMapa, EnMiniatura } from './piezas';
import { Aldea3D, Pueblo3D } from './Escenas';
import { CONTINENTE, Ciudad3D, Hogar3D, Individuo3D, PAIS, Pais3D } from './Escenas2';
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
  /** How many copies. */
  n: number;
  /** Their size against their own map. */
  s: number;
  /** The radius of the copied scene at full size (its island, or its land for a country). */
  radio: number;
  /** The edge of this scale's own scene at angle `t` (world x = cos t, z = sin t). */
  borde: (t: number) => number;
  /** Air between the scene's edge and the copies, and outside them. */
  hueco: number;
  /** Where the first copy stands, so none sits right behind the centre from the camera. */
  giro: number;
};
const fijo = (r: number) => () => r;
export const MUNECAS: Partial<Record<IdEscala, Muneca>> = {
  hogar: { de: 'individuo', n: 5, s: 0.34, radio: 14, borde: fijo(24), hueco: 0.8, giro: 0.35 },
  aldea: { de: 'hogar', n: 6, s: 0.3, radio: 24, borde: fijo(40), hueco: 1, giro: 0.2 },
  pueblo: { de: 'aldea', n: 6, s: 0.27, radio: 40, borde: fijo(70), hueco: 1.5, giro: 0.45 },
  ciudad: { de: 'pueblo', n: 7, s: 0.23, radio: 70, borde: fijo(110), hueco: 2, giro: 0.1 },
  // Clear of the port (8°) and of the boats' lane in the country, of the cables (west) and the offshore wind (north) in
  // the continent.
  pais: { de: 'ciudad', n: 7, s: 0.17, radio: 110, borde: PAIS, hueco: 3, giro: 0.45 },
  continente: { de: 'pais', n: 8, s: 0.14, radio: 165, borde: CONTINENTE, hueco: 3, giro: 0.39 },
};
/** How much the ground of a scale grows to hold its ring. */
export function ampliacion(escala: IdEscala) {
  const m = MUNECAS[escala];
  return m ? 2 * m.s * m.radio + 2 * m.hueco : 0;
}
/** How much farther the camera stands to take the ring in: a little less than the ground grew, so the scale's own
 *  centre keeps most of its size and the nearest copies may touch the bottom edge. */
export function alejamiento(escala: IdEscala) {
  const m = MUNECAS[escala];
  if (!m) return 1;
  let b = 0;
  for (let i = 0; i < 36; i++) b += m.borde((i / 36) * Math.PI * 2) / 36;
  return 1 + 0.85 * (ampliacion(escala) / b);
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
  return m ? <Anillo m={m} /> : null;
}

function Anillo({ m }: { m: Muneca }) {
  const c = useContext(ContextoMapa)!;
  const Escena = ESCENA[m.de]!;
  const rc = m.s * m.radio;
  const sitios = useMemo(() => Array.from({ length: m.n }, (_, i) => {
    const t = m.giro + (i / m.n) * Math.PI * 2, d = m.borde(t) + m.hueco + rc, x = Math.cos(t) * d, z = Math.sin(t) * d, giro = i * 1.7 + 0.4;
    const matriz = new THREE.Matrix4().compose(new THREE.Vector3(x, 0.06, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), giro), new THREE.Vector3(m.s, m.s, m.s));
    return { id: `muneca:${i}`, x, z, matriz };
  }), [m, rc]);
  // The copies are coloured as their own scale is: what the association works on there, in colour; the rest, a model.
  const ctxMini = useMemo(() => ({
    escala: m.de, enMarcha: (id: string) => (c.enMarchaEn ? c.enMarchaEn(m.de, id) : true),
    encima: null, setEncima: nada, areaEncima: null, area: null, pieza: null, elegir: nada, registrar: nada,
  }), [m.de, c.enMarchaEn]);
  // Where the pointer's note stands: above the middle of each copy.
  useEffect(() => {
    for (const p of sitios) {
      c.registrar(p.id, { pos: new THREE.Vector3(p.x, rc * 0.45, p.z), normal: null, etiqueta: `${UNO[m.de]} · entrar`, movil: false });
    }
  }, [sitios, rc, m.de]);

  // Drawn once, hidden, and repeated: the previous scale is mounted as an invisible template; two frames later (so the
  // pieces that place themselves in their first frame have done so) its meshes are merged by material and repeated
  // with instancing, one instance per copy. Measured on 2026-12-15 in the test harness: drawing the copies one by one
  // cost up to 15,000 draw calls a frame in the city (against 250 for a plain map); repeated, a few hundred. The price:
  // the copies are still (no smoke rising, no bus moving), which at their size nobody sees.
  const molde = useRef<THREE.Group>(null), salida = useRef<THREE.Group>(null);
  useEffect(() => {
    let vivo = true, hechas: THREE.InstancedMesh[] = [];
    let f2 = 0;
    const f1 = requestAnimationFrame(() => {
      f2 = requestAnimationFrame(() => {
        if (!vivo || !molde.current || !salida.current) return;
        hechas = repetir(molde.current, sitios.map(p => p.matriz));
        for (const o of hechas) salida.current.add(o);
      });
    });
    return () => {
      vivo = false; cancelAnimationFrame(f1); cancelAnimationFrame(f2);
      for (const o of hechas) { o.removeFromParent(); if (o.userData.propia) o.geometry.dispose(); o.dispose(); }
    };
  }, [sitios, ctxMini]);

  return (
    <>
      <group ref={molde} visible={false}>
        <EnMiniatura.Provider value>
          <Ampliar.Provider value={0}>
            <ContextoMapa.Provider value={ctxMini}>
              <Escena />
            </ContextoMapa.Provider>
          </Ampliar.Provider>
        </EnMiniatura.Provider>
      </group>
      <group ref={salida} />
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

const TOQUE = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false });
const ARO = new THREE.MeshBasicMaterial({ color: new THREE.Color('rgb(252,228,56)'), toneMapped: false });

/** Every visible mesh under `raiz`, repeated at each matrix of `copias`: plain meshes merged by material (and shadow
 *  flags) into one instanced mesh each; instanced meshes (trees, blocks) and multi-material ones repeated as they are. */
function repetir(raiz: THREE.Group, copias: THREE.Matrix4[]): THREE.InstancedMesh[] {
  raiz.updateWorldMatrix(true, true);
  const inv = raiz.matrixWorld.clone().invert(), n = copias.length;
  const grupos = new Map<string, { material: THREE.Material; sombra: boolean; recibe: boolean; geos: THREE.BufferGeometry[] }>();
  const out: THREE.InstancedMesh[] = [];
  const rel = new THREE.Matrix4(), m = new THREE.Matrix4(), mi = new THREE.Matrix4(), color = new THREE.Color();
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
      const k = im.count;
      const r = nueva(im.geometry, im.material, k * n, im.castShadow, im.receiveShadow, false);
      for (let j = 0; j < n; j++) for (let i = 0; i < k; i++) {
        im.getMatrixAt(i, mi);
        r.setMatrixAt(j * k + i, m.multiplyMatrices(copias[j], rel).multiply(mi));
        if (im.instanceColor) { im.getColorAt(i, color); r.setColorAt(j * k + i, color); }
      }
      r.computeBoundingSphere();
      return;
    }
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
