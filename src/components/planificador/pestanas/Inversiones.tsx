import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Plus, Trash2, Wallet } from 'lucide-react';
import { usePlanAbierto } from '../Shell';
import { Boton, BotonIcono, Campo, Cifra, EntradaMes, EntradaNumero, EntradaTexto, Selector, Tarjeta, Vacio, Ventana } from '../ui';
import { CabeceraPestana, Editable } from './comun';
import {
  cuantos, ESTADOS_PRESUPUESTO, euros, eurosCorto, inversionNueva, moverPartida, partidaNueva, partidasPorEstado, todasLasPartidas, VIDA_UTIL_GENERAL,
  type EstadoPresupuesto, type InversionGeneral, type Mes, type Partida, type Plan,
} from '../modelo';

// Every investment of the plan in one place (Eugenio, 2026-12-05): «una pestaña que agregue todas las inversiones
// ligadas a un activo o inversiones que puedan ser independientes». The lines of each asset are the same ones its page
// edits (not copies); the independent ones live in `plan.inversiones` with their own useful life. A line moves
// between assets, or to the project, with its «Activo» selector.

const INDEPENDIENTE = '__proyecto';
const ESTADOS = (Object.keys(ESTADOS_PRESUPUESTO) as EstadoPresupuesto[]).map(k => ({ valor: k, texto: ESTADOS_PRESUPUESTO[k] }));

/** Finds a line wherever it lives and changes it. */
function enPartida(p: Plan, pid: string, f: (q: Partida | InversionGeneral) => void) {
  for (const a of p.activos) { const q = a.partidas.find(x => x.id === pid); if (q) return f(q); }
  const q = p.inversiones.find(x => x.id === pid); if (q) f(q);
}

