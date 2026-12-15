// The small pieces every screen of contabilidad shares.
import { useEffect, useId, useState, type ReactNode } from 'react';
import { Loader2, X } from 'lucide-react';
import { cn } from '../../utils/cn';
import { Button } from '../ui/core';
import { aCentimos, euros, numero } from '../../utils/contabilidad/dinero';

export const Boton = ({ className, tono = 'primary', cargando, children, disabled, ...p }: React.ButtonHTMLAttributes<HTMLButtonElement> & { tono?: 'primary' | 'outline' | 'ghost' | 'peligro'; cargando?: boolean }) => (
  <Button type="button" variant={tono === 'peligro' ? 'outline' : tono} disabled={disabled || cargando} {...p}
    className={cn('gap-1.5 rounded-lg px-3.5 py-2 text-sm font-semibold normal-case tracking-normal focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-50', tono === 'primary' && 'bg-emerald-700 hover:bg-emerald-800', tono === 'peligro' && 'border-red-200 text-red-700 hover:bg-red-50', className)}>
    {cargando && <Loader2 className="h-4 w-4 animate-spin" />}{children}
  </Button>
);
const CAJA = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-1 focus:ring-emerald-600 disabled:bg-slate-50 disabled:text-slate-500';
export const Campo = ({ texto, ayuda, children, className }: { texto: string; ayuda?: ReactNode; children: (id: string) => ReactNode; className?: string }) => {
  const id = useId();
  return <div className={className}><label htmlFor={id} className="mb-1 block text-xs font-semibold text-slate-600">{texto}</label>{children(id)}{ayuda && <p className="mt-1 text-xs text-slate-500">{ayuda}</p>}</div>;
};
export const Entrada = ({ texto, ayuda, className, valor, cambiar, ...p }: Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value'> & { texto: string; ayuda?: ReactNode; valor: string; cambiar: (v: string) => void }) => (
  <Campo texto={texto} ayuda={ayuda} className={className}>{id => <input id={id} value={valor} onChange={e => cambiar(e.target.value)} className={CAJA} {...p} />}</Campo>
);
export const Eleccion = ({ texto, ayuda, className, valor, cambiar, opciones, ...p }: { texto: string; ayuda?: ReactNode; className?: string; valor: string; cambiar: (v: string) => void; opciones: Array<{ id: string; texto: string }>; disabled?: boolean }) => (
  <Campo texto={texto} ayuda={ayuda} className={className}>{id => <select id={id} value={valor} onChange={e => cambiar(e.target.value)} className={CAJA} {...p}>{opciones.map(o => <option key={o.id} value={o.id}>{o.texto}</option>)}</select>}</Campo>
);
/** An amount typed as people write it («1.234,5»). What is not an amount stays red and is not passed on as zero. */
export function Importe({ texto, ayuda, valor, cambiar, className, sinEtiqueta, ...p }: { texto: string; ayuda?: ReactNode; valor: number; cambiar: (c: number) => void; className?: string; sinEtiqueta?: boolean; disabled?: boolean; autoFocus?: boolean }) {
  const [t, setT] = useState(valor ? numero(valor) : ''), [mal, setMal] = useState(false);
  useEffect(() => { setT(x => ((aCentimos(x) ?? 0) === valor ? x : valor ? numero(valor) : '')); }, [valor]);
  const caja = (id?: string) => <div className="relative"><input id={id} aria-label={sinEtiqueta ? texto : undefined} inputMode="decimal" value={t} placeholder="0,00" aria-invalid={mal} className={cn(CAJA, 'pr-7 text-right tabular-nums', mal && 'border-red-500')}
    onChange={e => { setT(e.target.value); const c = e.target.value.trim() ? aCentimos(e.target.value) : 0; setMal(c === null); if (c !== null) cambiar(c); }} onBlur={() => { const c = aCentimos(t); if (c !== null) setT(c ? numero(c) : ''); }} {...p} /><span className="pointer-events-none absolute right-2.5 top-2 text-sm text-slate-400">€</span></div>;
  return sinEtiqueta ? <div className={className}>{caja()}</div> : <Campo texto={texto} ayuda={ayuda} className={className}>{caja}</Campo>;
}
export const Cantidad = ({ c, className }: { c: number; className?: string }) => <span className={cn('whitespace-nowrap tabular-nums', c < 0 && 'text-red-700', className)}>{euros(c)}</span>;
const TONOS = { gris: 'bg-slate-100 text-slate-700', verde: 'bg-emerald-100 text-emerald-800', ambar: 'bg-amber-100 text-amber-900', rojo: 'bg-red-100 text-red-800', azul: 'bg-sky-100 text-sky-800' };
export const Chapa = ({ tono = 'gris', children }: { tono?: keyof typeof TONOS; children: ReactNode }) => <span className={cn('inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold', TONOS[tono])}>{children}</span>;
export const Aviso = ({ tono = 'ambar', children, className }: { tono?: 'ambar' | 'rojo' | 'verde' | 'azul'; children: ReactNode; className?: string }) => (
  <div role={tono === 'rojo' ? 'alert' : 'status'} className={cn('rounded-xl border p-3 text-sm', { ambar: 'border-amber-200 bg-amber-50 text-amber-950', rojo: 'border-red-200 bg-red-50 text-red-900', verde: 'border-emerald-200 bg-emerald-50 text-emerald-950', azul: 'border-sky-200 bg-sky-50 text-sky-950' }[tono], className)}>{children}</div>
);
export const Titulo = ({ children, detalle, acciones }: { children: ReactNode; detalle?: ReactNode; acciones?: ReactNode }) => (
  <div className="mb-5 flex flex-wrap items-end justify-between gap-3"><div><h1 className="text-2xl font-bold tracking-tight text-slate-900">{children}</h1>{detalle && <p className="mt-1 max-w-2xl text-sm text-slate-600">{detalle}</p>}</div>{acciones && <div className="flex flex-wrap gap-2">{acciones}</div>}</div>
);
export const Panel = ({ titulo, acciones, children, className }: { titulo?: ReactNode; acciones?: ReactNode; children: ReactNode; className?: string }) => (
  <section className={cn('rounded-2xl border border-slate-200 bg-white', className)}>{titulo && <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3"><h2 className="text-sm font-bold text-slate-900">{titulo}</h2>{acciones}</div>}{children}</section>
);
export const Vacio = ({ children }: { children: ReactNode }) => <div className="px-4 py-12 text-center text-sm text-slate-500">{children}</div>;
export const Espera = () => <div className="grid place-items-center py-24"><Loader2 className="h-6 w-6 animate-spin text-slate-400" /></div>;
export const Pestanas = <T extends string>({ valor, cambiar, opciones }: { valor: T; cambiar: (v: NoInfer<T>) => void; opciones: Array<{ id: NoInfer<T>; texto: string; n?: number }> }) => (
  <div role="tablist" className="mb-4 flex gap-1 overflow-x-auto border-b border-slate-200">{opciones.map(o => (
    <button key={o.id} type="button" role="tab" aria-selected={valor === o.id} onClick={() => cambiar(o.id)} className={cn('-mb-px shrink-0 border-b-2 px-3 py-2 text-sm font-semibold', valor === o.id ? 'border-emerald-700 text-emerald-800' : 'border-transparent text-slate-500 hover:text-slate-800')}>{o.texto}{o.n !== undefined && <span className="ml-1.5 text-xs text-slate-400">{o.n}</span>}</button>))}</div>
);
/** A sheet over the page. Escape and the cross close it; clicking outside does not, so nothing typed is lost by accident. */
export function Hoja({ titulo, cerrar, children, pie, ancho = 'max-w-3xl' }: { titulo: string; cerrar: () => void; children: ReactNode; pie?: ReactNode; ancho?: string }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') cerrar(); };
    const antes = document.body.style.overflow; document.body.style.overflow = 'hidden'; window.addEventListener('keydown', k);
    return () => { document.body.style.overflow = antes; window.removeEventListener('keydown', k); };
  }, [cerrar]);
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label={titulo}>
      <div className={cn('flex max-h-[94dvh] w-full flex-col rounded-t-2xl bg-white shadow-xl sm:rounded-2xl', ancho)}>
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5"><h2 className="text-base font-bold text-slate-900">{titulo}</h2><button type="button" aria-label="Cerrar" onClick={cerrar} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"><X className="h-5 w-5" /></button></div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {pie && <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 px-5 py-3">{pie}</div>}
      </div>
    </div>
  );
}
/** Runs an action with its spinner and its error, so no button fails in silence. */
export function useAccion() {
  const [ocupado, setOcupado] = useState(''), [error, setError] = useState('');
  const hacer = async (cual: string, f: () => Promise<unknown>) => { if (ocupado) return; setOcupado(cual); setError(''); try { await f(); } catch (e: any) { setError(e?.message || 'Algo ha fallado.'); } finally { setOcupado(''); } };
  return { ocupado, error, setError, hacer };
}
export const TABLA = { tabla: 'w-full text-left text-sm', th: 'whitespace-nowrap px-4 py-2 text-xs font-semibold text-slate-500', td: 'px-4 py-2.5 align-top', fila: 'border-t border-slate-100' };
