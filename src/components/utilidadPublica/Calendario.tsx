// The calendar: every mission by date, week by week, with today marked and the late ones in red.
import { cn } from '../../utils/cn';
import { type Tarea, HOY, fechaCorta } from './api';
import { FASES } from './juego';

const HITOS: Record<string, string> = {
  '2027-01-26': 'Junta Directiva',
  '2027-01-27': 'Sale la convocatoria',
  '2027-02-11': 'Asamblea General',
  '2027-02-26': 'Entrega en el Ministerio',
};

function lunesDe(f: string): string {
  const [a, m, d] = f.split('-').map(Number);
  const x = new Date(Date.UTC(a, m - 1, d));
  x.setUTCDate(x.getUTCDate() - ((x.getUTCDay() + 6) % 7));
  return x.toISOString().slice(0, 10);
}

export function Calendario({ tareas, onMarcar }: { tareas: Tarea[]; onMarcar: (t: Tarea, hecho: boolean) => void }) {
  const hoy = HOY();
  const conFecha = tareas.filter(t => t.fecha).sort((a, b) => (a.fecha! < b.fecha! ? -1 : a.fecha! > b.fecha! ? 1 : a.fase - b.fase));
  const semanas = new Map<string, Tarea[]>();
  for (const t of conFecha) {
    const s = lunesDe(t.fecha!);
    semanas.set(s, [...(semanas.get(s) || []), t]);
  }
  const semanaHoy = lunesDe(hoy);
  const sinFecha = tareas.filter(t => !t.fecha && !t.hecho);

  return (
    <section>
      <p className="text-[11px] font-black uppercase tracking-widest text-sky-700">El calendario</p>
      <h2 className="text-2xl font-black text-slate-900">📅 De hoy a la entrega</h2>
      <p className="mt-1 text-sm text-slate-600">Objetivo: presentar antes del <b>26 de febrero de 2027</b>, con la Asamblea el <b>11 de febrero</b>. Toca el cuadradito para marcar una misión.</p>

      <ol className="mt-4 space-y-3 border-l-4 border-sky-100 pl-4">
        {[...semanas.entries()].map(([lunes, lista]) => {
          const pasada = lunes < semanaHoy;
          const esta = lunes === semanaHoy;
          return (
            <li key={lunes} className="relative">
              <span className={cn('absolute -left-[26px] top-1 h-4 w-4 rounded-full border-4 border-white', esta ? 'bg-fuchsia-500' : pasada ? 'bg-slate-300' : 'bg-sky-400')} />
              <p className={cn('text-xs font-black uppercase tracking-widest', esta ? 'text-fuchsia-700' : 'text-slate-500')}>
                Semana del {fechaCorta(lunes)}{esta && ' · ESTA SEMANA'}
              </p>
              <ul className="mt-1 space-y-1">
                {lista.map(t => {
                  const tarde = !t.hecho && t.fecha! < hoy;
                  const hito = HITOS[t.fecha!];
                  return (
                    <li key={t.id} className={cn('flex items-center gap-2 rounded-xl px-2 py-1.5 text-sm',
                      t.hecho ? 'bg-emerald-50 text-slate-400' : tarde ? 'bg-red-50 text-red-800' : 'bg-white text-slate-800')}>
                      <input type="checkbox" checked={t.hecho} onChange={() => onMarcar(t, !t.hecho)} className="h-4 w-4 shrink-0 accent-emerald-600" aria-label={t.titulo} />
                      <span className="w-14 shrink-0 text-xs font-bold text-slate-500">{fechaCorta(t.fecha)}</span>
                      <span className="shrink-0" title={FASES[t.fase - 1].nombre}>{FASES[t.fase - 1].emoji}</span>
                      <span className={cn('min-w-0 flex-1', t.hecho && 'line-through')}>{t.titulo}</span>
                      {hito && <span className="hidden shrink-0 rounded-full bg-fuchsia-100 px-2 py-0.5 text-[10px] font-black uppercase text-fuchsia-700 sm:inline">{hito}</span>}
                      {t.responsable && <span className="hidden shrink-0 text-xs text-slate-500 md:inline">{t.responsable}</span>}
                    </li>
                  );
                })}
              </ul>
            </li>
          );
        })}
      </ol>
      {!!sinFecha.length && (
        <div className="mt-4 rounded-2xl bg-slate-50 p-3 text-sm">
          <p className="font-bold text-slate-700">Sin fecha todavía</p>
          <ul className="mt-1 list-disc pl-5 text-slate-600">{sinFecha.map(t => <li key={t.id}>{t.titulo}</li>)}</ul>
        </div>
      )}
    </section>
  );
}