export default function Inversiones() {
  const { id, plan, r, cambiar, soloLectura } = usePlanAbierto();
  const [donde, setDonde] = useState<string>('todas');
  const [estado, setEstado] = useState<'todos' | EstadoPresupuesto>('todos');
  const [nueva, setNueva] = useState(false);
  const todas = todasLasPartidas(plan);
  const enActivos = todas.filter(x => x.activo).reduce((t, x) => t + x.q.importe, 0);
  const independientes = plan.inversiones.reduce((t, q) => t + q.importe, 0);
  const porEstado = partidasPorEstado(plan);
  const total = r.inversionTotal;

  // Groups in the plan's own order: each asset, then the project's. A line never jumps while it is being edited.
  const grupos = [
    ...plan.activos.map(a => ({ clave: a.id, nombre: a.nombre || 'Activo sin nombre', activoId: a.id as string | null, vida: a.vidaUtil, filas: a.partidas as Partida[] })),
    { clave: INDEPENDIENTE, nombre: 'Independientes (de todo el proyecto)', activoId: null, vida: null as number | null, filas: plan.inversiones as Partida[] },
  ].filter(g => donde === 'todas' || g.clave === donde)
    .map(g => ({ ...g, filas: g.filas.filter(q => estado === 'todos' || q.estado === estado) }))
    .filter(g => g.filas.length > 0);

  return (
    <div className="grid grid-cols-1 gap-6">
      <CabeceraPestana titulo="Inversiones"
        texto="Todas las partidas de inversión del proyecto en un sitio: las de cada activo y las independientes, que no son de ningún activo (estudios, licencias, la marca, la web…). Las de un activo son las mismas que ves en su página: cambiarlas aquí o allí es lo mismo."
        accion={!soloLectura && <Boton variante="primario" onClick={() => setNueva(true)}><Plus className="h-4 w-4" aria-hidden />Añadir inversión</Boton>} />

      <section aria-label="Cifras de la inversión" className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Cifra etiqueta="Inversión total" valor={eurosCorto(total)} nota={cuantos(todas.length, 'partida', 'partidas')} />
        <Cifra etiqueta="En activos" valor={eurosCorto(enActivos)} nota={cuantos(plan.activos.length, 'activo', 'activos')} />
        <Cifra etiqueta="Independientes" valor={eurosCorto(independientes)} nota={cuantos(plan.inversiones.length, 'partida', 'partidas')} />
        <Cifra etiqueta="Ya pagado" valor={eurosCorto(porEstado.pagado.importe)} nota={`Falta ${eurosCorto(total - porEstado.pagado.importe)}`} />
      </section>

      {todas.length > 0 && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Tarjeta titulo="Dónde va" descripcion="Cada activo y las inversiones independientes, sobre el total.">
            <Barras filas={[...plan.activos.map(a => ({ k: a.id, t: a.nombre || 'Activo sin nombre', v: a.partidas.reduce((s, q) => s + q.importe, 0) })), { k: INDEPENDIENTE, t: 'Independientes', v: independientes }].filter(x => x.v > 0)} total={total} />
          </Tarjeta>
          <Tarjeta titulo="En qué punto está" descripcion="El presupuesto de cada partida: lo que falta pedir y lo que ya está cerrado o pagado.">
            <Barras filas={(Object.keys(ESTADOS_PRESUPUESTO) as EstadoPresupuesto[]).map(k => ({ k, t: `${ESTADOS_PRESUPUESTO[k]} · ${porEstado[k].n}`, v: porEstado[k].importe }))} total={total} />
          </Tarjeta>
        </div>
      )}

      {!todas.length ? (
        <Vacio icono={<Wallet className="h-8 w-8" />} titulo="Todavía no hay inversiones"
          texto="Añade una inversión de un activo (la obra, el equipamiento…) o una independiente del proyecto (un estudio, una licencia, la web)."
          accion={!soloLectura && <Boton variante="primario" onClick={() => setNueva(true)}><Plus className="h-4 w-4" aria-hidden />Añadir inversión</Boton>} />
      ) : (
        <Tarjeta titulo="Partidas"
          accion={
            <div className="flex flex-wrap gap-3">
              <Campo etiqueta="Dónde" className="w-56">{fid => (
                <Selector id={fid} valor={donde} onCambio={setDonde} opciones={[{ valor: 'todas', texto: 'Todas' }, ...plan.activos.map(a => ({ valor: a.id, texto: a.nombre || 'Activo sin nombre' })), { valor: INDEPENDIENTE, texto: 'Independientes' }]} />
              )}</Campo>
              <Campo etiqueta="Presupuesto" className="w-44">{fid => <Selector id={fid} valor={estado} onCambio={v => setEstado(v as 'todos' | EstadoPresupuesto)} opciones={[{ valor: 'todos', texto: 'Todos' }, ...ESTADOS]} />}</Campo>
            </div>
          }>
          {!grupos.length ? <p className="py-6 text-center text-sm text-slate-500">Ninguna partida con esos filtros.</p> : (
            <Editable solo={soloLectura}>
              <div className="relative overflow-x-auto">
                <table className="w-full min-w-[72rem] border-collapse text-sm">
                  <caption className="sr-only">Partidas de inversión del proyecto</caption>
                  <thead>
                    <tr className="text-left text-[13px] text-slate-600">
                      <th scope="col" className="pb-2 pr-2 font-semibold">Concepto</th>
                      <th scope="col" className="w-48 pb-2 pr-2 font-semibold">Activo</th>
                      <th scope="col" className="w-36 pb-2 pr-2 font-semibold">Importe</th>
                      <th scope="col" className="w-40 pb-2 pr-2 font-semibold">Con quién</th>
                      <th scope="col" className="w-36 pb-2 pr-2 font-semibold">Presupuesto</th>
                      <th scope="col" className="w-40 pb-2 pr-2 font-semibold">Fecha prevista</th>
                      <th scope="col" className="w-28 pb-2 pr-2 font-semibold">Vida útil</th>
                      <th scope="col" className="w-10 pb-2"><span className="sr-only">Quitar</span></th>
                    </tr>
                  </thead>
                  {grupos.map(g => (
                    <tbody key={g.clave}>
                      <tr className="border-t-2 border-slate-200 bg-slate-50">
                        <th scope="rowgroup" colSpan={2} className="px-2 py-2 text-left font-bold text-slate-900">
                          {g.activoId ? <Link to={`/planificador/${id}/activos/${g.activoId}`} className="hover:underline">{g.nombre}</Link> : g.nombre}
                        </th>
                        <td className="px-2 py-2 text-right font-bold tabular-nums text-slate-900">{euros(g.filas.reduce((t, q) => t + q.importe, 0))}</td>
                        <td colSpan={5} className="px-2 py-2 text-xs text-slate-500">{cuantos(g.filas.length, 'partida', 'partidas')}{g.vida !== null && ` · se amortizan en ${g.vida ? `${g.vida} años, la vida útil del activo` : 'ninguno: el activo no se amortiza'}`}</td>
                      </tr>
                      {g.filas.map(q => <Fila key={q.id} q={q} activoId={g.activoId} vidaActivo={g.vida} />)}
                    </tbody>
                  ))}
                  <tfoot>
                    <tr className="border-t-2 border-slate-300">
                      <th scope="row" colSpan={2} className="px-2 py-2.5 text-left font-extrabold text-slate-900">{donde === 'todas' && estado === 'todos' ? 'Total' : 'Total con estos filtros'}</th>
                      <td className="px-2 py-2.5 text-right font-extrabold tabular-nums text-slate-900">{euros(grupos.reduce((t, g) => t + g.filas.reduce((u, q) => u + q.importe, 0), 0))}</td>
                      <td colSpan={5} />
                    </tr>
                  </tfoot>
                </table>
              </div>
            </Editable>
          )}
        </Tarjeta>
      )}

      <NuevaInversion abierto={nueva} cerrar={() => setNueva(false)} predeterminado={donde !== 'todas' ? donde : INDEPENDIENTE} />
    </div>
  );
}

