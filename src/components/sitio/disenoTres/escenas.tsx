// ============================================================================
// DISEÑO 3 · LAS ESCENAS DE LOS PÉTALOS (2026-12-12)
// ============================================================================
// Eugenio, with a permaculture wheel as the model: «quiero que la hagas con mayor contenido como la imagen que te
// adjunto, que tiene ilustraciones más sofisticadas y tiene espacio para indicar cada una de las ramas».
//
// One scene per area, drawn for a SQUARE canvas (viewBox 0 0 100 100) in the language of the Diseño 1 tool cards:
// flat shapes, Tailwind colour classes, thin strokes. Every petal shows its scene upright, through a petal-shaped
// window that points the petal's way (up, sideways, down…). So each scene keeps its subject in the middle — roughly
// the circle of radius 30 around (50, 50) — with the horizon a little below the centre: whichever way the window
// points, the middle of the scene is what shows. The sky is the petal's own background (`FONDO_ESCENA`), so a
// scene only draws what stands in front of it.

import type { ReactElement } from 'react';

const r1 = (n: number) => Math.round(n * 10) / 10;

/** The petal's background behind its scene: the sky and the light of the area. Literal classes, for Tailwind. */
export const FONDO_ESCENA: Record<string, string> = {
  energia: 'bg-gradient-to-b from-amber-100 via-amber-50 to-lime-50',
  movilidad: 'bg-gradient-to-b from-sky-100 via-sky-50 to-emerald-50',
  politica: 'bg-gradient-to-b from-rose-100 via-rose-50 to-amber-50',
  economia: 'bg-gradient-to-b from-indigo-100 via-indigo-50 to-emerald-50',
  vivienda: 'bg-gradient-to-b from-emerald-100 via-sky-50 to-emerald-50',
  agricultura: 'bg-gradient-to-b from-lime-100 via-amber-50 to-lime-50',
  salud: 'bg-gradient-to-b from-red-100 via-rose-50 to-emerald-50',
  conciencia: 'bg-gradient-to-b from-violet-200 via-violet-100 to-indigo-50',
  seguridad: 'bg-gradient-to-b from-blue-100 via-sky-50 to-emerald-50',
  informatica: 'bg-gradient-to-b from-cyan-100 via-cyan-50 to-sky-50',
};

/* ── Shared pieces ── */

function Sol({ x, y, r, rayos = true }: { x: number; y: number; r: number; rayos?: boolean }) {
  return (
    <g>
      <circle cx={x} cy={y} r={r * 2} className="fill-amber-200" opacity={0.4} />
      {rayos && Array.from({ length: 10 }, (_, i) => {
        const a = (i * Math.PI) / 5;
        return <line key={i} x1={r1(x + Math.cos(a) * r * 1.3)} y1={r1(y + Math.sin(a) * r * 1.3)} x2={r1(x + Math.cos(a) * r * 1.7)} y2={r1(y + Math.sin(a) * r * 1.7)}
          className="stroke-amber-400" strokeWidth={0.8} strokeLinecap="round" />;
      })}
      <circle cx={x} cy={y} r={r} className="fill-amber-400" />
    </g>
  );
}

/** Two layers of rolling ground; `y` is the horizon. */
function Colinas({ y = 64, cerca = 'fill-emerald-300', lejos = 'fill-emerald-200' }: { y?: number; cerca?: string; lejos?: string }) {
  return (
    <g>
      <path d={`M0,${y} C18,${y - 7} 34,${y - 6} 50,${y - 2} S82,${y - 8} 100,${y - 3} V100 H0z`} className={lejos} />
      <path d={`M0,${y + 8} C22,${y + 1} 40,${y + 4} 58,${y + 7} S86,${y + 1} 100,${y + 5} V100 H0z`} className={cerca} />
    </g>
  );
}

