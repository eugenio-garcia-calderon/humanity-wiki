import { Fragment, type ReactNode } from 'react';
import { Calculator, RotateCcw, TrendingDown, Leaf, Euro } from 'lucide-react';
import { Anillo, GraficaAnos, BarrasApiladas } from './Graficas';
import { Cifra, Indicador, Interruptor, Numero, Tarjeta } from './ui';
import { GRUPOS, alternativas, costeRenovable, euros, fmt, type Ajustes, type Economia, type Grupo, type Linea, type Parametros } from './modelo';
import type { Calculo } from './estado';
import { cn } from '../../utils/cn';

const C = (c: string) => `var(--color-${c})`;
export const COLOR_GRUPO: Record<Grupo, string> = {
  generacion: C('orange-500'), acumulacion: C('sky-500'), distribucion: C('rose-500'), instalacion: C('violet-500'), aislamiento: C('emerald-500'), existente: C('slate-300'),
};

export default function PanelEconomico({ p, calc, setAjustes, eco, setEco }: {
  p: Parametros; calc: Calculo; setAjustes: (f: (a: Ajustes) => Ajustes) => void; eco: Economia; setEco: (f: (e: Economia) => Economia) => void;
}) {
  const ajustar = (id: string, v: Partial<Ajustes[string]>) => setAjustes(a => ({ ...a, [id]: { ...a[id], ...v } }));
  const grupos = Object.keys(GRUPOS) as Grupo[];
  const porGrupo = grupos.map(g => ({ g, total: calc.lineas.filter(l => l.grupo === g && !l.tengo).reduce((s, l) => s + l.total, 0) })).filter(x => x.total > 0);
  const yaTengo = calc.lineas.filter(l => l.tengo).reduce((s, l) => s + l.total, 0);
  const anual = costeRenovable(eco, calc.tempo);
  const alts = alternativas(eco, p);
  const calor = calc.tempo.calorUtilKwh;
  const filasAlt = [
    { id: 'renovable', nombre: 'Sol + leña (este sistema)', anual: anual.total, co2: 0, color: C('emerald-500') },
    ...alts.map(a => ({ id: a.id, nombre: a.nombre, anual: a.euroKwh * calor + a.mantenimiento, co2: a.co2Kwh * calor, color: a.id === 'gasoleo' ? C('stone-600') : a.id === 'propano' ? C('sky-600') : a.id === 'generador' ? C('slate-500') : C('rose-600') })),
  ];
  const gasoleo = filasAlt.find(f => f.id === 'gasoleo')!;
  const ahorroAnual = gasoleo.anual - anual.total;
  const retorno = ahorroAnual > 0 ? calc.inversion / ahorroAnual : Infinity;
  const anos = Math.max(5, Math.min(40, Math.round(eco.vida)));
  const acumulado = (inicial: number, anualX: number) => Array.from({ length: anos + 1 }, (_, a) => inicial + anualX * a);
  const invGasoleo = alts.find(a => a.id === 'gasoleo')!.inversion;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        <Indicador tono="orange" etiqueta="Inversión necesaria" valor={calc.inversion} unidad="€" nota="lo que falta comprar" />
        <Indicador tono="slate" etiqueta="Ya lo tenemos" valor={yaTengo} unidad="€" nota="no entra en la cuenta" />
        <Indicador tono="emerald" etiqueta="Coste al año" valor={anual.total} unidad="€" nota={`${fmt(anual.lenaT, 1)} t de leña propia + mantenimiento`} />
        <Indicador tono="sky" etiqueta="Ahorro frente a gasóleo" valor={ahorroAnual} unidad="€/año" nota={Number.isFinite(retorno) ? `se recupera en ${fmt(retorno, 1)} años` : 'no se recupera con estos precios'} />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1fr_300px]">
        <Tarjeta titulo="Presupuesto, partida a partida" icono={<Calculator className="h-4 w-4" />}
          accion={<button type="button" onClick={() => setAjustes(() => ({}))} className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-100"><RotateCcw className="h-3.5 w-3.5" />Precios sugeridos</button>}>
          <p className="mb-3 text-sm text-slate-600">Los precios son orientativos (con IVA, España, finales de 2026) y cambian solos al cambiar el diseño: un depósito mayor cuesta más. Escribe los tuyos encima. Marca «lo tengo» lo que ya tienes y no entrará en la inversión ni en el préstamo.</p>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-separate border-spacing-y-1 text-sm">
              <thead><tr className="text-left text-[11px] uppercase tracking-wide text-slate-500">
                <th className="px-2 font-bold">Partida</th><th className="w-24 px-1 text-right font-bold">Cantidad</th><th className="w-28 px-1 text-right font-bold">Precio</th>
                <th className="w-24 px-1 text-right font-bold">Total</th><th className="w-20 px-1 text-center font-bold">Lo tengo</th></tr></thead>
              <tbody>
                {grupos.map(g => {
                  const ls = calc.lineas.filter(l => l.grupo === g);
                  if (!ls.length) return null;
                  return (
                    <Fragment key={g}>
                      <tr><td colSpan={5} className="px-2 pt-3 text-xs font-black uppercase tracking-wide" style={{ color: COLOR_GRUPO[g] }}>{GRUPOS[g]}</td></tr>
                      {ls.map(l => <FilaPartida key={l.id} l={l} ajustar={ajustar} />)}
                    </Fragment>
                  );
                })}
              </tbody>
              <tfoot><tr><td colSpan={3} className="px-2 pt-3 text-right font-black text-slate-900">Inversión</td><td className="px-1 pt-3 text-right text-lg font-black text-slate-900"><Cifra valor={calc.inversion} /> €</td><td /></tr></tfoot>
            </table>
          </div>
        </Tarjeta>
        <Tarjeta titulo="Dónde va el dinero" icono={<Euro className="h-4 w-4" />}>
          <Anillo centro={<><Cifra valor={calc.inversion / 1000} d={1} />k €</>} sub="inversión" partes={porGrupo.map(x => ({ nombre: GRUPOS[x.g], valor: x.total, color: COLOR_GRUPO[x.g] }))} />
          <ul className="mt-4 space-y-1.5 text-sm">
            {porGrupo.map(x => (
              <li key={x.g} className="flex items-center gap-2"><span className="h-3 w-3 shrink-0 rounded-full" style={{ background: COLOR_GRUPO[x.g] }} />
                <span className="flex-1 text-slate-700">{GRUPOS[x.g]}</span><b className="tabular-nums">{euros(x.total)}</b></li>
            ))}
          </ul>
        </Tarjeta>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Tarjeta titulo="Un invierno: lo que cuesta calentar la casa" icono={<TrendingDown className="h-4 w-4" />}>
          <BarrasApiladas unidad="€/año" filas={filasAlt.map(f => ({ nombre: f.nombre, partes: [{ nombre: f.nombre, valor: f.anual, color: f.color }] }))} />
          <p className="mt-2 text-xs text-slate-500">Para los mismos {fmt(calor)} kWh de calor del invierno simulado. La leña propia cuenta a {euros(eco.lenaPropia)}/t (gasolina, cadena, tiempo); comprada costaría {euros(anual.lenaValor)} al año.</p>
        </Tarjeta>
        <Tarjeta titulo="Un invierno: CO₂ fósil emitido" icono={<Leaf className="h-4 w-4 text-emerald-600" />}>
          <BarrasApiladas unidad="kg CO₂" filas={filasAlt.map(f => ({ nombre: f.nombre, partes: [{ nombre: f.nombre, valor: f.co2, color: f.color }] }))} />
          <p className="mt-2 text-xs text-slate-500">El CO₂ de la leña es el que el bosque absorbió al crecer: no suma si se corta menos de lo que crece. El sol no emite al funcionar.</p>
        </Tarjeta>
      </div>

      <Tarjeta titulo={`Coste acumulado en ${anos} años (inversión + uso)`} icono={<TrendingDown className="h-4 w-4" />}>
        <GraficaAnos anos={anos} unidad="€" alto={200} series={[
          { nombre: 'Sol + leña', valores: acumulado(calc.inversion, anual.total), color: C('emerald-500'), grueso: true },
          { nombre: 'Caldera de gasóleo', valores: acumulado(invGasoleo, gasoleo.anual), color: C('stone-600') },
          { nombre: 'Caldera de propano', valores: acumulado(alts.find(a => a.id === 'propano')!.inversion, filasAlt.find(f => f.id === 'propano')!.anual), color: C('sky-600') },
          { nombre: 'Generador diésel + aerotermia', valores: acumulado(calc.lineas.find(l => l.id === 'aerotermia')?.total ?? 0, filasAlt.find(f => f.id === 'generador')!.anual), color: C('slate-500') },
        ]} />
      </Tarjeta>

      <Tarjeta titulo="Los precios de referencia" icono={<Euro className="h-4 w-4" />}>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Campo etiqueta="Nuestra leña (coste propio)"><Numero valor={eco.lenaPropia} min={0} max={500} unidad="€/t" onChange={v => setEco(e => ({ ...e, lenaPropia: v }))} /></Campo>
          <Campo etiqueta="Leña comprada"><Numero valor={eco.lenaMercado} min={0} max={600} unidad="€/t" onChange={v => setEco(e => ({ ...e, lenaMercado: v }))} /></Campo>
          <Campo etiqueta="Mantenimiento al año"><Numero valor={eco.mantenimiento} min={0} max={3000} unidad="€" onChange={v => setEco(e => ({ ...e, mantenimiento: v }))} /></Campo>
          <Campo etiqueta="Años de comparación"><Numero valor={eco.vida} min={5} max={40} unidad="años" onChange={v => setEco(e => ({ ...e, vida: v }))} /></Campo>
          <Campo etiqueta="Gasóleo de calefacción"><Numero valor={eco.gasoleo} min={0} max={5} paso={0.01} unidad="€/L" onChange={v => setEco(e => ({ ...e, gasoleo: v }))} /></Campo>
          <Campo etiqueta="Propano a granel"><Numero valor={eco.propano} min={0} max={5} paso={0.01} unidad="€/kg" onChange={v => setEco(e => ({ ...e, propano: v }))} /></Campo>
          <Campo etiqueta="Gasóleo del generador"><Numero valor={eco.diesel} min={0} max={5} paso={0.01} unidad="€/L" onChange={v => setEco(e => ({ ...e, diesel: v }))} /></Campo>
        </div>
        <p className="mt-2 text-xs text-slate-500">Órdenes de magnitud para comparar, no presupuestos: pide precios reales a tus proveedores y escríbelos aquí.</p>
      </Tarjeta>
    </div>
  );
}

