// The missions of one phase: tick them off, edit them, add new ones, archive the ones that no longer apply.
import { useState } from 'react';
import { Check, Pencil, Trash2, Plus, CalendarDays, User, X } from 'lucide-react';
import { Button } from '../ui/core';
import { cn } from '../../utils/cn';
import { type Tarea, type Documento, type Borrador, type EstadoPapel, fechaCorta, HOY } from './api';
import { FilaPapel } from './FilaPapel';
import { VisorBorrador } from './Borrador';
import { FASES } from './juego';

type Cambios = Partial<Pick<Tarea, 'titulo' | 'detalle' | 'responsable' | 'fecha' | 'fase' | 'puntos'>>;

export function Misiones({ fase, tareas, documentos, borradores, onSubir, onEstado, onMarcar, onGuardar, onCrear, onQuitar }: {
  fase: number; tareas: Tarea[]; documentos: Documento[]; borradores: Borrador[];
  onSubir: (d: Documento, f: File) => Promise<void>; onEstado: (d: Documento, e: EstadoPapel) => void;
  onMarcar: (t: Tarea, hecho: boolean) => void;
  onGuardar: (t: Tarea, c: Cambios) => Promise<void>;
  onCrear: (c: Cambios & { titulo: string; fase: number }) => Promise<void>;
  onQuitar: (t: Tarea) => void;
}) {
  const f = FASES[fase - 1];
  const [editando, setEditando] = useState<number | 'nueva' | null>(null);
  const [visor, setVisor] = useState<Borrador | null>(null);
  const lista = tareas.filter(t => t.fase === fase);
  const hechas = lista.filter(t => t.hecho).length;

  return (
    <section>
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-black uppercase tracking-widest text-emerald-700">Fase {f.n} · {f.cuando}</p>
          <h2 className="text-2xl font-black text-slate-900">{f.emoji} {f.nombre}</h2>
          <p className="mt-1 text-sm text-slate-600">{hechas} de {lista.length} misiones · Premio: <b>{f.premio}</b></p>
        </div>
        <Button variant="outline" className="normal-case tracking-normal" onClick={() => setEditando('nueva')}><Plus className="mr-1 h-4 w-4" /> Nueva misión</Button>
      </header>

      <div className="mt-3 rounded-2xl border-2 border-dashed border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
        <b>🦉 La lechuza burocrática dice:</b> {f.consejo}
      </div>

      {editando === 'nueva' && (
        <FormTarea inicial={{ fase, titulo: '', detalle: '', responsable: 'María', fecha: null, puntos: 10 }}
          onCancelar={() => setEditando(null)}
          onGuardar={async c => { await onCrear({ ...c, titulo: c.titulo || '', fase: c.fase || fase }); setEditando(null); }} />
      )}

      <ul className="mt-4 space-y-2">
        {lista.map(t => {
          const tarde = !t.hecho && !!t.fecha && t.fecha < HOY();
          const papeles = documentos.filter(d => d.tarea_id === t.id && !d.borrado);
          if (editando === t.id) return (
            <li key={t.id}><FormTarea inicial={t} onCancelar={() => setEditando(null)} onGuardar={async c => { await onGuardar(t, c); setEditando(null); }} /></li>
          );
          return (
            <li key={t.id} className={cn('group flex gap-3 rounded-2xl border-2 bg-white p-3 transition-all',
              t.hecho ? 'border-emerald-200 bg-emerald-50/60' : tarde ? 'border-red-300' : 'border-slate-200 hover:border-emerald-300')}>
              <Button variant="ghost" aria-label={t.hecho ? 'Desmarcar' : 'Marcar como hecha'} onClick={() => onMarcar(t, !t.hecho)}
                className={cn('h-10 w-10 shrink-0 rounded-xl border-2 p-0', t.hecho ? 'border-emerald-500 bg-emerald-500 text-white hover:bg-emerald-600' : 'border-slate-300 text-transparent hover:border-emerald-500 hover:text-emerald-400')}>
                <Check className="h-6 w-6" strokeWidth={3} />
              </Button>
              <div className="min-w-0 flex-1">
                <p className={cn('font-bold leading-snug', t.hecho ? 'text-slate-500 line-through' : 'text-slate-900')}>{t.titulo}</p>
                {t.detalle && <p className="mt-0.5 text-sm text-slate-600">{t.detalle}</p>}
                <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                  <span className={cn('inline-flex items-center gap-1 font-semibold', tarde ? 'text-red-600' : 'text-slate-500')}>
                    <CalendarDays className="h-3.5 w-3.5" /> {fechaCorta(t.fecha)}{tarde && ' · ¡con retraso!'}
                  </span>
                  {t.responsable && <span className="inline-flex items-center gap-1 text-slate-500"><User className="h-3.5 w-3.5" /> {t.responsable}</span>}
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 font-black text-amber-700">+{t.puntos} XP</span>
                  {papeles.length > 0 && <span className="font-bold text-slate-500">📎 {papeles.filter(d => d.estado !== 'falta').length}/{papeles.length} papeles</span>}
                </div>
                {papeles.length > 0 && (
                  <ul className="mt-2 space-y-1">
                    {papeles.map(d => (
                      <FilaPapel key={d.id} d={d} borrador={borradores.find(b => b.clave === d.borrador) || null}
                        onSubir={onSubir} onEstado={onEstado} onVerBorrador={setVisor} />
                    ))}
                  </ul>
                )}
              </div>
              <div className="flex shrink-0 flex-col gap-1 opacity-60 group-hover:opacity-100">
                <Button variant="ghost" className="h-8 w-8 p-0" aria-label="Editar" onClick={() => setEditando(t.id)}><Pencil className="h-4 w-4" /></Button>
                <Button variant="ghost" className="h-8 w-8 p-0 hover:text-red-600" aria-label="Quitar misión" onClick={() => onQuitar(t)}><Trash2 className="h-4 w-4" /></Button>
              </div>
            </li>
          );
        })}
        {!lista.length && <li className="rounded-2xl border-2 border-dashed border-slate-200 p-6 text-center text-sm text-slate-500">Esta fase no tiene misiones. Añade una.</li>}
      </ul>
      {visor && <VisorBorrador b={visor} onCerrar={() => setVisor(null)} />}
    </section>
  );
}

