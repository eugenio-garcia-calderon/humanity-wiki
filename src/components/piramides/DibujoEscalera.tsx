// The drawing of «La escalera de la consciencia», after Eugenio's diagram: a
// lower pyramid that narrows from the senses up to abundance and an inverted one
// above that widens up to transformation; on the left, the curved arrows with
// the virtue that lifts each step; on the right, the four stages; below, the
// five foundations. On a phone the same stair is drawn as cards (HTML), since
// the wide drawing would be unreadable at that size.
import type { CSSProperties } from 'react';
import { ArrowUp } from 'lucide-react';
import type { ContenidoConsciencia } from './consciencia';

const N = 15;
const CX = 760;
const PASO_Y = 100, ALTO_CAJA = 54, Y0 = 10;
const W_ABAJO = 800, W_CINTURA = 470, W_ARRIBA = 940, CINTURA = 7;
/** Width of step i (0 = bottom): narrows to the waist (Abundancia), then widens. */
export function anchoEscalon(i: number) {
  return i <= CINTURA ? W_ABAJO - ((W_ABAJO - W_CINTURA) * i) / CINTURA : W_CINTURA + ((W_ARRIBA - W_CINTURA) * (i - CINTURA)) / (N - 1 - CINTURA);
}
/** Top of the box of step i. */
const yCaja = (i: number) => Y0 + (N - 1 - i) * PASO_Y + 30;
const Y_BASE = Y0 + N * PASO_Y + 20;

const f = (n: number) => n.toFixed(1);
const APAGADO = { borde: '#94a3b8', texto: '#f1f5f9', flecha: '#cbd5e1', base: '#cbd5e1' };

/** Estimated width of a text, to shrink a crowded row. */
const ancho = (t: string, tam: number, negrita = false) => t.length * tam * (negrita ? 0.68 : 0.55);

function partir(t: string, max: number) {
  const r: string[] = [];
  let l = '';
  for (const p of t.split(/\s+/).filter(Boolean)) {
    if (l && (l + ' ' + p).length > max) { r.push(l); l = p; } else l = l ? `${l} ${p}` : p;
  }
  if (l) r.push(l);
  return r;
}

export function DibujoEscalera({ contenido, color, seleccion, onSeleccion }: {
  contenido: ContenidoConsciencia; color: boolean; seleccion: number | null; onSeleccion(i: number | null): void;
}) {
  const col = contenido.colores;
  const acFlecha = color ? col.acentos[0] : APAGADO.flecha;
  const acGrupo = color ? col.acentos[1] : APAGADO.base;
  const alto = Y_BASE + contenido.base.length * 46 + 30;
  return (
    <svg viewBox={`0 0 1580 ${alto}`} className="block h-auto w-full" role="img"
      aria-label={`${contenido.titulo}: ${contenido.escalones.map(e => e.nombre).join(', ')}`}>
      <style>{`
        @keyframes pe-flujo { to { stroke-dashoffset: -40; } }
        .pe-flujo { animation: pe-flujo 2s linear infinite; }
        [data-peldano] { cursor: pointer; }
        [data-peldano]:hover .pe-caja { filter: brightness(1.15); }
        @media (prefers-reduced-motion: reduce) { .pe-flujo { animation: none; } }
      `}</style>
      <defs>
        {col.escalones.map((t, i) => (
          <linearGradient key={i} id={`pe-tinte-${i}`} x1="0" x2="1" y1="0" y2="1">
            <stop offset="0%" stopColor={t.arriba} />
            <stop offset="100%" stopColor={t.abajo} />
          </linearGradient>
        ))}
        <marker id="pe-punta" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
          <path d="M0,0 L10,5 L0,10 Z" fill={acFlecha} />
        </marker>
      </defs>

      {/* Steps */}
      {contenido.escalones.map((e, i) => {
        const w = anchoEscalon(i), x = CX - w / 2, y = yCaja(i);
        // Shrink the three texts together when they would touch.
        let tl = 19, tc = 24;
        const sitio = w - 60;
        const total = ancho(e.izquierda, tl) + ancho(e.nombre, tc, true) + ancho(e.derecha, tl) + 70;
        if (total > sitio) { const k = Math.max(0.6, sitio / total); tl *= k; tc *= k; }
        const elegido = seleccion === i;
        return (
          <g key={i} data-peldano={i} onClick={() => onSeleccion(elegido ? null : i)}>
            {e.pregunta && (
              <text x={CX} y={y - 10} textAnchor="middle" fill={color ? '#e2e8f0' : APAGADO.texto} fillOpacity={0.85} fontSize={20} fontStyle="italic">{e.pregunta}</text>
            )}
            <rect className="pe-caja" x={x} y={y} width={w} height={ALTO_CAJA} rx={color ? 12 : 3}
              fill={color ? `url(#pe-tinte-${i})` : 'rgba(148,163,184,0.06)'}
              stroke={elegido ? '#fff1c9' : color ? '#ffffff' : APAGADO.borde} strokeOpacity={elegido ? 1 : color ? 0.25 : 0.8} strokeWidth={elegido ? 3 : 1.4} />
            <text x={x + 28} y={y + ALTO_CAJA / 2 + tl * 0.35} fill={color ? '#ffffff' : APAGADO.texto} fillOpacity={0.9} fontSize={tl}>{e.izquierda}</text>
            <text x={CX} y={y + ALTO_CAJA / 2 + tc * 0.35} textAnchor="middle" fill="#ffffff" fontSize={tc} fontWeight={700}>{e.nombre}</text>
            <text x={x + w - 28} y={y + ALTO_CAJA / 2 + tl * 0.35} textAnchor="end" fill={color ? '#ffffff' : APAGADO.texto} fillOpacity={0.9} fontSize={tl}>{e.derecha}</text>
          </g>
        );
      })}

      {/* The virtue that lifts each step, on the left */}
      {contenido.flechas.slice(0, N - 1).map((v, i) => {
        const ya = yCaja(i) + ALTO_CAJA / 2, yb = yCaja(i + 1) + ALTO_CAJA / 2;
        const xa = CX - anchoEscalon(i) / 2 - 14, xb = CX - anchoEscalon(i + 1) / 2 - 14;
        const d = `M${f(xa)},${ya} C${f(xa - 105)},${ya - 8} ${f(xb - 105)},${yb + 12} ${f(xb)},${yb}`;
        const xo = (xa + xb) / 2 - 79;
        return (
          <g key={i}>
            <path d={d} fill="none" stroke={acFlecha} strokeWidth={3.5} strokeLinecap="round" strokeDasharray={color ? '12 8' : undefined}
              className={color ? 'pe-flujo' : undefined} markerEnd="url(#pe-punta)" />
            <text x={xo - 14} y={(ya + yb) / 2 + 8} textAnchor="end" fill={acFlecha} fontSize={22} fontWeight={600}>{v}</text>
          </g>
        );
      })}

      {/* The stages, on the right */}
      {contenido.grupos.map((g, k) => {
        const d = Math.max(0, Math.min(N - 1, g.desde - 1)), h = Math.max(d, Math.min(N - 1, g.hasta - 1));
        const yArriba = yCaja(h) - 6, yAbajo = yCaja(d) + ALTO_CAJA + 6;
        const medio = col.escalones[Math.round((d + h) / 2)];
        const c = color ? medio.arriba : acGrupo;
        const sub = partir(g.subtitulo, 24);
        const ym = (yArriba + yAbajo) / 2 - (sub.length * 22) / 2;
        return (
          <g key={k}>
            <rect x={1262} y={yArriba} width={7} height={yAbajo - yArriba} rx={3.5} fill={c} fillOpacity={0.85} />
            <text x={1290} y={ym + 10} fill={c} fontSize={38} fontWeight={700}>{g.nombre}</text>
            {sub.map((l, n) => <text key={n} x={1292} y={ym + 40 + n * 22} fill={color ? '#e2e8f0' : APAGADO.texto} fillOpacity={0.8} fontSize={18}>{l}</text>)}
          </g>
        );
      })}

      {/* The foundations */}
      {contenido.base.map((b, k) => (
        <text key={k} x={CX} y={Y_BASE + 30 + k * 46} textAnchor="middle" fill={acGrupo} fontSize={25} fontWeight={700} letterSpacing={3}>{b.toUpperCase()}</text>
      ))}
      {contenido.firma && (
        <text x={60} y={Y_BASE + 30} fill="#94a3b8" fontSize={18} fontStyle="italic">{contenido.firma}</text>
      )}
    </svg>
  );
}

