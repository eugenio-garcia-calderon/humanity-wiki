import { useEffect, useRef, useState } from 'react';
import { Plus } from 'lucide-react';
import { cn } from '../../../utils/cn';
import type { EstadoTarjeta } from '../../tablas/TarjetaPortada';

// The pieces the site's own pages use when its team is editing them (edicionSitio.tsx). Each one looks like what a
// visitor sees — same size, same colour, same place — and only adds a faint highlight on hover and a ring on focus.
// The long texts use `TextoEnLinea` (tablas/TarjetaPortada.tsx), the same one the platform's editor uses.
export { TextoEnLinea } from '../../tablas/TarjetaPortada';

/** A project's state, as the card shows it (dot + word), with a list over it to change it. */
export function EstadoEditable({ estado, opciones, onCambiar, className }: {
  estado: EstadoTarjeta | null; opciones: EstadoTarjeta[]; onCambiar: (id: string | null) => void; className?: string;
}) {
  return (
    <span className={cn('relative inline-flex items-center gap-1.5 rounded-md px-1 -mx-1 font-semibold transition-colors hover:bg-slate-500/10 focus-within:ring-2 focus-within:ring-emerald-400', estado ? 'text-slate-600' : 'text-slate-400', className)}>
      <span aria-hidden className="h-2 w-2 shrink-0 rounded-full" style={{ background: estado?.color || '#cbd5e1' }} />
      {estado?.label || 'Añadir estado'}
      <span aria-hidden className="text-[10px] text-slate-400">▾</span>
      <select aria-label="Estado del proyecto" value={estado?.id || ''} onChange={e => onCambiar(e.target.value || null)}
        onClick={e => e.stopPropagation()} className="absolute inset-0 h-full w-full cursor-pointer opacity-0">
        <option value="">Sin estado</option>
        {opciones.map(o => <option key={o.id} value={o.id}>{o.label}</option>)}
      </select>
    </span>
  );
}

/** A short word, edited where it is: as wide as its text. Empty and left → `onGuardar('')`. */
function PalabraEnLinea({ valor, onGuardar, className, ayuda, autoFocus, siempre }: { valor: string; onGuardar: (v: string) => void; className?: string; ayuda?: string; autoFocus?: boolean; siempre?: boolean }) {
  const [v, setV] = useState(valor);
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => setV(valor), [valor]);
  useEffect(() => { if (autoFocus) ref.current?.focus(); }, [autoFocus]);
  return (
    <input ref={ref} value={v} placeholder={ayuda} aria-label={ayuda || 'Palabra clave'} maxLength={40}
      onChange={e => setV(e.target.value)}
      onBlur={() => { const l = v.trim(); if (siempre || l !== valor.trim()) onGuardar(l); }}
      onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); if (e.key === 'Escape') { setV(valor); requestAnimationFrame(() => ref.current?.blur()); } }}
      style={{ width: `${Math.max(4, (v || ayuda || '').length + 1)}ch` }}
      className={cn('min-w-0 bg-transparent p-0 text-center outline-none', className)} />
  );
}

/** The key words of an area, as its chips; each one edited in place, emptied to remove it, «+» to add one. */
export function ClavesEditables({ claves, onCambiar, claseChip }: { claves: string[]; onCambiar: (claves: string[]) => void; claseChip: string }) {
  const [nueva, setNueva] = useState(false);
  const poner = (i: number, v: string) => {
    const lista = [...claves];
    if (v) lista[i] = v; else lista.splice(i, 1);
    onCambiar(lista);
  };
  return (
    <ul className="mt-3 flex list-none flex-wrap gap-1.5 p-0">
      {claves.map((c, i) => (
        <li key={`${i}-${c}`} className={cn('rounded-full px-3 py-1 text-[13px] font-semibold ring-1 ring-inset transition-shadow hover:ring-2 focus-within:ring-2 focus-within:ring-emerald-400', claseChip)}>
          <PalabraEnLinea valor={c} onGuardar={v => poner(i, v)} />
        </li>
      ))}
      {nueva
        ? (
          <li className={cn('rounded-full px-3 py-1 text-[13px] font-semibold ring-2 ring-inset ring-emerald-400', claseChip)}>
            <PalabraEnLinea valor="" ayuda="Nueva" autoFocus siempre onGuardar={v => { setNueva(false); if (v) onCambiar([...claves, v]); }} />
          </li>
        )
        : (
          <li>
            <button type="button" onClick={() => setNueva(true)} aria-label="Añadir una palabra clave"
              className="grid h-[30px] w-[30px] place-items-center rounded-full border border-dashed border-slate-300 text-slate-400 hover:border-slate-500 hover:text-slate-700">
              <Plus className="h-4 w-4" />
            </button>
          </li>
        )}
    </ul>
  );
}
