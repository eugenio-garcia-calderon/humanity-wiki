/**
 * «Motores de 15 kW: puntos fuertes y débiles» (2026-11-30). A many-axis radar drawn like the party geometries of
 * «Geometría política» (public/observatorio-polarizacion: rings 0–10, a dashed «ideal» (slate here, not gold: amber read as one more motor), chips that switch each
 * figure on and off, one in focus), fed by radar15kw.ts. Under «Motor › Motor eléctrico» of the Triciclo family when
 * the design is not a bicycle. A row's «Usar» chooses the motor exactly as the catalogue selector does.
 */
import { Fragment, useMemo, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { cn } from '../../../utils/cn';
import { EJES, FILAS_RADAR, OBJETIVO, SELECCION_INICIAL, dato, type Eje, type FilaRadar } from './radar15kw';

const CX = 250, CY = 180, R = 125, TAM = { w: 500, h: 365 };
/** how much a side bows outwards between two axes (the political page bends by how alike both values are; here, fixed) */
const CURVA = 0.35;
/** the ideal's outline: neutral, so it never reads as one more motor (an amber line looked like the orange series) */
const IDEAL = 'var(--color-slate-500)', REJILLA = 'var(--color-slate-200)', TEXTO = 'var(--color-slate-700)';

const ang = (i: number, n: number) => -Math.PI / 2 + (2 * Math.PI * i) / n;
const punto = (a: number, r: number): [number, number] => [CX + r * Math.cos(a), CY + r * Math.sin(a)];
const r1 = (v: number) => Math.round(v * 10) / 10;

/** The figure's outline: between two axes, a blend of the straight chord and the arc, so it reads as a shape. */
function contorno(vals: number[]): string {
  const n = vals.length, paso = (2 * Math.PI) / n, pts: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, a0 = ang(i, n), r0 = (R * vals[i]) / 10, rr1 = (R * vals[j]) / 10;
    const A = punto(a0, r0), B = punto(a0 + paso, rr1);
    for (let t = 0; t < 16; t++) {
      const u = t / 16, E = punto(a0 + u * paso, r0 + (rr1 - r0) * u), C = [A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u];
      pts.push([C[0] + CURVA * (E[0] - C[0]), C[1] + CURVA * (E[1] - C[1])]);
    }
  }
  return 'M' + pts.map(p => `${r1(p[0])},${r1(p[1])}`).join('L') + 'Z';
}

const f1 = (v: number) => v.toLocaleString('es-ES', { maximumFractionDigits: 1 });

