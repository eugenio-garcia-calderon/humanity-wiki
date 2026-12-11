import { useId, useMemo, useState, type ReactNode } from 'react';
import { fmt, horaTexto } from './modelo';

// Hand-drawn SVG charts for the renewable-heating page: no chart library for three kinds of figure.
// Colours are Tailwind palette variables (`var(--color-…)`), never fixed hex values.

export type Serie = { nombre: string; valores: number[]; color: string; area?: boolean; discontinua?: boolean; ancho?: number };

/** Lines (and filled areas) over the 24 hours of a day, with a cursor that reads every series. */
export function GraficaDia({ series, horas, unidad, min, max, marcador, alto = 220, bandas, onHora }: {
  series: Serie[]; horas: number[]; unidad: string; min?: number; max?: number; marcador?: number; alto?: number;
  /** Shaded spans, e.g. the hours the stove burns. */
  bandas?: { desde: number; hasta: number; color: string; etiqueta?: string }[];
  onHora?: (h: number) => void;
}) {
  const W = 640, H = alto, iz = 40, de = 10, ar = 12, ab = 26;
  const todos = series.flatMap(s => s.valores).filter(Number.isFinite);
  const yMin = min ?? Math.floor(Math.min(0, ...todos));
  const yMax0 = max ?? Math.max(1, ...todos);
  const yMax = yMax0 === yMin ? yMin + 1 : yMax0;
  const x = (h: number) => iz + (h / 24) * (W - iz - de);
  const y = (v: number) => ar + (1 - (v - yMin) / (yMax - yMin)) * (H - ar - ab);
  const [cursor, setCursor] = useState<number | null>(null);
  const idClip = useId().replace(/:/g, '');
  const marcas = useMemo(() => {
    const paso = niceStep((yMax - yMin) / 4);
    const r: number[] = [];
    for (let v = Math.ceil(yMin / paso) * paso; v <= yMax + 1e-9; v += paso) r.push(+v.toFixed(6));
    return r;
  }, [yMin, yMax]);
  const i = cursor ?? (marcador != null ? Math.round(marcador / 24 * (horas.length)) % horas.length : null);
  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full touch-none select-none"
        onPointerMove={e => {
          const r = (e.currentTarget as SVGSVGElement).getBoundingClientRect();
          const h = ((e.clientX - r.left) / r.width * W - iz) / (W - iz - de) * 24;
          if (h < 0 || h > 24) { setCursor(null); return; }
          const k = Math.min(horas.length - 1, Math.max(0, Math.round(h / 24 * horas.length)));
          setCursor(k);
          if (e.buttons === 1 && onHora) onHora(horas[k]);
        }}
        onPointerDown={e => { if (!onHora) return; const r = (e.currentTarget as SVGSVGElement).getBoundingClientRect(); const h = ((e.clientX - r.left) / r.width * W - iz) / (W - iz - de) * 24; if (h >= 0 && h <= 24) onHora(Math.round(h * 6) / 6); }}
        onPointerLeave={() => setCursor(null)}>
        <defs><clipPath id={idClip}><rect x={iz} y={ar} width={W - iz - de} height={H - ar - ab} /></clipPath></defs>
        {(bandas || []).map((b, k) => (
          <g key={k}>
            <rect x={x(b.desde)} y={ar} width={Math.max(1, x(b.hasta) - x(b.desde))} height={H - ar - ab} fill={b.color} opacity={0.16} />
          </g>
        ))}
        {marcas.map(v => (
          <g key={v}>
            <line x1={iz} x2={W - de} y1={y(v)} y2={y(v)} stroke="var(--color-slate-200)" strokeWidth={1} />
            <text x={iz - 6} y={y(v) + 4} textAnchor="end" fontSize={11} fill="var(--color-slate-500)">{fmt(v, Math.abs(v) < 10 && v % 1 ? 1 : 0)}</text>
          </g>
        ))}
        {yMin < 0 && yMax > 0 && <line x1={iz} x2={W - de} y1={y(0)} y2={y(0)} stroke="var(--color-slate-400)" strokeWidth={1} />}
        {[0, 3, 6, 9, 12, 15, 18, 21, 24].map(h => (
          <text key={h} x={x(h)} y={H - 8} textAnchor="middle" fontSize={11} fill="var(--color-slate-500)">{h}h</text>
        ))}
        <g clipPath={`url(#${idClip})`}>
          {series.map(s => {
            const pts = s.valores.map((v, k) => `${x(horas[k]).toFixed(1)},${y(v).toFixed(1)}`);
            const d = 'M' + pts.join('L');
            return (
              <g key={s.nombre}>
                {s.area && <path d={`${d}L${x(horas[horas.length - 1])},${y(Math.max(yMin, 0))}L${x(horas[0])},${y(Math.max(yMin, 0))}Z`} fill={s.color} opacity={0.18} />}
                <path d={d} fill="none" stroke={s.color} strokeWidth={s.ancho ?? 2.4} strokeLinejoin="round" strokeDasharray={s.discontinua ? '6 5' : undefined}
                  className="cr-trazo" pathLength={1} />
              </g>
            );
          })}
        </g>
        {i != null && horas[i] != null && (
          <g pointerEvents="none">
            <line x1={x(horas[i])} x2={x(horas[i])} y1={ar} y2={H - ab} stroke="var(--color-slate-900)" strokeWidth={1.2} strokeDasharray="3 3" />
            {series.map(s => Number.isFinite(s.valores[i]) && <circle key={s.nombre} cx={x(horas[i])} cy={y(s.valores[i])} r={4} fill="white" stroke={s.color} strokeWidth={2.4} />)}
          </g>
        )}
      </svg>
      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
        {i != null && <span className="font-mono font-bold text-slate-900">{horaTexto(horas[i])}</span>}
        {series.map(s => (
          <span key={s.nombre} className="inline-flex items-center gap-1">
            <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: s.color }} />
            {s.nombre}{i != null && Number.isFinite(s.valores[i]) && <b className="tabular-nums text-slate-900">{fmt(s.valores[i], 1)} {unidad}</b>}
          </span>
        ))}
        {(bandas || []).filter(b => b.etiqueta).slice(0, 1).map(b => (
          <span key="b" className="inline-flex items-center gap-1"><span className="inline-block h-2.5 w-4 rounded-sm" style={{ background: b.color, opacity: 0.35 }} />{b.etiqueta}</span>
        ))}
      </div>
    </div>
  );
}

