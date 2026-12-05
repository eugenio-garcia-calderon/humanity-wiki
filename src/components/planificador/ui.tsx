import { useEffect, useId, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { ImagePlus, Loader2, Trash2, X } from 'lucide-react';
import { cn } from '../../utils/cn';
import { miniatura } from '../../utils/miniatura';
import { subirImagen } from './api';

// The planner's small pieces. One look everywhere: white cards on a soft grey, slate type, one dark primary button,
// emerald for what is positive and rose for what is negative or destructive. Every field has its label, every icon
// button its name, every focus a visible ring.

export function Boton({ variante = 'secundario', tamano = 'normal', className, cargando, children, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & {
  variante?: 'primario' | 'secundario' | 'fantasma' | 'peligro'; tamano?: 'pequeno' | 'normal' | 'grande'; cargando?: boolean;
}) {
  return (
    <button type="button" {...p} disabled={p.disabled || cargando}
      className={cn('inline-flex shrink-0 items-center justify-center gap-2 rounded-xl font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 disabled:cursor-not-allowed disabled:opacity-50',
        tamano === 'pequeno' ? 'h-8 px-3 text-sm' : tamano === 'grande' ? 'h-12 px-6 text-base' : 'h-10 px-4 text-sm',
        variante === 'primario' && 'bg-slate-900 text-white hover:bg-slate-700',
        variante === 'secundario' && 'border border-slate-300 bg-white text-slate-800 hover:bg-slate-50',
        variante === 'fantasma' && 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
        variante === 'peligro' && 'border border-rose-200 bg-white text-rose-700 hover:bg-rose-50',
        className)}>
      {cargando && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}{children}
    </button>
  );
}

export function BotonIcono({ etiqueta, children, className, peligro, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { etiqueta: string; peligro?: boolean }) {
  return (
    <button type="button" aria-label={etiqueta} title={etiqueta} {...p}
      className={cn('grid h-9 w-9 shrink-0 place-items-center rounded-lg text-slate-500 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-slate-900',
        peligro ? 'hover:bg-rose-50 hover:text-rose-700' : 'hover:bg-slate-100 hover:text-slate-900', className)}>
      {children}
    </button>
  );
}

export function Tarjeta({ titulo, accion, children, className, descripcion, id }: { titulo?: ReactNode; accion?: ReactNode; children: ReactNode; className?: string; descripcion?: ReactNode; id?: string }) {
  return (
    <section id={id} className={cn('min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5', className)}>
      {(titulo || accion) && (
        <header className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            {titulo && <h2 className="text-base font-bold text-slate-900 sm:text-lg">{titulo}</h2>}
            {descripcion && <p className="mt-0.5 text-sm text-slate-500">{descripcion}</p>}
          </div>
          {accion}
        </header>
      )}
      {children}
    </section>
  );
}

export function Insignia({ tono = 'gris', children }: { tono?: 'gris' | 'verde' | 'ambar' | 'rojo' | 'azul' | 'violeta'; children: ReactNode }) {
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ring-inset',
      tono === 'gris' && 'bg-slate-50 text-slate-700 ring-slate-200', tono === 'verde' && 'bg-emerald-50 text-emerald-800 ring-emerald-200',
      tono === 'ambar' && 'bg-amber-50 text-amber-900 ring-amber-200', tono === 'rojo' && 'bg-rose-50 text-rose-800 ring-rose-200',
      tono === 'azul' && 'bg-sky-50 text-sky-800 ring-sky-200', tono === 'violeta' && 'bg-violet-50 text-violet-800 ring-violet-200')}>
      {children}
    </span>
  );
}

export function Vacio({ icono, titulo, texto, accion }: { icono?: ReactNode; titulo: string; texto?: string; accion?: ReactNode }) {
  return (
    <div className="grid place-items-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center">
      {icono && <div className="mb-3 text-slate-400">{icono}</div>}
      <p className="font-bold text-slate-800">{titulo}</p>
      {texto && <p className="mt-1 max-w-md text-sm text-slate-500">{texto}</p>}
      {accion && <div className="mt-4">{accion}</div>}
    </div>
  );
}