function Arbol({ x, y, r, copa = 'fill-emerald-500', luz = 'fill-emerald-400' }: { x: number; y: number; r: number; copa?: string; luz?: string }) {
  return (
    <g>
      <path d={`M${x},${y} v-${r1(r * 1.4)}`} className="stroke-amber-800" strokeWidth={r * 0.28} strokeLinecap="round" />
      <circle cx={x} cy={r1(y - r * 1.7)} r={r} className={copa} />
      <circle cx={r1(x - r * 0.35)} cy={r1(y - r * 2)} r={r1(r * 0.5)} className={luz} />
    </g>
  );
}

function Pino({ x, y, h }: { x: number; y: number; h: number }) {
  return (
    <g>
      <path d={`M${x},${y} v-${r1(h * 0.25)}`} className="stroke-amber-800" strokeWidth={h * 0.08} />
      <path d={`M${x},${r1(y - h)} L${r1(x + h * 0.32)},${r1(y - h * 0.2)} H${r1(x - h * 0.32)}z`} className="fill-emerald-600" />
      <path d={`M${x},${r1(y - h)} L${r1(x + h * 0.22)},${r1(y - h * 0.45)} H${r1(x - h * 0.22)}z`} className="fill-emerald-500" />
    </g>
  );
}

/** A person: head and a rounded body. `s` is the height. */
function Persona({ x, y, s, cuerpo = 'fill-slate-600', cabeza = 'fill-amber-200' }: { x: number; y: number; s: number; cuerpo?: string; cabeza?: string }) {
  return (
    <g>
      <path d={`M${r1(x - s * 0.22)},${y} C${r1(x - s * 0.22)},${r1(y - s * 0.62)} ${r1(x + s * 0.22)},${r1(y - s * 0.62)} ${r1(x + s * 0.22)},${y}z`} className={cuerpo} />
      <circle cx={x} cy={r1(y - s * 0.74)} r={r1(s * 0.16)} className={cabeza} />
    </g>
  );
}

function Nube({ x, y, s }: { x: number; y: number; s: number }) {
  return (
    <g className="fill-white" opacity={0.9}>
      <ellipse cx={x} cy={y} rx={s * 1.6} ry={s * 0.7} />
      <circle cx={r1(x - s * 0.5)} cy={r1(y - s * 0.35)} r={s * 0.7} />
      <circle cx={r1(x + s * 0.45)} cy={r1(y - s * 0.5)} r={s * 0.85} />
    </g>
  );
}

/* ── The scenes ── */

/** Energía: a village roof full of panels, a wind turbine and the sun. */
function Energia() {
  return (
    <g>
      <Sol x={38} y={28} r={6} />
      <Nube x={70} y={22} s={4} />
      <Colinas y={63} />
      {/* Wind turbine */}
      <path d="M68,64 L69.4,36 h1.2 L72,64z" className="fill-slate-100 stroke-slate-300" strokeWidth={0.4} />
      <g className="fill-white stroke-slate-300" strokeWidth={0.4}>
        <path d="M70,36 L70.8,20 L71.6,21 L70.9,36z" />
        <path d="M70,36 L83,43.5 L82,44.6 L70.4,37z" />
        <path d="M70,36 L57.6,44 L57.2,42.8 L69.5,35.4z" />
      </g>
      <circle cx={70} cy={36} r={1.4} className="fill-slate-300" />
      {/* The house with the solar roof */}
      <rect x={30} y={52} width={26} height={16} rx={0.8} className="fill-white stroke-slate-300" strokeWidth={0.5} />
      <path d="M27,53 L43,40 L59,53z" className="fill-sky-800" />
      <path d="M31.5,51.6 L43,42.2 L54.5,51.6z" className="fill-sky-600" />
      <path d="M35.3,48.5 H50.7 M39.2,45.4 H46.8 M43,42.2 V51.6 M37.2,51.6 L43,42.2 M48.8,51.6 L43,42.2" className="stroke-sky-300" strokeWidth={0.4} />
      <rect x={34} y={56} width={6} height={5} rx={0.5} className="fill-amber-300" />
      <rect x={45} y={57} width={5} height={11} rx={0.5} className="fill-amber-700" />
      {/* The line to the neighbours */}
      <path d="M56,60 C62,58 64,62 68,60" fill="none" className="stroke-amber-400" strokeWidth={0.7} strokeDasharray="1.4 1.2" />
      <Arbol x={22} y={70} r={4.5} />
      <Arbol x={82} y={72} r={3.6} />
    </g>
  );
}