export function RadarMotores({ actual, alElegir }: { actual: string; alElegir: (id: string) => void }) {
  const [sel, setSel] = useState<Set<string>>(() => new Set(SELECCION_INICIAL));
  const [foco, setFoco] = useState<string | null>(null);
  const [punta, setPunta] = useState<{ id: string; eje: Eje } | null>(null);
  const visibles = FILAS_RADAR.filter(f => sel.has(f.c.id));
  const ranking = useMemo(() => [...FILAS_RADAR].sort((a, b) => b.suma - a.suma), []);
  const n = EJES.length;

  const alternar = (id: string) => setSel(s => { const t = new Set(s); if (t.has(id)) { t.delete(id); if (foco === id) setFoco(null); } else t.add(id); return t; });
  const filaPunta = punta ? FILAS_RADAR.find(f => f.c.id === punta.id) : null;

  return (
    <section aria-label="Motores de 15 kW comparados" className="mt-3 rounded-xl border border-slate-200 bg-white p-3">
      <h4 className="text-sm font-semibold text-slate-900">Motores de {OBJETIVO.kWCont} kW nominales y {OBJETIVO.kWPico} kW de pico: puntos fuertes y débiles</h4>
      <p className="mt-0.5 text-xs text-slate-500">Ocho motores de entre 14,5 y 21 kW continuos, en siete ejes de 0 a 10: cuanto más lejos del centro, mejor. La línea gris de trazos es el ideal: 10 en todo. Pulsa un nombre encendido para destacarlo y otra vez para ocultarlo; uno apagado se enciende al pulsarlo.</p>

      <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label="Motores en la gráfica">
        {FILAS_RADAR.map(f => {
          const on = sel.has(f.c.id), es = foco === f.c.id;
          return (
            <button key={f.c.id} type="button" aria-pressed={on}
              onClick={() => { if (on && !es) setFoco(f.c.id); else if (es) { setFoco(null); alternar(f.c.id); } else alternar(f.c.id); }}
              className={cn('inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] leading-5', on ? 'border-slate-400 bg-slate-50 text-slate-900' : 'border-slate-200 text-slate-400', es && 'ring-2 ring-slate-400 font-semibold')}>
              <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: on ? f.color : 'var(--color-slate-300)' }} />
              {f.c.corto}{actual === f.c.id ? ' ●' : ''}
            </button>
          );
        })}
      </div>

      <svg viewBox={`0 0 ${TAM.w} ${TAM.h}`} className="mx-auto mt-1 block w-full max-w-xl" role="img" aria-label="Gráfica radial de los motores seleccionados">
        {[2, 4, 6, 8, 10].map(k => <circle key={k} cx={CX} cy={CY} r={(R * k) / 10} fill="none" stroke={REJILLA} strokeWidth={1} />)}
        {EJES.map((e, i) => {
          const a = ang(i, n), [x, y] = punto(a, R), [lx, ly] = punto(a, R + 16);
          const ancla = Math.abs(Math.cos(a)) < 0.2 ? 'middle' : Math.cos(a) > 0 ? 'start' : 'end';
          return <Fragment key={e.id}>
            <line x1={CX} y1={CY} x2={x} y2={y} stroke={REJILLA} />
            <text x={lx} y={ly + (Math.sin(a) > 0.5 ? 8 : Math.sin(a) < -0.5 ? -2 : 4)} textAnchor={ancla} fontSize={13} fill={TEXTO} fontWeight={600}>{e.nombre}</text>
          </Fragment>;
        })}
        <text x={CX + 3} y={CY - R / 2 + 3} fontSize={9} fill="var(--color-slate-400)">5</text>
        <text x={CX + 3} y={CY - R + 3} fontSize={9} fill="var(--color-slate-400)">10</text>
        <path d={contorno(EJES.map(() => 10))} fill="none" stroke={IDEAL} strokeWidth={1.5} strokeDasharray="5 4" />
        <text x={CX + 6} y={CY - R - 6} fontSize={9} fill="var(--color-slate-500)">ideal</text>
        {visibles.map(f => {
          const vals = EJES.map(e => f.p[e.id] ?? 0), apagado = foco != null && foco !== f.c.id;
          return (
            <g key={f.c.id} opacity={apagado ? 0.25 : 1}>
              <path d={contorno(vals)} fill={f.color} fillOpacity={foco === f.c.id ? 0.22 : 0.1} stroke={f.color} strokeWidth={foco === f.c.id ? 2.5 : 2} strokeLinejoin="round" />
              {EJES.map((e, i) => {
                const v = f.p[e.id], [x, y] = punto(ang(i, n), (R * (v ?? 0)) / 10);
                return <g key={e.id}>
                  <circle cx={x} cy={y} r={4} fill={v == null ? 'white' : f.color} stroke={v == null ? f.color : 'white'} strokeWidth={2} />
                  <circle cx={x} cy={y} r={11} fill="transparent" style={{ cursor: 'pointer' }}
                    onMouseEnter={() => setPunta({ id: f.c.id, eje: e.id })} onMouseLeave={() => setPunta(null)} onClick={() => setPunta({ id: f.c.id, eje: e.id })} />
                </g>;
              })}
            </g>
          );
        })}
      </svg>
      <p className="min-h-[2.5rem] text-center text-xs text-slate-600" aria-live="polite">
        {filaPunta && punta ? <>
          <span className="font-semibold text-slate-900">{filaPunta.c.corto}</span> · {EJES.find(e => e.id === punta.eje)!.nombre}: {dato(filaPunta.m, filaPunta.c.calidad, punta.eje) ?? 'sin dato publicado'} → {filaPunta.p[punta.eje] == null ? 'cuenta como 0' : `${f1(filaPunta.p[punta.eje]!)} de 10`}
        </> : 'Toca un punto para ver el dato que hay detrás. Un círculo hueco en el centro es un dato que el fabricante no publica: no es que sea malo, es que no se sabe.'}
      </p>

      <div className="mt-1 rounded-lg bg-slate-50 p-2 text-xs text-slate-700">
        <p><span className="font-semibold">Con los datos publicados</span>, de más a menos (suma de los siete ejes, sobre 70; lo que falta cuenta 0):</p>
        <ol className="mt-1 list-decimal pl-5">
          {ranking.map(f => <li key={f.c.id}><span className="font-medium">{f.c.corto}</span>: {f1(f.suma)} · {f.datos} de 7 datos</li>)}
        </ol>
      </div>

      <Tabla filas={FILAS_RADAR} actual={actual} alElegir={alElegir} />

      <details className="mt-2 text-xs text-slate-600">
        <summary className="cursor-pointer font-medium text-slate-800">Cómo se puntúa cada eje y por qué esa nota de calidad</summary>
        <ul className="mt-1 list-disc space-y-0.5 pl-5">{EJES.map(e => <li key={e.id}><span className="font-medium">{e.nombre}</span>: {e.escala}.</li>)}</ul>
        <p className="mt-2">La nota de «Garantía y calidad» es nuestra, no del fabricante. Ningún fabricante de esta lista publica años de garantía salvo Golden Motor (1 año) y el anuncio de Shinegle («de 3 meses a 1 año»):</p>
        <ul className="mt-1 list-disc space-y-0.5 pl-5">{FILAS_RADAR.map(f => <li key={f.c.id}><span className="font-medium">{f.c.corto} ({f.c.calidad.nota}/10)</span>: {f.c.calidad.porque}</li>)}</ul>
        <p className="mt-2">Las cifras se leyeron el 30-11-2026 en los resultados del buscador, sin abrir cada página; los precios son de una tienda, en dólares pasados a euros, el motor solo (sin controlador). Fuera de la lista se quedaron el EMRAX 188 (ligerísimo y del 96 %, pero da 23 kW continuos o más) y el Brogen de 144 V (15/30 kW, pero sin masa publicada y con precio de kit).</p>
      </details>
    </section>
  );
}

