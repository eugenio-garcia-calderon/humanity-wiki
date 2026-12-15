import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { ExternalLink } from 'lucide-react';
import { cn } from '../../utils/cn';
import { fmt } from '../../data/redIntercambio';

// The few pieces every tab of the Red de Intercambio uses. The only <button> of the app lives here.
// Palette: olive (lime-900/950) for the network, amber for the oil-gold of the point, stone for paper.

export function Accion({ tono = 'principal', className, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { tono?: 'principal' | 'suave' | 'texto' | 'peligro' }) {
  return (
    <button type="button" {...p} className={cn(
      'inline-flex items-center justify-center gap-1.5 rounded-full text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-700',
      tono === 'principal' && 'bg-lime-900 px-4 py-2 text-lime-50 hover:bg-lime-950',
      tono === 'suave' && 'border border-stone-300 bg-white px-4 py-2 text-stone-800 hover:bg-stone-50',
      tono === 'texto' && 'px-1 py-1 text-lime-900 underline decoration-lime-900/30 underline-offset-4 hover:decoration-lime-900',
      tono === 'peligro' && 'px-2 py-1 text-red-800 hover:bg-red-50',
      className)} />
  );
}

/** A quantity of points: the number in tabular figures and the word. */
export function Puntos({ n, className, grande }: { n: number; className?: string; grande?: boolean }) {
  return (
    <span className={cn('whitespace-nowrap tabular-nums', className)}>
      <span className={cn('font-bold', grande && 'text-3xl tracking-tight')}>{fmt(n, n % 1 ? 2 : 0)}</span>{' '}
      <span className="text-[0.85em] font-medium opacity-75">{Math.abs(n) === 1 ? 'punto' : 'puntos'}</span>
    </span>
  );
}

export function Campo({ etiqueta, ayuda, children }: { etiqueta: string; ayuda?: ReactNode; children: ReactNode }) {
  return (
    <label className="block text-sm">
      <span className="mb-1 block font-semibold text-stone-800">{etiqueta}</span>
      {children}
      {ayuda && <span className="mt-1 block text-xs text-stone-500">{ayuda}</span>}
    </label>
  );
}
export const claseEntrada = 'w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 focus:border-lime-800 focus:outline-none focus:ring-2 focus:ring-lime-800/20';

/** A link to a page of luzhumanidad.com, absolute so it also works from humanity.wiki. */
export function EnlaceLuz({ ruta, children, className }: { ruta: string; children: ReactNode; className?: string }) {
  return (
    <a href={`https://luzhumanidad.com${ruta}`} target="_blank" rel="noreferrer" className={cn('inline-flex items-center gap-1 font-semibold text-lime-900 underline decoration-lime-900/30 underline-offset-2 hover:decoration-lime-900', className)}>
      {children}<ExternalLink aria-hidden className="h-3 w-3" />
    </a>
  );
}

/** A message under an action: green when it worked, red when it did not. */
export function Aviso({ texto, bien }: { texto: string | null; bien?: boolean }) {
  if (!texto) return null;
  return <p role="status" className={cn('mt-2 text-sm', bien ? 'text-lime-800' : 'text-red-800')}>{texto}</p>;
}

export function Seccion({ titulo, entradilla, children }: { titulo: string; entradilla?: ReactNode; children: ReactNode }) {
  return (
    <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <h2 className="text-2xl font-bold tracking-tight text-stone-900 sm:text-3xl">{titulo}</h2>
      {entradilla && <div className="mt-2 max-w-[68ch] text-[15px] leading-relaxed text-stone-600">{entradilla}</div>}
      <div className="mt-6">{children}</div>
    </section>
  );
}
