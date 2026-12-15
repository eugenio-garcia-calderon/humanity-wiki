import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw, Save } from 'lucide-react';
import {
  AJUSTES_INICIALES, FUENTES_PRECIOS, MEDIDA, MEDIDAS, dispersion, fmt, puntosPorUnidad, valorPunto, valorRed,
  type Ajustes, type IdMedida, type Inventario,
} from '../../data/redIntercambio';
import { cn } from '../../utils/cn';
import { guardarAjustes, leerDivisas, type Divisas } from './api';
import type { Comun } from './Comprar';
import { Accion, Aviso, claseEntrada } from './ui';

/** The block's lead-in, inside its collapsible (the collapsible carries the title). */
function Seccion({ entradilla, children }: { titulo?: string; entradilla?: ReactNode; children: ReactNode }) {
  return <div>{entradilla && <p className="mb-5 max-w-[68ch] text-sm leading-relaxed text-slate-600">{entradilla}</p>}{children}</div>;
}
function Puntos({ n, grande }: { n: number; grande?: boolean }) {
  return <span className="whitespace-nowrap tabular-nums"><span className={grande ? 'text-3xl font-bold tracking-tight' : 'font-bold'}>{fmt(n, n % 1 ? 2 : 0)}</span> <span className="text-sm font-medium opacity-70">puntos</span></span>;
}

// «El punto» (what it is worth and how it compares with currencies) and «Lo que respalda la red» (how many points the
// stock can back). Both read the same adjustable values: anybody can try others here; an administrator can save them.

export type Ajustables = { ajustes: Ajustes; setAjustes: (a: Ajustes) => void };

function Numero({ valor, alCambiar, paso = 'any', ancho = 'w-24', etiqueta }: { valor: number; alCambiar: (n: number) => void; paso?: string; ancho?: string; etiqueta: string }) {
  return <input aria-label={etiqueta} type="number" min={0} step={paso} value={Number.isFinite(valor) ? valor : 0}
    onChange={e => alCambiar(Math.max(0, Number(e.target.value) || 0))} className={cn(claseEntrada, ancho, 'py-1.5 text-right tabular-nums')} />;
}

function BarraGuardar({ c, aj, original }: { c: Comun; aj: Ajustables; original: Ajustes }) {
  const [msg, setMsg] = useState<{ t: string; bien: boolean } | null>(null);
  const cambiado = JSON.stringify(aj.ajustes) !== JSON.stringify(original);
  if (!cambiado && !msg) return null;
  return (
    <div className="sticky bottom-3 z-10 mt-6 flex flex-wrap items-center gap-3 rounded-2xl bg-slate-950 px-4 py-3 text-slate-50 shadow-lg">
      <p className="min-w-0 flex-1 text-sm">{cambiado ? 'Estás probando otros valores. Solo los ves tú: la tienda sigue con los guardados.' : msg?.t}</p>
      {cambiado && <Accion tono="suave" onClick={() => { aj.setAjustes(original); setMsg(null); }}><RotateCcw aria-hidden className="h-4 w-4" />Volver a los guardados</Accion>}
      {cambiado && c.estado.yo?.admin && (
        <Accion onClick={async () => {
          const r = await guardarAjustes(aj.ajustes);
          if (!r.ok) return setMsg({ t: r.error, bien: false });
          setMsg({ t: 'Guardados: la tienda ya usa estos valores.', bien: true }); await c.recargar();
        }} className="bg-amber-400 text-slate-950 hover:bg-amber-300"><Save aria-hidden className="h-4 w-4" />Guardar para toda la red</Accion>
      )}
      {msg && !cambiado && <Aviso texto={msg.t} bien={msg.bien} />}
    </div>
  );
}

// ── THE POINT ────────────────────────────────────────────────────────────────
const MONEDAS: { id: string; nombre: string }[] = [
  { id: 'USD', nombre: 'Dólar estadounidense' }, { id: 'GBP', nombre: 'Libra esterlina' }, { id: 'CHF', nombre: 'Franco suizo' },
  { id: 'JPY', nombre: 'Yen japonés' }, { id: 'CNY', nombre: 'Yuan chino' }, { id: 'MXN', nombre: 'Peso mexicano' }, { id: 'BRL', nombre: 'Real brasileño' },
];

