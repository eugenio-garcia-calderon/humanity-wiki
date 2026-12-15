import { useId, useState, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Car, ChevronDown, Egg, ExternalLink, Home, Landmark, Layers, Leaf, PanelsTopLeft, Trees, Wheat, Zap } from 'lucide-react';
import { cn } from '../../utils/cn';
import { fmt, type Activo, type IdMedida } from '../../data/redIntercambio';

// The pieces every block of the Red de Intercambio uses. The only <button> of the app lives here.
// Look (Eugenio, 2026-12-15: «muy a lo Revolut, con ese estilo de neobanco fintech»): a cool light-grey page, white
// cards with generous radius, black pill buttons, big tabular numbers, one colour per kind of production.

export function Accion({ tono = 'principal', className, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { tono?: 'principal' | 'suave' | 'texto' | 'claro' }) {
  return (
    <button type="button" {...p} className={cn(
      'inline-flex items-center justify-center gap-1.5 rounded-full text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600',
      tono === 'principal' && 'bg-slate-950 px-4 py-2.5 text-white hover:bg-slate-800',
      tono === 'suave' && 'bg-slate-100 px-4 py-2.5 text-slate-900 hover:bg-slate-200',
      tono === 'claro' && 'bg-white px-4 py-2.5 text-slate-950 hover:bg-slate-100',
      tono === 'texto' && 'px-1 py-1 text-indigo-700 hover:text-indigo-900',
      className)} />
  );
}

/** One colour and icon per kind of production, used everywhere the same thing appears. */
export const ACTIVO_ESTILO: Record<Activo, { Icono: typeof Zap; fondo: string; texto: string }> = {
  energia: { Icono: Zap, fondo: 'bg-amber-100', texto: 'text-amber-700' },
  alimento: { Icono: Wheat, fondo: 'bg-lime-100', texto: 'text-lime-800' },
  vivienda: { Icono: Home, fondo: 'bg-rose-100', texto: 'text-rose-700' },
  transporte: { Icono: Car, fondo: 'bg-sky-100', texto: 'text-sky-700' },
  banca: { Icono: Landmark, fondo: 'bg-emerald-100', texto: 'text-emerald-700' },
};
export const MEDIDA_ESTILO: Record<IdMedida, { Icono: typeof Zap; activo: Activo }> = {
  kwh: { Icono: Zap, activo: 'energia' },
  aove: { Icono: Leaf, activo: 'alimento' },
  huevos: { Icono: Egg, activo: 'alimento' },
  bellota: { Icono: Trees, activo: 'alimento' },
  noche: { Icono: Home, activo: 'vivienda' },
  km: { Icono: Car, activo: 'transporte' },
  madera: { Icono: Layers, activo: 'vivienda' },
  cristal: { Icono: PanelsTopLeft, activo: 'vivienda' },
};

/** A round coloured badge with the icon of a kind of production. */
export function Insignia({ activo, Icono, grande }: { activo: Activo; Icono?: typeof Zap; grande?: boolean }) {
  const e = ACTIVO_ESTILO[activo]; const I = Icono ?? e.Icono;
  return <span aria-hidden className={cn('grid shrink-0 place-items-center rounded-full', e.fondo, e.texto, grande ? 'h-12 w-12' : 'h-10 w-10')}><I className={grande ? 'h-6 w-6' : 'h-5 w-5'} /></span>;
}

export const euros = (n: number, dec = 0) => `${fmt(n, dec)} €`;
/** Points as a price: at most one decimal, none when whole («2 puntos», «10,8 puntos»). */
export const fmtPuntos = (n: number) => { const r = Math.round(n * 10) / 10; return fmt(r, r % 1 ? 1 : 0); };
export const puntos = (n: number) => `${fmtPuntos(n)} ${Math.round(n * 10) / 10 === 1 ? 'punto' : 'puntos'}`;

export function Campo({ etiqueta, ayuda, children }: { etiqueta: string; ayuda?: ReactNode; children: ReactNode }) {
  return (
    <label className="block text-sm">
      <span className="mb-1 block font-medium text-slate-700">{etiqueta}</span>
      {children}
      {ayuda && <span className="mt-1 block text-xs text-slate-500">{ayuda}</span>}
    </label>
  );
}
export const claseEntrada = 'w-full rounded-xl border-0 bg-slate-100 px-3 py-2.5 text-sm text-slate-950 ring-1 ring-inset ring-transparent focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-600';

/** A link to a page of luzhumanidad.com, absolute so it also works from humanity.wiki. */
export function EnlaceLuz({ ruta, children, className }: { ruta: string; children: ReactNode; className?: string }) {
  return (
    <a href={`https://luzhumanidad.com${ruta}`} target="_blank" rel="noreferrer" className={cn('inline-flex items-center gap-0.5 font-medium text-indigo-700 hover:underline', className)}>
      {children}<ExternalLink aria-hidden className="h-3 w-3" />
    </a>
  );
}

/** A message under an action: green when it worked, red when it did not. */
export function Aviso({ texto, bien }: { texto: string | null; bien?: boolean }) {
  if (!texto) return null;
  return <p role="status" className={cn('mt-2 text-sm', bien ? 'text-emerald-700' : 'text-rose-700')}>{texto}</p>;
}

/** A white card with a heading; its body opens and closes. */
export function Desplegable({ titulo, resumen, Icono, abierto: inicial = false, children, id }: {
  titulo: string; resumen?: ReactNode; Icono?: typeof Zap; abierto?: boolean; children: ReactNode; id?: string;
}) {
  const [abierto, setAbierto] = useState(inicial);
  const cuerpo = useId();
  return (
    <section id={id} className="scroll-mt-20 rounded-3xl bg-white">
      <Accion tono="texto" aria-expanded={abierto} aria-controls={cuerpo} onClick={() => setAbierto(!abierto)}
        className="flex w-full items-center justify-start gap-3 rounded-3xl px-5 py-4 text-left text-slate-950 hover:text-slate-950 sm:px-6">
        {Icono && <span aria-hidden className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-slate-100 text-slate-700"><Icono className="h-5 w-5" /></span>}
        <span className="min-w-0 flex-1">
          <span className="block text-base font-semibold">{titulo}</span>
          {resumen && <span className="mt-0.5 block text-sm font-normal text-slate-500">{resumen}</span>}
        </span>
        <ChevronDown aria-hidden className={cn('h-5 w-5 shrink-0 text-slate-400 transition-transform', abierto && 'rotate-180')} />
      </Accion>
      {abierto && <div id={cuerpo} className="border-t border-slate-100 px-5 pb-6 pt-5 sm:px-6">{children}</div>}
    </section>
  );
}

/** A section heading on the page itself (no card). */
export function Titulo({ children, accion }: { children: ReactNode; accion?: ReactNode }) {
  return (
    <div className="mb-3 mt-10 flex items-end justify-between gap-3 px-1">
      <h2 className="text-xl font-bold tracking-tight text-slate-950 sm:text-2xl">{children}</h2>
      {accion}
    </div>
  );
}
