// ============================================================================
// DISEÑO 3 · LOS EMBLEMAS DE LOS PÉTALOS Y DE LOS PRINCIPIOS (2026-12-12, segunda versión)
// ============================================================================
// Eugenio, on the first version: «Haz que las ilustraciones… sean mucho más simples. Que no aparezcan ilustraciones
// cortadas por la forma del pétalo… cuando pones movilidad, energía, no pongas el icono, pon solo la palabra… más
// grande y centrada en el pétalo. Y que el dibujo sea alrededor de esa palabra, que esté integrado… y que al
// traducirlo funcione bien… los colores acordes a los colores del logo… menos colores… morado y amarillo… el verde
// en algún momento, de forma más simple».
//
// So each area is an emblem drawn inside a circle (drawn in −50…50, shown through −41…41 so it fills the head): the
// word goes in the middle band (y −11…11,
// written in HTML on top, so the site's translator can change it and it can shrink to fit), the motif rises above
// it and its ground lies below it. Nothing touches the circle's edge, so nothing is ever cut by the petal. Three
// inks: the logo's purple and yellow (`--morado`, `--amarillo`, set by PortadaDisenoTres) and one green for plants.

import type { ReactElement } from 'react';

// Literal classes, for Tailwind.
const M = 'stroke-[var(--morado)]';
const FM = 'fill-[var(--morado)]';
const FY = 'fill-[var(--amarillo)]';
const FV = 'fill-[var(--verde)]';
const SV = 'stroke-[var(--verde)]';
const FB = 'fill-white';
const trazo = { strokeWidth: 2.4, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
const r1 = (n: number) => Math.round(n * 10) / 10;

function Suelo({ y = 22, ancho = 26 }: { y?: number; ancho?: number }) {
  return <path d={`M${-ancho},${y} C${-ancho / 2},${y - 2.5} ${ancho / 2},${y - 2.5} ${ancho},${y}`} fill="none" className={M} {...trazo} />;
}

/** Energía: the sun rising behind the word; a panel and a wind turbine on the ground. */
function Energia() {
  return (
    <g>
      {[-160, -125, -90, -55, -20].map(a => {
        const t = (a * Math.PI) / 180;
        return <line key={a} x1={r1(Math.cos(t) * 13)} y1={r1(-17 + Math.sin(t) * 13)} x2={r1(Math.cos(t) * 18)} y2={r1(-17 + Math.sin(t) * 18)} className={M} {...trazo} />;
      })}
      <path d="M-9.5,-14 A9.5,9.5 0 0 1 9.5,-14 Z" className={`${FY} ${M}`} {...trazo} />
      <Suelo y={24} />
      <path d="M-21,22 L-17,15 H-6 L-10,22 Z" className={FM} />
      <path d="M-19,18.5 H-8" className="stroke-[var(--amarillo)]" strokeWidth={1} />
      <path d="M14,22 V12" className={M} {...trazo} />
      <path d="M14,12 L14,5 M14,12 L20,15 M14,12 L8,15" className={M} {...trazo} />
    </g>
  );
}

/** Movilidad: a drop-shaped car above the word, the road below. */
function Movilidad() {
  return (
    <g>
      <path d="M-19,-15 C-19,-24 -9,-30 2,-29 C11,-28 17,-21 19,-15 Z" className={`${FB} ${M}`} {...trazo} />
      <path d="M-8,-21 C-5,-25 1,-26 6,-25 L8,-21 Z" className={FY} />
      <circle cx={-10} cy={-14.5} r={3.4} className={FM} />
      <circle cx={10} cy={-14.5} r={3.4} className={FM} />
      <path d="M-24,20 C-10,17 10,17 24,20" fill="none" className={M} {...trazo} />
      <path d="M-15,26 h5 M-2.5,25.5 h5 M10,26 h5" className={M} {...trazo} />
    </g>
  );
}

/** Política: two voices above the word, people in a circle below it. */
function Politica() {
  return (
    <g>
      <path d="M-22,-31 h17 a3,3 0 0 1 3,3 v7 a3,3 0 0 1 -3,3 h-9 l-4,4 v-4 h-4 a3,3 0 0 1 -3,-3 v-7 a3,3 0 0 1 3,-3z" className={`${FY} ${M}`} {...trazo} />
      <path d="M5,-27 h14 a3,3 0 0 1 3,3 v6 a3,3 0 0 1 -3,3 h-3 v3.5 l-4,-3.5 h-7 a3,3 0 0 1 -3,-3 v-6 a3,3 0 0 1 3,-3z" className={`${FB} ${M}`} {...trazo} />
      {[-18, -9, 0, 9, 18].map((x, i) => (
        <g key={x}>
          <circle cx={x} cy={r1(18 + Math.abs(i - 2) * -1.2)} r={3} className={i % 2 ? FY : FM} />
          <path d={`M${x - 4},${r1(28 - Math.abs(i - 2) * 1.2)} a4,4 0 0 1 8,0`} fill="none" className={M} {...trazo} />
        </g>
      ))}
    </g>
  );
}

/** Economía: coins below the word, a sprout growing out of them above it. */
function Economia() {
  return (
    <g>
      <path d="M0,-13 V-31" className={SV} {...trazo} />
      <path d="M0,-21 C-7,-21 -11,-25 -12,-31 C-5,-31 -1,-27 0,-21z" className={FV} />
      <path d="M0,-25 C7,-25 11,-29 12,-35 C5,-35 1,-31 0,-25z" className={FV} />
      {[26, 21, 16].map(y => <ellipse key={y} cx={0} cy={y} rx={11} ry={3.4} className={`${FY} ${M}`} strokeWidth={2} />)}
    </g>
  );
}

/** Vivienda: a house with a round roof and a tree above the word; the ground below. */
function Vivienda() {
  return (
    <g>
      <rect x={-12} y={-24} width={18} height={11} rx={1.5} className={`${FB} ${M}`} {...trazo} />
      <path d="M-15,-23 Q-3,-37 9,-23z" className={FM} />
      <rect x={-8} y={-21} width={4.5} height={4.5} rx={1} className={FY} />
      <path d="M17,-13 V-20" className={M} {...trazo} />
      <circle cx={17} cy={-24} r={5.5} className={FV} />
      <Suelo y={20} />
      <path d="M-14,25 l2,-3 2,3 M6,25 l2,-3 2,3" fill="none" className={SV} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
}

/** Agricultura: a fruit tree above the word, furrows with sprouts below. */
function Agricultura() {
  return (
    <g>
      <path d="M0,-13 V-21" className={M} {...trazo} />
      <circle cx={0} cy={-28} r={9} className={FV} />
      <circle cx={-4} cy={-29} r={1.8} className={FY} />
      <circle cx={4} cy={-25} r={1.8} className={FY} />
      <circle cx={3} cy={-32} r={1.8} className={FY} />
      {[17, 23, 29].map((y, i) => <path key={y} d={`M${-24 + i * 3},${y} C-8,${y - 2} 8,${y - 2} ${24 - i * 3},${y}`} fill="none" className={M} {...trazo} />)}
      {[-12, 0, 12].map(x => <path key={x} d={`M${x},16 c-2,-2 -3,-4 -3,-6 c2,0 3,2 3,6z M${x},16 c2,-2 3,-4 3,-6 c-2,0 -3,2 -3,6z`} className={FV} />)}
    </g>
  );
}

/** Salud: a heart above the word, a heartbeat below it. */
function Salud() {
  return (
    <g>
      <path d="M0,-13 C-10,-19 -14,-23.5 -14,-28 C-14,-32 -11,-35 -7,-35 C-4,-35 -1.5,-33 0,-30.5 C1.5,-33 4,-35 7,-35 C11,-35 14,-32 14,-28 C14,-23.5 10,-19 0,-13z" className={`${FY} ${M}`} {...trazo} />
      <path d="M0,-30 V-20 M-5,-25 H5" className={M} strokeWidth={2.4} strokeLinecap="round" />
      <path d="M-26,20 H-10 L-6,13 L-1,27 L3,17 L6,20 H26" fill="none" className={M} {...trazo} />
    </g>
  );
}

/** Cultura y conciencia: someone in meditation, with a halo, above the word; an open book below. */
function Conciencia() {
  return (
    <g>
      <path d="M-12,-27 A12,12 0 0 1 12,-27" fill="none" className="stroke-[var(--amarillo)]" strokeWidth={3} strokeLinecap="round" />
      <circle cx={0} cy={-27} r={3.6} className={FM} />
      <path d="M-6,-13 C-6,-19 -3.5,-22 0,-22 C3.5,-22 6,-19 6,-13z" className={FM} />
      <path d="M-13,-13 C-8,-16.5 8,-16.5 13,-13" fill="none" className={M} {...trazo} />
      <path d="M0,17 C-5,14 -13,14 -19,17 V28 C-13,25 -5,25 0,28 C5,25 13,25 19,28 V17 C13,14 5,14 0,17z" className={`${FB} ${M}`} {...trazo} />
      <path d="M0,17 V28" className={M} strokeWidth={2} />
    </g>
  );
}

/** Seguridad: a dove with an olive branch above the word, two hands holding a heart below. */
function Seguridad() {
  return (
    <g>
      <path d="M-15,-20 C-9,-24 -1,-24 5,-21 C8,-24 11,-26 15,-25 C13,-23.6 12,-22 12,-20 C8,-15 -6,-14 -15,-20z" className={`${FB} ${M}`} {...trazo} />
      <path d="M-5,-21.5 C-3,-30 3,-33 8,-32 C4,-29 2,-26 2,-22" className={`${FB} ${M}`} {...trazo} />
      <path d="M15,-23 C18,-21 19,-18 18,-15" fill="none" className={SV} strokeWidth={1.8} strokeLinecap="round" />
      <ellipse cx={19.5} cy={-19} rx={2.4} ry={1.2} className={FV} transform="rotate(60 19.5 -19)" />
      <path d="M-20,18 C-17,26 -8,29 0,29 C8,29 17,26 20,18" fill="none" className={M} {...trazo} />
      <path d="M0,25 C-5,21.5 -6.5,19.5 -6.5,17.5 C-6.5,15.8 -5.2,14.6 -3.6,14.6 C-2.3,14.6 -1,15.3 0,16.6 C1,15.3 2.3,14.6 3.6,14.6 C5.2,14.6 6.5,15.8 6.5,17.5 C6.5,19.5 5,21.5 0,25z" className={FY} />
    </g>
  );
}

/** Informática: a network of open knowledge above the word, an open laptop below it. */
function Informatica() {
  const nodos = [[-17, -18], [-8, -29], [8, -29], [17, -18], [0, -19]];
  return (
    <g>
      {[[0, 1], [1, 2], [2, 3], [0, 4], [1, 4], [2, 4], [3, 4]].map(([a, b], i) => (
        <line key={i} x1={nodos[a][0]} y1={nodos[a][1]} x2={nodos[b][0]} y2={nodos[b][1]} className={M} strokeWidth={2} strokeLinecap="round" />
      ))}
      {nodos.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i === 4 ? 4 : 3} className={`${i === 4 ? FY : FB} ${M}`} strokeWidth={2} />)}
      <rect x={-14} y={14} width={28} height={11} rx={1.5} className={`${FB} ${M}`} {...trazo} />
      <path d="M-20,28 H20" className={M} {...trazo} />
      <path d="M-8,18 h10 M-8,21.5 h6" className="stroke-[var(--amarillo)]" strokeWidth={2} strokeLinecap="round" />
    </g>
  );
}