/** Movilidad: a road through the hills, a drop-shaped car and a solar boat on the river. */
function Movilidad() {
  return (
    <g>
      <Sol x={72} y={26} r={4.5} rayos={false} />
      <Nube x={30} y={24} s={4.5} />
      <Colinas y={60} />
      {/* The river with its boat */}
      <path d="M0,74 C20,70 30,78 52,76 S84,70 100,74 V82 C84,78 70,84 52,84 S20,78 0,82z" className="fill-sky-300" />
      <path d="M8,78 h6 M60,79 h7 M84,76 h5" className="stroke-sky-100" strokeWidth={0.6} strokeLinecap="round" />
      <g transform="translate(66 72)">
        <path d="M0,4 H16 L13,7 H3z" className="fill-white stroke-slate-400" strokeWidth={0.4} />
        <rect x={2} y={0} width={12} height={1.3} rx={0.3} className="fill-sky-700" />
        <path d="M3,1.3 V4 M13,1.3 V4" className="stroke-slate-400" strokeWidth={0.5} />
      </g>
      {/* The road */}
      <path d="M38,100 C42,86 60,80 56,70 S46,62 52,58" fill="none" className="stroke-slate-500" strokeWidth={7} strokeLinecap="round" />
      <path d="M38,100 C42,86 60,80 56,70 S46,62 52,58" fill="none" className="stroke-slate-100" strokeWidth={0.5} strokeDasharray="2 2" />
      {/* The drop-shaped car */}
      <g transform="translate(36 54)">
        <path d="M0,12 C0,5 7,0 16,1 C24,2 28,8 30,12 Z" className="fill-white stroke-sky-500" strokeWidth={0.6} />
        <path d="M7,6 C10,3 15,2.6 19,3.4 L21,7 H7z" className="fill-sky-200" />
        <path d="M14,1.4 L18,1.8 L17,4 L14,4z" className="fill-sky-700" opacity={0.6} />
        <circle cx={7} cy={12.4} r={2.2} className="fill-slate-700" />
        <circle cx={24} cy={12.4} r={2.2} className="fill-slate-700" />
      </g>
      {/* A bicycle */}
      <g transform="translate(16 60)" className="stroke-slate-600" fill="none" strokeWidth={0.6}>
        <circle cx={0} cy={6} r={3} /><circle cx={10} cy={6} r={3} />
        <path d="M0,6 L4,0 H9 L10,6 M4,0 L5,6 H10 M9,0 L8.4,-1.6 M3.5,-1 H5.5" />
      </g>
      <Pino x={84} y={60} h={10} />
      <Pino x={90} y={62} h={7} />
    </g>
  );
}