/** A labelled field. The control inside gets the id through `children(id)`. */
export function Campo({ etiqueta, ayuda, className, children, oculta }: { etiqueta: string; ayuda?: ReactNode; className?: string; children: (id: string) => ReactNode; oculta?: boolean }) {
  const id = useId();
  return (
    <div className={cn('grid min-w-0 content-start gap-1', className)}>
      <label htmlFor={id} className={cn('text-[13px] font-semibold text-slate-700', oculta && 'sr-only')}>{etiqueta}</label>
      {children(id)}
      {ayuda && <p className="text-xs text-slate-500">{ayuda}</p>}
    </div>
  );
}

const CLASE_ENTRADA = 'h-10 w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 text-[15px] text-slate-900 outline-none transition-shadow placeholder:text-slate-400 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 disabled:bg-slate-50 disabled:text-slate-500';
export const claseEntrada = CLASE_ENTRADA;

/** Text that is saved when you leave the field (or press Enter), not on every key. */
export function EntradaTexto({ valor, onCambio, multilinea, filas = 3, className, ...p }: {
  valor: string; onCambio: (v: string) => void; multilinea?: boolean; filas?: number; className?: string;
  id?: string; placeholder?: string; disabled?: boolean; maxLength?: number; 'aria-label'?: string; type?: string; autoComplete?: string;
}) {
  const [v, setV] = useState(valor);
  useEffect(() => setV(valor), [valor]);
  const confirmar = () => { if (v !== valor) onCambio(v); };
  if (multilinea) return <textarea {...p} rows={filas} value={v} onChange={e => setV(e.target.value)} onBlur={confirmar} className={cn(CLASE_ENTRADA, 'h-auto py-2 leading-relaxed', className)} />;
  return <input {...p} value={v} onChange={e => setV(e.target.value)} onBlur={confirmar} onKeyDown={e => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }} className={cn(CLASE_ENTRADA, className)} />;
}

/** «1.234,5» ↔ 1234.5. Accepts what Spaniards type: dots for thousands, comma for decimals; a lone dot as decimal. */
export function leerNumero(t: string): number | null {
  let s = t.trim().replace(/[€%\s]/g, '');
  if (!s) return null;
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}
const verNumero = (n: number, decimales: number) => n.toLocaleString('es-ES', { maximumFractionDigits: decimales });

/** A number with its unit (€, %, plazas…), formatted when not being typed. Saved on leaving the field. */
export function EntradaNumero({ valor, onCambio, unidad, decimales = 2, min, max, className, ...p }: {
  valor: number; onCambio: (v: number) => void; unidad?: string; decimales?: number; min?: number; max?: number; className?: string;
  id?: string; disabled?: boolean; 'aria-label'?: string; placeholder?: string;
}) {
  const [t, setT] = useState(verNumero(valor, decimales));
  const [foco, setFoco] = useState(false);
  useEffect(() => { if (!foco) setT(verNumero(valor, decimales)); }, [valor, decimales, foco]);
  const confirmar = () => {
    setFoco(false);
    const n = leerNumero(t);
    if (n === null) { setT(verNumero(valor, decimales)); return; }
    const acotado = Math.min(max ?? Infinity, Math.max(min ?? -Infinity, n));
    setT(verNumero(acotado, decimales));
    if (acotado !== valor) onCambio(acotado);
  };
  return (
    <div className={cn('relative min-w-0', className)}>
      <input {...p} inputMode="decimal" value={t} onFocus={() => setFoco(true)} onChange={e => setT(e.target.value)} onBlur={confirmar}
        onKeyDown={e => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }}
        className={cn(CLASE_ENTRADA, 'text-right tabular-nums', unidad && (unidad.length > 2 ? 'pr-[4.5rem]' : 'pr-10'))} />
      {unidad && <span aria-hidden className="pointer-events-none absolute inset-y-0 right-3 grid place-items-center text-sm text-slate-400">{unidad}</span>}
    </div>
  );
}

