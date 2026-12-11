import { useMemo } from 'react';
import { Landmark, Scale, Wallet, Layers3 } from 'lucide-react';
import { Deslizador } from '../ui/Deslizador';
import { GraficaAnos } from './Graficas';
import { Aviso, Cifra, Interruptor, Numero, Tarjeta } from './ui';
import { alternativas, costeRenovable, cuadro, cuota, euros, fmt, GRUPOS, type Ajustes, type Economia, type Parametros } from './modelo';
import { calcular, type Calculo, type Finanzas } from './estado';
import { cn } from '../../utils/cn';

const C = (c: string) => `var(--color-${c})`;

/** Three sizes of the same system, to weigh with the family or the team. */
const ESCALAS: { id: string; nombre: string; texto: string; aplicar: (p: Parametros) => Parametros }[] = [
  { id: 'pequeno', nombre: 'Más pequeño', texto: 'Aerotermia de 9 kW, depósito de 300 L, estufa de 18 kW',
    aplicar: p => ({ ...p, aero: { ...p.aero, termica: 9 }, deposito: { ...p.deposito, litros: 300 }, lena: { ...p.lena, potencia: 18 } }) },
  { id: 'actual', nombre: 'El diseño actual', texto: 'Lo que has configurado en las otras pestañas', aplicar: p => p },
  { id: 'grande', nombre: 'Más grande', texto: 'Aerotermia de 16 kW, depósito de 1.500 L, estufa de 30 kW',
    aplicar: p => ({ ...p, aero: { ...p.aero, termica: 16 }, deposito: { ...p.deposito, litros: 1500 }, lena: { ...p.lena, potencia: 30 } }) },
];