/** Relaciones: a heart where two rings meet above the word, two hands reaching each other below. */
function Relaciones() {
  return (
    <g>
      <circle cx={-7} cy={-21} r={9} fill="none" className={M} {...trazo} />
      <circle cx={7} cy={-21} r={9} fill="none" className={M} {...trazo} />
      <path d="M0,-17.5 C-1.6,-20.4 -6,-20 -6,-16.4 C-6,-13.4 -2.4,-11.3 0,-9.4 C2.4,-11.3 6,-13.4 6,-16.4 C6,-20 1.6,-20.4 0,-17.5z" className={`${FY} ${M}`} strokeWidth={1.8} strokeLinejoin="round" />
      <path d="M-24,21 C-17,19 -11,18 -4,19.5" fill="none" className={M} {...trazo} />
      <path d="M24,21 C17,19 11,18 4,19.5" fill="none" className={M} {...trazo} />
      <circle cx={-2.5} cy={19.5} r={2.6} className={FM} />
      <circle cx={2.5} cy={19.5} r={2.6} className={FY} />
      <Suelo y={27} ancho={20} />
    </g>
  );
}

/** Educación: three levels of knowledge joined above the word, an open book below. */
function Educacion() {
  const nodos: Array<[number, number, number, string]> = [[0, -33, 3.4, FY], [-11, -24, 2.8, FM], [11, -24, 2.8, FM], [-18, -15.5, 2.3, FB], [-4, -15.5, 2.3, FB], [4, -15.5, 2.3, FB], [18, -15.5, 2.3, FB]];
  return (
    <g>
      <path d="M0,-33 L-11,-24 M0,-33 L11,-24 M-11,-24 L-18,-15.5 M-11,-24 L-4,-15.5 M11,-24 L4,-15.5 M11,-24 L18,-15.5" fill="none" className={M} strokeWidth={1.8} strokeLinecap="round" />
      {nodos.map(([x, y, r, f]) => <circle key={`${x},${y}`} cx={x} cy={y} r={r} className={`${f} ${M}`} strokeWidth={1.6} />)}
      <path d="M0,17 C-6,13.5 -15,13.2 -22,15 L-22,27 C-15,25.2 -6,25.5 0,29 C6,25.5 15,25.2 22,27 L22,15 C15,13.2 6,13.5 0,17 Z" className={`${FB} ${M}`} {...trazo} />
      <path d="M0,17 L0,29" className={M} {...trazo} />
      <path d="M-17,19 C-12,18.2 -7,18.6 -4,20 M17,19 C12,18.2 7,18.6 4,20" fill="none" className={M} strokeWidth={1.4} strokeLinecap="round" opacity={0.6} />
    </g>
  );
}