function Barras({ filas, total }: { filas: { k: string; t: string; v: number }[]; total: number }) {
  return (
    <ul className="grid list-none gap-2.5 p-0">
      {filas.map(x => {
        const parte = total > 0 ? x.v / total * 100 : 0;
        return (
          <li key={x.k} className="grid grid-cols-[minmax(0,10rem)_1fr_auto] items-center gap-3 text-sm">
            <span className="truncate font-semibold text-slate-700" title={x.t}>{x.t}</span>
            <span className="h-2 overflow-hidden rounded-full bg-slate-100" aria-hidden><span className="block h-full rounded-full bg-slate-700" style={{ width: `${parte}%` }} /></span>
            <span className="whitespace-nowrap text-right tabular-nums text-slate-800">{euros(x.v)} <span className="text-slate-500">· {Math.round(parte)} %</span></span>
          </li>
        );
      })}
    </ul>
  );
}

function Fila({ q, activoId, vidaActivo }: { q: Partida; activoId: string | null; vidaActivo: number | null }) {
  const { plan, cambiar } = usePlanAbierto();
  const con = (f: (x: Partida | InversionGeneral) => void) => cambiar(p => enPartida(p, q.id, f));
  const nombre = q.concepto || 'partida sin nombre';
  return (
    <tr className="border-t border-slate-100 align-top">
      <td className="py-2 pr-2"><EntradaTexto aria-label={`Concepto de ${nombre}`} valor={q.concepto} placeholder="Concepto" onCambio={v => con(x => { x.concepto = v; })} maxLength={200} /></td>
      <td className="py-2 pr-2">
        <Selector aria-label={`Activo de ${nombre}`} valor={activoId ?? INDEPENDIENTE} onCambio={v => cambiar(p => moverPartida(p, q.id, v === INDEPENDIENTE ? null : v))}
          opciones={[...plan.activos.map(a => ({ valor: a.id, texto: a.nombre || 'Activo sin nombre' })), { valor: INDEPENDIENTE, texto: 'Independiente' }]} />
      </td>
      <td className="py-2 pr-2"><EntradaNumero aria-label={`Importe de ${nombre}`} valor={q.importe} unidad="€" decimales={0} min={0} onCambio={v => con(x => { x.importe = v; })} /></td>
      <td className="py-2 pr-2"><EntradaTexto aria-label={`Con quién: ${nombre}`} valor={q.proveedor} placeholder="Empresa o persona" onCambio={v => con(x => { x.proveedor = v; })} maxLength={160} /></td>
      <td className="py-2 pr-2"><Selector aria-label={`Presupuesto de ${nombre}`} valor={q.estado} opciones={ESTADOS} onCambio={v => con(x => { x.estado = v as EstadoPresupuesto; })} /></td>
      <td className="py-2 pr-2"><EntradaMes aria-label={`Fecha prevista de ${nombre}`} valor={q.mes} onCambio={v => con(x => { x.mes = v; })} /></td>
      <td className="py-2 pr-2">
        {activoId === null
          ? <EntradaNumero aria-label={`Vida útil de ${nombre}`} valor={(q as InversionGeneral).vidaUtil} unidad="años" decimales={0} min={0} max={100} onCambio={v => con(x => { if ('vidaUtil' in x) x.vidaUtil = Math.round(v); })} />
          : <span className="block pt-2.5 text-xs text-slate-500">Del activo: {vidaActivo ? `${vidaActivo} años` : 'no se amortiza'}</span>}
      </td>
      <td className="py-2">
        <BotonIcono etiqueta={`Quitar ${nombre}`} peligro onClick={() => cambiar(p => {
          for (const a of p.activos) a.partidas = a.partidas.filter(x => x.id !== q.id);
          p.inversiones = p.inversiones.filter(x => x.id !== q.id);
          for (const t of p.tareas) if (t.partidaId === q.id) t.partidaId = null;
        })}><Trash2 className="h-4 w-4" /></BotonIcono>
      </td>
    </tr>
  );
}

