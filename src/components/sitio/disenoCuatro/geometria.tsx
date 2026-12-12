import { memo } from 'react';

// ============================================================================
// DISEÑO 4 · THE SACRED GEOMETRY BEHIND THE CIRCLES (2026-12-12)
// ============================================================================
// Drawn in gold hairlines on the night purple, after the picture Eugenio sent: a large circle meshed with string
// art, circles inside circles, overlapping circles making lenses. Everything is in one 0–100 box centred on 50,50,
// and every line keeps 1 px whatever the scale (`non-scaling-stroke`), so a small copy is as fine as the large one.
//
//  · The outer frame: one ring and 36 ticks, one every 10°, longer every 30°.
//  · String art: 72 points on the outer ring, each joined to the one 120° ahead. The chords wrap an inner circle
//    of half the radius, like the meshes in the picture.
//  · The ring of the areas: its centre line and a halo round each area slightly larger than the area. Neighbouring
//    halos overlap in small vesicae piscis.
//  · The star of the ring: each area joined to the third one on (for ten, the decagram {10/3}).
//  · The seed of life round the centre: seven equal circles, six on the rim of the seventh.
// 2026-12-12 (later), Eugenio: «pon un poco menos de trazos y de líneas… me gustan, pero disminúyelas»: about half of
// the first version (the second ring and the ring's edges gone, half the ticks and the mesh, one star instead of all).
// The same inside an open area: half the mesh, the projects joined to their neighbours only.

const r2 = (n: number) => Math.round(n * 100) / 100;
const en = (r: number, g: number, c = 50) => ({ x: c + r * Math.cos((g * Math.PI) / 180), y: c + r * Math.sin((g * Math.PI) / 180) });

export const ANILLO = 34;   // where the areas' centres are
export const RADIO = 9.6;   // an area's circle, with ten areas or fewer
/** An area's circle for `n` areas: neighbours never touch (11 areas since 2026-12-12, with «Relaciones»). */
export const radioDe = (n: number) => Math.min(RADIO, ANILLO * Math.sin(Math.PI / Math.max(n, 2)) * 0.94);
export const SEMILLA = 8.6; // the seed of life's circles

function cuerdas(n: number, r: number, salto: number) {
  let d = '';
  for (let i = 0; i < n; i++) {
    const a = en(r, (i * 360) / n - 90), b = en(r, ((i + salto) * 360) / n - 90);
    d += `M${r2(a.x)} ${r2(a.y)}L${r2(b.x)} ${r2(b.y)}`;
  }
  return d;
}

function marcas() {
  let d = '';
  for (let g = 0; g < 360; g += 10) {
    const largo = g % 30 === 0 ? 1.6 : 0.8;
    const a = en(47.2, g), b = en(47.2 + largo, g);
    d += `M${r2(a.x)} ${r2(a.y)}L${r2(b.x)} ${r2(b.y)}`;
  }
  return d;
}

/** The figure behind the areas. `angulos`: where each area sits (degrees). `semilla`: the seed of life at the centre
 *  (it fades when the principles open over it). */
export const Geometria = memo(function Geometria({ angulos, semilla = true }: { angulos: number[]; semilla?: boolean }) {
  const radio = radioDe(angulos.length);
  const centros = angulos.map(g => en(ANILLO, g));
  // Each area to the third one on: a single star polygon (with fewer than seven, to the next but one).
  const salto = centros.length >= 7 ? 3 : 2;
  let estrella = '';
  if (centros.length > 3) for (let i = 0; i < centros.length; i++) {
    const a = centros[i], b = centros[(i + salto) % centros.length];
    estrella += `M${r2(a.x)} ${r2(a.y)}L${r2(b.x)} ${r2(b.y)}`;
  }
  const linea = { fill: 'none', vectorEffect: 'non-scaling-stroke' as const, strokeLinecap: 'round' as const };
  return (
    <svg viewBox="0 0 100 100" aria-hidden className="pointer-events-none absolute inset-0 h-full w-full overflow-visible">
      <g className="stroke-[var(--oro)]">
        {/* The frame */}
        <circle cx={50} cy={50} r={49} {...linea} strokeWidth={1.2} opacity={0.7} />
        <path d={marcas()} {...linea} strokeWidth={0.8} opacity={0.45} />
        {/* String art: the mesh round the ring */}
        <path d={cuerdas(72, 47.2, 24)} {...linea} strokeWidth={0.5} opacity={0.22} />
        {/* The ring of the areas */}
        <circle cx={50} cy={50} r={ANILLO} {...linea} strokeWidth={0.7} strokeDasharray="1 5" opacity={0.55} />
        {centros.map((c, i) => <circle key={i} cx={r2(c.x)} cy={r2(c.y)} r={radio * 1.3} {...linea} strokeWidth={0.7} opacity={0.35} />)}
        {/* The star of the ring */}
        <path d={estrella} {...linea} strokeWidth={0.6} opacity={0.3} />
        {/* The seed of life */}
        <g className="transition-opacity duration-500" opacity={semilla ? 0.5 : 0}>
          <circle cx={50} cy={50} r={SEMILLA} {...linea} strokeWidth={0.8} />
          {[0, 60, 120, 180, 240, 300].map(g => { const c = en(SEMILLA, g - 90); return <circle key={g} cx={r2(c.x)} cy={r2(c.y)} r={SEMILLA} {...linea} strokeWidth={0.8} />; })}
        </g>
      </g>
    </svg>
  );
});

/** The figure inside an open area: the projects' centres joined to their neighbours and to the heart, a mesh round
 *  the rim, and a seed of life round the heart. Same 0–100 box, the area's circle being the whole box. */
export const GeometriaInterior = memo(function GeometriaInterior({ centros, nucleo }: { centros: Array<{ x: number; y: number }>; nucleo: number }) {
  let estrella = '', rayos = '';
  for (let i = 0; i < centros.length; i++) {
    rayos += `M50 50L${r2(centros[i].x)} ${r2(centros[i].y)}`;
    const b = centros[(i + 1) % centros.length];
    if (centros.length > 2) estrella += `M${r2(centros[i].x)} ${r2(centros[i].y)}L${r2(b.x)} ${r2(b.y)}`;
  }
  const linea = { fill: 'none', vectorEffect: 'non-scaling-stroke' as const, strokeLinecap: 'round' as const };
  return (
    <svg viewBox="0 0 100 100" aria-hidden className="pointer-events-none absolute inset-0 h-full w-full overflow-visible">
      <g className="stroke-[var(--oro)]">
        <circle cx={50} cy={50} r={46.5} {...linea} strokeWidth={0.7} opacity={0.4} />
        <path d={cuerdas(48, 46.5, 16)} {...linea} strokeWidth={0.5} opacity={0.18} />
        <path d={estrella} {...linea} strokeWidth={0.6} opacity={0.3} />
        <path d={rayos} {...linea} strokeWidth={0.8} opacity={0.4} />
        <circle cx={50} cy={50} r={nucleo} {...linea} strokeWidth={0.8} opacity={0.5} />
        {[0, 60, 120, 180, 240, 300].map(g => { const c = en(nucleo, g - 90); return <circle key={g} cx={r2(c.x)} cy={r2(c.y)} r={nucleo} {...linea} strokeWidth={0.7} opacity={0.28} />; })}
      </g>
    </svg>
  );
});
