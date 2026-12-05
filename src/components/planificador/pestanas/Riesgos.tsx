import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, EyeOff, Lock, Plus, ShieldAlert } from 'lucide-react';
import { cn } from '../../../utils/cn';
import { usePlanAbierto } from '../Shell';
import { Boton, Campo, EntradaTexto, Insignia, Selector, Tarjeta, Vacio } from '../ui';
import { BotonConfirmar, CabeceraPestana, Editable } from './comun';
import {
  cuantos, ESTADOS_RIESGO, nivelRiesgo, NIVELES, NIVELES_F, riesgoNuevo,
  type EstadoRiesgo, type Nivel, type Riesgo,
} from '../modelo';

// The risk register (Eugenio, 2026-12-05): each risk, how it is going to be solved and what happens if it is not.
// Internal by default; risk by risk, the team chooses which ones the investor dossier shows («En el dossier» /
// «Interno»). Who is responsible never leaves the plan (`planParaInversores`).

const TONO: Record<Nivel, 'verde' | 'ambar' | 'rojo'> = { bajo: 'verde', medio: 'ambar', alto: 'rojo' };
const SUGERENCIAS = ['Licencias y permisos', 'Sobrecoste de la obra', 'Retrasos en la apertura', 'Menos ocupación de la prevista', 'Subida de tipos de interés', 'Financiación que no llega'];
const NIVELES_OPC = (Object.keys(NIVELES_F) as Nivel[]).map(k => ({ valor: k, texto: NIVELES_F[k] }));

export default function Riesgos() {
  const { id, plan, cambiar, soloLectura } = usePlanAbierto();
  const [filtro, setFiltro] = useState<'todos' | 'dossier' | 'internos' | 'abiertos'>('todos');
  const anadir = (titulo = '') => cambiar(p => { p.riesgos.unshift(riesgoNuevo(titulo)); });
  // In the order they were written (newest first), never re-sorted while someone edits: a card that jumped away after
  // changing its probability would lose the person typing in it. The dossier shows them by level.
  const lista = plan.riesgos.filter(r => filtro === 'todos' || (filtro === 'dossier' ? r.enDossier : filtro === 'internos' ? !r.enDossier : r.estado !== 'resuelto'));
  const enDossier = plan.riesgos.filter(r => r.enDossier).length;
  const altos = plan.riesgos.filter(r => r.estado !== 'resuelto' && nivelRiesgo(r) === 'alto').length;

  return (
    <div className="grid grid-cols-1 gap-6">
      <CabeceraPestana titulo="Riesgos"
        texto={<>Lo que puede salir mal, cómo lo vais a solucionar y qué pasaría si no se soluciona. Todos son <strong>internos</strong> mientras no elijas, uno a uno, cuáles se enseñan en el <Link to={`/planificador/${id}/dossier`} className="font-semibold text-emerald-700 underline">dossier para inversores</Link>.</>}
        accion={!soloLectura && <Boton variante="primario" onClick={() => anadir()}><Plus className="h-4 w-4" aria-hidden />Añadir riesgo</Boton>} />

      {plan.riesgos.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-slate-600">
            {cuantos(plan.riesgos.length, 'riesgo', 'riesgos')} · <strong className="text-slate-900">{cuantos(enDossier, 'en el dossier', 'en el dossier')}</strong>, {cuantos(plan.riesgos.length - enDossier, 'interno', 'internos')}
            {altos > 0 && <> · <span className="font-semibold text-rose-700">{cuantos(altos, 'alto sin resolver', 'altos sin resolver')}</span></>}
          </p>
          <div role="group" aria-label="Ver" className="flex flex-wrap rounded-xl border border-slate-200 bg-white p-0.5">
            {([['todos', 'Todos'], ['abiertos', 'Sin resolver'], ['dossier', 'En el dossier'], ['internos', 'Internos']] as const).map(([v, t]) => (
              <button key={v} type="button" aria-pressed={filtro === v} onClick={() => setFiltro(v)}
                className={cn('h-8 whitespace-nowrap rounded-lg px-3 text-sm font-semibold', filtro === v ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100')}>{t}</button>
            ))}
          </div>
        </div>
      )}

      {!plan.riesgos.length && (
        <Vacio icono={<ShieldAlert className="h-8 w-8" />} titulo="Sin riesgos apuntados"
          texto="Un inversor confía más en un plan que nombra sus riesgos y dice cómo los cubre. Empieza por los que más te preocupan; nadie fuera del equipo los verá si no lo eliges."
          accion={!soloLectura && <Boton variante="primario" onClick={() => anadir()}><Plus className="h-4 w-4" aria-hidden />Primer riesgo</Boton>} />
      )}

      {/* Ideas to start from; once there are a few risks they would only take room. */}
      {!soloLectura && plan.riesgos.length < 3 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-slate-500">Ideas:</span>
          {SUGERENCIAS.filter(t => !plan.riesgos.some(r => r.titulo.toLowerCase() === t.toLowerCase())).map(t => (
            <Boton key={t} tamano="pequeno" variante="fantasma" onClick={() => anadir(t)}><Plus className="h-3.5 w-3.5" aria-hidden />{t}</Boton>
          ))}
        </div>
      )}

      {plan.riesgos.length > 0 && !lista.length && <p className="py-6 text-center text-sm text-slate-500">Ningún riesgo con ese filtro.</p>}
      <Editable solo={soloLectura} className="grid grid-cols-1 gap-4">
        {lista.map(r => <EditorRiesgo key={r.id} r={r} />)}
      </Editable>
    </div>
  );
}