function niceStep(x: number) {
  const p = Math.pow(10, Math.floor(Math.log10(Math.max(1e-9, x))));
  const m = x / p;
  return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10) * p;
}

/** Horizontal stacked bars: one row per item, segments with their colours. */
export function BarrasApiladas({ filas, unidad, max: maxDado, d = 0 }: {
  filas: { nombre: ReactNode; partes: { valor: number; color: string; nombre: string }[]; referencia?: number; nota?: ReactNode }[];
  unidad: string; max?: number; d?: number;
}) {
  const max = maxDado ?? Math.max(1, ...filas.map(f => Math.max(f.referencia ?? 0, f.partes.reduce((s, p) => s + Math.max(0, p.valor), 0))));
  return (
    <div className="space-y-3">
      {filas.map((f, k) => {
        const total = f.partes.reduce((s, p) => s + Math.max(0, p.valor), 0);
        return (
          <div key={k}>
            <div className="mb-1 flex items-baseline justify-between gap-2 text-sm">
              <span className="font-bold text-slate-800">{f.nombre}</span>
              <span className="font-mono text-xs tabular-nums text-slate-600">{fmt(total, d)} {unidad}</span>
            </div>
            <div className="relative flex h-5 overflow-hidden rounded-full bg-slate-100">
              {f.partes.map(p => (
                <div key={p.nombre} title={`${p.nombre}: ${fmt(p.valor, d)} ${unidad}`}
                  className="h-full transition-[width] duration-700 ease-out first:rounded-l-full"
                  style={{ width: `${Math.max(0, p.valor) / max * 100}%`, background: p.color }} />
              ))}
              {f.referencia != null && (
                <div className="absolute inset-y-0 w-0.5 bg-slate-900 transition-[left] duration-700" style={{ left: `${Math.min(100, f.referencia / max * 100)}%` }} />
              )}
            </div>
            {f.nota && <div className="mt-0.5 text-xs text-slate-500">{f.nota}</div>}
          </div>
        );
      })}
    </div>
  );
}

