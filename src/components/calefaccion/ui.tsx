import { useEffect, useRef, useState, type ReactNode } from 'react';
import { cn } from '../../utils/cn';
import { fmt } from './modelo';

// Small pieces shared by every tab of the renewable-heating page (CalefaccionRenovable.tsx).

/** A number that slides to its new value instead of jumping: every result on the page moves when a
 *  slider moves, so the eye follows what changed. */
export function useAnimado(valor: number, ms = 550) {
  const [v, setV] = useState(valor);
  const desde = useRef(valor);
  const actual = useRef(valor);
  useEffect(() => {
    desde.current = actual.current;
    const t0 = performance.now();
    let id = 0;
    const paso = (t: number) => {
      const x = Math.min(1, (t - t0) / ms);
      const e = 1 - Math.pow(1 - x, 3);
      const n = desde.current + (valor - desde.current) * e;
      actual.current = n; setV(n);
      if (x < 1) id = requestAnimationFrame(paso);
    };
    id = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(id);
  }, [valor, ms]);
  return v;
}

export function Cifra({ valor, d = 0, sufijo = '', className }: { valor: number; d?: number; sufijo?: string; className?: string }) {
  const v = useAnimado(Number.isFinite(valor) ? valor : 0);
  return <span className={cn('tabular-nums', className)}>{fmt(v, d)}{sufijo}</span>;
}

export function Tarjeta({ titulo, icono, children, className, accion }: { titulo?: ReactNode; icono?: ReactNode; children: ReactNode; className?: string; accion?: ReactNode }) {
  return (
    <section className={cn('rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5', className)}>
      {(titulo || accion) && (
        <div className="mb-3 flex items-center gap-2">
          {icono && <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-slate-100 text-slate-700">{icono}</span>}
          <h3 className="min-w-0 flex-1 text-base font-black tracking-tight text-slate-900">{titulo}</h3>
          {accion}
        </div>
      )}
      {children}
    </section>
  );
}

/** A big figure with its label: the results row of each tab. */
export function Indicador({ etiqueta, valor, d = 0, unidad, nota, tono = 'slate', className }: {
  etiqueta: string; valor: number; d?: number; unidad?: string; nota?: ReactNode; className?: string;
  tono?: 'slate' | 'amber' | 'orange' | 'emerald' | 'sky' | 'rose' | 'violet';
}) {
  const tonos: Record<string, string> = {
    slate: 'from-slate-50 to-white text-slate-900', amber: 'from-amber-50 to-white text-amber-700',
    orange: 'from-orange-50 to-white text-orange-700', emerald: 'from-emerald-50 to-white text-emerald-700',
    sky: 'from-sky-50 to-white text-sky-700', rose: 'from-rose-50 to-white text-rose-700', violet: 'from-violet-50 to-white text-violet-700',
  };
  return (
    <div className={cn('rounded-2xl border border-slate-200 bg-gradient-to-br p-3', tonos[tono], className)}>
      <div className="text-[11px] font-bold uppercase tracking-wide text-slate-500">{etiqueta}</div>
      <div className="mt-0.5 text-2xl font-black leading-tight"><Cifra valor={valor} d={d} />{unidad && <span className="ml-1 text-sm font-bold text-slate-500">{unidad}</span>}</div>
      {nota && <div className="mt-0.5 text-xs text-slate-500">{nota}</div>}
    </div>
  );
}

/** A number field that only reports finite values, with its unit. */
export function Numero({ valor, onChange, min, max, paso = 1, unidad, className, etiqueta }: {
  valor: number; onChange: (v: number) => void; min?: number; max?: number; paso?: number; unidad?: string; className?: string; etiqueta?: string;
}) {
  const [texto, setTexto] = useState(String(valor));
  useEffect(() => { if (Number(texto.replace(',', '.')) !== valor) setTexto(String(valor).replace('.', ',')); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [valor]);
  return (
    <label className={cn('inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 focus-within:border-emerald-500', className)}>
      {etiqueta && <span className="sr-only">{etiqueta}</span>}
      <input inputMode="decimal" value={texto} aria-label={etiqueta}
        onChange={e => {
          setTexto(e.target.value);
          const n = Number(e.target.value.replace(/\./g, '').replace(',', '.'));
          if (e.target.value.trim() !== '' && Number.isFinite(n)) onChange(Math.min(max ?? Infinity, Math.max(min ?? -Infinity, n)));
        }}
        onBlur={() => setTexto(String(valor).replace('.', ','))}
        step={paso}
        className="w-full min-w-0 bg-transparent text-right font-mono text-sm tabular-nums text-slate-900 outline-none" />
      {unidad && <span className="shrink-0 text-xs text-slate-500">{unidad}</span>}
    </label>
  );
}

/** A two-or-more-way switch drawn as pills. */
export function Selector<T extends string>({ opciones, valor, onChange, className, tamano = 'md' }: {
  opciones: { id: T; nombre: ReactNode }[]; valor: T; onChange: (v: T) => void; className?: string; tamano?: 'sm' | 'md';
}) {
  return (
    <div role="radiogroup" className={cn('inline-flex flex-wrap gap-1 rounded-2xl bg-slate-100 p-1', className)}>
      {opciones.map(o => (
        <button key={o.id} type="button" role="radio" aria-checked={valor === o.id} onClick={() => onChange(o.id)}
          className={cn('inline-flex items-center gap-1.5 rounded-xl font-bold transition-all',
            tamano === 'sm' ? 'px-2.5 py-1 text-xs' : 'px-3 py-1.5 text-sm',
            valor === o.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800')}>
          {o.nombre}
        </button>
      ))}
    </div>
  );
}

export function Interruptor({ activo, onChange, etiqueta }: { activo: boolean; onChange: (v: boolean) => void; etiqueta: string }) {
  return (
    <button type="button" role="switch" aria-checked={activo} aria-label={etiqueta} onClick={() => onChange(!activo)}
      className={cn('relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors', activo ? 'bg-emerald-500' : 'bg-slate-300')}>
      <span className={cn('inline-block h-5 w-5 rounded-full bg-white shadow transition-transform', activo ? 'translate-x-5' : 'translate-x-0.5')} />
    </button>
  );
}

/** A horizontal bar that grows to its share. */
export function Barra({ fraccion, className, children }: { fraccion: number; className?: string; children?: ReactNode }) {
  return (
    <div className="relative h-3 overflow-hidden rounded-full bg-slate-100">
      <div className={cn('h-full rounded-full transition-[width] duration-700 ease-out', className)} style={{ width: `${Math.max(0, Math.min(1, fraccion)) * 100}%` }} />
      {children}
    </div>
  );
}

export function Aviso({ tono = 'amber', children, icono }: { tono?: 'amber' | 'rose' | 'emerald' | 'sky'; children: ReactNode; icono?: ReactNode }) {
  const t = { amber: 'border-amber-200 bg-amber-50 text-amber-900', rose: 'border-rose-200 bg-rose-50 text-rose-900', emerald: 'border-emerald-200 bg-emerald-50 text-emerald-900', sky: 'border-sky-200 bg-sky-50 text-sky-900' }[tono];
  return <div className={cn('flex gap-2 rounded-2xl border px-3 py-2 text-sm leading-snug', t)}>{icono && <span className="mt-0.5 shrink-0">{icono}</span>}<div className="min-w-0">{children}</div></div>;
}