function FormTarea({ inicial, onGuardar, onCancelar }: {
  inicial: Cambios; onGuardar: (c: Cambios) => Promise<void>; onCancelar: () => void;
}) {
  const [c, setC] = useState<Cambios>({ titulo: inicial.titulo, detalle: inicial.detalle, responsable: inicial.responsable, fecha: inicial.fecha, fase: inicial.fase, puntos: inicial.puntos });
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');
  const campo = 'w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none';
  return (
    <form className="mt-3 space-y-2 rounded-2xl border-2 border-emerald-300 bg-emerald-50/50 p-3"
      onSubmit={async e => {
        e.preventDefault();
        if (!c.titulo?.trim()) { setError('Escribe qué hay que hacer.'); return; }
        setGuardando(true); setError('');
        try { await onGuardar(c); } catch (er: any) { setError(er.message); } finally { setGuardando(false); }
      }}>
      <input className={campo} placeholder="¿Qué hay que hacer?" value={c.titulo || ''} onChange={e => setC({ ...c, titulo: e.target.value })} autoFocus />
      <textarea className={campo} rows={2} placeholder="Detalles (opcional)" value={c.detalle || ''} onChange={e => setC({ ...c, detalle: e.target.value })} />
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <label className="text-xs font-bold text-slate-600">Quién<input className={campo} value={c.responsable || ''} onChange={e => setC({ ...c, responsable: e.target.value })} /></label>
        <label className="text-xs font-bold text-slate-600">Para cuándo<input type="date" className={campo} value={c.fecha || ''} onChange={e => setC({ ...c, fecha: e.target.value || null })} /></label>
        <label className="text-xs font-bold text-slate-600">Fase
          <select className={campo} value={c.fase} onChange={e => setC({ ...c, fase: Number(e.target.value) })}>
            {FASES.map(f => <option key={f.n} value={f.n}>{f.n}. {f.nombre}</option>)}
          </select>
        </label>
        <label className="text-xs font-bold text-slate-600">XP<input type="number" min={0} max={100} className={campo} value={c.puntos ?? 10} onChange={e => setC({ ...c, puntos: Number(e.target.value) })} /></label>
      </div>
      {error && <p className="text-sm font-semibold text-red-600">{error}</p>}
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" className="normal-case tracking-normal" onClick={onCancelar}><X className="mr-1 h-4 w-4" /> Cancelar</Button>
        <Button type="submit" disabled={guardando} className="normal-case tracking-normal">{guardando ? 'Guardando…' : 'Guardar'}</Button>
      </div>
    </form>
  );
}
