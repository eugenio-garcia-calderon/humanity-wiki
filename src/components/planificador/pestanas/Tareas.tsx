import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, ChevronLeft, ChevronRight, ListChecks, Plus, Target } from 'lucide-react';
import { cn } from '../../../utils/cn';
import { usePlanAbierto } from '../Shell';
import { Boton, BotonIcono, Campo, EntradaDia, EntradaTexto, Insignia, Panel, Selector, Tarjeta, Vacio } from '../ui';
import { BotonConfirmar, CabeceraPestana, Editable } from './comun';
import { ESTADOS_TAREA, euros, hoy, todasLasPartidas, mesActual, MESES_LARGOS, nombreMes, nuevoId, sumarMeses, type EstadoTarea, type Plan, type Tarea } from '../modelo';

// The project's to-do: objectives, and tasks with their budget line, dates, who leads them and who helps. Three
// views of the same tasks: a list (with filters), a month calendar (with the budget lines due that month) and the
// objectives. People come from «Equipo».

type Vista = 'lista' | 'calendario' | 'objetivos';
const TONO: Record<EstadoTarea, 'gris' | 'azul' | 'verde'> = { pendiente: 'gris', en_curso: 'azul', hecha: 'verde' };
const DIAS = ['lun', 'mar', 'mié', 'jue', 'vie', 'sáb', 'dom'];

function tareaNueva(extra: Partial<Tarea> = {}): Tarea {
  const d = hoy();
  return { id: nuevoId('t'), titulo: '', descripcion: '', activoId: null, objetivoId: null, partidaId: null, responsable: null, colaboradores: [], inicio: d, fin: d, estado: 'pendiente', ...extra };
}