function FilaPartida({ l, ajustar }: { l: Linea; ajustar: (id: string, v: Partial<Ajustes[string]>) => void }) {
  return (
    <tr className={cn('transition-opacity', l.tengo && 'opacity-50')}>
      <td className="rounded-l-xl bg-slate-50 px-2 py-1.5">
        <div className="font-bold text-slate-900">{l.nombre}</div>
        <div className="text-xs text-slate-500">{l.detalle}{l.precio !== l.sugerido && <> · sugerido {euros(l.sugerido)}</>}</div>
      </td>
      <td className="bg-slate-50 px-1"><Numero etiqueta={`Cantidad de ${l.nombre}`} valor={l.cantidad} min={0} max={10000} unidad={l.unidad} onChange={v => ajustar(l.id, { cantidad: v })} /></td>
      <td className="bg-slate-50 px-1"><Numero etiqueta={`Precio de ${l.nombre}`} valor={l.precio} min={0} max={1e6} unidad="€" onChange={v => ajustar(l.id, { precio: v })} /></td>
      <td className="bg-slate-50 px-1 text-right font-black tabular-nums text-slate-900"><Cifra valor={l.total} /> €</td>
      <td className="rounded-r-xl bg-slate-50 px-1 text-center"><Interruptor etiqueta={`Ya tengo ${l.nombre}`} activo={l.tengo} onChange={v => ajustar(l.id, { tengo: v })} /></td>
    </tr>
  );
}

function Campo({ etiqueta, children }: { etiqueta: string; children: ReactNode }) {
  return <label className="block"><span className="mb-1 block text-xs font-bold text-slate-600">{etiqueta}</span>{children}</label>;
}