/** Política: people in a circle around a round table, speaking in turn, and a ballot box. */
function Politica() {
  const n = 9;
  return (
    <g>
      <Colinas y={66} cerca="fill-amber-100" lejos="fill-rose-100" />
      {/* The square where they meet */}
      <ellipse cx={50} cy={64} rx={34} ry={13} className="fill-white" opacity={0.75} />
      <ellipse cx={50} cy={64} rx={14} ry={5} className="fill-rose-200 stroke-rose-300" strokeWidth={0.5} />
      {Array.from({ length: n }, (_, i) => {
        const a = (i / n) * Math.PI * 2 + 0.2;
        const x = 50 + Math.cos(a) * 24, y = 64 + Math.sin(a) * 9;
        const c = ['fill-rose-500', 'fill-indigo-500', 'fill-amber-500', 'fill-emerald-500', 'fill-sky-500'][i % 5];
        return <Persona key={i} x={r1(x)} y={r1(y + 3)} s={8 + Math.sin(a) * 1.6} cuerpo={c} />;
      }).sort((a, b) => Number(a.props.y) - Number(b.props.y))}
      {/* Speech bubbles: one speaks, the others listen */}
      <g>
        <path d="M30,32 h20 a3,3 0 0 1 3,3 v7 a3,3 0 0 1 -3,3 h-12 l-4,4 v-4 h-4 a3,3 0 0 1 -3,-3 v-7 a3,3 0 0 1 3,-3z" className="fill-white stroke-rose-300" strokeWidth={0.5} />
        <path d="M33,37 h14 M33,40.5 h9" className="stroke-rose-300" strokeWidth={0.8} strokeLinecap="round" />
        <path d="M60,24 h12 a2.5,2.5 0 0 1 2.5,2.5 v5 a2.5,2.5 0 0 1 -2.5,2.5 h-3 v3 l-3,-3 h-6 a2.5,2.5 0 0 1 -2.5,-2.5 v-5 a2.5,2.5 0 0 1 2.5,-2.5z" className="fill-rose-400" />
        <path d="M63,28.5 l2,2 4,-4" fill="none" className="stroke-white" strokeWidth={0.9} strokeLinecap="round" strokeLinejoin="round" />
      </g>
      {/* The ballot box */}
      <g transform="translate(74 42)">
        <rect x={0} y={4} width={12} height={10} rx={0.8} className="fill-white stroke-rose-400" strokeWidth={0.6} />
        <path d="M3,4 H9" className="stroke-rose-500" strokeWidth={1} />
        <rect x={4} y={-2} width={4} height={5} rx={0.3} className="fill-amber-100 stroke-amber-400" strokeWidth={0.4} />
      </g>
    </g>
  );
}

/** Economía: coins that grow into a plant, money that goes round and comes back as something useful. */
function Economia() {
  return (
    <g>
      <Colinas y={66} />
      {/* The circle of money: it goes out and comes back */}
      <path d="M26,44 A26,20 0 0 1 74,44" fill="none" className="stroke-indigo-300" strokeWidth={1} strokeDasharray="2 1.6" />
      <path d="M72,40 l3,4.5 -5,1" fill="none" className="stroke-indigo-400" strokeWidth={1} strokeLinecap="round" strokeLinejoin="round" />
      {/* The stack of coins */}
      {[0, 1, 2, 3, 4].map(i => (
        <g key={i}>
          <ellipse cx={50} cy={r1(68 - i * 3.2)} rx={9} ry={2.6} className="fill-amber-500" />
          <ellipse cx={50} cy={r1(67 - i * 3.2)} rx={9} ry={2.6} className={i === 4 ? 'fill-amber-300' : 'fill-amber-400'} />
        </g>
      ))}
      {/* The sprout */}
      <path d="M50,54 C50,46 50,42 50,34" fill="none" className="stroke-emerald-600" strokeWidth={1.2} strokeLinecap="round" />
      <path d="M50,44 C44,44 40,40 39,34 C45,34 49,38 50,44z" className="fill-emerald-400" />
      <path d="M50,38 C56,38 61,34 62,27 C55,27 51,31 50,38z" className="fill-emerald-500" />
      <path d="M50,34 C48,30 48,27 50,24 C52,27 52,30 50,34z" className="fill-emerald-300" />
      {/* What it pays for: a home with light, a field */}
      <g transform="translate(16 46)">
        <rect x={0} y={6} width={12} height={9} rx={0.5} className="fill-white stroke-indigo-300" strokeWidth={0.5} />
        <path d="M-1.5,6.5 L6,0 L13.5,6.5z" className="fill-indigo-400" />
        <rect x={2} y={9} width={3.4} height={3} rx={0.4} className="fill-amber-300" />
      </g>
      <g transform="translate(72 50)">
        <circle cx={6} cy={4} r={4} className="fill-amber-300" />
        <path d="M0,14 h12 M1,11 h10" className="stroke-indigo-300" strokeWidth={1.2} strokeLinecap="round" />
      </g>
      <Persona x={32} y={76} s={9} cuerpo="fill-indigo-500" />
      <Persona x={68} y={77} s={9} cuerpo="fill-emerald-600" />
    </g>
  );
}

