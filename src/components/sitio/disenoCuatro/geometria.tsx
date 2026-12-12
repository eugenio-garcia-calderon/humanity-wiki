import { memo } from 'react';

// ============================================================================
// DISEÑO 4 · THE SACRED GEOMETRY BEHIND THE CIRCLES (2026-12-12)
// ============================================================================
// Drawn in gold hairlines on the night purple, after the picture Eugenio sent: a large circle meshed with string
// art, circles inside circles, overlapping circles making lenses. Everything is in one 0–100 box centred on 50,50,
// and every line keeps 1 px whatever the scale (`non-scaling-stroke`), so a small copy is as fine as the large one.
//
//  · The outer frame: two rings and 72 ticks, one every 5°, longer every 30°.
//  · String art: 144 points on the outer ring, each joined to the one 120° ahead. The chords wrap an inner circle
//    of half the radius, like the meshes in the picture.
//  · The ring of the areas: its centre line, its inner and outer edges, and a halo round each area slightly larger
//    than the area. Neighbouring halos overlap in small vesicae piscis.
//  · Every area joined to every other: the complete star of the ring (for ten, the stars {10/2}…{10/5} together).
//  · The seed of life round the centre: seven equal circles, six on the rim of the seventh.

const r2 = (n: number) => Math.round(n * 100) / 100;
const en = (r: number, g: number, c = 50) => ({ x: c + r * Math.cos((g * Math.PI) / 180), y: c + r * Math.sin((g * Math.PI) / 180) });

export const ANILLO = 34;   // where the areas' centres are
export const RADIO = 9.6;   // an area's circle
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
  for (let g = 0; g < 360; g += 5) {
    const largo = g % 30 === 0 ? 1.6 : 0.8;
    const a = en(47.2, g), b = en(47.2 + largo, g);
    d += `M${r2(a.x)} ${r2(a.y)}L${r2(b.x)} ${r2(b.y)}`;
  }
  return d;
}

/** The figure behind the areas. `angulos`: where each area sits (degrees). `semilla`: the seed of life at the centre
 *  (it fades when the principles open over it). */
export const Geometria = memo(function Geometria({ angulos, semilla = true }: { angulos: number[]; semilla?: boolean }) {
  const centros = angulos.map(g => en(ANILLO, g));
  let estrella = '';
  for (let i = 0; i < centros.length; i++) for (let j = i + 1; j < centros.length; j++) estrella += `M${r2(centros[i].x)} ${r2(centros[i].y)}L${r2(centros[j].x)} ${r2(centros[j].y)}`;
  const linea = { fill: 'none', vectorEffect: 'non-scaling-stroke' as const, strokeLinecap: 'round' as const };
  return (
    <svg viewBox="0 0 100 100" aria-hidden className="pointer-events-none absolute inset-0 h-full w-full overflow-visible">
      <g className="stroke-[var(--oro)]">
        {/* The frame */}
        <circle cx={50} cy={50} r={49} {...linea} strokeWidth={1.2} opacity={0.7} />
        <circle cx={50} cy={50} r={47.2} {...linea} strokeWidth={0.8} opacity={0.4} />
        <path d={marcas()} {...linea} strokeWidth={0.8} opacity={0.45} />
        {/* String art: the mesh round the ring */}
        <path d={cuerdas(144, 47.2, 48)} {...linea} strokeWidth={0.5} opacity={0.2} />
        {/* The ring of the areas */}
        <circle cx={50} cy={50} r={ANILLO} {...linea} strokeWidth={0.7} strokeDasharray="1 5" opacity={0.55} />
        <circle cx={50} cy={50} r={ANILLO + RADIO + 1.2} {...linea} strokeWidth={0.6} opacity={0.3} />
        <circle cx={50} cy={50} r={ANILLO - RADIO - 1.2} {...linea} strokeWidth={0.6} opacity={0.3} />
        {centros.map((c, i) => <circle key={i} cx={r2(c.x)} cy={r2(c.y)} r={RADIO * 1.3} {...linea} strokeWidth={0.7} opacity={0.35} />)}
        {/* Every area joined to every other */}
        <path d={estrella} {...linea} strokeWidth={0.55} opacity={0.24} />
        {/* The seed of life */}
        <g className="transition-opacity duration-500" opacity={semilla ? 0.5 : 0}>
          <circle cx={50} cy={50} r={SEMILLA} {...linea} strokeWidth={0.8} />
          {[0, 60, 120, 180, 240, 300].map(g => { const c = en(SEMILLA, g - 90); return <circle key={g} cx={r2(c.x)} cy={r2(c.y)} r={SEMILLA} {...linea} strokeWidth={0.8} />; })}
          <circle cx={50} cy={50} r={SEMILLA * 2} {...linea} strokeWidth={1} />
        </g>
      </g>
    </svg>
  );
});

/** The figure inside an open area: the projects' centres joined to each other and to the heart, a mesh round the
 *  rim, and a seed of life round the heart. Same 0–100 box, the area's circle being the whole box. */
export const GeometriaInterior = memo(function GeometriaInterior({ centros, nucleo }: { centros: Array<{ x: number; y: number }>; nucleo: number }) {
  let estrella = '', rayos = '';
  for (let i = 0; i < centros.length; i++) {
    rayos += `M50 50L${r2(centros[i].x)} ${r2(centros[i].y)}`;
    for (let j = i + 1; j < centros.length; j++) estrella += `M${r2(centros[i].x)} ${r2(centros[i].y)}L${r2(centros[j].x)} ${r2(centros[j].y)}`;
  }
  const linea = { fill: 'none', vectorEffect: 'non-scaling-stroke' as const, strokeLinecap: 'round' as const };
  return (
    <svg viewBox="0 0 100 100" aria-hidden className="pointer-events-none absolute inset-0 h-full w-full overflow-visible">
      <g className="stroke-[var(--oro)]">
        <circle cx={50} cy={50} r={46.5} {...linea} strokeWidth={0.7} opacity={0.4} />
        <path d={cuerdas(96, 46.5, 32)} {...linea} strokeWidth={0.5} opacity={0.16} />
        <path d={estrella} {...linea} strokeWidth={0.6} opacity={0.3} />
        <path d={rayos} {...linea} strokeWidth={0.8} opacity={0.4} />
        <circle cx={50} cy={50} r={nucleo} {...linea} strokeWidth={0.8} opacity={0.5} />
        {[0, 60, 120, 180, 240, 300].map(g => { const c = en(nucleo, g - 90); return <circle key={g} cx={r2(c.x)} cy={r2(c.y)} r={nucleo} {...linea} strokeWidth={0.7} opacity={0.28} />; })}
      </g>
    </svg>
  );
});
