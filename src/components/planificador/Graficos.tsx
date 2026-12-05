import { Bar, CartesianGrid, ComposedChart, Legend, Line, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis, Area } from 'recharts';
import { euros, eurosCorto, type FilaAno } from './modelo';

// The two charts of the plan (Resumen and the investor dossier). Colours from the validated categorical order
// (dataviz skill, slots 1-3: blue, orange, aqua; all-pairs and colour-blind safe), one € axis per chart, a legend,
// a tooltip on hover, and the same figures in the table under them (their contrast on white is under 3:1 for two of
// the three, so the table is the relief, not a decoration).
import { COLORES } from './colores';
export { COLORES };

// The axis in one unit per size: «-6 k», «150 k», «1,2 M» (eurosCorto writes 6.000 € below 10.000, which next to
// «-12 k» read as two different scales).
const ejeY = (v: number) => {
  const a = Math.abs(v);
  if (a >= 1e6) return `${(v / 1e6).toLocaleString('es-ES', { maximumFractionDigits: 1 })} M€`;
  if (a >= 1e3) return `${(v / 1e3).toLocaleString('es-ES', { maximumFractionDigits: 0 })} k€`;
  return `${Math.round(v)} €`;
};
function Burbuja({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm shadow-lg">
      <p className="mb-1 font-bold text-slate-900">{label}</p>
      {payload.map((p: any) => (
        <p key={p.dataKey} className="flex items-center justify-between gap-6 text-slate-700">
          <span className="flex items-center gap-2"><span aria-hidden className="h-2.5 w-2.5 rounded-sm" style={{ background: p.color }} />{p.name}</span>
          <span className="font-semibold tabular-nums text-slate-900">{euros(p.value)}</span>
        </p>
      ))}
    </div>
  );
}

export function GraficoResultados({ anos, alto = 300 }: { anos: FilaAno[]; alto?: number }) {
  const datos = anos.map(a => ({ nombre: `Año ${a.ano}`, ingresos: Math.round(a.ingresos), gastos: Math.round(a.gastosActivos + a.gastosFijos), beneficio: Math.round(a.beneficioNeto) }));
  return (
    <figure aria-label="Ingresos, gastos y beneficio neto por año" className="w-full">
      <div style={{ height: alto }}>
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={datos} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} barGap={2}>
            <CartesianGrid vertical={false} stroke="#e2e8f0" />
            <XAxis dataKey="nombre" tickLine={false} axisLine={false} tick={{ fill: '#64748b', fontSize: 12 }} />
            <YAxis tickFormatter={ejeY} tickLine={false} axisLine={false} width={68} tick={{ fill: '#64748b', fontSize: 12 }} />
            <Tooltip content={<Burbuja />} cursor={{ fill: '#f1f5f9' }} />
            <Legend iconType="square" wrapperStyle={{ fontSize: 13, color: '#334155' }} />
            <ReferenceLine y={0} stroke="#94a3b8" />
            <Bar dataKey="ingresos" name="Ingresos" fill={COLORES.ingresos} radius={[4, 4, 0, 0]} maxBarSize={28} />
            <Bar dataKey="gastos" name="Gastos" fill={COLORES.gastos} radius={[4, 4, 0, 0]} maxBarSize={28} />
            <Line dataKey="beneficio" name="Beneficio neto" stroke={COLORES.beneficio} strokeWidth={2} dot={{ r: 4, fill: COLORES.beneficio, stroke: '#fff', strokeWidth: 2 }} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </figure>
  );
}

export function GraficoCaja({ anos, cajaInicial, alto = 220 }: { anos: FilaAno[]; cajaInicial: number; alto?: number }) {
  const datos = [{ nombre: 'Inicio', caja: Math.round(cajaInicial) }, ...anos.map(a => ({ nombre: `Año ${a.ano}`, caja: Math.round(a.cajaFinal) }))];
  return (
    <figure aria-label="Caja acumulada al final de cada año" className="w-full">
      <div style={{ height: alto }}>
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={datos} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke="#e2e8f0" />
            <XAxis dataKey="nombre" tickLine={false} axisLine={false} tick={{ fill: '#64748b', fontSize: 12 }} />
            <YAxis tickFormatter={ejeY} tickLine={false} axisLine={false} width={68} tick={{ fill: '#64748b', fontSize: 12 }} />
            <Tooltip content={<Burbuja />} />
            <ReferenceLine y={0} stroke="#e11d48" strokeDasharray="4 3" />
            <Area dataKey="caja" name="Caja al final del año" stroke={COLORES.caja} strokeWidth={2} fill={COLORES.caja} fillOpacity={0.12} dot={{ r: 3, fill: COLORES.caja, stroke: '#fff', strokeWidth: 2 }} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </figure>
  );
}