export function EntradaMes({ valor, onCambio, ...p }: { valor: string; onCambio: (v: string) => void; id?: string; disabled?: boolean; 'aria-label'?: string; permitirVacio?: boolean }) {
  const { permitirVacio, ...resto } = p;
  return <input type="month" {...resto} value={valor} onChange={e => { if (e.target.value || permitirVacio) onCambio(e.target.value); }} className={CLASE_ENTRADA} />;
}
export function EntradaDia({ valor, onCambio, ...p }: { valor: string; onCambio: (v: string) => void; id?: string; disabled?: boolean; 'aria-label'?: string }) {
  return <input type="date" {...p} value={valor} onChange={e => e.target.value && onCambio(e.target.value)} className={CLASE_ENTRADA} />;
}
export function Selector<T extends string>({ valor, onCambio, opciones, ...p }: { valor: T; onCambio: (v: T) => void; opciones: { valor: T; texto: string }[]; id?: string; disabled?: boolean; 'aria-label'?: string; className?: string }) {
  return (
    <select {...p} value={valor} onChange={e => onCambio(e.target.value as T)} className={cn(CLASE_ENTRADA, 'pr-8', p.className)}>
      {opciones.map(o => <option key={o.valor} value={o.valor}>{o.texto}</option>)}
    </select>
  );
}
export function Interruptor({ activo, onCambio, etiqueta, descripcion, disabled }: { activo: boolean; onCambio: (v: boolean) => void; etiqueta: string; descripcion?: string; disabled?: boolean }) {
  return (
    <label className={cn('flex cursor-pointer items-start gap-3', disabled && 'cursor-not-allowed opacity-60')}>
      <input type="checkbox" role="switch" checked={activo} disabled={disabled} onChange={e => onCambio(e.target.checked)} className="peer sr-only" />
      <span aria-hidden className={cn('mt-0.5 h-6 w-11 shrink-0 rounded-full p-0.5 transition-colors peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-slate-900', activo ? 'bg-emerald-600' : 'bg-slate-300')}>
        <span className={cn('block h-5 w-5 rounded-full bg-white shadow transition-transform', activo && 'translate-x-5')} />
      </span>
      <span className="min-w-0"><span className="block text-sm font-semibold text-slate-800">{etiqueta}</span>{descripcion && <span className="block text-xs text-slate-500">{descripcion}</span>}</span>
    </label>
  );
}

/** A picture with «change» and «remove». Uploads on choosing. */
export function SubirImagen({ url, onCambio, etiqueta = 'Imagen', alto = 'h-40', disabled }: { url: string | null; onCambio: (url: string | null) => void; etiqueta?: string; alto?: string; disabled?: boolean }) {
  const [subiendo, setSubiendo] = useState(false);
  const [fallo, setFallo] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const elegir = async (f: File | undefined) => {
    if (!f) return;
    setSubiendo(true); setFallo(null);
    const r = await subirImagen(f);
    setSubiendo(false);
    if (r.ok) onCambio(r.datos); else setFallo(r.error);
  };
  return (
    <div className="grid grid-cols-1 gap-1.5">
      <div className={cn('group relative overflow-hidden rounded-xl border border-slate-200 bg-slate-50', alto)}>
        {url ? <img src={miniatura(url, 800)} alt="" className="h-full w-full object-cover" />
          : <div className="grid h-full place-items-center text-sm text-slate-400"><span className="flex flex-col items-center gap-1"><ImagePlus className="h-7 w-7" aria-hidden />Sin imagen</span></div>}
        {subiendo && <div className="absolute inset-0 grid place-items-center bg-white/70"><Loader2 className="h-6 w-6 animate-spin text-slate-600" aria-label="Subiendo" /></div>}
      </div>
      {!disabled && (
        <div className="flex flex-wrap gap-2">
          <Boton tamano="pequeno" onClick={() => input.current?.click()} disabled={subiendo}><ImagePlus className="h-4 w-4" aria-hidden />{url ? `Cambiar ${etiqueta.toLowerCase()}` : `Añadir ${etiqueta.toLowerCase()}`}</Boton>
          {url && <Boton tamano="pequeno" variante="fantasma" onClick={() => onCambio(null)}><Trash2 className="h-4 w-4" aria-hidden />Quitar</Boton>}
          <input ref={input} type="file" accept="image/*" className="sr-only" aria-label={`Elegir ${etiqueta.toLowerCase()}`} onChange={e => { void elegir(e.target.files?.[0]); e.target.value = ''; }} />
        </div>
      )}
      {fallo && <p role="alert" className="text-xs font-semibold text-rose-700">{fallo}</p>}
    </div>
  );
}

/**
 * Escape closes, focus goes into the dialog when it opens and back where it was when it closes. `onCerrar` is read
 * through a ref: parents pass a new arrow on every render, and with it in the effect's dependencies every save of the
 * plan re-ran the effect and threw the focus back to the first field while the person was filling in another one.
 */