export default function Tareas() {
  const { id, plan, cambiar, soloLectura } = usePlanAbierto();
  const [vista, setVista] = useState<Vista>('lista');
  const [abierta, setAbierta] = useState<string | null>(null);
  const crear = (extra: Partial<Tarea> = {}) => { const t = tareaNueva(extra); cambiar(p => { p.tareas.push(t); }); setAbierta(t.id); };

  return (
    <div>
      <CabeceraPestana titulo="Tareas y calendario"
        texto={<>Los objetivos del proyecto y las tareas para llegar a ellos, con su partida de presupuesto, fechas, responsable y colaboradores. Las personas se añaden en <Link to={`/planificador/${id}/equipo`} className="font-semibold text-emerald-700 underline">Equipo</Link>.</>}
        accion={!soloLectura && <Boton variante="primario" onClick={() => crear()}><Plus className="h-4 w-4" aria-hidden />Nueva tarea</Boton>} />
      <div role="tablist" aria-label="Vista" className="mb-5 inline-flex rounded-xl border border-slate-200 bg-white p-0.5">
        {([['lista', 'Lista', ListChecks], ['calendario', 'Calendario', CalendarDays], ['objetivos', 'Objetivos', Target]] as const).map(([v, t, I]) => (
          <button key={v} type="button" role="tab" aria-selected={vista === v} onClick={() => setVista(v)}
            className={cn('inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold', vista === v ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100')}>
            <I className="h-4 w-4" aria-hidden />{t}
          </button>
        ))}
      </div>
      {vista === 'lista' && <Lista abrir={setAbierta} crear={crear} />}
      {vista === 'calendario' && <Calendario abrir={setAbierta} crear={crear} />}
      {vista === 'objetivos' && <Objetivos abrir={setAbierta} crear={crear} />}
      <EditorTarea tareaId={abierta} cerrar={() => setAbierta(null)} />
    </div>
  );
}

function nombrePersona(plan: Plan, pid: string | null) { return plan.personas.find(x => x.id === pid)?.nombre || ''; }

function Lista({ abrir, crear }: { abrir: (id: string) => void; crear: () => void }) {
  const { plan, soloLectura } = usePlanAbierto();
  const [estado, setEstado] = useState<'todas' | EstadoTarea>('todas');
  const [persona, setPersona] = useState('todas');
  const [activo, setActivo] = useState('todos');
  const tareas = plan.tareas
    .filter(t => (estado === 'todas' || t.estado === estado) && (persona === 'todas' || t.responsable === persona || t.colaboradores.includes(persona)) && (activo === 'todos' || t.activoId === activo))
    .sort((a, b) => (a.estado === 'hecha' ? 1 : 0) - (b.estado === 'hecha' ? 1 : 0) || a.fin.localeCompare(b.fin));
  if (!plan.tareas.length) return <Vacio icono={<ListChecks className="h-8 w-8" />} titulo="Sin tareas todavía" texto="Pide presupuestos, firma con el arquitecto, solicita la licencia… Cada tarea puede ir unida a una partida de la inversión." accion={!soloLectura && <Boton variante="primario" onClick={() => crear()}><Plus className="h-4 w-4" aria-hidden />Primera tarea</Boton>} />;
  const hoyD = hoy();
  return (
    <Tarjeta>
      <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Campo etiqueta="Estado">{fid => <Selector id={fid} valor={estado} onCambio={v => setEstado(v as 'todas' | EstadoTarea)} opciones={[{ valor: 'todas', texto: 'Todas' }, ...(Object.keys(ESTADOS_TAREA) as EstadoTarea[]).map(k => ({ valor: k, texto: ESTADOS_TAREA[k] }))]} />}</Campo>
        <Campo etiqueta="Persona">{fid => <Selector id={fid} valor={persona} onCambio={setPersona} opciones={[{ valor: 'todas', texto: 'Todas' }, ...plan.personas.map(x => ({ valor: x.id, texto: x.nombre || x.email || 'Sin nombre' }))]} />}</Campo>
        <Campo etiqueta="Activo">{fid => <Selector id={fid} valor={activo} onCambio={setActivo} opciones={[{ valor: 'todos', texto: 'Todos' }, ...plan.activos.map(a => ({ valor: a.id, texto: a.nombre || 'Sin nombre' }))]} />}</Campo>
      </div>
      {!tareas.length ? <p className="py-6 text-center text-sm text-slate-500">Ninguna tarea con esos filtros.</p> : (
        <ul className="grid list-none divide-y divide-slate-100 p-0">
          {tareas.map(t => {
            const a = plan.activos.find(x => x.id === t.activoId);
            // A line of the task's asset, or an independent investment of the project.
            const q = t.partidaId ? (a ? a.partidas.find(x => x.id === t.partidaId) : plan.inversiones.find(x => x.id === t.partidaId)) : undefined;
            const tarde = t.estado !== 'hecha' && t.fin < hoyD;
            return (
              <li key={t.id}>
                <button type="button" onClick={() => abrir(t.id)} className="grid w-full gap-1 rounded-xl px-2 py-3 text-left hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-slate-900 sm:grid-cols-[1fr_auto] sm:items-center">
                  <span className="min-w-0">
                    <span className={cn('block font-semibold', t.estado === 'hecha' ? 'text-slate-500 line-through' : 'text-slate-900')}>{t.titulo || 'Tarea sin título'}</span>
                    <span className="mt-0.5 flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-500">
                      {a && <span>{a.nombre}</span>}
                      {q && <span>Partida: {q.concepto || 'sin nombre'} · {euros(q.importe)}</span>}
                      {t.responsable && <span>Responsable: {nombrePersona(plan, t.responsable)}</span>}
                      {t.colaboradores.length > 0 && <span>+{t.colaboradores.length} colaborador{t.colaboradores.length === 1 ? '' : 'es'}</span>}
                    </span>
                  </span>
                  <span className="flex items-center gap-2">
                    <span className={cn('whitespace-nowrap text-xs tabular-nums', tarde ? 'font-bold text-rose-700' : 'text-slate-500')}>{t.inicio === t.fin ? t.fin : `${t.inicio} → ${t.fin}`}{tarde ? ' · con retraso' : ''}</span>
                    <Insignia tono={TONO[t.estado]}>{ESTADOS_TAREA[t.estado]}</Insignia>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </Tarjeta>
  );
}

function Calendario({ abrir, crear }: { abrir: (id: string) => void; crear: (extra?: Partial<Tarea>) => void }) {
  const { plan, soloLectura } = usePlanAbierto();
  const [mes, setMes] = useState(mesActual());
  const celdas = useMemo(() => {
    const [y, m] = mes.split('-').map(Number);
    const primero = new Date(y, m - 1, 1), dias = new Date(y, m, 0).getDate();
    const hueco = (primero.getDay() + 6) % 7;
    return [...Array(hueco).fill(null), ...Array.from({ length: dias }, (_, i) => `${mes}-${String(i + 1).padStart(2, '0')}`)];
  }, [mes]);
  const partidas = todasLasPartidas(plan).filter(x => x.q.mes === mes).map(({ q, activo }) => ({ a: activo, q }));
  const hoyD = hoy();
  return (
    <div className="grid grid-cols-1 gap-4">
      <Tarjeta titulo={<span className="capitalize">{nombreMes(mes, true)}</span>}
        accion={
          <div className="flex items-center gap-1">
            <BotonIcono etiqueta="Mes anterior" onClick={() => setMes(sumarMeses(mes, -1))}><ChevronLeft className="h-5 w-5" /></BotonIcono>
            <Boton tamano="pequeno" variante="fantasma" onClick={() => setMes(mesActual())}>Hoy</Boton>
            <BotonIcono etiqueta="Mes siguiente" onClick={() => setMes(sumarMeses(mes, 1))}><ChevronRight className="h-5 w-5" /></BotonIcono>
          </div>
        }>
        <div className="relative overflow-x-auto">
          <div role="grid" aria-label={`Tareas de ${nombreMes(mes, true)}`} className="grid min-w-[42rem] grid-cols-7 gap-px overflow-hidden rounded-xl border border-slate-200 bg-slate-200">
            {DIAS.map(d => <div key={d} role="columnheader" className="bg-slate-50 px-2 py-1.5 text-center text-xs font-semibold uppercase text-slate-500">{d}</div>)}
            {celdas.map((d, k) => {
              if (!d) return <div key={`h${k}`} className="min-h-24 bg-slate-50/60" aria-hidden />;
              const del = plan.tareas.filter(t => t.inicio <= d && d <= t.fin);
              return (
                <div key={d} role="gridcell" className={cn('group min-h-24 bg-white p-1.5', d === hoyD && 'ring-2 ring-inset ring-emerald-500')}>
                  <div className="flex items-center justify-between">
                    <span className={cn('text-xs font-semibold', d === hoyD ? 'text-emerald-700' : 'text-slate-500')}>{Number(d.slice(8))}</span>
                    {!soloLectura && <button type="button" onClick={() => crear({ inicio: d, fin: d })} aria-label={`Nueva tarea el ${Number(d.slice(8))} de ${MESES_LARGOS[Number(mes.slice(5)) - 1]}`} className="grid h-5 w-5 place-items-center rounded text-slate-400 opacity-0 hover:bg-slate-100 hover:text-slate-700 focus:opacity-100 group-hover:opacity-100"><Plus className="h-3.5 w-3.5" aria-hidden /></button>}
                  </div>
                  <ul className="mt-1 grid list-none gap-0.5 p-0">
                    {del.slice(0, 3).map(t => (
                      <li key={t.id}><button type="button" onClick={() => abrir(t.id)} className={cn('block w-full truncate rounded px-1.5 py-0.5 text-left text-[11px] font-semibold', t.estado === 'hecha' ? 'bg-emerald-50 text-emerald-800 line-through' : t.estado === 'en_curso' ? 'bg-sky-50 text-sky-900' : 'bg-slate-100 text-slate-800')}>{t.titulo || 'Sin título'}</button></li>
                    ))}
                    {del.length > 3 && <li className="px-1.5 text-[11px] text-slate-500">y {del.length - 3} más</li>}
                  </ul>
                </div>
              );
            })}
          </div>
        </div>
      </Tarjeta>
      <Tarjeta titulo="Inversiones previstas este mes" descripcion="Las partidas con fecha en este mes, de los activos y las independientes.">
        {!partidas.length ? <p className="text-sm text-slate-500">Ninguna partida prevista en {nombreMes(mes, true)}.</p> : (
          <ul className="grid list-none gap-2 p-0">
            {partidas.map(({ a, q }) => (
              <li key={q.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 px-3 py-2 text-sm">
                <span><strong className="text-slate-900">{q.concepto || 'Partida sin nombre'}</strong> <span className="text-slate-500">· {a ? a.nombre : 'Independiente'}{q.proveedor ? ` · ${q.proveedor}` : ''}</span></span>
                <span className="flex items-center gap-3"><span className="font-semibold tabular-nums">{euros(q.importe)}</span>
                  {!soloLectura && <Boton tamano="pequeno" variante="fantasma" onClick={() => crear({ titulo: `Pagar: ${q.concepto}`, activoId: a ? a.id : null, partidaId: q.id, inicio: `${mes}-01`, fin: `${mes}-01` })}><Plus className="h-3.5 w-3.5" aria-hidden />Tarea</Boton>}</span>
              </li>
            ))}
          </ul>
        )}
      </Tarjeta>
    </div>
  );
}

function Objetivos({ abrir, crear }: { abrir: (id: string) => void; crear: (extra?: Partial<Tarea>) => void }) {
  const { plan, cambiar, soloLectura } = usePlanAbierto();
  const con = (oid: string, f: (o: Plan['objetivos'][number]) => void) => cambiar(p => { const o = p.objetivos.find(x => x.id === oid); if (o) f(o); });
  return (
    <Editable solo={soloLectura} className="grid grid-cols-1 gap-4">
      {!plan.objetivos.length && <Vacio icono={<Target className="h-8 w-8" />} titulo="Sin objetivos todavía" texto="Un objetivo es un resultado: «Licencia de actividad concedida», «Albergue abierto en Semana Santa»… Las tareas cuelgan de él." />}
      {plan.objetivos.map(o => {
        const suyas = plan.tareas.filter(t => t.objetivoId === o.id);
        const hechas = suyas.filter(t => t.estado === 'hecha').length;
        return (
          <article key={o.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm" aria-label={o.titulo || 'Objetivo sin título'}>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_14rem_auto] sm:items-end">
              <Campo etiqueta="Objetivo">{fid => <EntradaTexto id={fid} valor={o.titulo} onCambio={v => con(o.id, x => { x.titulo = v; })} maxLength={200} placeholder="Licencia de actividad concedida" />}</Campo>
              <Campo etiqueta="Activo">{fid => <Selector id={fid} valor={o.activoId || ''} onCambio={v => con(o.id, x => { x.activoId = v || null; })} opciones={[{ valor: '', texto: 'Todo el proyecto' }, ...plan.activos.map(a => ({ valor: a.id, texto: a.nombre || 'Sin nombre' }))]} />}</Campo>
              <label className="flex h-10 items-center gap-2 text-sm font-semibold text-slate-700"><input type="checkbox" checked={o.logrado} onChange={e => con(o.id, x => { x.logrado = e.target.checked; })} className="h-4 w-4 accent-emerald-600" />Conseguido</label>
              <Campo etiqueta="Descripción" className="sm:col-span-3">{fid => <EntradaTexto id={fid} multilinea filas={2} valor={o.descripcion} onCambio={v => con(o.id, x => { x.descripcion = v; })} maxLength={4000} />}</Campo>
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
              <p className="text-sm text-slate-600">{suyas.length ? `${hechas} de ${suyas.length} tareas hechas` : 'Sin tareas'}</p>
              <div className="flex flex-wrap gap-2">
                <Boton tamano="pequeno" onClick={() => crear({ objetivoId: o.id, activoId: o.activoId })}><Plus className="h-3.5 w-3.5" aria-hidden />Tarea para este objetivo</Boton>
                <BotonConfirmar texto="Quitar" si="Sí, quitar" pregunta="¿Quitar el objetivo? Sus tareas se quedan." onConfirmar={() => cambiar(p => { p.objetivos = p.objetivos.filter(x => x.id !== o.id); p.tareas.forEach(t => { if (t.objetivoId === o.id) t.objetivoId = null; }); })} />
              </div>
            </div>
            {suyas.length > 0 && (
              <ul className="mt-2 grid list-none gap-1 p-0">
                {suyas.map(t => <li key={t.id}><button type="button" onClick={() => abrir(t.id)} className="flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left text-sm hover:bg-slate-50"><span className={t.estado === 'hecha' ? 'text-slate-500 line-through' : 'text-slate-800'}>{t.titulo || 'Sin título'}</span><Insignia tono={TONO[t.estado]}>{ESTADOS_TAREA[t.estado]}</Insignia></button></li>)}
              </ul>
            )}
          </article>
        );
      })}
      <div><Boton onClick={() => cambiar(p => { p.objetivos.push({ id: nuevoId('o'), titulo: '', descripcion: '', activoId: null, logrado: false }); })}><Plus className="h-4 w-4" aria-hidden />Añadir objetivo</Boton></div>
    </Editable>
  );
}

function EditorTarea({ tareaId, cerrar }: { tareaId: string | null; cerrar: () => void }) {
  const { id, plan, cambiar, soloLectura } = usePlanAbierto();
  const t = plan.tareas.find(x => x.id === tareaId);
  const con = (f: (x: Tarea) => void) => cambiar(p => { const x = p.tareas.find(y => y.id === tareaId); if (x) f(x); });
  const activo = plan.activos.find(a => a.id === t?.activoId);
  return (
    <Panel abierto={!!t} titulo={soloLectura ? 'Tarea' : 'Editar tarea'} onCerrar={cerrar}
      pie={<>
        {!soloLectura && t && <BotonConfirmar texto="Borrar tarea" pequeno={false} onConfirmar={() => { cambiar(p => { p.tareas = p.tareas.filter(x => x.id !== tareaId); }); cerrar(); }} />}
        <Boton variante="primario" onClick={cerrar}>Hecho</Boton>
      </>}>
      {t && (
        <Editable solo={soloLectura} className="grid grid-cols-1 gap-4">
          <Campo etiqueta="Título">{fid => <EntradaTexto id={fid} valor={t.titulo} onCambio={v => con(x => { x.titulo = v; })} maxLength={200} placeholder="Pedir tres presupuestos de la cubierta" />}</Campo>
          <Campo etiqueta="Estado">{fid => <Selector id={fid} valor={t.estado} onCambio={v => con(x => { x.estado = v; })} opciones={(Object.keys(ESTADOS_TAREA) as EstadoTarea[]).map(k => ({ valor: k, texto: ESTADOS_TAREA[k] }))} />}</Campo>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Campo etiqueta="Empieza">{fid => <EntradaDia id={fid} valor={t.inicio} onCambio={v => con(x => { x.inicio = v; if (x.fin < v) x.fin = v; })} />}</Campo>
            <Campo etiqueta="Termina">{fid => <EntradaDia id={fid} valor={t.fin} onCambio={v => con(x => { x.fin = v < x.inicio ? x.inicio : v; })} />}</Campo>
          </div>
          <Campo etiqueta="Responsable">{fid => (
            <Selector id={fid} valor={t.responsable || ''} onCambio={v => con(x => { x.responsable = v || null; x.colaboradores = x.colaboradores.filter(c => c !== v); })}
              opciones={[{ valor: '', texto: plan.personas.length ? 'Sin responsable' : 'Añade personas en «Equipo»' }, ...plan.personas.map(x => ({ valor: x.id, texto: x.nombre || x.email || 'Sin nombre' }))]} />
          )}</Campo>
          {plan.personas.length > 0 && (
            <fieldset className="m-0 min-w-0 border-0 p-0">
              <legend className="text-[13px] font-semibold text-slate-700">Colaboradores</legend>
              <div className="mt-1 flex flex-wrap gap-2">
                {plan.personas.filter(x => x.id !== t.responsable).map(x => {
                  const marcado = t.colaboradores.includes(x.id);
                  return (
                    <label key={x.id} className={cn('inline-flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-sm', marcado ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-300 text-slate-700 hover:bg-slate-50')}>
                      <input type="checkbox" className="sr-only" checked={marcado} onChange={() => con(y => { y.colaboradores = marcado ? y.colaboradores.filter(c => c !== x.id) : [...y.colaboradores, x.id]; })} />
                      {x.nombre || x.email || 'Sin nombre'}
                    </label>
                  );
                })}
              </div>
            </fieldset>
          )}
          {!plan.personas.length && <p className="text-sm text-slate-500">Para asignar responsable y colaboradores, añade antes a las personas en <Link to={`/planificador/${id}/equipo`} onClick={cerrar} className="font-semibold text-emerald-700 underline">Equipo</Link>.</p>}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Campo etiqueta="Activo">{fid => <Selector id={fid} valor={t.activoId || ''} onCambio={v => con(x => { x.activoId = v || null; x.partidaId = null; })} opciones={[{ valor: '', texto: 'Todo el proyecto' }, ...plan.activos.map(a => ({ valor: a.id, texto: a.nombre || 'Sin nombre' }))]} />}</Campo>
            <Campo etiqueta="Partida de presupuesto">{fid => (
              // With an asset, its lines; with «Todo el proyecto», the independent investments.
              <Selector id={fid} valor={t.partidaId || ''} onCambio={v => con(x => { x.partidaId = v || null; })}
                opciones={[{ valor: '', texto: 'Ninguna' }, ...(activo ? activo.partidas : plan.inversiones).map(q => ({ valor: q.id, texto: `${q.concepto || 'Sin nombre'} · ${euros(q.importe)}` }))]} />
            )}</Campo>
          </div>
          <Campo etiqueta="Objetivo">{fid => <Selector id={fid} valor={t.objetivoId || ''} onCambio={v => con(x => { x.objetivoId = v || null; })} opciones={[{ valor: '', texto: 'Ninguno' }, ...plan.objetivos.map(o => ({ valor: o.id, texto: o.titulo || 'Sin título' }))]} />}</Campo>
          <Campo etiqueta="Descripción">{fid => <EntradaTexto id={fid} multilinea filas={5} valor={t.descripcion} onCambio={v => con(x => { x.descripcion = v; })} maxLength={8000} />}</Campo>
        </Editable>
      )}
    </Panel>
  );
}

