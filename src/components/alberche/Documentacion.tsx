// The checklist of documents, as coloured cards. Each card says what the public sources already answer (with
// the underlined regulations), what is still to be asked for and to whom, and walks through its phases:
// lo público → pedido → recibido → resuelto. Documents the team adds go at the end.
import { useState } from 'react';
import { Check, ExternalLink, Inbox, Plus, Send, Sparkles, Trash2 } from 'lucide-react';
import { PARCELAS } from './datos';
import { DOCUMENTOS, ESTADOS, GRUPOS, NOTION_RAIZ, fases, type DocCatalogo, type EstadoDoc } from './documentos';
import { nuevoId, type EstadoDocumento, type Notas } from './notas';
import { EstadoChip } from './Ficha';
import { ChipNorma } from './Normativa';
import { cn } from '../../utils/cn';

const nombreParcela = (ref: string) => {
  const p = PARCELAS.find(x => x.ref === ref);
  return p ? `${p.poligono}-${p.parcela}` : ref;
};

export const COLOR_GRUPO: Record<string, { banda: string; borde: string; texto: string; suave: string }> = {
  sky: { banda: 'bg-sky-500', borde: 'border-sky-200', texto: 'text-sky-800', suave: 'bg-sky-50' },
  violet: { banda: 'bg-violet-500', borde: 'border-violet-200', texto: 'text-violet-800', suave: 'bg-violet-50' },
  emerald: { banda: 'bg-emerald-500', borde: 'border-emerald-200', texto: 'text-emerald-800', suave: 'bg-emerald-50' },
  cyan: { banda: 'bg-cyan-500', borde: 'border-cyan-200', texto: 'text-cyan-800', suave: 'bg-cyan-50' },
  amber: { banda: 'bg-amber-500', borde: 'border-amber-200', texto: 'text-amber-800', suave: 'bg-amber-50' },
};
export const colorDe = (g: string) => COLOR_GRUPO[GRUPOS.find(x => x.id === g)?.color || 'sky'];

type Filtro = 'todos' | 'pedir' | 'resueltos';
const hecho = (e: EstadoDoc) => e === 'revisado' || e === 'no_aplica';