function EditorRiesgo({ r }: { r: Riesgo }) {
  const { plan, cambiar } = usePlanAbierto();
  const con = (f: (x: Riesgo) => void) => cambiar(p => { const x = p.riesgos.find(y => y.id === r.id); if (x) f(x); });
  const nivel = nivelRiesgo(r);
  return (
    <article aria-label={r.titulo || 'Riesgo sin título'}
      className={cn('min-w-0 rounded-2xl border bg-white shadow-sm', r.enDossier ? 'border-emerald-300' : 'border-slate-200', r.estado === 'resuelto' && 'opacity-80')}>
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-3 sm:px-5">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <Insignia tono={TONO[nivel]}>Riesgo {NIVELES[nivel].toLowerCase()}</Insignia>
          {r.estado !== 'abierto' && <Insignia tono={r.estado === 'resuelto' ? 'verde' : 'azul'}>{ESTADOS_RIESGO[r.estado]}</Insignia>}
        </div>
        {/* The visibility switch: one per risk, as Eugenio asked. Pressed = shown to investors. */}
        <button type="button" aria-pressed={r.enDossier} onClick={() => con(x => { x.enDossier = !x.enDossier; })}
          className={cn('inline-flex h-9 items-center gap-2 rounded-full px-3.5 text-sm font-semibold ring-1 ring-inset transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900',
            r.enDossier ? 'bg-emerald-50 text-emerald-800 ring-emerald-300 hover:bg-emerald-100' : 'bg-slate-50 text-slate-700 ring-slate-200 hover:bg-slate-100')}>
          {r.enDossier ? <Eye className="h-4 w-4" aria-hidden /> : <Lock className="h-4 w-4" aria-hidden />}
          {r.enDossier ? 'En el dossier' : 'Interno'}
          <span className="sr-only">{r.enDossier ? ': los inversores lo ven. Pulsa para hacerlo interno.' : ': solo lo ve tu equipo. Pulsa para enseñarlo en el dossier.'}</span>
        </button>
      </header>
      <div className="grid gap-4 p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-4">
        <Campo etiqueta="Riesgo" className="sm:col-span-2 lg:col-span-4">{fid => <EntradaTexto id={fid} valor={r.titulo} placeholder="La licencia de actividad tarda más de lo previsto" onCambio={v => con(x => { x.titulo = v; })} maxLength={200} />}</Campo>
        <Campo etiqueta="Cómo se va a solucionar" className="sm:col-span-2">{fid => <EntradaTexto id={fid} multilinea filas={3} valor={r.solucion} placeholder="Pedirla en enero con el proyecto básico; abrir primero como alojamiento de temporada…" onCambio={v => con(x => { x.solucion = v; })} maxLength={3000} />}</Campo>
        <Campo etiqueta="Impacto si no se soluciona" className="sm:col-span-2">{fid => <EntradaTexto id={fid} multilinea filas={3} valor={r.impacto} placeholder="La apertura se retrasa un año: 160.000 € menos de ingresos y la caja en negativo…" onCambio={v => con(x => { x.impacto = v; })} maxLength={3000} />}</Campo>
        <Campo etiqueta="Probabilidad">{fid => <Selector id={fid} valor={r.probabilidad} opciones={NIVELES_OPC} onCambio={v => con(x => { x.probabilidad = v; })} />}</Campo>
        <Campo etiqueta="Gravedad">{fid => <Selector id={fid} valor={r.gravedad} opciones={NIVELES_OPC} onCambio={v => con(x => { x.gravedad = v; })} />}</Campo>
        <Campo etiqueta="Estado">{fid => <Selector id={fid} valor={r.estado} opciones={(Object.keys(ESTADOS_RIESGO) as EstadoRiesgo[]).map(k => ({ valor: k, texto: ESTADOS_RIESGO[k] }))} onCambio={v => con(x => { x.estado = v; })} />}</Campo>
        <Campo etiqueta="Responsable" ayuda="No sale nunca en el dossier.">{fid => (
          <Selector id={fid} valor={r.responsable || ''} onCambio={v => con(x => { x.responsable = v || null; })}
            opciones={[{ valor: '', texto: plan.personas.length ? 'Sin responsable' : 'Añade personas en «Equipo»' }, ...plan.personas.map(p => ({ valor: p.id, texto: p.nombre || p.email || 'Sin nombre' }))]} />
        )}</Campo>
        <Campo etiqueta="Activo">{fid => <Selector id={fid} valor={r.activoId || ''} onCambio={v => con(x => { x.activoId = v || null; })} opciones={[{ valor: '', texto: 'Todo el proyecto' }, ...plan.activos.map(a => ({ valor: a.id, texto: a.nombre || 'Sin nombre' }))]} />}</Campo>
        <Campo etiqueta="Notas internas" className="sm:col-span-2 lg:col-span-3" ayuda="Para el equipo: tampoco sale en el dossier.">{fid => <EntradaTexto id={fid} multilinea filas={2} valor={r.descripcion} onCambio={v => con(x => { x.descripcion = v; })} maxLength={3000} />}</Campo>
      </div>
      <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-4 py-3 sm:px-5">
        <p className="flex items-center gap-1.5 text-xs text-slate-500">
          {r.enDossier ? <><Eye className="h-3.5 w-3.5" aria-hidden />Los inversores ven el riesgo, su nivel, su estado, cómo se soluciona y su impacto.</> : <><EyeOff className="h-3.5 w-3.5" aria-hidden />Solo lo ve tu equipo.</>}
        </p>
        <BotonConfirmar texto="Quitar" si="Sí, quitar" onConfirmar={() => cambiar(p => { p.riesgos = p.riesgos.filter(x => x.id !== r.id); })} />
      </footer>
    </article>
  );
}

