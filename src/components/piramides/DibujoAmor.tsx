// The drawing of «La pirámide del amor», as a mirror (2026-12-12, Eugenio, after
// his «escalera de la consciencia»): self-love is the pyramid below, love for
// others the inverted one above, and both «love» steps meet at the narrow waist,
// where a heart and two arrows say that each love needs the other. Outside, the
// curved arrows of each climb: compassion, understanding, admiration. Below,
// they climb upwards; above, downwards, towards the centre. Four steps a half
// since 2026-12-12 22:15 (criticism, acceptance, understanding, love).
import type { KeyboardEvent } from 'react';
import { BookOpen, Heart, HeartHandshake, Sparkles } from 'lucide-react';
import { ACENTO_DE, FORMA_PASOS, ORDEN_FILAS, type ContenidoAmor, type TipoPaso } from './amor';

export type SeleccionAmor = { tipo: 'escalon'; i: number } | { tipo: 'paso'; i: number } | { tipo: 'centro' };

// ── Geometry (world units) ───────────────────────────────────────────────────
const C = 750;
const ALTO = 84, HUECO = 8, CINTURA = 60;
const Y_ARRIBA = 70;
const N = ORDEN_FILAS.length, MITAD = N / 2;
/** The rows from the bottom (0) to the top (N − 1), and where each one sits. */
const FILAS = (() => {
  const r: { yt: number; yb: number; ym: number }[] = new Array(N);
  let y = Y_ARRIBA;
  for (let fila = N - 1; fila >= 0; fila--) {
    r[fila] = { yt: y, yb: y + ALTO, ym: y + ALTO / 2 };
    y += ALTO + (fila === MITAD ? CINTURA : HUECO);
  }
  return r;
})();
const Y_CINTURA_ARRIBA = FILAS[MITAD].yb, Y_CINTURA_ABAJO = FILAS[MITAD - 1].yt, Y_BASE = FILAS[0].yb;
const Y_CORAZON = (Y_CINTURA_ARRIBA + Y_CINTURA_ABAJO) / 2;
const HW_ANCHO = 520, HW_CINTURA = 270;
/** Half the width at height y: wide at the top and the bottom, narrow at the waist. */
function hw(y: number) {
  if (y <= Y_CINTURA_ARRIBA) return HW_CINTURA + ((HW_ANCHO - HW_CINTURA) * (Y_CINTURA_ARRIBA - y)) / (Y_CINTURA_ARRIBA - Y_ARRIBA);
  if (y >= Y_CINTURA_ABAJO) return HW_CINTURA + ((HW_ANCHO - HW_CINTURA) * (y - Y_CINTURA_ABAJO)) / (Y_BASE - Y_CINTURA_ABAJO);
  return HW_CINTURA;
}
/** The row each step is drawn in. */
const FILA_DE = ORDEN_FILAS.reduce<Record<number, number>>((m, paso, fila) => ({ ...m, [paso]: fila }), {});

const f = (n: number) => n.toFixed(1);
function trapecio(fila: number) {
  const { yb, yt } = FILAS[fila];
  const a = hw(yt), b = hw(yb);
  return `M${f(C - a)},${yt} L${f(C + a)},${yt} L${f(C + b)},${yb} L${f(C - b)},${yb} Z`;
}

/**
 * A curved arrow outside the pyramid from one row to another, and where its label goes. `hacia` moves both ends
 * towards each other by that much (the centre arrows, so they do not start where the climbs end).
 */
function flecha(filaDe: number, filaA: number, lado: 'izq' | 'der', fuera = 105, hacia = 0) {
  const sube = FILAS[filaA].ym < FILAS[filaDe].ym ? -1 : 1;
  const ya = FILAS[filaDe].ym + sube * hacia, yb = FILAS[filaA].ym - sube * hacia;
  const s = lado === 'izq' ? -1 : 1;
  const xs = C + s * (hw(ya) + 22), xe = C + s * (hw(yb) + 22);
  const dy = yb > ya ? 10 : -10;
  const d = `M${f(xs)},${ya} C${f(xs + s * fuera)},${ya + dy} ${f(xe + s * fuera)},${yb - dy} ${f(xe)},${yb}`;
  return { d, x: (xs + xe) / 2 + s * 0.75 * fuera, y: (ya + yb) / 2, s };
}
const ICONO: Record<TipoPaso, typeof Heart> = { compasion: HeartHandshake, entender: BookOpen, admirar: Sparkles };

