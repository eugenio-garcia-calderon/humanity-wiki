import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink } from 'lucide-react';
import { cn } from '../../utils/cn';
import { Aviso, Titulo, useAccion } from './piezas';
import { llamar, type Estado } from './api';
import { FASES, PASOS } from '../../utils/contabilidad/pasos';
import { corta } from '../../utils/contabilidad/fechas';

export default function Pasos({ estado, recargar }: { estado: Estado; recargar: () => Promise<void> }) {
  const { error, hacer } = useAccion(), [notas, setNotas] = useState<Record<string, string>>({}), hecho = (id: string) => estado.pasos.find(p => p.id === id);
  const n = PASOS.filter(p => hecho(p.id)?.hecho_at).length;
  return (
    <div className="max-w-3xl">
      <Titulo detalle="Lo que falta para presentar los impuestos nosotros y dejar la cuota mensual de la asesoría, en orden.">Pasos pendientes</Titulo>
      <div className="mb-6"><div className="h-2 rounded-full bg-slate-200"><div className="h-full rounded-full bg-emerald-600 transition-all" style={{ width: `${(n / PASOS.length) * 100}%` }} /></div><p className="mt-1.5 text-sm text-slate-600">{n} de {PASOS.length} hechos</p></div>
      {error && <Aviso tono="rojo" className="mb-4">{error}</Aviso>}
      {([1, 2, 3, 4] as const).map(f => (
        <section key={f} className="mb-8"><h2 className="mb-3 text-base font-bold text-slate-900">{FASES[f].titulo} <span className="font-normal text-slate-500">· {FASES[f].cuando}</span></h2>
          <ul className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white">{PASOS.filter(p => p.fase === f).map(p => { const h = hecho(p.id); return (
            <li key={p.id} className="flex gap-3 p-4"><input type="checkbox" aria-label={p.titulo} className="mt-0.5 h-5 w-5 shrink-0 accent-emerald-700" checked={!!h?.hecho_at} onChange={e => { const v = e.target.checked; void hacer(p.id, async () => { await llamar(`/pasos/${p.id}`, 'PUT', { hecho: v }); await recargar(); }); }} />
              <div className="min-w-0 flex-1"><p className={cn('font-semibold', h?.hecho_at ? 'text-slate-400 line-through' : 'text-slate-900')}>{p.titulo}</p>{!h?.hecho_at && <p className="mt-1 text-sm leading-relaxed text-slate-600">{p.texto}</p>}
                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs"><span className="text-slate-500">{h?.hecho_at ? `Hecho el ${corta(h.hecho_at)}` : p.quien}</span>{!h?.hecho_at && p.ir && <Link to={`/contabilidad/${p.ir}`} className="font-semibold text-emerald-800 hover:underline">Hacerlo ahora</Link>}{!h?.hecho_at && p.enlace && <a href={p.enlace.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold text-emerald-800 hover:underline">{p.enlace.texto} <ExternalLink className="h-3 w-3" /></a>}</div>
                <input value={notas[p.id] ?? h?.nota ?? ''} onChange={e => setNotas({ ...notas, [p.id]: e.target.value })} onBlur={() => { const v = notas[p.id]; if (v !== undefined && v !== (h?.nota || '')) void hacer(p.id, async () => { await llamar(`/pasos/${p.id}`, 'PUT', { nota: v }); await recargar(); }); }} aria-label={`Nota de ${p.titulo}`} placeholder="Añadir una nota" className="mt-2 w-full border-0 border-b border-transparent bg-transparent px-0 py-1 text-sm text-slate-700 placeholder:text-slate-400 hover:border-slate-200 focus:border-emerald-600 focus:outline-none" /></div></li>); })}</ul></section>))}
    </div>
  );
}