export default function Documentacion({ notas, editando, cambiar, onVerNorma }: {
  notas: Notas; editando: boolean; cambiar: (f: (n: Notas) => Notas) => void; onVerNorma: (id: string) => void;
}) {
  const [filtro, setFiltro] = useState<Filtro>('todos');
  const estadoDe = (id: string): EstadoDoc => notas.documentos[id]?.estado || 'pendiente';
  const ponerDoc = (id: string, c: Partial<EstadoDocumento>) =>
    cambiar(n => ({ ...n, documentos: { ...n.documentos, [id]: { ...n.documentos[id], ...c } } }));
  const visibles = DOCUMENTOS.filter(d => filtro === 'todos' || (filtro === 'resueltos' ? hecho(estadoDe(d.id)) : !hecho(estadoDe(d.id))));
  const nResueltos = DOCUMENTOS.filter(d => hecho(estadoDe(d.id))).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-white p-3 sm:p-4">
        <div className="mr-auto">
          <div className="text-sm font-black text-slate-900">{DOCUMENTOS.length} documentos · {nResueltos} resueltos</div>
          <div className="text-xs text-slate-500">En verde, lo que ya sabemos por fuentes públicas; en ámbar, lo que hay que pedir y a quién.</div>
        </div>
        <div className="flex gap-1 rounded-full bg-slate-100 p-1">
          {([['todos', 'Todos'], ['pedir', 'Por resolver'], ['resueltos', 'Resueltos']] as [Filtro, string][]).map(([f, t]) => (
            <button key={f} type="button" onClick={() => setFiltro(f)}
              className={cn('rounded-full px-3 py-1 text-xs font-bold', filtro === f ? 'bg-white text-slate-900 shadow' : 'text-slate-600 hover:text-slate-900')}>{t}</button>
          ))}
        </div>
        <a href={NOTION_RAIZ} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-full bg-slate-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-slate-700">
          Notion <ExternalLink className="h-3 w-3" />
        </a>
      </div>

      {GRUPOS.map(g => {
        const docs = visibles.filter(d => d.grupo === g.id);
        if (!docs.length) return null;
        const c = COLOR_GRUPO[g.color];
        return (
          <section key={g.id}>
            <h3 className={cn('mb-2 flex items-center gap-2 text-xs font-black uppercase tracking-wider', c.texto)}>
              <span className={cn('h-2.5 w-2.5 rounded-full', c.banda)} />{g.id}
            </h3>
            <div className="grid gap-3 lg:grid-cols-2">
              {docs.map(d => <Tarjeta key={d.id} d={d} e={notas.documentos[d.id]} editando={editando} ponerDoc={ponerDoc} onVerNorma={onVerNorma} />)}
            </div>
          </section>
        );
      })}

      <section>
        <h3 className="mb-2 text-xs font-black uppercase tracking-wider text-slate-500">Añadidos por el equipo</h3>
        {notas.extra.length === 0 && !editando && <p className="text-sm text-slate-400">Ninguno todavía.</p>}
        <div className="grid gap-3 lg:grid-cols-2">
          {notas.extra.map(x => (
            <article key={x.id} className="rounded-2xl border border-slate-200 bg-white p-4">
              {editando ? (
                <div className="grid gap-2 sm:grid-cols-2">
                  <input value={x.titulo} onChange={ev => cambiarExtra(cambiar, x.id, { titulo: ev.target.value })} placeholder="Documento"
                    className="rounded-lg border border-slate-300 px-2 py-1.5 text-sm font-bold sm:col-span-2" />
                  <input value={x.quien} onChange={ev => cambiarExtra(cambiar, x.id, { quien: ev.target.value })} placeholder="A quién se pide"
                    className="rounded-lg border border-slate-300 px-2 py-1.5 text-sm" />
                  <SelectorEstado valor={x.estado} onCambio={v => cambiarExtra(cambiar, x.id, { estado: v })} />
                  <input value={x.enlace} onChange={ev => cambiarExtra(cambiar, x.id, { enlace: ev.target.value })} placeholder="Enlace"
                    className="rounded-lg border border-slate-300 px-2 py-1.5 text-sm" />
                  <div className="flex gap-2">
                    <input value={x.nota} onChange={ev => cambiarExtra(cambiar, x.id, { nota: ev.target.value })} placeholder="Nota"
                      className="min-w-0 flex-1 rounded-lg border border-slate-300 px-2 py-1.5 text-sm" />
                    <button type="button" aria-label="Quitar este documento" onClick={() => cambiar(n => ({ ...n, extra: n.extra.filter(y => y.id !== x.id) }))}
                      className="rounded-lg border border-slate-300 px-2 text-slate-500 hover:bg-red-50 hover:text-red-700"><Trash2 className="h-4 w-4" /></button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex items-start gap-2"><h4 className="flex-1 font-bold text-slate-900">{x.titulo || 'Sin título'}</h4><EstadoChip estado={x.estado} /></div>
                  {x.quien && <p className="mt-1 text-xs text-slate-500"><b className="text-slate-700">A quién se pide:</b> {x.quien}</p>}
                  {(x.nota || x.enlace) && <p className="mt-1 text-sm text-slate-700">{x.nota} {x.enlace && <a href={x.enlace} target="_blank" rel="noopener noreferrer" className="font-bold text-emerald-700 hover:underline">Abrir</a>}</p>}
                </>
              )}
            </article>
          ))}
        </div>
        {editando && (
          <button type="button" onClick={() => cambiar(n => ({ ...n, extra: [...n.extra, { id: nuevoId(), titulo: '', quien: '', estado: 'pendiente', enlace: '', nota: '' }] }))}
            className="mt-2 inline-flex items-center gap-1 rounded-full border border-dashed border-slate-400 px-3 py-1.5 text-sm font-bold text-slate-700 hover:bg-white">
            <Plus className="h-4 w-4" /> Añadir un documento
          </button>
        )}
      </section>
    </div>
  );
}