/** «Compasión», «y entendimiento»; «Compasión,», «entendimiento», «y conocer su historia». */
function lineasDe(ing: string[]) {
  const n = ing.length;
  return ing.map((g, k) => {
    const t = k === 0 ? g : g.charAt(0).toLowerCase() + g.slice(1);
    if (k === n - 1 && n > 1) return `y ${t}`;
    return n > 2 ? `${t},` : t;
  });
}
/** Cuts a sentence into lines of about `max` characters. */
function partir(t: string, max: number) {
  const r: string[] = [];
  let l = '';
  for (const p of t.split(/\s+/).filter(Boolean)) {
    if (l && (l + ' ' + p).length > max) { r.push(l); l = p; } else l = l ? `${l} ${p}` : p;
  }
  if (l) r.push(l);
  return r;
}

const tecla = (fn: () => void) => (e: KeyboardEvent) => {
  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn(); }
};

const APAGADO = { cara: 'transparent', borde: '#94a3b8', texto: '#f1f5f9', flecha: '#cbd5e1' };

export function DibujoAmor({ contenido, seleccion, onSeleccion, compacta, color }: {
  contenido: ContenidoAmor; seleccion: SeleccionAmor; onSeleccion(s: SeleccionAmor): void; compacta: boolean; color: boolean;
}) {
  const col = contenido.colores;
  const acento = (k: number) => (color ? col.acentos[k] : APAGADO.flecha);
  const viewBox = compacta ? '150 20 1200 850' : '-130 10 1760 900';

  const Etiqueta = ({ x, y, s, lineas, fill }: { x: number; y: number; s: number; lineas: string[]; fill: string }) =>
    compacta ? null : (
      <text x={x + s * 32} y={y - ((lineas.length - 1) * 27) / 2 + 8} textAnchor={s < 0 ? 'end' : 'start'} fill={fill} fontSize={23} fontWeight={600}>
        {lineas.map((t, n) => <tspan key={n} x={x + s * 32} dy={n === 0 ? 0 : 27}>{t}</tspan>)}
      </text>
    );

  const Flecha = ({ d, x, y, s, colorFlecha, Icono, elegido, etiqueta, onPulsar, lineas, id }: {
    d: string; x: number; y: number; s: number; colorFlecha: string; Icono: typeof Heart; elegido: boolean; etiqueta: string;
    onPulsar(): void; lineas: string[]; id: string;
  }) => (
    <g data-flecha={id} role="button" tabIndex={0} aria-pressed={elegido} aria-label={etiqueta} onClick={onPulsar} onKeyDown={tecla(onPulsar)}>
      <path d={d} fill="none" stroke="transparent" strokeWidth={36} />
      <path d={d} fill="none" stroke={colorFlecha} strokeOpacity={elegido ? 0.4 : 0.18} strokeWidth={elegido ? 16 : 10} filter="url(#pa-difuso)" />
      <path d={d} fill="none" stroke={colorFlecha} strokeWidth={elegido ? 4 : 3} strokeLinecap="round" strokeDasharray="14 10"
        className="pa-flujo" markerEnd={`url(#pa-punta-${id})`} />
      {[0, 1].map(n => (
        <circle key={n} r={5} fill="#ffffff" pointerEvents="none">
          <animateMotion path={d} dur="2.6s" begin={`${-n * 1.3}s`} repeatCount="indefinite" />
        </circle>
      ))}
      <circle className="pa-insignia" cx={x} cy={y} r={24} fill="#0b1030" stroke={colorFlecha} strokeWidth={elegido ? 3 : 2} />
      <Icono x={x - 13} y={y - 13} width={26} height={26} color={colorFlecha} strokeWidth={2} aria-hidden />
      <Etiqueta x={x} y={y} s={s} lineas={lineas} fill={colorFlecha} />
    </g>
  );

  const flechasCentro = [
    { id: 'subir', ...flecha(MITAD - 1, MITAD, 'izq', 95, 20), texto: contenido.centro.subir },
    { id: 'bajar', ...flecha(MITAD, MITAD - 1, 'der', 95, 20), texto: contenido.centro.bajar },
  ];

  return (
    <svg viewBox={viewBox} className="block h-auto w-full" role="group"
      aria-label={`${contenido.titulo}: abajo, ${contenido.bloques.propio.nombre}; arriba, en espejo, ${contenido.bloques.projimo.nombre}; en el centro se encuentran.`}>
      <style>{`
        @keyframes pa-flujo { to { stroke-dashoffset: -48; } }
        @keyframes pa-latido { 0%,100% { opacity: .55; } 50% { opacity: 1; } }
        .pa-flujo { animation: pa-flujo 1.8s linear infinite; }
        .pa-latido { animation: pa-latido 3.6s ease-in-out infinite; }
        [data-escalon], [data-flecha], [data-centro] { cursor: pointer; outline: none; }
        [data-escalon] .pa-cara { transition: filter .25s ease; }
        [data-escalon]:hover .pa-cara, [data-escalon]:focus-visible .pa-cara { filter: brightness(1.15); }
        [data-flecha]:hover .pa-insignia, [data-flecha]:focus-visible .pa-insignia { stroke-width: 3; }
        @media (prefers-reduced-motion: reduce) { .pa-flujo, .pa-latido { animation: none; } }
      `}</style>
      <defs>
        {col.escalones.map((t, i) => (
          <linearGradient key={i} id={`pa-tinte-${i}`} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor={t.arriba} />
            <stop offset="100%" stopColor={t.abajo} />
          </linearGradient>
        ))}
        <radialGradient id="pa-halo">
          <stop offset="0%" stopColor="#fff1c9" stopOpacity={0.95} />
          <stop offset="40%" stopColor={acento(2)} stopOpacity={0.45} />
          <stop offset="100%" stopColor={acento(2)} stopOpacity={0} />
        </radialGradient>
        <radialGradient id="pa-fondo" cx="50%" cy="50%" r="60%">
          <stop offset="0%" stopColor="#2a1f5c" stopOpacity={color ? 0.7 : 0.35} />
          <stop offset="100%" stopColor="#020617" stopOpacity={0} />
        </radialGradient>
        <filter id="pa-difuso" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="8" /></filter>
        {[...FORMA_PASOS.map((p, k) => ({ id: `paso-${k}`, c: acento(ACENTO_DE[p.tipo]) })), { id: 'subir', c: acento(2) }, { id: 'bajar', c: acento(2) }].map(m => (
          <marker key={m.id} id={`pa-punta-${m.id}`} viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
            <path d="M0,0 L10,5 L0,10 Z" fill={m.c} />
          </marker>
        ))}
      </defs>

      <ellipse cx={C} cy={Y_CORAZON} rx={760} ry={450} fill="url(#pa-fondo)" pointerEvents="none" />

      {/* The steps */}
      {contenido.escalones.map((e, i) => {
        const fila = FILA_DE[i];
        const { ym } = FILAS[fila];
        const elegido = seleccion.tipo === 'escalon' && seleccion.i === i;
        const pulsar = () => onSeleccion({ tipo: 'escalon', i });
        const ancho = 2 * hw(ym);
        // A long name drawn big on a phone goes on two lines.
        const tam = compacta ? 34 : 29;
        const lineas = e.nombre.length * tam * 0.55 > ancho - 40 ? partir(e.nombre, Math.max(8, Math.ceil(e.nombre.length / 2) + 2)) : [e.nombre];
        const borde = elegido ? '#fff1c9' : color ? '#ffffff' : APAGADO.borde;
        return (
          <g key={i} data-escalon={i} role="button" tabIndex={0} aria-pressed={elegido}
            aria-label={`${e.nombre}: ${e.lema}`} onClick={pulsar} onKeyDown={tecla(pulsar)}>
            {elegido && <path d={trapecio(fila)} fill="none" stroke="#fff1c9" strokeWidth={14} strokeOpacity={0.35} filter="url(#pa-difuso)" />}
            <path className="pa-cara" d={trapecio(fila)} fill={color ? `url(#pa-tinte-${i})` : 'rgba(148,163,184,0.06)'}
              stroke={borde} strokeOpacity={elegido ? 0.95 : color ? 0.2 : 0.7} strokeWidth={elegido ? 3 : 1.5} strokeLinejoin="round" />
            <text x={C} y={(compacta ? ym + 13 : ym - 2) - ((lineas.length - 1) * tam * 0.55)} textAnchor="middle" fill={color ? '#ffffff' : APAGADO.texto}
              fontSize={tam} fontWeight={600}>
              {lineas.map((l, n) => <tspan key={n} x={C} dy={n === 0 ? 0 : tam * 1.1}>{l}</tspan>)}
            </text>
            {!compacta && lineas.length === 1 && (
              <text x={C} y={ym + 26} textAnchor="middle" fill={color ? '#ffffff' : APAGADO.texto} fillOpacity={0.82} fontSize={18} fontStyle="italic">{e.lema}</text>
            )}
          </g>
        );
      })}

      {/* The heart at the waist: where both loves meet */}
      <g data-centro role="button" tabIndex={0} aria-pressed={seleccion.tipo === 'centro'} aria-label={contenido.centro.texto}
        onClick={() => onSeleccion({ tipo: 'centro' })} onKeyDown={tecla(() => onSeleccion({ tipo: 'centro' }))}>
        <circle cx={C} cy={Y_CORAZON} r={56} fill="url(#pa-halo)" className="pa-latido" pointerEvents="none" />
        <circle cx={C} cy={Y_CORAZON} r={24} fill="transparent" />
        <path transform={`translate(${C},${Y_CORAZON + 2}) scale(0.75)`} d="M0,16 C-26,-2 -30,-20 -18,-28 C-9,-34 -2,-28 0,-22 C2,-28 9,-34 18,-28 C30,-20 26,-2 0,16 Z"
          fill={color ? '#fff1c9' : APAGADO.texto} />
      </g>

      {/* Each love needs the other: the two arrows of the centre */}
      {flechasCentro.map(fc => (
        <Flecha key={fc.id} id={fc.id} d={fc.d} x={fc.x} y={fc.y} s={fc.s} colorFlecha={acento(2)} Icono={Heart}
          elegido={seleccion.tipo === 'centro'} etiqueta={fc.texto} onPulsar={() => onSeleccion({ tipo: 'centro' })} lineas={partir(fc.texto, 22)} />
      ))}

      {/* The climbs */}
      {FORMA_PASOS.map((p, k) => {
        const fl = flecha(FILA_DE[p.desde], FILA_DE[p.hasta], p.lado);
        const datos = contenido.pasos[k];
        const de = contenido.escalones[p.desde].nombre, a = contenido.escalones[p.hasta].nombre;
        return (
          <Flecha key={k} id={`paso-${k}`} d={fl.d} x={fl.x} y={fl.y} s={fl.s} colorFlecha={acento(ACENTO_DE[p.tipo])}
            Icono={ICONO[p.tipo]} elegido={seleccion.tipo === 'paso' && seleccion.i === k}
            etiqueta={`Para pasar de ${de} a ${a}: ${datos.ingredientes.join(', ')}`} onPulsar={() => onSeleccion({ tipo: 'paso', i: k })}
            lineas={lineasDe(datos.ingredientes)} />
        );
      })}

      {!compacta && (
        <>
          <text x={C} y={Y_ARRIBA - 34} textAnchor="middle" fill="#c4b5fd" fontSize={20} letterSpacing={3}>{contenido.bloques.projimo.nombre.toUpperCase()}</text>
          <text x={C} y={Y_BASE + 46} textAnchor="middle" fill="#f9a8d4" fontSize={20} letterSpacing={3}>{contenido.bloques.propio.nombre.toUpperCase()}</text>
        </>
      )}
    </svg>
  );
}