/** The point in dollars over the last 90 days of ECB rates. One series, so no legend; a crosshair and a tooltip. */
function GraficoDolar({ serie }: { serie: { fecha: string; usd: number }[] }) {
  const ref = useRef<SVGSVGElement>(null);
  const [i, setI] = useState<number | null>(null);
  const W = 640, H = 220, M = { l: 44, r: 12, t: 12, b: 26 };
  const ys = serie.map(s => s.usd);
  const min = Math.min(...ys), max = Math.max(...ys);
  const pad = (max - min) * 0.15 || max * 0.01;
  const y0 = min - pad, y1 = max + pad;
  const x = (k: number) => M.l + (k / Math.max(1, serie.length - 1)) * (W - M.l - M.r);
  const y = (v: number) => M.t + (1 - (v - y0) / (y1 - y0)) * (H - M.t - M.b);
  const d = serie.map((s, k) => `${k ? 'L' : 'M'}${x(k).toFixed(1)},${y(s.usd).toFixed(1)}`).join('');
  const marcas = [y0 + (y1 - y0) * 0.15, (y0 + y1) / 2, y1 - (y1 - y0) * 0.15];
  const mover = (e: React.PointerEvent) => {
    const r = ref.current?.getBoundingClientRect(); if (!r) return;
    const px = ((e.clientX - r.left) / r.width) * W;
    setI(Math.max(0, Math.min(serie.length - 1, Math.round(((px - M.l) / (W - M.l - M.r)) * (serie.length - 1)))));
  };
  const p = i == null ? null : serie[i];
  return (
    <div className="relative">
      <svg ref={ref} viewBox={`0 0 ${W} ${H}`} className="w-full touch-none" role="img" aria-label="Valor del punto en dólares, últimos 90 días"
        onPointerMove={mover} onPointerLeave={() => setI(null)}>
        {marcas.map(v => <g key={v}><line x1={M.l} x2={W - M.r} y1={y(v)} y2={y(v)} className="stroke-slate-200" />
          <text x={M.l - 6} y={y(v) + 4} textAnchor="end" className="fill-slate-500 text-[11px] tabular-nums">{fmt(v, 2)}</text></g>)}
        <text x={M.l} y={H - 6} className="fill-slate-500 text-[11px]">{new Date(serie[0].fecha).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })}</text>
        <text x={W - M.r} y={H - 6} textAnchor="end" className="fill-slate-500 text-[11px]">{new Date(serie[serie.length - 1].fecha).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })}</text>
        <path d={d} fill="none" strokeWidth={2} strokeLinejoin="round" className="stroke-indigo-600" />
        {p && <g><line x1={x(i!)} x2={x(i!)} y1={M.t} y2={H - M.b} className="stroke-slate-400" strokeDasharray="3 3" />
          <circle cx={x(i!)} cy={y(p.usd)} r={4.5} className="fill-indigo-600 stroke-white" strokeWidth={2} /></g>}
      </svg>
      {p && (
        <div className="pointer-events-none absolute top-1 rounded-lg bg-slate-900 px-2.5 py-1.5 text-xs text-slate-50 shadow"
          style={{ left: `${Math.min(80, (x(i!) / W) * 100)}%` }}>
          {new Date(p.fecha).toLocaleDateString('es-ES', { day: 'numeric', month: 'long' })}: <strong className="tabular-nums">{fmt(p.usd, 3)} $</strong>
        </div>
      )}
    </div>
  );
}