/** Vivienda: round wooden houses with green roofs, among trees. */
function Vivienda() {
  const casa = (x: number, y: number, s: number, techo: string) => (
    <g>
      <rect x={r1(x - s)} y={r1(y - s * 1.1)} width={r1(s * 2)} height={r1(s * 1.1)} rx={0.6} className="fill-amber-100 stroke-amber-700" strokeWidth={0.4} />
      <path d={`M${r1(x - s * 1.3)},${r1(y - s * 1.05)} Q${x},${r1(y - s * 2.5)} ${r1(x + s * 1.3)},${r1(y - s * 1.05)}z`} className={techo} />
      <circle cx={r1(x - s * 0.45)} cy={r1(y - s * 0.6)} r={r1(s * 0.24)} className="fill-amber-300" />
      <rect x={r1(x + s * 0.2)} y={r1(y - s * 0.75)} width={r1(s * 0.45)} height={r1(s * 0.75)} rx={0.3} className="fill-amber-700" />
    </g>
  );
  return (
    <g>
      <Sol x={74} y={24} r={4} rayos={false} />
      <Nube x={28} y={26} s={4} />
      <Colinas y={60} />
      <path d="M44,100 C46,88 52,80 50,70" fill="none" className="stroke-amber-200" strokeWidth={4} strokeLinecap="round" />
      <Pino x={20} y={60} h={14} />
      <Pino x={80} y={60} h={12} />
      <Arbol x={86} y={66} r={4} />
      {casa(34, 62, 6, 'fill-emerald-500')}
      {casa(66, 63, 5.4, 'fill-emerald-600')}
      {/* The common house in the middle, bigger, with its solar skylight */}
      <rect x={40} y={58} width={20} height={14} rx={1} className="fill-amber-50 stroke-amber-700" strokeWidth={0.5} />
      <path d="M37,58.5 Q50,40 63,58.5z" className="fill-emerald-500" />
      <path d="M45,50.5 Q50,47 55,50.5" fill="none" className="stroke-sky-500" strokeWidth={1.4} strokeLinecap="round" />
      <rect x={43} y={61} width={4} height={4} rx={2} className="fill-amber-300" />
      <rect x={53} y={61} width={4} height={4} rx={2} className="fill-amber-300" />
      <rect x={48} y={64} width={4} height={8} rx={0.5} className="fill-amber-700" />
      <Arbol x={14} y={74} r={4.6} />
      <Arbol x={60} y={84} r={3.4} copa="fill-emerald-400" luz="fill-emerald-300" />
    </g>
  );
}

/** Agricultura: a syntropic field in layers — tall trees, fruit trees, rows of crops — and someone tending it. */
function Agricultura() {
  return (
    <g>
      <Sol x={50} y={24} r={5.5} />
      <Colinas y={56} cerca="fill-lime-300" lejos="fill-lime-200" />
      {/* Rows that run towards the horizon */}
      <path d="M0,100 L44,58 M16,100 L47,58 M34,100 L50,58 M52,100 L53,58 M70,100 L56,58 M88,100 L59,58" className="stroke-amber-700" strokeWidth={0.7} opacity={0.35} />
      {[[30, 76], [40, 70], [60, 70], [70, 76], [22, 84], [78, 84], [36, 86], [64, 86]].map(([x, y], i) => (
        <g key={i}>
          <path d={`M${x},${y} c-2,-2 -2,-4 0,-6 c2,2 2,4 0,6z`} className="fill-lime-500" />
          <path d={`M${x},${y} c-3,-1 -4,-3 -4,-5 c2,0 4,2 4,5z M${x},${y} c3,-1 4,-3 4,-5 c-2,0 -4,2 -4,5z`} className="fill-lime-600" />
        </g>
      ))}
      {/* The layers: a tall tree, two fruit trees */}
      <Arbol x={50} y={58} r={6.5} copa="fill-emerald-600" luz="fill-emerald-500" />
      <Arbol x={36} y={60} r={4.4} copa="fill-lime-500" luz="fill-lime-400" />
      <Arbol x={64} y={60} r={4.4} copa="fill-lime-500" luz="fill-lime-400" />
      {[[34, 52], [38, 51], [62, 51], [66, 52]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={0.9} className="fill-amber-500" />)}
      {/* The farmer with a hat */}
      <g transform="translate(76 66)">
        <path d="M-3,10 C-3,4 3,4 3,10z" className="fill-amber-700" />
        <circle cx={0} cy={2.6} r={1.6} className="fill-amber-200" />
        <path d="M-3.4,1.6 H3.4 M-1.8,1.6 C-1.6,-0.4 1.6,-0.4 1.8,1.6" className="stroke-amber-500 fill-amber-300" strokeWidth={0.8} />
        <path d="M3,6 L7,10" className="stroke-amber-900" strokeWidth={0.6} />
      </g>
      <path d="M8,64 q3,-4 6,0 M86,62 q3,-3 5,0" fill="none" className="stroke-slate-500" strokeWidth={0.5} />
    </g>
  );
}