function NuevaInversion({ abierto, cerrar, predeterminado }: { abierto: boolean; cerrar: () => void; predeterminado: string }) {
  if (!abierto) return null;
  return <FormularioInversion cerrar={cerrar} predeterminado={predeterminado} />;
}

function FormularioInversion({ cerrar, predeterminado }: { cerrar: () => void; predeterminado: string }) {
  const { plan, cambiar } = usePlanAbierto();
  const [concepto, setConcepto] = useState('');
  const [importe, setImporte] = useState(0);
  const [donde, setDonde] = useState(predeterminado);
  const [proveedor, setProveedor] = useState('');
  const [estado, setEstado] = useState<EstadoPresupuesto>('por_pedir');
  const [mes, setMes] = useState<Mes>(plan.proyecto.inicio);
  const [vida, setVida] = useState(VIDA_UTIL_GENERAL);
  const [notas, setNotas] = useState('');
  const [falta, setFalta] = useState<string | null>(null);
  const activo = plan.activos.find(a => a.id === donde);

  const crear = () => {
    if (!concepto.trim()) { setFalta('Escribe el concepto de la inversión.'); document.getElementById('nueva-inversion-concepto')?.focus(); return; }
    const base = { concepto: concepto.trim(), importe, proveedor: proveedor.trim(), estado, notas: notas.trim() };
    if (activo) { const q = { ...partidaNueva(mes), ...base }; cambiar(p => { p.activos.find(a => a.id === activo.id)?.partidas.push(q); }); }
    else { const q = { ...inversionNueva(mes), ...base, vidaUtil: vida }; cambiar(p => { p.inversiones.push(q); }); }
    cerrar();
  };

  return (
    <Ventana abierto titulo="Nueva inversión" descripcion="De un activo o independiente del proyecto. Todo se puede cambiar después en la tabla." onCerrar={cerrar} ancho="max-w-xl"
      pie={<>
        {falta && <p role="alert" className="mr-auto text-sm font-semibold text-rose-700">{falta}</p>}
        <Boton variante="fantasma" onClick={cerrar}>Cancelar</Boton>
        <Boton variante="primario" onClick={crear}><Check className="h-4 w-4" aria-hidden />Añadir</Boton>
      </>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo etiqueta="Concepto" className="sm:col-span-2">{() => (
          <input id="nueva-inversion-concepto" autoFocus value={concepto} maxLength={200} placeholder="Estudio de viabilidad, licencia, cubierta…" aria-invalid={!!falta && !concepto.trim()}
            onChange={e => { setConcepto(e.target.value); if (falta) setFalta(null); }}
            className="h-10 w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 text-[15px] text-slate-900 outline-none placeholder:text-slate-400 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10" />
        )}</Campo>
        <Campo etiqueta="Importe">{fid => <EntradaNumero id={fid} valor={importe} unidad="€" decimales={0} min={0} onCambio={setImporte} />}</Campo>
        <Campo etiqueta="De qué es" ayuda={activo ? `Se amortiza con la vida útil del activo (${activo.vidaUtil} años).` : 'De todo el proyecto, sin activo.'}>{fid => (
          <Selector id={fid} valor={donde} onCambio={setDonde} opciones={[{ valor: INDEPENDIENTE, texto: 'Independiente (de todo el proyecto)' }, ...plan.activos.map(a => ({ valor: a.id, texto: a.nombre || 'Activo sin nombre' }))]} />
        )}</Campo>
        <Campo etiqueta="Con quién">{fid => <EntradaTexto id={fid} valor={proveedor} onCambio={setProveedor} maxLength={160} placeholder="Empresa o persona" />}</Campo>
        <Campo etiqueta="Presupuesto">{fid => <Selector id={fid} valor={estado} opciones={ESTADOS} onCambio={v => setEstado(v as EstadoPresupuesto)} />}</Campo>
        <Campo etiqueta="Fecha prevista">{fid => <EntradaMes id={fid} valor={mes} onCambio={setMes} />}</Campo>
        {!activo && <Campo etiqueta="Vida útil" ayuda="Años en que se amortiza. 0 = no se amortiza (una fianza).">{fid => <EntradaNumero id={fid} valor={vida} unidad="años" decimales={0} min={0} max={100} onCambio={v => setVida(Math.round(v))} />}</Campo>}
        <Campo etiqueta="Notas" className="sm:col-span-2" ayuda="Internas: nunca salen en el dossier.">{fid => <EntradaTexto id={fid} multilinea filas={2} valor={notas} onCambio={setNotas} maxLength={2000} />}</Campo>
      </div>
    </Ventana>
  );
}