export default function PanelFinanciacion({ p, calc, ajustes, setAjustes, fin, setFin, eco }: {
  p: Parametros; calc: Calculo; ajustes: Ajustes; setAjustes: (f: (a: Ajustes) => Ajustes) => void;
  fin: Finanzas; setFin: (f: (x: Finanzas) => Finanzas) => void; eco: Economia;
}) {
  const capital = Math.max(0, calc.aFinanciar - fin.entrada - fin.subvencion);
  const cu = cuadro(capital, fin.interes, fin.anos);
  const anual = costeRenovable(eco, calc.tempo);
  const gasoleoAnual = (() => { const a = alternativas(eco, p).find(x => x.id === 'gasoleo')!; return a.euroKwh * calc.tempo.calorUtilKwh + a.mantenimiento; })();
  const ahorroMes = (gasoleoAnual - anual.total) / 12;
  const aComprar = calc.lineas.filter(l => !l.tengo);

  const escenarios = useMemo(() => ESCALAS.map(e => {
    const q = e.aplicar(p);
    // A different size has different suggested prices: the user's own prices are kept only for the current design.
    const c = e.id === 'actual' ? calc : calcular(q, Object.fromEntries(Object.entries(ajustes).map(([k, v]) => [k, { tengo: v.tengo, financiar: v.financiar }])));
    const cap = Math.max(0, c.aFinanciar - fin.entrada - fin.subvencion);
    return { ...e, c, cap, cuota: cuota(cap, fin.interes, fin.anos) };
  }), [p, calc, ajustes, fin]);

  const pendiente = [capital, ...cu.porAno.map(x => x.pendiente)];
  let acum = 0;
  const pagado = [0, ...cu.porAno.map(x => (acum += x.capital + x.intereses))];

  return (
    <div className="space-y-5">
      <div className="grid gap-4 lg:grid-cols-[1fr_1.1fr]">
        <Tarjeta titulo="El préstamo" icono={<Landmark className="h-4 w-4" />}>
          <div className="space-y-4">
            <Deslizador tono="claro" etiqueta="Interés anual (TIN)" valor={fin.interes} min={0} max={15} paso={0.1} unidad="%" onChange={v => setFin(f => ({ ...f, interes: v }))} />
            <Deslizador tono="claro" etiqueta="Duración" valor={fin.anos} min={1} max={20} paso={1} unidad="años" onChange={v => setFin(f => ({ ...f, anos: v }))} />
            <div className="grid grid-cols-2 gap-3">
              <label className="block"><span className="mb-1 block text-xs font-bold text-slate-600">Pago inicial con ahorros</span>
                <Numero valor={fin.entrada} min={0} max={1e6} unidad="€" onChange={v => setFin(f => ({ ...f, entrada: v }))} /></label>
              <label className="block"><span className="mb-1 block text-xs font-bold text-slate-600">Ayudas o subvención</span>
                <Numero valor={fin.subvencion} min={0} max={1e6} unidad="€" onChange={v => setFin(f => ({ ...f, subvencion: v }))} /></label>
            </div>
          </div>
          <div className="mt-5 rounded-3xl bg-gradient-to-br from-slate-900 to-slate-700 p-5 text-white">
            <div className="text-xs font-bold uppercase tracking-wide text-slate-300">Cuota al mes</div>
            <div className="text-5xl font-black tracking-tight"><Cifra valor={cu.cuota} /> €</div>
            <div className="mt-2 grid grid-cols-3 gap-2 text-sm">
              <div><div className="text-slate-400">Se pide</div><b><Cifra valor={capital} /> €</b></div>
              <div><div className="text-slate-400">Intereses</div><b><Cifra valor={cu.intereses} /> €</b></div>
              <div><div className="text-slate-400">Se devuelve</div><b><Cifra valor={capital + cu.intereses} /> €</b></div>
            </div>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <div className="rounded-2xl bg-emerald-50 p-3"><div className="text-xs font-bold text-emerald-800">Ahorro al mes frente a gasóleo</div><div className="text-xl font-black text-emerald-700"><Cifra valor={ahorroMes} /> €</div></div>
            <div className={cn('rounded-2xl p-3', cu.cuota - ahorroMes > 0 ? 'bg-amber-50' : 'bg-emerald-50')}>
              <div className="text-xs font-bold text-slate-700">{cu.cuota - ahorroMes > 0 ? 'Pones de tu bolsillo' : 'Te sobra cada mes'}</div>
              <div className="text-xl font-black text-slate-900"><Cifra valor={Math.abs(cu.cuota - ahorroMes)} /> €/mes</div>
            </div>
          </div>
          <p className="mt-2 text-xs text-slate-500">Cuota constante (sistema francés), sin comisiones. El ahorro es el gasto de una caldera de gasóleo para el mismo calor menos el coste de este sistema, repartido en doce meses.</p>
        </Tarjeta>

        <Tarjeta titulo="Qué entra en el préstamo" icono={<Wallet className="h-4 w-4" />}>
          <p className="mb-2 text-sm text-slate-600">Quita lo que pagarás al contado. Lo que ya tienes no aparece (se marca en Presupuesto).</p>
          <ul className="space-y-1.5">
            {aComprar.map(l => (
              <li key={l.id} className={cn('flex items-center gap-3 rounded-2xl border px-3 py-2 transition-colors', l.financiar ? 'border-sky-200 bg-sky-50/60' : 'border-slate-200 bg-white')}>
                <Interruptor etiqueta={`Financiar ${l.nombre}`} activo={l.financiar} onChange={v => setAjustes(a => ({ ...a, [l.id]: { ...a[l.id], financiar: v } }))} />
                <div className="min-w-0 flex-1"><div className="truncate text-sm font-bold text-slate-900">{l.nombre}</div><div className="text-[11px] text-slate-500">{GRUPOS[l.grupo]}</div></div>
                <b className="text-sm tabular-nums">{euros(l.total)}</b>
              </li>
            ))}
          </ul>
          <div className="mt-3 flex justify-between border-t border-slate-200 pt-2 text-sm"><span className="font-bold text-slate-700">A financiar</span><b className="tabular-nums"><Cifra valor={calc.aFinanciar} /> €</b></div>
        </Tarjeta>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
        <Tarjeta titulo="El préstamo, año a año" icono={<Landmark className="h-4 w-4" />}>
          <GraficaAnos anos={Math.max(1, cu.porAno.length)} unidad="€" series={[
            { nombre: 'Lo que queda por devolver', valores: pendiente, color: C('rose-500'), grueso: true },
            { nombre: 'Lo pagado (con intereses)', valores: pagado, color: C('sky-600') },
          ]} />
        </Tarjeta>
        <Tarjeta titulo="Según el plazo" icono={<Scale className="h-4 w-4" />}>
          <table className="w-full text-sm">
            <thead><tr className="text-left text-[11px] uppercase tracking-wide text-slate-500"><th className="py-1">Plazo</th><th className="text-right">Cuota</th><th className="text-right">Intereses</th><th className="text-right">Neto/mes</th></tr></thead>
            <tbody>
              {[3, 5, 7, 10, 15, 20].map(a => {
                const x = cuadro(capital, fin.interes, a);
                const neto = x.cuota - ahorroMes;
                return (
                  <tr key={a} onClick={() => setFin(f => ({ ...f, anos: a }))} className={cn('cursor-pointer border-t border-slate-100 hover:bg-slate-50', fin.anos === a && 'bg-sky-50 font-bold')}>
                    <td className="py-1.5">{a} años</td><td className="text-right tabular-nums">{euros(x.cuota)}</td>
                    <td className="text-right tabular-nums text-slate-500">{euros(x.intereses)}</td>
                    <td className={cn('text-right tabular-nums', neto > 0 ? 'text-amber-700' : 'text-emerald-700')}>{neto > 0 ? '+' : '−'}{euros(Math.abs(neto))}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="mt-2 text-xs text-slate-500">«Neto/mes»: cuota menos ahorro frente a gasóleo. En verde, el sistema se paga solo.</p>
        </Tarjeta>
      </div>

      <Tarjeta titulo="¿Más grande o más pequeño?" icono={<Layers3 className="h-4 w-4" />}>
        <div className="grid gap-3 md:grid-cols-3">
          {escenarios.map(e => (
            <div key={e.id} className={cn('rounded-3xl border-2 p-4', e.id === 'actual' ? 'border-emerald-500 bg-emerald-50/40' : 'border-slate-200 bg-white')}>
              <div className="text-base font-black text-slate-900">{e.nombre}</div>
              <div className="text-xs text-slate-500">{e.texto}</div>
              <dl className="mt-3 space-y-1 text-sm">
                <Dato t="Inversión" v={euros(e.c.inversion)} />
                <Dato t="Cuota" v={`${euros(e.cuota)}/mes`} fuerte />
                <Dato t="Leña al año" v={`${fmt(e.c.tempo.lenaKg / 1000, 1)} t`} />
                <Dato t="Horas de estufa" v={`${fmt(e.c.tempo.lenaHoras)} h`} />
                <Dato t="Calor del sol" v={`${fmt(e.c.tempo.calorUtilKwh ? e.c.tempo.aeroCalorKwh / e.c.tempo.calorUtilKwh * 100 : 0)} %`} />
                <Dato t="Casa en la ola de frío" v={`mín. ${fmt(e.c.dias.frio.tMin, 1)} °C`} />
              </dl>
            </div>
          ))}
        </div>
        <div className="mt-3"><Aviso tono="sky">Los escenarios usan los precios sugeridos de cada tamaño y el mismo préstamo. Para estudiar uno a fondo, cambia los equipos en la pestaña Técnico.</Aviso></div>
      </Tarjeta>
      <p className="text-xs text-slate-500">Luz & Humanidad no es una entidad financiera ni da asesoramiento financiero: estas cuentas sirven para comparar opciones, y las condiciones reales las da cada banco.</p>
    </div>
  );
}

function Dato({ t, v, fuerte }: { t: string; v: string; fuerte?: boolean }) {
  return <div className="flex justify-between gap-2"><dt className="text-slate-500">{t}</dt><dd className={cn('tabular-nums', fuerte ? 'font-black text-slate-900' : 'font-bold text-slate-700')}>{v}</dd></div>;
}