/** Salud: a heart held by leaves, medicinal plants, water and someone stretching in the sun. */
function Salud() {
  return (
    <g>
      <Sol x={76} y={26} r={4} rayos={false} />
      <Colinas y={66} />
      {/* The heart with its cross, in a circle of leaves */}
      {Array.from({ length: 10 }, (_, i) => {
        const a = (i / 10) * Math.PI * 2;
        const x = 50 + Math.cos(a) * 17, y = 44 + Math.sin(a) * 17;
        return <ellipse key={i} cx={r1(x)} cy={r1(y)} rx={4} ry={1.8} className={i % 2 ? 'fill-emerald-400' : 'fill-emerald-500'}
          transform={`rotate(${r1((a * 180) / Math.PI + 90)} ${r1(x)} ${r1(y)})`} />;
      })}
      <path d="M50,58 C38,50 33,44 33,37.5 C33,32 37,29 41.5,29 C45,29 48,31 50,34 C52,31 55,29 58.5,29 C63,29 67,32 67,37.5 C67,44 62,50 50,58z" className="fill-red-400" />
      <path d="M50,35 V49 M43,42 H57" className="stroke-white" strokeWidth={3.4} strokeLinecap="round" />
      {/* A drop of water, a sprig of herbs */}
      <path d="M22,62 C22,58 25,55 25,53 C25,55 28,58 28,62 a3,3 0 0 1 -6,0z" className="fill-sky-400" />
      <g transform="translate(76 70)">
        <path d="M0,0 V-12" className="stroke-emerald-700" strokeWidth={0.6} />
        {[-3, -6, -9, -12].map((y, i) => <ellipse key={y} cx={i % 2 ? 2 : -2} cy={y} rx={2.2} ry={1} className="fill-emerald-500" transform={`rotate(${i % 2 ? -30 : 30} ${i % 2 ? 2 : -2} ${y})`} />)}
      </g>
      {/* Someone stretching */}
      <g transform="translate(34 78)">
        <circle cx={0} cy={-11} r={1.6} className="fill-amber-200" />
        <path d="M0,-9 V-3 M0,-3 L-3,2 M0,-3 L3,2 M0,-8 L-4,-13 M0,-8 L4,-13" className="stroke-red-500" strokeWidth={1.3} strokeLinecap="round" />
      </g>
    </g>
  );
}

