import { useCallback, useEffect, useState } from 'react';
import { Check, Link2, Mail, Trash2, UserPlus, Users } from 'lucide-react';
import { usePlanAbierto } from '../Shell';
import { useSesion } from '../AppPlanificador';
import { Boton, BotonIcono, Campo, EntradaTexto, Insignia, Selector, Tarjeta } from '../ui';
import { BotonConfirmar, CabeceraPestana, Editable } from './comun';
import { anularInvitacion, invitar, leerEquipo, quitarAcceso, type Equipo as TEquipo } from '../api';
import { cuantos, nuevoId } from '../modelo';

// Two different things, on purpose: who can OPEN this plan (access, by e-mail: they log in and see it), and the
// PEOPLE of the project, who are given tasks (they need no account: a builder or an architect can be a person).

const ROLES: Record<string, string> = { editar: 'Puede editar', ver: 'Solo ver', admin: 'Gestiona', duenyo: 'Propietario' };

export default function Equipo() {
  return (
    <div className="grid grid-cols-1 gap-6">
      <CabeceraPestana titulo="Equipo" texto="Quién puede abrir este plan con su cuenta, y las personas del proyecto a las que se asignan tareas." />
      <Accesos />
      <Personas />
    </div>
  );
}

function Accesos() {
  const { id, cargado } = usePlanAbierto();
  const { sesion } = useSesion();
  const [equipo, setEquipo] = useState<TEquipo | null>(null);
  const [fallo, setFallo] = useState<string | null>(null);
  const [correos, setCorreos] = useState('');
  const [rol, setRol] = useState<'editar' | 'ver'>('editar');
  const [enviando, setEnviando] = useState(false);
  const [hecho, setHecho] = useState<string | null>(null);
  const leer = useCallback(async () => { const r = await leerEquipo(id); if (r.ok) { setEquipo(r.datos); setFallo(null); } else setFallo(r.error); }, [id]);
  useEffect(() => { void leer(); }, [leer]);

  const [copiado, setCopiado] = useState<string | null>(null);
  const copiar = async (invId: string, enlace: string) => {
    try { await navigator.clipboard.writeText(enlace); setCopiado(invId); window.setTimeout(() => setCopiado(c => (c === invId ? null : c)), 2500); }
    catch { window.prompt('Copia este enlace y pásaselo:', enlace); }
  };

  const enviar = async () => {
    if (!correos.trim()) return;
    setEnviando(true); setHecho(null); setFallo(null);
    const r = await invitar(id, correos, rol);
    setEnviando(false);
    if (!r.ok) { setFallo(r.error); return; }
    const d = r.datos;
    const partes = [d.concedidos ? `${cuantos(d.concedidos, 'persona con cuenta ya tiene', 'personas con cuenta ya tienen')} acceso` : '', d.invitados ? `${cuantos(d.invitados, 'invitación', 'invitaciones')} para crear cuenta` : ''].filter(Boolean);
    setHecho(`${partes.join(' y ') || 'Hecho'}.${d.correoActivo ? ` Se ${d.correos === 1 ? 'ha' : 'han'} enviado ${cuantos(d.correos, 'correo', 'correos')}.` : ' El correo no está activo ahora: pásales tú su enlace de invitación (botón del enlace, junto a cada invitación).'}`);
    setCorreos(''); void leer();
  };

  return (
    <Tarjeta titulo="Acceso al plan" descripcion="Cada persona entra con su correo y su contraseña. Quien no tiene cuenta recibe un correo para crearla y, al hacerlo, el plan aparece en «Mis planes».">
      {fallo && <p role="alert" className="mb-3 text-sm font-semibold text-rose-700">{fallo}</p>}
      {!equipo ? <p className="text-sm text-slate-500">Cargando…</p> : (
        <ul className="grid list-none divide-y divide-slate-100 p-0">
          {equipo.duenyo && (
            <li className="flex flex-wrap items-center justify-between gap-2 py-2.5">
              <span className="min-w-0"><span className="font-semibold text-slate-900">{equipo.duenyo.nombre}{equipo.duenyo.id === sesion?.id ? ' (tú)' : ''}</span>{equipo.duenyo.email && <span className="block text-xs text-slate-500">{equipo.duenyo.email}</span>}</span>
              <Insignia tono="violeta">{ROLES.duenyo}</Insignia>
            </li>
          )}
          {equipo.personas.map(x => (
            <li key={x.user_id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
              <span className="min-w-0"><span className="font-semibold text-slate-900">{x.nombre}{x.user_id === sesion?.id ? ' (tú)' : ''}</span>{x.email && <span className="block text-xs text-slate-500">{x.email}</span>}</span>
              <span className="flex items-center gap-2">
                <Insignia tono={x.rol === 'ver' ? 'gris' : 'azul'}>{ROLES[x.rol] || x.rol}</Insignia>
                {equipo.puedeGestionar && <BotonIcono etiqueta={`Quitar el acceso de ${x.nombre}`} peligro onClick={async () => { const r = await quitarAcceso(id, x.user_id); if (r.ok) void leer(); else setFallo(r.error); }}><Trash2 className="h-4 w-4" /></BotonIcono>}
              </span>
            </li>
          ))}
          {equipo.invitaciones.map(x => (
            <li key={x.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
              <span className="min-w-0"><span className="font-semibold text-slate-700">{x.email}</span><span className="block text-xs text-slate-500">Invitación pendiente desde el {new Date(x.created_at).toLocaleDateString('es-ES')}</span></span>
              <span className="flex items-center gap-2">
                <Insignia tono="ambar">{ROLES[x.rol] || x.rol} · pendiente</Insignia>
                {/* The same link the e-mail carries: whoever opens it only gives a name and a password (2026-12-05). */}
                {equipo.puedeGestionar && x.enlace && <BotonIcono etiqueta={copiado === x.id ? 'Enlace copiado' : `Copiar el enlace de invitación de ${x.email}`} onClick={() => void copiar(x.id, x.enlace!)}>{copiado === x.id ? <Check className="h-4 w-4" /> : <Link2 className="h-4 w-4" />}</BotonIcono>}
                {equipo.puedeGestionar && <BotonIcono etiqueta={`Anular la invitación a ${x.email}`} peligro onClick={async () => { const r = await anularInvitacion(id, x.id); if (r.ok) void leer(); else setFallo(r.error); }}><Trash2 className="h-4 w-4" /></BotonIcono>}
              </span>
            </li>
          ))}
        </ul>
      )}
      {equipo?.puedeGestionar && cargado.puedeGestionar ? (
        <form className="mt-5 grid grid-cols-1 gap-3 rounded-xl bg-slate-50 p-4 sm:grid-cols-[1fr_12rem_auto] sm:items-end" onSubmit={e => { e.preventDefault(); void enviar(); }}>
          <Campo etiqueta="Correos de tus compañeros" ayuda="Separados por comas o espacios.">{fid => <input id={fid} value={correos} onChange={e => setCorreos(e.target.value)} placeholder="ana@ejemplo.org, luis@ejemplo.org" className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-[15px] outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10" autoComplete="off" />}</Campo>
          <Campo etiqueta="Permiso">{fid => <Selector id={fid} valor={rol} onCambio={v => setRol(v as 'editar' | 'ver')} opciones={[{ valor: 'editar', texto: 'Puede editar' }, { valor: 'ver', texto: 'Solo ver' }]} />}</Campo>
          <Boton type="submit" variante="primario" cargando={enviando} disabled={!correos.trim()}><Mail className="h-4 w-4" aria-hidden />Invitar</Boton>
          {hecho && <p role="status" className="text-sm font-semibold text-emerald-800 sm:col-span-3">{hecho}</p>}
        </form>
      ) : equipo && <p className="mt-4 text-sm text-slate-500">Solo quien gestiona el plan puede invitar o quitar accesos.</p>}
    </Tarjeta>
  );
}

function Personas() {
  const { plan, cambiar, soloLectura } = usePlanAbierto();
  const con = (pid: string, f: (x: typeof plan.personas[number]) => void) => cambiar(p => { const x = p.personas.find(y => y.id === pid); if (x) f(x); });
  return (
    <Tarjeta titulo="Personas del proyecto" descripcion="Para asignarles tareas como responsables o colaboradores. No necesitan cuenta: pueden ser socios, el arquitecto, la constructora…"
      accion={!soloLectura && <Boton onClick={() => cambiar(p => { p.personas.push({ id: nuevoId('h'), nombre: '', email: '', rol: '' }); })}><UserPlus className="h-4 w-4" aria-hidden />Añadir persona</Boton>}>
      <Editable solo={soloLectura}>
        {!plan.personas.length ? <p className="flex items-center gap-2 rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-600"><Users className="h-4 w-4" aria-hidden />Todavía no hay personas.</p> : (
          <ul className="grid list-none gap-3 p-0">
            {plan.personas.map(x => {
              const tareas = plan.tareas.filter(t => t.responsable === x.id || t.colaboradores.includes(x.id)).length;
              return (
                <li key={x.id} className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 p-3 sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-end">
                  <Campo etiqueta="Nombre">{fid => <EntradaTexto id={fid} valor={x.nombre} onCambio={v => con(x.id, y => { y.nombre = v; })} maxLength={120} />}</Campo>
                  <Campo etiqueta="Función">{fid => <EntradaTexto id={fid} valor={x.rol} placeholder="Arquitecta, gerente…" onCambio={v => con(x.id, y => { y.rol = v; })} maxLength={120} />}</Campo>
                  <Campo etiqueta="Correo (opcional)">{fid => <EntradaTexto id={fid} type="email" valor={x.email} onCambio={v => con(x.id, y => { y.email = v; })} maxLength={254} />}</Campo>
                  <div className="flex items-center justify-end gap-2">
                    {tareas > 0 && <span className="text-xs text-slate-500">{cuantos(tareas, 'tarea', 'tareas')}</span>}
                    <BotonConfirmar texto="Quitar" si="Sí, quitar" pregunta={tareas ? `¿Quitar? Deja ${cuantos(tareas, 'tarea', 'tareas')} sin esta persona.` : '¿Quitar?'}
                      onConfirmar={() => cambiar(p => { p.personas = p.personas.filter(y => y.id !== x.id); p.tareas.forEach(t => { if (t.responsable === x.id) t.responsable = null; t.colaboradores = t.colaboradores.filter(c => c !== x.id); }); })} />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Editable>
    </Tarjeta>
  );
}


