import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, BarChart3, FileText, Table2 } from 'lucide-react';
import { cn } from '../../../utils/cn';
import { miniatura } from '../../../utils/miniatura';
import { usePlanAbierto } from '../Shell';
import { Cifra, Tarjeta } from '../ui';
import { GraficoCaja, GraficoResultados } from '../Graficos';
import { TablaActivos, TablaCaja, TablaResultados } from '../Tablas';
import { ResumenRiesgos } from './Riesgos';
import { ESTADOS_PRESUPUESTO, euros, eurosCorto, nombreMes, partidasPorEstado, pct, plazoTexto, cuantos, type EstadoPresupuesto } from '../modelo';

// The financial summary: what the plan adds up to. Every figure comes from `calcular()` (modelo.ts); «Cómo se
// calcula» at the bottom says what the engine assumes, in words, so nobody has to trust a black box.

export default function Resumen() {
  const { id, plan, r } = usePlanAbierto();
  const [vista, setVista] = useState<'grafico' | 'tabla'>('grafico');
  const presupuestos = partidasPorEstado(plan);
  const primero = r.anos[0], ultimo = r.anos[r.anos.length - 1];
  const financiacion = plan.rondas.filter(x => x.enPlan).reduce((t, x) => t + x.importe, 0) + plan.deudas.filter(d => d.inicio > plan.proyecto.inicio).reduce((t, d) => t + d.capital, 0);

  return (
    <div className="grid grid-cols-1 gap-6">
      <section className="flex flex-wrap items-center gap-5">
        {plan.proyecto.portada && <img src={miniatura(plan.proyecto.portada, 400)} alt="" className="h-20 w-28 shrink-0 rounded-xl object-cover sm:h-24 sm:w-36" />}
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-[28px]">{plan.proyecto.nombre || 'Sin nombre'}</h1>
          {plan.proyecto.descripcion && <p className="mt-1 line-clamp-2 max-w-3xl text-[15px] text-slate-600">{plan.proyecto.descripcion}</p>}
          <p className="mt-1 text-sm text-slate-500">{[plan.proyecto.ubicacion, `${plan.proyecto.anos} años desde ${nombreMes(plan.proyecto.inicio, true)}`].filter(Boolean).join(' · ')}</p>
        </div>
        <Link to={`/planificador/${id}/dossier`} className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 hover:bg-slate-50">
          <FileText className="h-4 w-4" aria-hidden />Dossier y PDF
        </Link>
      </section>

      {r.avisos.length > 0 && (
        <div role="status" className="grid grid-cols-1 gap-1.5 rounded-2xl bg-amber-50 p-4 ring-1 ring-amber-200">
          {r.avisos.map(a => <p key={a} className="flex items-start gap-2 text-sm text-amber-950"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden />{a}</p>)}
        </div>
      )}

      <section aria-label="Cifras clave" className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Cifra etiqueta="Inversión total" valor={eurosCorto(r.inversionTotal)} nota={`${cuantos(plan.activos.reduce((t, a) => t + a.partidas.length, 0), 'partida', 'partidas')} en ${cuantos(plan.activos.length, 'activo', 'activos')}${plan.inversiones.length ? ` y ${cuantos(plan.inversiones.length, 'independiente', 'independientes')}` : ''}`} />
        <Cifra etiqueta="Valor de los activos hoy" valor={eurosCorto(r.valorActivos)} nota="Según vuestra valoración" />
        <Cifra etiqueta="Deuda actual" valor={eurosCorto(r.deudaHoy)} nota={financiacion ? `+ ${eurosCorto(financiacion)} de financiación prevista` : 'Sin nueva financiación prevista'} />
        <Cifra etiqueta="Caja mínima" valor={eurosCorto(r.cajaMinima.valor)} nota={`En ${nombreMes(r.cajaMinima.mes, true)}`} tono={r.cajaMinima.valor < 0 ? 'negativo' : undefined} />
        <Cifra etiqueta={`Ingresos año 1 → año ${r.anos.length}`} valor={`${eurosCorto(primero?.ingresos ?? 0)} → ${eurosCorto(ultimo?.ingresos ?? 0)}`} />
        <Cifra etiqueta={`Beneficio neto, ${r.anos.length} años`} valor={eurosCorto(r.beneficioAcumulado)} nota={r.margenMedio !== null ? `Margen medio ${pct(r.margenMedio)}` : undefined} tono={r.beneficioAcumulado < 0 ? 'negativo' : r.beneficioAcumulado > 0 ? 'positivo' : undefined} />
        <Cifra etiqueta="TIR del proyecto" valor={pct(r.tir)} nota={`VAN al ${pct(plan.proyecto.descuento, 2)}: ${eurosCorto(r.van)}`} tono={r.tir !== null && r.tir < 0 ? 'negativo' : undefined} />
        <Cifra etiqueta="Recupera la inversión en" valor={r.inversionTotal ? plazoTexto(r.recuperacion) : "—"} nota={r.recuperacion === null ? `El plan dura ${r.anos.length} años` : 'Con el flujo del proyecto'} />
      </section>

      <Tarjeta titulo="Ingresos, gastos y beneficio por año" descripcion="Gastos = los de cada activo más los fijos del proyecto. Beneficio después de amortizaciones, intereses e impuestos."
        accion={
          <div role="group" aria-label="Ver como" className="inline-flex rounded-xl border border-slate-200 p-0.5">
            {([['grafico', 'Gráfico', BarChart3], ['tabla', 'Tablas', Table2]] as const).map(([v, t, I]) => (
              <button key={v} type="button" aria-pressed={vista === v} onClick={() => setVista(v)}
                className={cn('inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold', vista === v ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100')}>
                <I className="h-4 w-4" aria-hidden />{t}
              </button>
            ))}
          </div>
        }>
        {vista === 'grafico'
          ? <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1.4fr_1fr]">
              <GraficoResultados anos={r.anos} />
              <div><p className="mb-2 text-sm font-semibold text-slate-700">Caja al final de cada año</p><GraficoCaja anos={r.anos} cajaInicial={plan.proyecto.cajaInicial} /></div>
            </div>
          : <div className="grid grid-cols-1 gap-5"><TablaResultados anos={r.anos} /><TablaCaja anos={r.anos} /></div>}
      </Tarjeta>

      {vista === 'grafico' && (
        <Tarjeta titulo="Cuenta de resultados y flujo de caja" descripcion="Las mismas cifras de los gráficos, año a año.">
          <div className="grid grid-cols-1 gap-5"><TablaResultados anos={r.anos} /><TablaCaja anos={r.anos} /></div>
        </Tarjeta>
      )}

      {r.activos.length > 0 && (
        <Tarjeta titulo="Cada activo" descripcion="Su inversión frente a lo que deja: sus ingresos menos sus propios gastos (sin los gastos fijos del proyecto ni la financiación).">
          <TablaActivos r={r} />
        </Tarjeta>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Tarjeta titulo="Presupuestos de la inversión" descripcion="En qué punto está cada partida: lo que falta pedir y lo que ya está cerrado.">
          <ul className="grid list-none gap-2 p-0">
            {(Object.keys(ESTADOS_PRESUPUESTO) as EstadoPresupuesto[]).map(k => {
              const x = presupuestos[k];
              const parte = r.inversionTotal > 0 ? x.importe / r.inversionTotal * 100 : 0;
              return (
                <li key={k} className="grid grid-cols-[8rem_1fr_auto] items-center gap-3 text-sm">
                  <span className="font-semibold text-slate-700">{ESTADOS_PRESUPUESTO[k]}</span>
                  <span className="h-2 overflow-hidden rounded-full bg-slate-100" aria-hidden><span className="block h-full rounded-full bg-slate-700" style={{ width: `${parte}%` }} /></span>
                  <span className="whitespace-nowrap text-right tabular-nums text-slate-800">{x.n} · {euros(x.importe)}</span>
                </li>
              );
            })}
          </ul>
        </Tarjeta>
        <Tarjeta titulo="Gastos fijos y variables" descripcion="El primer año frente al último del plan.">
          <table className="w-full text-sm">
            <caption className="sr-only">Gastos del primer y del último año</caption>
            <thead><tr className="text-slate-500"><th scope="col" className="pb-2 text-left font-semibold">Gasto</th><th scope="col" className="pb-2 text-right font-semibold">Año 1</th><th scope="col" className="pb-2 text-right font-semibold">Año {r.anos.length}</th></tr></thead>
            <tbody>
              {([['Gastos fijos del proyecto', 'gastosFijos'], ['Gastos de los activos', 'gastosActivos'], ['Intereses', 'intereses']] as const).map(([t, k]) => (
                <tr key={k} className="border-t border-slate-100">
                  <th scope="row" className="py-2 text-left font-normal text-slate-700">{t}</th>
                  <td className="py-2 text-right tabular-nums text-slate-900">{euros(primero?.[k] ?? 0)}</td>
                  <td className="py-2 text-right tabular-nums text-slate-900">{euros(ultimo?.[k] ?? 0)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-3 text-xs text-slate-500">Los gastos fijos se editan en «Gastos fijos»; los de cada activo (como su gerente o sus suministros), dentro del activo.</p>
        </Tarjeta>
      </div>

      <ResumenRiesgos />

      <details className="group rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <summary className="cursor-pointer text-base font-bold text-slate-900">Cómo se calcula</summary>
        <div className="mt-3 grid grid-cols-1 gap-2 text-sm leading-relaxed text-slate-700">
          <p><strong>Mes a mes.</strong> El plan se calcula mes a mes durante {plan.proyecto.anos} años desde {nombreMes(plan.proyecto.inicio, true)} y se suma por años (el año 1 son los doce primeros meses del plan).</p>
          <p><strong>Ingresos.</strong> Cada línea de ingresos suma desde su mes de inicio. Por ocupación: plazas × días del mes × ocupación del año × temporada del mes × precio; la ocupación de un mes nunca pasa del 100 %. Las subidas anuales cuentan desde que empieza cada línea.</p>
          <p><strong>Gastos.</strong> Un importe al mes que sube cada año el porcentaje que digas, con cambios de importe desde una fecha; o un porcentaje de los ingresos (del activo, o de todo el proyecto en los gastos fijos).</p>
          <p><strong>Amortización.</strong> Cada partida se reparte a partes iguales durante la vida útil de su activo, desde el mes siguiente a la inversión. Un terreno (vida útil 0) no se amortiza.</p>
          <p><strong>Deudas y rondas.</strong> Una deuda que empieza antes o con el plan ya existe: cuenta como deuda de hoy y no trae dinero. Una que empieza después trae su dinero ese mes. Las cuotas incluyen intereses; con cuota 0 solo se pagan intereses y el capital al vencimiento. Una ronda trae su importe el mes de inicio y devuelve capital e intereses (simples) al vencer, como en su contrato.</p>
          <p><strong>Impuesto.</strong> Un {pct(plan.proyecto.impuesto)} sobre el beneficio positivo; las pérdidas de un año se compensan con los beneficios de los siguientes (sin los límites que la ley pone a las empresas grandes).</p>
          <p><strong>TIR, VAN y recuperación.</strong> Con el flujo del proyecto antes de financiación (ingresos − gastos − impuesto − inversión), año a año. El VAN descuenta al {pct(plan.proyecto.descuento, 2)} anual (en «Ajustes»). No se suma ningún valor final de los activos.</p>
          <p className="text-slate-500">Son proyecciones: dependen de las hipótesis que escribís. No son una garantía de resultados.</p>
        </div>
      </details>
    </div>
  );
}