/** The same stair as cards, for a phone: top step first, as in the drawing. */
export function EscaleraTarjetas({ contenido, color }: { contenido: ContenidoConsciencia; color: boolean }) {
  const col = contenido.colores;
  const grupoQueEmpiezaEn = (i: number) => contenido.grupos.find(g => Math.min(15, g.hasta) - 1 === i);
  const orden = contenido.escalones.map((_, i) => i).reverse();
  return (
    <div className="space-y-1">
      {orden.map(i => {
        const e = contenido.escalones[i];
        const g = grupoQueEmpiezaEn(i);
        const pct = 70 + (30 * (anchoEscalon(i) - W_CINTURA)) / (W_ARRIBA - W_CINTURA);
        const t = col.escalones[i];
        const estilo: CSSProperties = color
          ? { width: `${pct}%`, backgroundImage: `linear-gradient(135deg, ${t.arriba}, ${t.abajo})` }
          : { width: `${pct}%` };
        return (
          <div key={i}>
            {g && (
              <div className="mb-1 mt-5 text-center">
                <span className="text-lg font-bold" style={{ color: color ? col.escalones[Math.round((g.desde + g.hasta) / 2) - 1]?.arriba : undefined }}>{g.nombre}</span>
                {g.subtitulo && <span className="block text-xs text-slate-400">{g.subtitulo}</span>}
              </div>
            )}
            {e.pregunta && <p className="mt-2 text-center text-sm italic text-slate-300">{e.pregunta}</p>}
            <div className={`mx-auto rounded-xl px-3 py-2 text-center ${color ? 'text-white shadow-lg' : 'border border-slate-400/70 text-slate-100'}`} style={estilo}>
              <p className="text-base font-bold leading-tight">{e.nombre}</p>
              <p className="text-xs opacity-90">{e.izquierda} · {e.derecha}</p>
            </div>
            {i > 0 && contenido.flechas[i - 1] && (
              <p className="mt-1 flex items-center justify-center gap-1 text-sm font-semibold" style={{ color: color ? col.acentos[0] : undefined }}>
                <ArrowUp className="h-4 w-4" aria-hidden /> {contenido.flechas[i - 1]}
              </p>
            )}
          </div>
        );
      })}
      <div className="pt-6 text-center">
        {contenido.base.map(b => <p key={b} className="text-sm font-bold tracking-[0.25em] text-slate-300">{b.toUpperCase()}</p>)}
        {contenido.firma && <p className="mt-3 text-xs italic text-slate-500">{contenido.firma}</p>}
      </div>
    </div>
  );
}