/** Cultura y conciencia: someone sitting in meditation under the stars, with rings of light, music and a book. */
function Conciencia() {
  return (
    <g>
      {/* Stars and the moon */}
      {[[18, 18], [30, 12], [70, 14], [84, 24], [62, 26], [14, 34], [88, 40]].map(([x, y], i) => (
        <path key={i} d={`M${x},${y - 1.6} L${x + 0.5},${y - 0.5} L${x + 1.6},${y} L${x + 0.5},${y + 0.5} L${x},${y + 1.6} L${x - 0.5},${y + 0.5} L${x - 1.6},${y} L${x - 0.5},${y - 0.5}z`} className="fill-white" opacity={0.85} />
      ))}
      <path d="M78,30 a6,6 0 1 1 -4,-10 a4.6,4.6 0 1 0 4,10z" className="fill-amber-100" />
      <Colinas y={70} cerca="fill-violet-300" lejos="fill-indigo-200" />
      {/* The rings of light */}
      {[22, 16, 10.5].map((r, i) => <circle key={r} cx={50} cy={44} r={r} fill="none" className={['stroke-violet-300', 'stroke-violet-400', 'stroke-amber-300'][i]} strokeWidth={0.6} opacity={0.8} />)}
      <circle cx={50} cy={44} r={7} className="fill-amber-200" opacity={0.6} />
      {/* The person in meditation */}
      <circle cx={50} cy={42} r={3.2} className="fill-amber-200" />
      <path d="M44,58 C44,51 46,47 50,47 C54,47 56,51 56,58z" className="fill-violet-600" />
      <path d="M38,62 C42,57 46,57 50,59 C54,57 58,57 62,62 C56,64 44,64 38,62z" className="fill-violet-700" />
      <path d="M45,54 C43,56 42,57 41,59 M55,54 C57,56 58,57 59,59" fill="none" className="stroke-violet-600" strokeWidth={1.6} strokeLinecap="round" />
      {/* Music and a book */}
      <g className="fill-violet-500">
        <path d="M22,48 v-7 l5,-1.4 v7" fill="none" className="stroke-violet-500" strokeWidth={0.6} />
        <ellipse cx={21} cy={48.2} rx={1.4} ry={1} /><ellipse cx={26} cy={46.8} rx={1.4} ry={1} />
      </g>
      <g transform="translate(70 50)">
        <path d="M0,2 C3,0 6,0 8,2 V10 C6,8 3,8 0,10z" className="fill-white stroke-violet-400" strokeWidth={0.4} />
        <path d="M8,2 C10,0 13,0 16,2 V10 C13,8 10,8 8,10z" className="fill-white stroke-violet-400" strokeWidth={0.4} />
        <path d="M2,4 h4 M2,6 h4 M10,4 h4 M10,6 h4" className="stroke-violet-300" strokeWidth={0.4} />
      </g>
    </g>
  );
}

/** Seguridad: a dove with an olive branch over a village where neighbours look after each other. */
function Seguridad() {
  return (
    <g>
      <Nube x={24} y={22} s={4} />
      <Nube x={78} y={30} s={3} />
      <Colinas y={66} />
      {/* The shield, open, with a heart: protection that cares */}
      <path d="M50,26 C56,29 62,30 66,30 C66,44 60,53 50,58 C40,53 34,44 34,30 C38,30 44,29 50,26z" className="fill-blue-100 stroke-blue-400" strokeWidth={0.8} />
      <path d="M50,48 C45,44 43,41.5 43,39 C43,36.8 44.6,35.5 46.4,35.5 C47.8,35.5 49,36.3 50,37.6 C51,36.3 52.2,35.5 53.6,35.5 C55.4,35.5 57,36.8 57,39 C57,41.5 55,44 50,48z" className="fill-blue-400" />
      {/* The dove with its branch */}
      <g transform="translate(62 14)">
        <path d="M0,8 C4,5 9,5 13,7 C15,5 17,4 19,4.5 C17.6,5.6 17,6.6 17,8 C14,12 6,12 0,8z" className="fill-white stroke-slate-300" strokeWidth={0.4} />
        <path d="M6,7 C8,1 12,-1 15,0 C12,2 10,4 9,8z" className="fill-white stroke-slate-300" strokeWidth={0.4} />
        <path d="M19,5 l2.4,0.6 -2.2,1" className="fill-amber-400" />
        <path d="M20,6.5 C22,8 22,10 21,12" fill="none" className="stroke-emerald-700" strokeWidth={0.5} />
        <ellipse cx={22.2} cy={9} rx={1.2} ry={0.6} className="fill-emerald-500" transform="rotate(50 22.2 9)" />
        <ellipse cx={21.4} cy={11.2} rx={1.2} ry={0.6} className="fill-emerald-500" transform="rotate(70 21.4 11.2)" />
      </g>
      {/* Neighbours hand in hand */}
      {[30, 40, 50, 60, 70].map((x, i) => (
        <Persona key={x} x={x} y={r1(80 - Math.abs(i - 2) * 1.2)} s={9} cuerpo={['fill-blue-500', 'fill-emerald-500', 'fill-amber-500', 'fill-rose-400', 'fill-sky-500'][i]} />
      ))}
      <path d="M32,75 h6 M42,74.6 h6 M52,74.6 h6 M62,75 h6" className="stroke-amber-200" strokeWidth={0.8} strokeLinecap="round" />
      <Pino x={16} y={70} h={11} />
      <Pino x={86} y={70} h={10} />
    </g>
  );
}

