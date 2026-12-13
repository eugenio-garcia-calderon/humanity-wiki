// The checklist of documents to gather, grouped, with the state of each one, a link to where it is kept and
// a note. Documents the team adds go at the end.
import { ExternalLink, Plus, Trash2 } from 'lucide-react';
import { PARCELAS } from './datos';
import { DOCUMENTOS, ESTADOS, GRUPOS, NOTION_RAIZ, type EstadoDoc } from './documentos';
import { nuevoId, type EstadoDocumento, type Notas } from './notas';
import { EstadoChip } from './Ficha';

const nombreParcela = (ref: string) => {
  const p = PARCELAS.find(x => x.ref === ref);
  return p ? `${p.poligono}-${p.parcela}` : ref;
};

export default function Documentacion({ notas, editando, cambiar }: {
  notas: Notas; editando: boolean; cambiar: (f: (n: Notas) => Notas) => void;
}) {
  const todos = [...DOCUMENTOS.map(d => notas.documentos[d.id]?.estado || 'pendiente'), ...notas.extra.map(x => x.estado)];
  const cuenta = (e: EstadoDoc) => todos.filter(x => x === e).length;
  const ponerDoc = (id: string, c: Partial<EstadoDocumento>) =>
    cambiar(n => ({ ...n, documentos: { ...n.documentos, [id]: { ...n.documentos[id], ...c } } }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-white p-4">
        <div className="mr-auto">
          <div className="text-sm font-black text-slate-900">{todos.length} documentos</div>
          <div className="text-xs text-slate-500">Sacados de lo que dicen los mapas oficiales de cada parcela y de la carpeta legal del equipo.</div>
        </div>
        {ESTADOS.map(e => <span key={e.id} className="inline-flex items-center gap-1 text-xs"><EstadoChip estado={e.id} /><b className="tabular-nums">{cuenta(e.id)}</b></span>)}
        <a href={NOTION_RAIZ} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-full bg-slate-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-slate-700">
          Carpeta en Notion <ExternalLink className="h-3 w-3" />
        </a>
      </div>

      {GRUPOS.map(g => (
        <section key={g}>
          <h3 className="mb-2 text-xs font-black uppercase tracking-wider text-slate-500">{g}</h3>
          <div className="space-y-2">
            {DOCUMENTOS.filter(d => d.grupo === g).map(d => {
              const e = notas.documentos[d.id];
              return (
                <article key={d.id} className="rounded-2xl border border-slate-200 bg-white p-4">
                  <div className="flex flex-wrap items-start gap-2">
                    <h4 className="min-w-0 flex-1 font-bold text-slate-900">{d.titulo}</h4>
                    {editando
                      ? <SelectorEstado valor={e.estado} onCambio={v => ponerDoc(d.id, { estado: v })} />
                      : <EstadoChip estado={e.estado} />}
                  </div>
                  <p className="mt-1 text-sm leading-relaxed text-slate-700">{d.porQue}</p>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                    <span><b className="text-slate-700">Quién lo da:</b> {d.quien}</span>
                    <span><b className="text-slate-700">Parcelas:</b> {d.parcelas.length ? d.parcelas.map(nombreParcela).join(', ') : 'toda la finca'}</span>
                  </div>
                  {editando ? (
                    <div className="mt-3 grid gap-2 sm:grid-cols-2">
                      <input value={e.enlace} onChange={ev => ponerDoc(d.id, { enlace: ev.target.value })} placeholder="Enlace (Notion, Drive…)"
                        className="rounded-lg border border-slate-300 px-2 py-1.5 text-sm focus:border-emerald-500 focus:outline-none" />
                      <input value={e.nota} onChange={ev => ponerDoc(d.id, { nota: ev.target.value })} placeholder="Nota"
                        className="rounded-lg border border-slate-300 px-2 py-1.5 text-sm focus:border-emerald-500 focus:outline-none" />
                    </div>
                  ) : (e.nota || e.enlace) && (
                    <div className="mt-2 flex flex-wrap items-center gap-2 rounded-xl bg-slate-50 px-3 py-2 text-sm text-slate-700">
                      {e.nota && <span className="flex-1">{e.nota}</span>}
                      {e.enlace && <a href={e.enlace} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 hover:underline">Abrir <ExternalLink className="h-3 w-3" /></a>}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </section>
      ))}

      <section>
        <h3 className="mb-2 text-xs font-black uppercase tracking-wider text-slate-500">Añadidos por el equipo</h3>
        {notas.extra.length === 0 && !editando && <p className="text-sm text-slate-400">Ninguno todavía.</p>}
        <div className="space-y-2">
          {notas.extra.map(x => (
            <article key={x.id} className="rounded-2xl border border-slate-200 bg-white p-4">
              {editando ? (
                <div className="grid gap-2 sm:grid-cols-2">
                  <input value={x.titulo} onChange={ev => cambiarExtra(cambiar, x.id, { titulo: ev.target.value })} placeholder="Documento"
                    className="rounded-lg border border-slate-300 px-2 py-1.5 text-sm font-bold sm:col-span-2" />
                  <input value={x.quien} onChange={ev => cambiarExtra(cambiar, x.id, { quien: ev.target.value })} placeholder="Quién lo da"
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
                  {x.quien && <p className="mt-1 text-xs text-slate-500"><b className="text-slate-700">Quién lo da:</b> {x.quien}</p>}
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