function Tarjeta({ d, e, editando, ponerDoc, onVerNorma }: {
  d: DocCatalogo; e: EstadoDocumento; editando: boolean; ponerDoc: (id: string, c: Partial<EstadoDocumento>) => void; onVerNorma: (id: string) => void;
}) {
  const c = colorDe(d.grupo);
  const f = fases(d, e.estado);
  return (
    <article className={cn('flex flex-col overflow-hidden rounded-2xl border bg-white shadow-sm', c.borde)}>
      <div className={cn('h-1.5', c.banda)} />
      <div className="flex-1 space-y-3 p-4">
        <div className="flex items-start gap-2">
          <h4 className="min-w-0 flex-1 text-[15px] font-black leading-snug text-slate-900">{d.titulo}</h4>
          {editando ? <SelectorEstado valor={e.estado} onCambio={v => ponerDoc(d.id, { estado: v })} /> : <EstadoChip estado={e.estado} />}
        </div>
        <p className="text-sm leading-relaxed text-slate-600">{d.porQue}</p>

        <ol className="flex items-center gap-1" aria-label="Fases">
          {f.map((x, i) => (
            <li key={x.nombre} className="flex flex-1 items-center gap-1">
              <span className={cn('flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-black',
                x.hecha ? cn(c.banda, 'text-white') : 'border border-slate-300 bg-white text-slate-400')}>
                {x.hecha ? <Check className="h-3 w-3" /> : i + 1}
              </span>
              <span className={cn('truncate text-[11px] font-bold', x.hecha ? 'text-slate-800' : 'text-slate-400')}>{x.nombre}</span>
              {i < f.length - 1 && <span className={cn('h-px flex-1', x.hecha ? c.banda : 'bg-slate-200')} />}
            </li>
          ))}
        </ol>

        {d.publico && (
          <div className="rounded-xl bg-emerald-50 p-3">
            <div className="mb-1 flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wide text-emerald-800"><Sparkles className="h-3.5 w-3.5" /> Lo que ya sabemos</div>
            <p className="text-[13px] leading-relaxed text-emerald-950">{d.publico}</p>
            {d.normas && d.normas.length > 0 && <div className="mt-2 flex flex-wrap gap-1">{d.normas.map(id => <ChipNorma key={id} id={id} onVer={onVerNorma} />)}</div>}
          </div>
        )}
        {d.pedir ? (
          <div className={cn('rounded-xl p-3', e.estado === 'revisado' ? 'bg-slate-50' : 'bg-amber-50')}>
            <div className={cn('mb-1 flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wide', e.estado === 'revisado' ? 'text-slate-500' : 'text-amber-800')}>
              {e.estado === 'pedido' ? <Inbox className="h-3.5 w-3.5" /> : <Send className="h-3.5 w-3.5" />} Pedirlo a: {d.pedir.a}
            </div>
            <p className="text-[13px] leading-relaxed text-slate-800">{d.pedir.que}</p>
          </div>
        ) : (
          <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-1 text-[11px] font-black text-emerald-800">
            <Check className="h-3.5 w-3.5" /> Resuelto con información pública
          </div>
        )}

        {editando ? (
          <div className="grid gap-2 sm:grid-cols-2">
            <input value={e.enlace} onChange={ev => ponerDoc(d.id, { enlace: ev.target.value })} placeholder="Enlace (Notion, Drive…)"
              className="rounded-lg border border-slate-300 px-2 py-1.5 text-sm focus:border-emerald-500 focus:outline-none" />
            <input value={e.nota} onChange={ev => ponerDoc(d.id, { nota: ev.target.value })} placeholder="Nota"
              className="rounded-lg border border-slate-300 px-2 py-1.5 text-sm focus:border-emerald-500 focus:outline-none" />
          </div>
        ) : (e.nota || e.enlace) && (
          <div className="flex flex-wrap items-center gap-2 text-sm text-slate-700">
            {e.nota && <span className="flex-1">{e.nota}</span>}
            {e.enlace && <a href={e.enlace} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 hover:underline">Abrir <ExternalLink className="h-3 w-3" /></a>}
          </div>
        )}
      </div>
      <div className={cn('px-4 py-2 text-[11px] text-slate-600', c.suave)}>
        <b>Parcelas:</b> {d.parcelas.length ? d.parcelas.map(nombreParcela).join(', ') : 'toda la finca'}
      </div>
    </article>
  );
}

function cambiarExtra(cambiar: (f: (n: Notas) => Notas) => void, id: string, c: Partial<Notas['extra'][number]>) {
  cambiar(n => ({ ...n, extra: n.extra.map(y => (y.id === id ? { ...y, ...c } : y)) }));
}

function SelectorEstado({ valor, onCambio }: { valor: EstadoDoc; onCambio: (v: EstadoDoc) => void }) {
  return (
    <select value={valor} onChange={e => onCambio(e.target.value as EstadoDoc)} aria-label="Estado del documento"
      className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-sm font-bold text-slate-700">
      {ESTADOS.map(e => <option key={e.id} value={e.id}>{e.nombre}</option>)}
    </select>
  );
}
