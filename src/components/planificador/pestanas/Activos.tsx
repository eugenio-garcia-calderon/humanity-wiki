import { useMemo, useState } from 'react';
import { Link, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Building2, Check, ChevronRight, Plus, Trash2 } from 'lucide-react';
import { miniatura } from '../../../utils/miniatura';
import { usePlanAbierto } from '../Shell';
import { Boton, BotonIcono, Campo, Cifra, EntradaMes, EntradaNumero, EntradaTexto, Insignia, Selector, SubirImagen, Tarjeta, Vacio } from '../ui';
import { BotonConfirmar, CabeceraPestana, EditorGastos, Editable, Mover } from './comun';
import { COLORES } from '../colores';
import NuevoActivo from './NuevoActivo';
import {
  activoNuevo, ESTACIONALIDAD_PLANA, ESTACIONALIDAD_TURISMO, ESTADOS_PRESUPUESTO, euros, eurosCorto, ingresoEn, ingresoNuevo, MESES_LARGOS,
  nombreMes, partidaNueva, pct, sumarMeses, TIPOS_ACTIVO,
  type Activo, type EstadoPresupuesto, type Ingreso, type ModeloIngreso, type Plan, type TipoActivo,
} from '../modelo';

// The assets: the list, and each asset's page with its investment (budget lines), its income lines, its own expenses,
// its value and what it leaves. «activos/:activoId».

export default function Activos() {
  return (
    <Routes>
      <Route index element={<Lista />} />
      <Route path=":activoId" element={<Detalle />} />
    </Routes>
  );
}