export function ElPunto({ c, aj }: { c: Comun; aj: Ajustables }) {
  const a = aj.ajustes;
  const v = valorPunto(a);
  const disp = dispersion(a);
  const [div, setDiv] = useState<Divisas | null>(null);
  const [errorDiv, setErrorDiv] = useState<string | null>(null);
  useEffect(() => { let vivo = true; void leerDivisas().then(r => { if (!vivo) return; r.ok ? setDiv(r.datos) : setErrorDiv(r.error); }); return () => { vivo = false; }; }, []);
  const ultimo = div?.datos[div.datos.length - 1];
  const serie = useMemo(() => (div?.datos || []).filter(d => d.tasas.USD).map(d => ({ fecha: d.fecha, usd: v.euros * d.tasas.USD })), [div, v.euros]);
  const set = (k: 'porPunto' | 'pesos' | 'euros', id: IdMedida, n: number) => aj.setAjustes({ ...a, [k]: { ...a[k], [id]: n } });
  const referencias = MEDIDAS.filter(m => (AJUSTES_INICIALES.porPunto[m.id] ?? 0) > 0 || (a.porPunto[m.id] ?? 0) > 0);

  return (
    <Seccion titulo="Qué vale un punto"
      entradilla={<>El punto es la unidad de la red, como el euro o el dólar, pero respaldado por cosas. Vale la <strong>media ponderada</strong> de sus cuatro referencias: lo que cuestan en euros los litros de aceite, los kWh, la noche en una ecoaldea y la harina de bellota que compra un punto. Cambia cualquier valor para probar.</>}>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <div className="overflow-x-auto rounded-2xl bg-slate-50">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-slate-600"><tr>
              <th className="px-4 py-2 font-semibold">1 punto es igual a</th><th className="px-2 py-2 font-semibold">Precio de referencia</th>
              <th className="px-2 py-2 text-right font-semibold">Punto en €</th><th className="px-4 py-2 text-right font-semibold">Peso</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {referencias.map(m => {
                const ref = v.referencias.find(r => r.id === m.id);
                return (
                  <tr key={m.id}>
                    <td className="px-4 py-2"><span className="inline-flex items-center gap-2"><Numero etiqueta={`${m.corta} por punto`} valor={a.porPunto[m.id] ?? 0} alCambiar={n => set('porPunto', m.id, n)} ancho="w-20" /> {m.corta}</span></td>
                    <td className="px-2 py-2"><span className="inline-flex items-center gap-2"><Numero etiqueta={`Euros por ${m.unidad}`} valor={a.euros[m.id]} alCambiar={n => set('euros', m.id, n)} ancho="w-20" /> €/{m.unidad}</span></td>
                    <td className="whitespace-nowrap px-2 py-2 text-right font-semibold tabular-nums">{ref ? `${fmt(ref.euros, 2)} €` : '—'}</td>
                    <td className="px-4 py-2 text-right"><Numero etiqueta={`Peso de ${m.corta}`} valor={a.pesos[m.id] ?? 0} alCambiar={n => set('pesos', m.id, n)} ancho="w-16" /></td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot className="bg-slate-950 text-white"><tr><td className="px-4 py-3 font-semibold" colSpan={2}>1 punto, media ponderada</td>
              <td className="px-2 py-3 text-right text-lg font-bold tabular-nums">{fmt(v.euros, 2)} €</td><td /></tr></tfoot>
          </table>
        </div>
        <div className="space-y-4">
          {disp > 1.5 && c.estado.yo?.admin && (
            <div className="flex gap-3 rounded-2xl bg-amber-50 p-4 text-sm leading-relaxed text-amber-950">
              <AlertTriangle aria-hidden className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
              <p>Las referencias no valen lo mismo: la más cara multiplica por {fmt(disp, 1)} a la más barata. Quien tenga puntos preferirá canjearlos por la referencia más cara, y la red tendría que entregar más valor del que recibió. Para que el punto sea estable, las cuatro deberían valer parecido en euros.</p>
            </div>
          )}
          <div className="rounded-2xl bg-slate-50 p-4 text-sm">
            <p className="font-semibold text-slate-900">El resto de medidas, en puntos</p>
            <ul className="mt-2 space-y-1 text-slate-700">
              {MEDIDAS.filter(m => !(a.porPunto[m.id] > 0)).map(m => (
                <li key={m.id} className="flex items-center justify-between gap-2">
                  <span>1 {m.unidad} de {m.nombre.toLowerCase()}</span>
                  <span className="inline-flex items-center gap-2"><Numero etiqueta={`Euros por ${m.unidad}`} valor={a.euros[m.id]} alCambiar={n => set('euros', m.id, n)} ancho="w-20" />€ =
                    <strong className="w-16 text-right tabular-nums">{fmt(puntosPorUnidad(m.id, a, v.euros), 2)}</strong></span>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-xs text-slate-500">Se calculan con su precio en euros y el valor del punto.</p>
          </div>
        </div>
      </div>

      <h3 className="mt-8 text-lg font-bold text-slate-950">El punto frente a otras monedas</h3>
      <p className="mt-1 max-w-[68ch] text-sm text-slate-600">Con los tipos de cambio de referencia del Banco Central Europeo{ultimo ? ` del ${new Date(ultimo.fecha).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' })}` : ''}. El valor del punto en euros sale de sus referencias; frente al dólar o la libra se mueve con el tipo de cambio.</p>
      {errorDiv && <p className="mt-3 text-sm text-red-800">{errorDiv}</p>}
      {ultimo && (
        <div className="mt-4 grid gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <ul className="divide-y divide-slate-100 rounded-2xl bg-slate-50 text-sm">
            <li className="flex justify-between px-4 py-2.5"><span>Euro</span><span className="tabular-nums"><strong>{fmt(v.euros, 2)} €</strong> · 1 € = {fmt(v.euros ? 1 / v.euros : 0, 3)} puntos</span></li>
            {MONEDAS.filter(m => ultimo.tasas[m.id]).map(m => (
              <li key={m.id} className="flex justify-between gap-2 px-4 py-2.5"><span>{m.nombre}</span>
                <span className="tabular-nums"><strong>{fmt(v.euros * ultimo.tasas[m.id], 2)} {m.id}</strong> · 1 {m.id} = {fmt(v.euros ? 1 / (v.euros * ultimo.tasas[m.id]) : 0, 3)} puntos</span></li>
            ))}
          </ul>
          {serie.length > 1 && (
            <div className="rounded-2xl bg-slate-50 p-4">
              <p className="font-semibold text-slate-900">Un punto en dólares, últimos 90 días</p>
              <GraficoDolar serie={serie} />
            </div>
          )}
        </div>
      )}
      <details className="mt-6 text-sm text-slate-600">
        <summary className="cursor-pointer font-semibold text-slate-800">De dónde salen los precios de referencia</summary>
        <ul className="mt-2 list-disc space-y-1 pl-5">{MEDIDAS.map(m => <li key={m.id}><strong>{m.nombre}:</strong> {FUENTES_PRECIOS[m.id]}</li>)}</ul>
      </details>
      <BarraGuardar c={c} aj={aj} original={c.estado.ajustes} />
    </Seccion>
  );
}

// ── WHAT BACKS THE NETWORK ───────────────────────────────────────────────────
const CAMPOS_INVENTARIO: { id: keyof Inventario; nombre: string; unidad: string }[] = [
  { id: 'energiaMWh', nombre: 'Energía renovable en el banco de energía', unidad: 'MWh' },
  { id: 'olivos', nombre: 'Olivos en el banco de aceite', unidad: 'olivos' },
  { id: 'litrosPorOlivo', nombre: 'Aceite por olivo y cosecha', unidad: 'L' },
  { id: 'hectareasBosque', nombre: 'Hectáreas forestales en el banco de madera', unidad: 'ha' },
  { id: 'kgMaderaPorHa', nombre: 'Madera por hectárea y año', unidad: 'kg' },
  { id: 'bellotaKg', nombre: 'Harina de bellota', unidad: 'kg' },
  { id: 'cristalM2', nombre: 'Cristal', unidad: 'm²' },
  { id: 'huevosDocenas', nombre: 'Huevos', unidad: 'docenas' },
  { id: 'kmFlota', nombre: 'Kilómetros de flota', unidad: 'km' },
  { id: 'nochesAldea', nombre: 'Noches en aldeas', unidad: 'noches' },
];

export function Respaldo({ c, aj }: { c: Comun; aj: Ajustables }) {
  const a = aj.ajustes;
  const r = valorRed(a);
  const setI = (k: keyof Inventario, n: number) => aj.setAjustes({ ...a, inventario: { ...a.inventario, [k]: n } });
  const conStock = r.filas.filter(f => f.unidades > 0);
  return (
    <Seccion titulo="Lo que respalda la red"
      entradilla={<>Un punto solo se pone a la venta si hay algo que lo respalda. Esto es lo que hay hoy en los bancos de la red, cuántos puntos vale y cuánto se lleva la red de comisión ({fmt(a.comision * 100)} %) si se vende todo. Escribe lo que vaya entrando en cada banco.</>}>
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl bg-slate-950 p-5 text-white"><p className="text-sm text-slate-300">Puntos que se pueden poner a la venta</p><p className="mt-1"><Puntos n={Math.round(r.puntos)} grande /></p></div>
        <div className="rounded-2xl bg-slate-50 p-5"><p className="text-sm text-slate-600">Comisión de la red si se vende todo</p><p className="mt-1 text-slate-900"><Puntos n={Math.round(r.comision)} grande /></p>
          <p className="mt-1 text-xs text-slate-500">El {fmt(a.comision * 100)} % del respaldo a precio de mercado: {fmt(r.euros * a.comision)} €</p></div>
        <div className="rounded-2xl bg-slate-50 p-5"><p className="text-sm text-slate-600">Valor del respaldo a precio de mercado</p><p className="mt-1 text-3xl font-bold tracking-tight text-slate-900 tabular-nums">{fmt(r.euros)} €</p>
          <p className="mt-1 text-xs text-slate-500">{fmt(r.respaldo, 2)} € por punto puesto a la venta, frente a {fmt(r.euroPunto, 2)} € que vale de media un punto</p></div>
      </div>

      <div className="mt-5 overflow-x-auto rounded-2xl bg-slate-50">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-slate-600"><tr>
            <th className="px-4 py-2 font-semibold">Banco</th><th className="px-2 py-2 font-semibold">Qué hay</th>
            <th className="px-2 py-2 text-right font-semibold">En su medida</th><th className="px-2 py-2 text-right font-semibold">Puntos</th>
            <th className="px-2 py-2 text-right font-semibold">Comisión</th><th className="px-4 py-2 text-right font-semibold">A precio de mercado</th></tr></thead>
          <tbody className="divide-y divide-slate-100">
            {conStock.map(f => (
              <tr key={f.id}>
                <td className="px-4 py-2 font-semibold text-slate-900">{f.nombre}</td>
                <td className="px-2 py-2 text-slate-600">{f.detalle}</td>
                <td className="px-2 py-2 text-right tabular-nums">{fmt(f.unidades)} {MEDIDA[f.medida].corta}</td>
                <td className="px-2 py-2 text-right font-semibold tabular-nums">{fmt(f.puntos)}</td>
                <td className="px-2 py-2 text-right tabular-nums">{fmt(f.comision)}</td>
                <td className="px-4 py-2 text-right tabular-nums">{fmt(f.euros)} €</td>
              </tr>
            ))}
          </tbody>
          <tfoot className="border-t-2 border-slate-300 font-bold"><tr><td className="px-4 py-2" colSpan={3}>Total</td>
            <td className="px-2 py-2 text-right tabular-nums">{fmt(r.puntos)}</td><td className="px-2 py-2 text-right tabular-nums">{fmt(r.comision)}</td>
            <td className="px-4 py-2 text-right tabular-nums">{fmt(r.euros)} €</td></tr></tfoot>
        </table>
      </div>
      <p className="mt-2 text-xs text-slate-500">El aceite cuenta una cosecha; la madera, el crecimiento de un año. Los puntos de las cuatro referencias salen de su equivalencia fija; los demás, de su precio en euros.</p>

      <h3 className="mt-8 text-lg font-bold text-slate-900">Lo que hay en cada banco</h3>
      <div className="mt-3 grid gap-x-6 gap-y-3 rounded-2xl bg-slate-50 p-5 sm:grid-cols-2">
        {CAMPOS_INVENTARIO.map(f => (
          <label key={f.id} className="flex items-center justify-between gap-3 text-sm">
            <span className="text-slate-700">{f.nombre}</span>
            <span className="inline-flex items-center gap-2"><Numero etiqueta={f.nombre} valor={a.inventario[f.id]} alCambiar={n => setI(f.id, n)} ancho="w-28" /><span className="w-14 text-slate-500">{f.unidad}</span></span>
          </label>
        ))}
        <label className="flex items-center justify-between gap-3 text-sm">
          <span className="text-slate-700">Comisión de la red</span>
          <span className="inline-flex items-center gap-2"><Numero etiqueta="Comisión en porcentaje" valor={Math.round(a.comision * 1000) / 10} alCambiar={n => aj.setAjustes({ ...a, comision: Math.min(90, n) / 100 })} ancho="w-28" /><span className="w-14 text-slate-500">%</span></span>
        </label>
      </div>
      <BarraGuardar c={c} aj={aj} original={c.estado.ajustes} />
    </Seccion>
  );
}