const EMBLEMAS: Record<string, () => ReactElement> = {
  energia: Energia, movilidad: Movilidad, politica: Politica, economia: Economia, vivienda: Vivienda,
  agricultura: Agricultura, salud: Salud, conciencia: Conciencia, seguridad: Seguridad, informatica: Informatica,
  relaciones: Relaciones, educacion: Educacion,
};

/** The emblem of an area, filling its (square) box. The word is not here: it is written on top, in HTML. */
export function EmblemaArea({ area }: { area: string }) {
  const Dibujo = EMBLEMAS[area] || Informatica;
  return (
    <svg viewBox="-41 -41 82 82" className="h-full w-full overflow-visible" aria-hidden="true">
      <Dibujo />
    </svg>
  );
}

// ── The principles: the same inks, one small picture each (viewBox 0 0 100 56) ──

function Escalas() {
  return (
    <g>
      {[10, 18, 26, 34, 42].map((r, i) => (
        <path key={r} d={`M${50 - r},50 A${r},${r} 0 0 1 ${50 + r},50`} fill="none" className={i === 4 ? SV : M} strokeWidth={i === 4 ? 3 : 2} strokeLinecap="round" opacity={i === 4 ? 1 : 1 - i * 0.12} />
      ))}
      <circle cx={50} cy={44} r={3.4} className={FY} />
      <path d="M50,47.5 V52" className={M} strokeWidth={2.4} strokeLinecap="round" />
    </g>
  );
}
function Naturaleza() {
  return (
    <g>
      <path d="M22,50 C40,44 60,44 78,50" fill="none" className={M} {...trazo} />
      <path d="M38,46 C30,36 32,22 46,14 C52,26 50,38 38,46z" className={FV} />
      <path d="M38,46 C40,36 42,28 46,16" fill="none" className="stroke-white" strokeWidth={1.4} strokeLinecap="round" />
      <rect x={54} y={34} width={14} height={10} rx={1.5} className={`${FB} ${M}`} {...trazo} />
      <path d="M52,35 L61,26 L70,35z" className={FM} />
      <rect x={57} y={37} width={3.6} height={3.6} rx={0.8} className={FY} />
    </g>
  );
}
function Paz() {
  return (
    <g>
      <path d="M30,32 C38,26 50,26 58,30 C62,26 67,24 72,25 C70,27 69,29 69,32 C63,40 42,41 30,32z" className={`${FB} ${M}`} {...trazo} />
      <path d="M44,30 C46,19 54,15 61,16 C56,20 53,24 53,30" className={`${FB} ${M}`} {...trazo} />
      <path d="M71,29 C75,32 76,36 74,40" fill="none" className={SV} strokeWidth={2} strokeLinecap="round" />
      <ellipse cx={76.5} cy={34} rx={3} ry={1.5} className={FV} transform="rotate(60 76.5 34)" />
      <path d="M26,48 C40,44 60,44 74,48" fill="none" className="stroke-[var(--amarillo)]" strokeWidth={3} strokeLinecap="round" />
    </g>
  );
}
function Oportunidades() {
  return (
    <g>
      <rect x={30} y={42} width={13} height={8} rx={1} className={FM} />
      <rect x={44} y={34} width={13} height={16} rx={1} className={FM} />
      <rect x={58} y={26} width={13} height={24} rx={1} className={FM} />
      {[[36.5, 34], [50.5, 26], [64.5, 18]].map(([x, y], i) => (
        <g key={i}>
          <circle cx={x} cy={y - 4} r={2.6} className={FY} />
          <path d={`M${x - 3},${y + 3} a3,3 0 0 1 6,0`} fill="none" className="stroke-[var(--amarillo)]" strokeWidth={2.4} strokeLinecap="round" />
        </g>
      ))}
    </g>
  );
}

const PRINCIPIOS: Record<string, () => ReactElement> = { escalas: Escalas, naturaleza: Naturaleza, paz: Paz, oportunidades: Oportunidades };

export function EmblemaPrincipio({ icono }: { icono?: string }) {
  const Dibujo = PRINCIPIOS[icono || ''] || Escalas;
  return (
    <svg viewBox="0 0 100 56" className="h-full w-full" aria-hidden="true">
      <Dibujo />
    </svg>
  );
}
