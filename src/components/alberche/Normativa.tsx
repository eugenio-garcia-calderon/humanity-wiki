// «Normativa subrayada»: every regulation that bears on the estate as a picture of the official text with
// the important lines in yellow, grouped by document, plus a viewer to read one large. Data: normativa.ts.
import { useEffect } from 'react';
import { Download, ExternalLink, Highlighter, X } from 'lucide-react';
import { DOCUMENTOS_NORMA, NNSS_PDF, NNSS_PDF_1, NORMAS, etiquetaCorta, norma } from './normativa';
import { NOTION_RAIZ } from './documentos';
import { cn } from '../../utils/cn';

export const TONO: Record<string, { borde: string; fondo: string; texto: string; punto: string }> = {
  violet: { borde: 'border-violet-200', fondo: 'bg-violet-50', texto: 'text-violet-900', punto: 'bg-violet-500' },
  emerald: { borde: 'border-emerald-200', fondo: 'bg-emerald-50', texto: 'text-emerald-900', punto: 'bg-emerald-500' },
  sky: { borde: 'border-sky-200', fondo: 'bg-sky-50', texto: 'text-sky-900', punto: 'bg-sky-500' },
  green: { borde: 'border-green-200', fondo: 'bg-green-50', texto: 'text-green-900', punto: 'bg-green-600' },
  red: { borde: 'border-rose-200', fondo: 'bg-rose-50', texto: 'text-rose-900', punto: 'bg-rose-500' },
  cyan: { borde: 'border-cyan-200', fondo: 'bg-cyan-50', texto: 'text-cyan-900', punto: 'bg-cyan-500' },
  amber: { borde: 'border-amber-200', fondo: 'bg-amber-50', texto: 'text-amber-900', punto: 'bg-amber-500' },
};

/** A small chip that opens one underlined regulation. */
export function ChipNorma({ id, onVer }: { id: string; onVer: (id: string) => void }) {
  const n = norma(id);
  if (!n) return null;
  return (
    <button type="button" onClick={() => onVer(id)}
      className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-yellow-300 bg-yellow-100 px-2 py-0.5 text-[11px] font-bold text-yellow-900 hover:bg-yellow-200">
      <Highlighter className="h-3 w-3" />{etiquetaCorta(n)}
    </button>
  );
}

export function VisorNorma({ id, onCerrar }: { id: string | null; onCerrar: () => void }) {
  const n = id ? norma(id) : null;
  useEffect(() => {
    if (!n) return;
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onCerrar(); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [n, onCerrar]);
  if (!n) return null;
  return (
    <div className="fixed inset-0 z-[3000] flex items-start justify-center overflow-y-auto bg-slate-950/80 p-3 sm:p-8" onClick={onCerrar} role="dialog" aria-modal="true" aria-label={`${n.documento}, ${n.ref}`}>
      <div className="w-full max-w-4xl rounded-2xl bg-white shadow-2xl" onClick={e => e.stopPropagation()}>
        <div className="flex items-start gap-3 border-b border-slate-200 p-4">
          <div className="min-w-0 flex-1">
            <div className="text-[11px] font-black uppercase tracking-wider text-slate-500">{n.documento}</div>
            <h3 className="text-lg font-black text-slate-900">{n.ref}</h3>
            <p className="mt-1 text-sm leading-relaxed text-slate-700">{n.significa}</p>
          </div>
          <button type="button" onClick={onCerrar} aria-label="Cerrar" className="rounded-full p-1.5 text-slate-500 hover:bg-slate-100"><X className="h-5 w-5" /></button>
        </div>
        <div className="bg-slate-100 p-2 sm:p-4">
          <img src={n.imagen} alt={`${n.documento}, ${n.ref}, con las líneas importantes subrayadas`} className="mx-auto w-full max-w-3xl rounded-lg border border-slate-300 bg-white shadow" />
        </div>
        <div className="flex flex-wrap items-center gap-2 p-4 text-xs text-slate-500">
          <span>{n.autor === 'arquitectos' ? 'Subrayado por los arquitectos del equipo.' : 'Captura del texto oficial con el subrayado del equipo.'}</span>
          <a href={n.enlace} target="_blank" rel="noopener noreferrer" className="ml-auto inline-flex items-center gap-1 rounded-full bg-slate-900 px-3 py-1.5 font-bold text-white hover:bg-slate-700">
            Ver el texto oficial <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </div>
    </div>
  );
}

export default function Normativa({ onVer }: { onVer: (id: string) => void }) {
  return (
    <div className="space-y-6">
      <section className="flex flex-wrap items-center gap-3 rounded-2xl border border-yellow-200 bg-gradient-to-br from-yellow-50 to-white p-4 sm:p-5">
        <Highlighter className="h-8 w-8 shrink-0 text-yellow-500" />
        <div className="min-w-0 flex-1">
          <h2 className="text-base font-black text-slate-900">{NORMAS.length} fragmentos de {DOCUMENTOS_NORMA.length} normas, subrayados</h2>
          <p className="text-sm text-slate-600">Cada captura es el texto oficial con lo que afecta a la finca en amarillo. Pincha para verla grande y abrir la fuente.</p>
        </div>
        <a href={NNSS_PDF} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-full bg-violet-600 px-3 py-2 text-xs font-bold text-white hover:bg-violet-700">
          <Download className="h-3.5 w-3.5" /> Normas 1997 · cap. 7 a 10 (PDF)
        </a>
        <a href={NNSS_PDF_1} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-full bg-violet-600 px-3 py-2 text-xs font-bold text-white hover:bg-violet-700">
          <Download className="h-3.5 w-3.5" /> Normas 1997 · cap. 1 a 6 (PDF)
        </a>
        <a href={NOTION_RAIZ} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50">
          Carpeta legal en Notion <ExternalLink className="h-3 w-3" />
        </a>
      </section>

      {DOCUMENTOS_NORMA.map(d => {
        const t = TONO[d.color];
        const lista = NORMAS.filter(n => n.doc === d.id);
        return (
          <section key={d.id}>
            <div className="mb-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span className={cn('h-2.5 w-2.5 rounded-full', t.punto)} />
              <h3 className={cn('text-sm font-black', t.texto)}>{d.nombre}</h3>
              <span className="text-xs text-slate-500">{d.quien}</span>
              <a href={d.enlace} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 hover:text-slate-900">Fuente <ExternalLink className="h-3 w-3" /></a>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {lista.map(n => (
                <button key={n.id} type="button" onClick={() => onVer(n.id)}
                  className={cn('group flex flex-col overflow-hidden rounded-2xl border bg-white text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md', t.borde)}>
                  <div className="relative h-44 overflow-hidden border-b border-slate-200 bg-slate-100">
                    <img src={n.imagen} alt="" loading="lazy" style={{ objectPosition: `50% ${n.foco ?? 0}%` }} className="h-full w-full object-cover transition group-hover:scale-[1.02]" />
                    {n.autor === 'arquitectos' && <span className="absolute left-2 top-2 rounded-full bg-slate-900/85 px-2 py-0.5 text-[10px] font-black uppercase tracking-wide text-white">Subrayado por los arquitectos</span>}
                  </div>
                  <div className={cn('flex-1 p-3', t.fondo)}>
                    <div className={cn('text-xs font-black', t.texto)}>{n.ref}</div>
                    <p className="mt-1 line-clamp-4 text-[13px] leading-snug text-slate-700">{n.significa}</p>
                  </div>
                </button>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