/** Informática: a planet wrapped in a network of open knowledge, and an open book that feeds it. */
function Informatica() {
  const nodos = [[30, 34], [44, 24], [62, 26], [72, 40], [66, 54], [48, 58], [32, 50], [52, 40]];
  const lados = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 0], [7, 0], [7, 2], [7, 4], [7, 6], [1, 7], [3, 7], [5, 7]];
  return (
    <g>
      <circle cx={51} cy={41} r={21} className="fill-sky-200" />
      <path d="M36,32 C42,30 44,36 50,34 S58,28 64,32 C62,38 56,38 54,44 S44,50 40,46 C36,42 34,38 36,32z" className="fill-emerald-300" />
      <path d="M56,52 C60,50 66,52 68,48 C68,54 62,58 56,58z" className="fill-emerald-300" />
      <circle cx={51} cy={41} r={21} fill="none" className="stroke-sky-400" strokeWidth={0.6} />
      {lados.map(([a, b], i) => (
        <line key={i} x1={nodos[a][0]} y1={nodos[a][1]} x2={nodos[b][0]} y2={nodos[b][1]} className="stroke-cyan-600" strokeWidth={0.5} opacity={0.7} />
      ))}
      {nodos.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i === 7 ? 2.4 : 1.6} className={i === 7 ? 'fill-cyan-600' : 'fill-white stroke-cyan-600'} strokeWidth={0.6} />)}
      {/* The open book */}
      <g transform="translate(34 66)">
        <path d="M0,3 C6,0 12,0 16,3 V15 C12,12 6,12 0,15z" className="fill-white stroke-cyan-600" strokeWidth={0.5} />
        <path d="M16,3 C20,0 26,0 32,3 V15 C26,12 20,12 16,15z" className="fill-white stroke-cyan-600" strokeWidth={0.5} />
        <path d="M3,6 h9 M3,8.6 h9 M3,11 h6 M20,6 h9 M20,8.6 h9 M20,11 h6" className="stroke-cyan-300" strokeWidth={0.6} strokeLinecap="round" />
        <path d="M16,3 V-2" className="stroke-cyan-500" strokeWidth={0.6} strokeDasharray="1 1" />
      </g>
      {[[18, 22], [84, 20], [86, 62], [14, 64]].map(([x, y], i) => <rect key={i} x={x} y={y} width={2.4} height={2.4} rx={0.5} className="fill-cyan-400" opacity={0.6} transform={`rotate(45 ${x + 1.2} ${y + 1.2})`} />)}
    </g>
  );
}

const ESCENAS: Record<string, () => ReactElement> = {
  energia: Energia, movilidad: Movilidad, politica: Politica, economia: Economia, vivienda: Vivienda,
  agricultura: Agricultura, salud: Salud, conciencia: Conciencia, seguridad: Seguridad, informatica: Informatica,
};

/** The scene of an area, filling its box (square). */
export function EscenaArea({ area }: { area: string }) {
  const Dibujo = ESCENAS[area] || Informatica;
  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" className="h-full w-full" aria-hidden="true">
      <Dibujo />
    </svg>
  );
}