function useDialogo(abierto: boolean, onCerrar: () => void) {
  const caja = useRef<HTMLDivElement>(null);
  const cerrar = useRef(onCerrar);
  cerrar.current = onCerrar;
  useEffect(() => {
    if (!abierto) return;
    const antes = document.activeElement as HTMLElement | null;
    // The first field of the body, not the header's close button (which comes first in the page's order).
    const c = caja.current;
    (c?.querySelector<HTMLElement>('[data-cuerpo] :is(input, textarea, select):not([disabled]):not([type=hidden])') ?? c?.querySelector<HTMLElement>('button'))?.focus();
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') cerrar.current(); };
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('keydown', esc); antes?.focus?.(); };
  }, [abierto]);
  return caja;
}

/** A side panel (dialog): Escape and the backdrop close it. Above the feedback button
 *  (`BotonOpinion`, z 9990), which otherwise sits on the panel's own buttons in the bottom-right corner. */
export function Panel({ abierto, titulo, onCerrar, children, pie }: { abierto: boolean; titulo: string; onCerrar: () => void; children: ReactNode; pie?: ReactNode }) {
  const caja = useDialogo(abierto, onCerrar);
  if (!abierto) return null;
  return (
    <div className="fixed inset-0 z-[9995] flex justify-end bg-slate-900/30 backdrop-blur-[2px]" onMouseDown={e => { if (e.target === e.currentTarget) onCerrar(); }}>
      <div ref={caja} role="dialog" aria-modal="true" aria-label={titulo} className="flex h-full w-full max-w-xl flex-col bg-white shadow-2xl">
        <header className="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <h2 className="text-lg font-bold text-slate-900">{titulo}</h2>
          <BotonIcono etiqueta="Cerrar" onClick={onCerrar}><X className="h-5 w-5" /></BotonIcono>
        </header>
        <div data-cuerpo className="min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {pie && <footer className="flex justify-end gap-2 border-t border-slate-200 px-5 py-3">{pie}</footer>}
      </div>
    </div>
  );
}

/**
 * A centred window (a form to fill in before something exists). Unlike `Panel`, a click outside does not close it:
 * half a form would be lost by a stray click. Escape, the cross and the footer's own buttons do.
 */
export function Ventana({ abierto, titulo, descripcion, onCerrar, children, pie, ancho = 'max-w-2xl' }: {
  abierto: boolean; titulo: string; descripcion?: ReactNode; onCerrar: () => void; children: ReactNode; pie?: ReactNode; ancho?: string;
}) {
  const caja = useDialogo(abierto, onCerrar);
  const idTitulo = useId();
  if (!abierto) return null;
  return (
    <div className="fixed inset-0 z-[9995] grid place-items-center overflow-y-auto bg-slate-900/40 p-3 backdrop-blur-[2px] sm:p-6">
      <div ref={caja} role="dialog" aria-modal="true" aria-labelledby={idTitulo} className={cn('flex max-h-[calc(100dvh-1.5rem)] w-full flex-col overflow-hidden rounded-2xl bg-white shadow-2xl sm:max-h-[calc(100dvh-3rem)]', ancho)}>
        <header className="flex items-start justify-between gap-3 border-b border-slate-200 px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <h2 id={idTitulo} className="text-xl font-extrabold tracking-tight text-slate-900">{titulo}</h2>
            {descripcion && <p className="mt-0.5 text-sm text-slate-500">{descripcion}</p>}
          </div>
          <BotonIcono etiqueta="Cerrar" onClick={onCerrar}><X className="h-5 w-5" /></BotonIcono>
        </header>
        <div data-cuerpo className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6">{children}</div>
        {pie && <footer className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3 sm:px-6">{pie}</footer>}
      </div>
    </div>
  );
}

/** A figure tile: label, big value, a line under it. */
export function Cifra({ etiqueta, valor, nota, tono }: { etiqueta: string; valor: string; nota?: string; tono?: 'positivo' | 'negativo' }) {
  return (
    <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <p className="text-[13px] font-semibold text-slate-500">{etiqueta}</p>
      <p className={cn('mt-1 break-words text-xl font-extrabold tabular-nums tracking-tight sm:text-2xl', tono === 'negativo' ? 'text-rose-700' : tono === 'positivo' ? 'text-emerald-700' : 'text-slate-900')}>{valor}</p>
      {nota && <p className="mt-0.5 text-xs text-slate-500">{nota}</p>}
    </div>
  );
}