function Lista() {
  const { id, plan, r, cambiar, soloLectura } = usePlanAbierto();
  // A new asset is filled in a window first (NuevoActivo) and created only when it is saved.
  const [nuevo, setNuevo] = useState(false);
  const anadir = () => setNuevo(true);
  return (
    <div>
      <NuevoActivo abierto={nuevo} cerrar={() => setNuevo(false)} />
      <CabeceraPestana titulo="Activos"
        texto="Cada cosa en la que invierte el proyecto: un terreno, un edificio, un albergue, un restaurante… Entra en uno para desglosar su inversión, calcular sus ingresos y apuntar sus gastos."
        accion={!soloLectura && <Boton variante="primario" onClick={anadir}><Plus className="h-4 w-4" aria-hidden />Añadir activo</Boton>} />
      {!plan.activos.length
        ? <Vacio icono={<Building2 className="h-8 w-8" />} titulo="Todavía no hay activos" texto="Empieza por el que más pesa en la inversión." accion={!soloLectura && <Boton variante="primario" onClick={anadir}><Plus className="h-4 w-4" aria-hidden />Añadir el primero</Boton>} />
        : (
          <ul className="grid list-none gap-4 p-0 sm:grid-cols-2 xl:grid-cols-3">
            {plan.activos.map((a, i) => {
              const ra = r.activos.find(x => x.id === a.id);
              return (
                <li key={a.id} className="group relative flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-shadow hover:shadow-md">
                  <div className="h-36 bg-slate-100">
                    {a.imagen ? <img src={miniatura(a.imagen, 600)} alt="" className="h-full w-full object-cover" /> : <div className="grid h-full place-items-center text-slate-300"><Building2 className="h-10 w-10" aria-hidden /></div>}
                  </div>
                  <div className="flex flex-1 flex-col p-4">
                    <div className="flex items-start justify-between gap-2">
                      <h2 className="min-w-0 text-lg font-bold text-slate-900">
                        <Link to={`/planificador/${id}/activos/${a.id}`} className="after:absolute after:inset-0 focus-visible:outline-none group-focus-within:underline">{a.nombre || 'Activo sin nombre'}</Link>
                      </h2>
                      <Insignia>{TIPOS_ACTIVO[a.tipo].nombre}</Insignia>
                    </div>
                    <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                      <div><dt className="text-slate-500">Inversión</dt><dd className="font-semibold tabular-nums text-slate-900">{euros(ra?.inversion ?? 0)}</dd></div>
                      <div><dt className="text-slate-500">Vale hoy</dt><dd className="font-semibold tabular-nums text-slate-900">{euros(a.valoracion)}</dd></div>
                      <div><dt className="text-slate-500">Ingresos año 3</dt><dd className="font-semibold tabular-nums text-slate-900">{euros(ra?.anos[Math.min(2, (ra?.anos.length ?? 1) - 1)]?.ingresos ?? 0)}</dd></div>
                      <div><dt className="text-slate-500">Rentabilidad media</dt><dd className="font-semibold tabular-nums text-slate-900">{pct(ra?.rentabilidad ?? null)}</dd></div>
                    </dl>
                    <div className="relative z-10 mt-auto flex items-center justify-between pt-3">
                      {!soloLectura ? <Mover lista={(p: Plan) => p.activos} i={i} cambiar={cambiar} nombre={a.nombre || 'activo'} /> : <span />}
                      <ChevronRight className="h-5 w-5 text-slate-400" aria-hidden />
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      {plan.activos.length > 0 && (
        <p className="mt-6 text-sm text-slate-600">
          Total: <strong className="tabular-nums text-slate-900">{euros(plan.activos.reduce((t, a) => t + a.partidas.reduce((u, q) => u + q.importe, 0), 0))}</strong> de inversión en activos y <strong className="tabular-nums text-slate-900">{euros(r.valorActivos)}</strong> de valor de los activos hoy.
          {plan.inversiones.length > 0 && <> Además, <strong className="tabular-nums text-slate-900">{euros(plan.inversiones.reduce((t, q) => t + q.importe, 0))}</strong> de inversiones independientes del proyecto.</>} Todas las partidas juntas, en <Link to={`/planificador/${id}/inversiones`} className="font-semibold text-emerald-700 underline">Inversiones</Link>.
        </p>
      )}
    </div>
  );
}

function Detalle() {
  const { activoId = '' } = useParams();
  const { id, plan, r, cambiar, soloLectura } = usePlanAbierto();
  const navigate = useNavigate();
  const recien = (useLocation().state as { nuevo?: boolean } | null)?.nuevo === true;
  const a = plan.activos.find(x => x.id === activoId);
  if (!a) return <Vacio titulo="Ese activo ya no existe" texto="Puede que alguien lo haya borrado." accion={<Link to={`/planificador/${id}/activos`} className="font-semibold text-emerald-700 underline">Volver a los activos</Link>} />;
  const con = (f: (x: Activo) => void) => cambiar(p => { const x = p.activos.find(y => y.id === activoId); if (x) f(x); });
  const ra = r.activos.find(x => x.id === a.id);
  const total = a.partidas.reduce((t, q) => t + q.importe, 0);

  return (
    <div className="grid grid-cols-1 gap-6">
      <div>
        <Link to={`/planificador/${id}/activos`} className="inline-flex items-center gap-1.5 rounded-lg text-sm font-semibold text-slate-600 hover:text-slate-900"><ArrowLeft className="h-4 w-4" aria-hidden />Todos los activos</Link>
        <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-[28px]">{a.nombre || 'Activo sin nombre'}</h1>
      </div>
      {recien && <p role="status" className="flex items-start gap-2 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-900 ring-1 ring-emerald-200"><Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" aria-hidden />Activo creado. Aquí puedes cambiar cualquier dato, añadir más partidas e ingresos, y afinar su temporada y sus gastos.</p>}

      {ra && (
        <section aria-label="Lo que deja este activo" className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Cifra etiqueta="Inversión" valor={eurosCorto(ra.inversion)} />
          <Cifra etiqueta={`Ingresos, ${ra.anos.length} años`} valor={eurosCorto(ra.ingresosTotales)} />
          <Cifra etiqueta="Resultado propio" valor={eurosCorto(ra.resultadoTotal)} nota="Ingresos − sus gastos" tono={ra.resultadoTotal < 0 ? 'negativo' : undefined} />
          <Cifra etiqueta="Recupera su inversión" valor={ra.recuperacion ? `Año ${ra.recuperacion}` : ra.inversion ? 'No, en el plan' : '—'} nota={`Rentabilidad media ${pct(ra.rentabilidad)}`} />
        </section>
      )}

      <Editable solo={soloLectura} className="grid grid-cols-1 gap-6">
        <Tarjeta titulo="El activo">
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_20rem]">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Campo etiqueta="Nombre">{fid => <EntradaTexto id={fid} valor={a.nombre} onCambio={v => con(x => { x.nombre = v; })} maxLength={120} />}</Campo>
              <Campo etiqueta="Tipo">{fid => (
                <Selector id={fid} valor={a.tipo} opciones={Object.entries(TIPOS_ACTIVO).map(([k, t]) => ({ valor: k as TipoActivo, texto: t.nombre }))}
                  onCambio={v => con(x => { if (x.vidaUtil === TIPOS_ACTIVO[x.tipo].vidaUtil) x.vidaUtil = TIPOS_ACTIVO[v].vidaUtil; x.tipo = v; })} />
              )}</Campo>
              <Campo etiqueta="Descripción" className="sm:col-span-2" ayuda="Aparece en el dossier para inversores.">{fid => <EntradaTexto id={fid} multilinea filas={4} valor={a.descripcion} onCambio={v => con(x => { x.descripcion = v; })} maxLength={4000} />}</Campo>
              <Campo etiqueta="Ubicación">{fid => <EntradaTexto id={fid} valor={a.ubicacion} onCambio={v => con(x => { x.ubicacion = v; })} maxLength={200} />}</Campo>
              <Campo etiqueta="Valor hoy" ayuda="Cuánto vale ahora, según vuestra valoración o una tasación.">{fid => <EntradaNumero id={fid} valor={a.valoracion} unidad="€" decimales={0} min={0} onCambio={v => con(x => { x.valoracion = v; })} />}</Campo>
              <Campo etiqueta="Vida útil" ayuda="Años en que se amortiza su inversión. 0 = no se amortiza (un terreno).">{fid => <EntradaNumero id={fid} valor={a.vidaUtil} unidad="años" decimales={0} min={0} max={100} onCambio={v => con(x => { x.vidaUtil = v; })} />}</Campo>
            </div>
            <Campo etiqueta="Imagen">{() => <SubirImagen url={a.imagen} onCambio={u => con(x => { x.imagen = u; })} alto="h-48" disabled={soloLectura} />}</Campo>
          </div>
        </Tarjeta>

        <Tarjeta titulo="Inversión" descripcion={`Cada partida: qué es, cuánto, con quién, en qué punto está su presupuesto y cuándo se paga. Total: ${euros(total)}.`}
          accion={<Boton onClick={() => con(x => { x.partidas.push(partidaNueva(plan.proyecto.inicio)); })}><Plus className="h-4 w-4" aria-hidden />Añadir partida</Boton>}>
          <Partidas a={a} con={con} />
        </Tarjeta>

        <Tarjeta titulo="Ingresos" descripcion="Cada línea de ingresos con su forma de calcularse. La vista previa usa el mismo cálculo que el resumen."
          accion={
            <div className="flex flex-wrap gap-2">
              <Boton onClick={() => con(x => { x.ingresos.push(ingresoNuevo(plan.proyecto.inicio, 'ocupacion', 'Alojamiento')); })}><Plus className="h-4 w-4" aria-hidden />Por ocupación</Boton>
              <Boton onClick={() => con(x => { x.ingresos.push(ingresoNuevo(plan.proyecto.inicio, 'unidades', 'Ventas')); })}><Plus className="h-4 w-4" aria-hidden />Por unidades</Boton>
              <Boton onClick={() => con(x => { x.ingresos.push(ingresoNuevo(plan.proyecto.inicio, 'fijo', 'Cuota')); })}><Plus className="h-4 w-4" aria-hidden />Fijo al mes</Boton>
            </div>
          }>
          {!a.ingresos.length && <p className="rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-600">Sin ingresos todavía. Para un albergue, «Por ocupación»: plazas, precio por noche y ocupación. Para un restaurante o una tienda, «Por unidades». Para un alquiler o una cuota, «Fijo al mes».</p>}
          <div className="grid grid-cols-1 gap-4">{a.ingresos.map(i => <EditorIngreso key={i.id} i={i} activoId={a.id} />)}</div>
        </Tarjeta>

        <Tarjeta titulo="Gastos del activo" descripcion="Los que existen por este activo: su personal (por ejemplo el gerente del albergue), suministros, mantenimiento, comisiones… Pueden crecer cada año o cambiar desde una fecha.">
          <EditorGastos gastos={a.gastos} lista={p => p.activos.find(x => x.id === activoId)?.gastos} cambiar={cambiar} inicio={plan.proyecto.inicio} base="sus ingresos"
            sugerencias={['Personal', 'Suministros', 'Mantenimiento', 'Comisiones de reservas']} />
        </Tarjeta>

        {ra && ra.anos.length > 0 && (
          <Tarjeta titulo="Año a año">
            <div className="relative overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full border-collapse text-sm">
                <caption className="sr-only">Ingresos, gastos y resultado de {a.nombre} por año</caption>
                <thead><tr className="bg-slate-50"><th scope="col" className="sticky left-0 bg-slate-50 px-3 py-2 text-left font-semibold text-slate-600">{a.nombre || 'Activo'}</th>{ra.anos.map((_, y) => <th key={y} scope="col" className="whitespace-nowrap px-3 py-2 text-right font-semibold text-slate-600">Año {y + 1}</th>)}</tr></thead>
                <tbody>
                  {([['Ingresos', 'ingresos'], ['Gastos', 'gastos'], ['Resultado', 'resultado']] as const).map(([t, k]) => (
                    <tr key={k} className="border-t border-slate-100">
                      <th scope="row" className="sticky left-0 bg-white px-3 py-2 text-left font-semibold text-slate-700">{t}</th>
                      {ra.anos.map((x, y) => <td key={y} className={`whitespace-nowrap px-3 py-2 text-right tabular-nums ${x[k] < 0 ? 'text-rose-700' : 'text-slate-800'}`}>{euros(k === 'gastos' ? -x[k] : x[k])}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Tarjeta>
        )}

        {!soloLectura && (
          <div className="flex justify-end">
            <BotonConfirmar texto="Borrar este activo" pregunta={`¿Borrar «${a.nombre || 'este activo'}» con sus partidas, ingresos y gastos?`} pequeno={false}
              onConfirmar={() => { cambiar(p => { p.activos = p.activos.filter(x => x.id !== activoId); p.tareas.forEach(t => { if (t.activoId === activoId) { t.activoId = null; t.partidaId = null; } }); p.objetivos.forEach(o => { if (o.activoId === activoId) o.activoId = null; }); }); navigate(`/planificador/${id}/activos`); }} />
          </div>
        )}
      </Editable>
    </div>
  );
}

function Partidas({ a, con }: { a: Activo; con: (f: (x: Activo) => void) => void }) {
  const conP = (pid: string, f: (q: Activo['partidas'][number]) => void) => con(x => { const q = x.partidas.find(y => y.id === pid); if (q) f(q); });
  if (!a.partidas.length) return <p className="rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-600">Sin partidas. Añade la compra, la obra, el equipamiento, las licencias…</p>;
  return (
    <div className="relative overflow-x-auto">
      <table className="w-full min-w-[56rem] border-collapse text-sm">
        <caption className="sr-only">Partidas de inversión de {a.nombre}</caption>
        <thead>
          <tr className="text-left text-[13px] text-slate-600">
            <th scope="col" className="pb-2 pr-2 font-semibold">Concepto</th>
            <th scope="col" className="w-36 pb-2 pr-2 font-semibold">Importe</th>
            <th scope="col" className="w-44 pb-2 pr-2 font-semibold">Con quién</th>
            <th scope="col" className="w-36 pb-2 pr-2 font-semibold">Presupuesto</th>
            <th scope="col" className="w-40 pb-2 pr-2 font-semibold">Fecha prevista</th>
            <th scope="col" className="w-40 pb-2 pr-2 font-semibold">Notas</th>
            <th scope="col" className="w-10 pb-2"><span className="sr-only">Quitar</span></th>
          </tr>
        </thead>
        <tbody>
          {a.partidas.map(q => (
            <tr key={q.id} className="border-t border-slate-100 align-top">
              <td className="py-2 pr-2"><EntradaTexto aria-label="Concepto" valor={q.concepto} placeholder="Rehabilitación de la cubierta" onCambio={v => conP(q.id, x => { x.concepto = v; })} maxLength={200} /></td>
              <td className="py-2 pr-2"><EntradaNumero aria-label="Importe" valor={q.importe} unidad="€" decimales={0} min={0} onCambio={v => conP(q.id, x => { x.importe = v; })} /></td>
              <td className="py-2 pr-2"><EntradaTexto aria-label="Con quién (proveedor)" valor={q.proveedor} placeholder="Empresa o persona" onCambio={v => conP(q.id, x => { x.proveedor = v; })} maxLength={200} /></td>
              <td className="py-2 pr-2"><Selector aria-label="Estado del presupuesto" valor={q.estado} onCambio={v => conP(q.id, x => { x.estado = v; })} opciones={(Object.keys(ESTADOS_PRESUPUESTO) as EstadoPresupuesto[]).map(k => ({ valor: k, texto: ESTADOS_PRESUPUESTO[k] }))} /></td>
              <td className="py-2 pr-2"><EntradaMes aria-label="Mes previsto" valor={q.mes} onCambio={v => conP(q.id, x => { x.mes = v; })} /></td>
              <td className="py-2 pr-2"><EntradaTexto aria-label="Notas" valor={q.notas} onCambio={v => conP(q.id, x => { x.notas = v; })} maxLength={1000} /></td>
              <td className="py-2"><BotonIcono etiqueta={`Quitar la partida ${q.concepto || 'sin nombre'}`} peligro onClick={() => con(x => { x.partidas = x.partidas.filter(y => y.id !== q.id); })}><Trash2 className="h-4 w-4" /></BotonIcono></td>
            </tr>
          ))}
        </tbody>
        <tfoot><tr className="border-t-2 border-slate-200"><th scope="row" className="py-2 text-left font-bold text-slate-900">Total</th><td className="py-2 pr-2 text-right font-bold tabular-nums text-slate-900">{euros(a.partidas.reduce((t, q) => t + q.importe, 0))}</td><td colSpan={5} /></tr></tfoot>
      </table>
    </div>
  );
}

const TIPOS_INGRESO: { valor: ModeloIngreso['tipo']; texto: string }[] = [
  { valor: 'ocupacion', texto: 'Por ocupación (plazas × precio)' },
  { valor: 'unidades', texto: 'Por unidades vendidas' },
  { valor: 'fijo', texto: 'Fijo al mes' },
];

function EditorIngreso({ i, activoId }: { i: Ingreso; activoId: string }) {
  const { plan, cambiar } = usePlanAbierto();
  const con = (f: (x: Ingreso) => void) => cambiar(p => { const x = p.activos.find(y => y.id === activoId)?.ingresos.find(y => y.id === i.id); if (x) f(x); });
  const conModelo = <T extends ModeloIngreso['tipo']>(tipo: T, f: (m: Extract<ModeloIngreso, { tipo: T }>) => void) => con(x => { if (x.modelo.tipo === tipo) f(x.modelo as Extract<ModeloIngreso, { tipo: T }>); });
  const m = i.modelo;
  // The preview: the plan's months, summed by year, and the first twelve months of this line.
  const vista = useMemo(() => {
    const anos = Array.from({ length: plan.proyecto.anos }, (_, y) => Array.from({ length: 12 }, (_, k) => ingresoEn(i, sumarMeses(plan.proyecto.inicio, y * 12 + k))).reduce((t, v) => t + v, 0));
    const primeros = Array.from({ length: 12 }, (_, k) => { const mes = sumarMeses(i.inicio, k); return { mes, v: ingresoEn(i, mes) }; });
    return { anos, primeros };
  }, [i, plan.proyecto.anos, plan.proyecto.inicio]);
  const maximo = Math.max(1, ...vista.primeros.map(x => x.v));

  return (
    <article className="rounded-xl border border-slate-200 p-4" aria-label={i.nombre || 'Ingreso sin nombre'}>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
        <Campo etiqueta="Nombre" className="sm:col-span-4">{fid => <EntradaTexto id={fid} valor={i.nombre} onCambio={v => con(x => { x.nombre = v; })} maxLength={120} />}</Campo>
        <Campo etiqueta="Cómo se calcula" className="sm:col-span-4">{fid => <Selector id={fid} valor={m.tipo} opciones={TIPOS_INGRESO} onCambio={v => con(x => { x.modelo = ingresoNuevo(x.inicio, v).modelo; })} />}</Campo>
        <Campo etiqueta="Desde" className="sm:col-span-2">{fid => <EntradaMes id={fid} valor={i.inicio} onCambio={v => con(x => { x.inicio = v; })} />}</Campo>
        <Campo etiqueta="Hasta (opcional)" className="sm:col-span-2">{fid => <EntradaMes id={fid} valor={i.fin || ''} permitirVacio onCambio={v => con(x => { x.fin = v || null; })} />}</Campo>

        {m.tipo === 'fijo' && <>
          <Campo etiqueta="Al mes" className="sm:col-span-4">{fid => <EntradaNumero id={fid} valor={m.mensual} unidad="€" min={0} onCambio={v => conModelo('fijo', x => { x.mensual = v; })} />}</Campo>
          <Campo etiqueta="Sube cada año" className="sm:col-span-4">{fid => <EntradaNumero id={fid} valor={m.crecimiento} unidad="%" min={-50} max={100} onCambio={v => conModelo('fijo', x => { x.crecimiento = v; })} />}</Campo>
        </>}

        {m.tipo === 'unidades' && <>
          <Campo etiqueta="Unidades al mes" className="sm:col-span-3">{fid => <EntradaNumero id={fid} valor={m.unidades} min={0} onCambio={v => conModelo('unidades', x => { x.unidades = v; })} />}</Campo>
          <Campo etiqueta="Precio por unidad" className="sm:col-span-3">{fid => <EntradaNumero id={fid} valor={m.precio} unidad="€" min={0} onCambio={v => conModelo('unidades', x => { x.precio = v; })} />}</Campo>
          <Campo etiqueta="Más unidades cada año" className="sm:col-span-3">{fid => <EntradaNumero id={fid} valor={m.crecimientoUnidades} unidad="%" min={-50} max={300} onCambio={v => conModelo('unidades', x => { x.crecimientoUnidades = v; })} />}</Campo>
          <Campo etiqueta="Sube el precio cada año" className="sm:col-span-3">{fid => <EntradaNumero id={fid} valor={m.subidaPrecio} unidad="%" min={-50} max={100} onCambio={v => conModelo('unidades', x => { x.subidaPrecio = v; })} />}</Campo>
        </>}

        {m.tipo === 'ocupacion' && <>
          <Campo etiqueta="Plazas (camas, habitaciones…)" className="sm:col-span-4">{fid => <EntradaNumero id={fid} valor={m.plazas} decimales={0} min={0} onCambio={v => conModelo('ocupacion', x => { x.plazas = v; })} />}</Campo>
          <Campo etiqueta="Precio por plaza y noche" className="sm:col-span-4">{fid => <EntradaNumero id={fid} valor={m.precio} unidad="€" min={0} onCambio={v => conModelo('ocupacion', x => { x.precio = v; })} />}</Campo>
          <Campo etiqueta="Sube el precio cada año" className="sm:col-span-4">{fid => <EntradaNumero id={fid} valor={m.subidaPrecio} unidad="%" min={-50} max={100} onCambio={v => conModelo('ocupacion', x => { x.subidaPrecio = v; })} />}</Campo>
          <div className="sm:col-span-12">
            <p className="text-[13px] font-semibold text-slate-700">Ocupación media de cada año</p>
            <p className="text-xs text-slate-500">Los primeros años suelen ser más bajos. El último valor se mantiene en los años siguientes.</p>
            <ul className="mt-2 flex list-none flex-wrap items-end gap-2 p-0">
              {m.ocupacion.map((o, k) => (
                <li key={k} className="w-28">
                  <Campo etiqueta={`Año ${k + 1}${k === m.ocupacion.length - 1 && k + 1 < plan.proyecto.anos ? ' y siguientes' : ''}`}>{fid => <EntradaNumero id={fid} valor={o} unidad="%" decimales={1} min={0} max={100} onCambio={v => conModelo('ocupacion', x => { x.ocupacion[k] = v; })} />}</Campo>
                </li>
              ))}
              <li className="flex gap-1 pb-0.5">
                <BotonIcono etiqueta="Añadir un año de ocupación" onClick={() => conModelo('ocupacion', x => { if (x.ocupacion.length < 30) x.ocupacion.push(x.ocupacion.at(-1) ?? 50); })}><Plus className="h-4 w-4" /></BotonIcono>
                {m.ocupacion.length > 1 && <BotonIcono etiqueta="Quitar el último año de ocupación" peligro onClick={() => conModelo('ocupacion', x => { x.ocupacion.pop(); })}><Trash2 className="h-4 w-4" /></BotonIcono>}
              </li>
            </ul>
          </div>
          <div className="sm:col-span-12">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-[13px] font-semibold text-slate-700">Temporada: cuánto se llena cada mes respecto a la media</p>
                <p className="text-xs text-slate-500">1 = como la media; 1,5 = la mitad más; 0,6 = menos. La media del año se respeta.</p>
              </div>
              <div className="flex gap-2">
                <Boton tamano="pequeno" variante="fantasma" onClick={() => conModelo('ocupacion', x => { x.estacionalidad = [...ESTACIONALIDAD_TURISMO]; })}>Turismo rural</Boton>
                <Boton tamano="pequeno" variante="fantasma" onClick={() => conModelo('ocupacion', x => { x.estacionalidad = [...ESTACIONALIDAD_PLANA]; })}>Igual todo el año</Boton>
              </div>
            </div>
            <ul className="mt-2 grid list-none grid-cols-4 gap-2 p-0 sm:grid-cols-6 lg:grid-cols-12">
              {m.estacionalidad.map((e, k) => (
                <li key={k}><Campo etiqueta={MESES_LARGOS[k].slice(0, 3)}>{fid => <EntradaNumero id={fid} valor={e} decimales={2} min={0} max={5} onCambio={v => conModelo('ocupacion', x => { x.estacionalidad[k] = v; })} aria-label={`Temporada de ${MESES_LARGOS[k]}`} />}</Campo></li>
              ))}
            </ul>
          </div>
        </>}
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 rounded-xl bg-slate-50 p-3 lg:grid-cols-[1fr_1.2fr]">
        <div>
          <p className="text-[13px] font-semibold text-slate-700">Primeros 12 meses</p>
          <ol className="mt-2 flex h-24 list-none items-end gap-1 p-0" aria-label="Ingresos de los primeros doce meses">
            {vista.primeros.map(x => (
              <li key={x.mes} className="flex flex-1 flex-col items-center justify-end gap-1" title={`${nombreMes(x.mes)}: ${euros(x.v)}`}>
                <span className="block w-full rounded-t-[4px]" style={{ height: `${Math.max(2, x.v / maximo * 72)}px`, background: COLORES.ingresos }} aria-hidden />
                <span className="text-[10px] text-slate-500">{nombreMes(x.mes).slice(0, 3)}</span>
                <span className="sr-only">{nombreMes(x.mes, true)}: {euros(x.v)}</span>
              </li>
            ))}
          </ol>
          <p className="mt-1 text-xs text-slate-500">Primer año completo: <strong className="tabular-nums text-slate-800">{euros(vista.primeros.reduce((t, x) => t + x.v, 0))}</strong> · media al mes <strong className="tabular-nums text-slate-800">{euros(vista.primeros.reduce((t, x) => t + x.v, 0) / 12)}</strong></p>
        </div>
        <div>
          <p className="text-[13px] font-semibold text-slate-700">Por año del plan</p>
          <dl className="mt-2 grid grid-cols-3 gap-x-3 gap-y-2 text-sm sm:grid-cols-5">
            {vista.anos.map((v, y) => (
              <div key={y} className="min-w-0">
                <dt className="text-xs font-semibold text-slate-500">Año {y + 1}</dt>
                <dd className="truncate tabular-nums text-slate-800">{eurosCorto(v)}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
      <div className="mt-3 flex justify-end">
        <BotonConfirmar texto="Quitar esta línea de ingresos" si="Sí, quitar" onConfirmar={() => cambiar(p => { const a = p.activos.find(y => y.id === activoId); if (a) a.ingresos = a.ingresos.filter(y => y.id !== i.id); })} />
      </div>
    </article>
  );
}