function Tabla({ filas, actual, alElegir }: { filas: FilaRadar[]; actual: string; alElegir: (id: string) => void }) {
  return (
    <div className="-mx-1 mt-2 overflow-x-auto rounded-lg border border-slate-200">
      <table className="w-full min-w-[44rem] border-collapse text-[11px]">
        <thead className="bg-slate-50 text-slate-500">
          <tr>
            <th scope="col" className="sticky left-0 bg-slate-50 px-1.5 py-1 text-left font-semibold">Motor</th>
            {EJES.map(e => <th key={e.id} scope="col" className="px-1.5 py-1 text-right font-semibold leading-tight">{e.nombre}</th>)}
            <th scope="col" className="px-1.5 py-1 text-right font-semibold">Suma</th>
            <th scope="col" className="px-1.5 py-1" />
          </tr>
        </thead>
        <tbody>
          {filas.map(f => {
            const es = actual === f.c.id;
            return (
              <tr key={f.c.id} className={cn('border-t border-slate-100', es && 'bg-emerald-50')}>
                <th scope="row" className={cn('sticky left-0 max-w-[10rem] px-1.5 py-1 text-left font-normal leading-tight', es ? 'bg-emerald-50' : 'bg-white')}>
                  <span className="mr-1 inline-block h-2 w-2 rounded-full align-middle" style={{ background: f.color }} />
                  <span className="text-slate-900">{f.m.marca} {f.m.modelo}</span>
                  <a href={f.m.fuente} target="_blank" rel="noopener noreferrer" className="ml-1 inline-flex align-middle text-slate-400 hover:text-teal-700" aria-label={`Fuente de ${f.c.corto}`}><ExternalLink className="h-3 w-3" /></a>
                </th>
                {EJES.map(e => {
                  const d = dato(f.m, f.c.calidad, e.id), v = f.p[e.id];
                  return <td key={e.id} className="whitespace-nowrap px-1.5 py-1 text-right tabular-nums">
                    <span className={cn('block', d == null ? 'text-slate-300' : 'text-slate-800')}>{e.id === 'calidad' ? `${f.c.calidad.nota}/10` : d ?? 'sin dato'}</span>
                    {e.id !== 'calidad' && <span className="block text-[10px] text-slate-400">{v == null ? '0' : f1(v)}</span>}
                  </td>;
                })}
                <td className="px-1.5 py-1 text-right font-semibold tabular-nums text-slate-900">{f1(f.suma)}</td>
                <td className="px-1.5 py-1 text-right">
                  <button type="button" onClick={() => alElegir(f.c.id)} disabled={es}
                    className={cn('rounded border px-1.5 py-0.5 text-[10px]', es ? 'border-emerald-300 text-emerald-800' : 'border-slate-300 text-slate-700 hover:border-teal-500 hover:text-teal-800')}>
                    {es ? 'En el diseño' : 'Usar'}
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="px-2 py-1 text-[10px] text-slate-500">Arriba, el dato publicado; debajo, su nota de 0 a 10. «Usar» lo pone en el diseño como el selector del catálogo: sus cifras pasan a los deslizadores del motor.</p>
    </div>
  );
}