/** For the Resumen: how many risks, how many serious and still open. */
export function ResumenRiesgos() {
  const { id, plan } = usePlanAbierto();
  if (!plan.riesgos.length) return null;
  const abiertos = plan.riesgos.filter(r => r.estado !== 'resuelto');
  const cuenta = (n: Nivel) => abiertos.filter(r => nivelRiesgo(r) === n).length;
  return (
    <Tarjeta titulo="Riesgos" descripcion="Los que siguen sin resolver, por nivel."
      accion={<Link to={`/planificador/${id}/riesgos`} className="text-sm font-semibold text-emerald-700 underline">Ver los riesgos</Link>}>
      <ul className="grid list-none grid-cols-3 gap-3 p-0">
        {(['alto', 'medio', 'bajo'] as Nivel[]).map(n => (
          <li key={n} className="rounded-xl bg-slate-50 p-3 text-center">
            <p className={cn('text-2xl font-extrabold tabular-nums', n === 'alto' ? 'text-rose-700' : n === 'medio' ? 'text-amber-700' : 'text-emerald-700')}>{cuenta(n)}</p>
            <p className="text-xs font-semibold text-slate-600">{NIVELES[n]}{cuenta(n) === 1 ? '' : 's'}</p>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-slate-500">{cuantos(plan.riesgos.filter(r => r.enDossier).length, 'riesgo se enseña', 'riesgos se enseñan')} en el dossier; el resto es interno.</p>
    </Tarjeta>
  );
}