/** A ring split by shares, with its total in the middle. */
export function Anillo({ partes, centro, sub, tamano = 180 }: { partes: { valor: number; color: string; nombre: string }[]; centro: ReactNode; sub?: ReactNode; tamano?: number }) {
  const total = Math.max(1e-9, partes.reduce((s, p) => s + Math.max(0, p.valor), 0));
  const r = 70, c = 2 * Math.PI * r;
  let acumulado = 0;
  return (
    <div className="relative mx-auto" style={{ width: tamano, height: tamano }}>
      <svg viewBox="0 0 180 180" className="h-full w-full -rotate-90">
        <circle cx={90} cy={90} r={r} fill="none" stroke="var(--color-slate-100)" strokeWidth={22} />
        {partes.map(p => {
          const largo = Math.max(0, p.valor) / total * c;
          const el = <circle key={p.nombre} cx={90} cy={90} r={r} fill="none" stroke={p.color} strokeWidth={22}
            strokeDasharray={`${largo} ${c - largo}`} strokeDashoffset={-acumulado} className="transition-all duration-700 ease-out"><title>{p.nombre}</title></circle>;
          acumulado += largo;
          return el;
        })}
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">
        <div><div className="text-xl font-black text-slate-900">{centro}</div>{sub && <div className="text-xs text-slate-500">{sub}</div>}</div>
      </div>
    </div>
  );
}

/** Lines over years (the 20-year cost comparison and the loan). */
export function GraficaAnos({ series, anos, unidad, alto = 240 }: { series: { nombre: string; valores: number[]; color: string; grueso?: boolean }[]; anos: number; unidad: string; alto?: number }) {
  const W = 640, H = alto, iz = 56, de = 12, ar = 12, ab = 26;
  const max = Math.max(1, ...series.flatMap(s => s.valores));
  const x = (a: number) => iz + a / anos * (W - iz - de);
  const y = (v: number) => ar + (1 - v / max) * (H - ar - ab);
  const paso = niceStep(max / 4);
  const marcas: number[] = [];
  for (let v = 0; v <= max + 1e-9; v += paso) marcas.push(v);
  const [cursor, setCursor] = useState<number | null>(null);
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full touch-none"
        onPointerMove={e => { const r = (e.currentTarget as SVGSVGElement).getBoundingClientRect(); const a = Math.round(((e.clientX - r.left) / r.width * W - iz) / (W - iz - de) * anos); setCursor(a >= 0 && a <= anos ? a : null); }}
        onPointerLeave={() => setCursor(null)}>
        {marcas.map(v => (
          <g key={v}>
            <line x1={iz} x2={W - de} y1={y(v)} y2={y(v)} stroke="var(--color-slate-200)" />
            <text x={iz - 6} y={y(v) + 4} textAnchor="end" fontSize={11} fill="var(--color-slate-500)">{v >= 1000 ? `${fmt(v / 1000)}k` : fmt(v)}</text>
          </g>
        ))}
        {Array.from({ length: anos + 1 }, (_, a) => a).filter(a => a % (anos > 12 ? 5 : 2) === 0).map(a => (
          <text key={a} x={x(a)} y={H - 8} textAnchor="middle" fontSize={11} fill="var(--color-slate-500)">{a}</text>
        ))}
        {series.map(s => (
          <path key={s.nombre} d={'M' + s.valores.map((v, a) => `${x(a).toFixed(1)},${y(v).toFixed(1)}`).join('L')} fill="none" stroke={s.color}
            strokeWidth={s.grueso ? 3.5 : 2.2} strokeLinejoin="round" className="cr-trazo" pathLength={1} />
        ))}
        {cursor != null && <line x1={x(cursor)} x2={x(cursor)} y1={ar} y2={H - ab} stroke="var(--color-slate-900)" strokeDasharray="3 3" />}
      </svg>
      <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-600">
        {cursor != null && <b className="text-slate-900">Año {cursor}</b>}
        {series.map(s => (
          <span key={s.nombre} className="inline-flex items-center gap-1"><span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: s.color }} />{s.nombre}
            {cursor != null && <b className="tabular-nums text-slate-900">{fmt(s.valores[cursor] ?? 0)} {unidad}</b>}</span>
        ))}
      </div>
    </div>
  );
}
