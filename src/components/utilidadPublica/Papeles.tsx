// The papers of the application, as collectable cards: missing (grey), uploaded (amber), signed (gold).
// Upload, replace, download, change state, send to the bin and bring back; drafts to sign open in a viewer.
import { useState } from 'react';
import { Upload, Download, Eye, Trash2, RotateCcw, FileText, Plus, PenLine, X, Loader2, Unlink } from 'lucide-react';
import { Button } from '../ui/core';
import { cn } from '../../utils/cn';
import { type Documento, type Borrador, type EstadoPapel, type Tarea, BASE, PUNTOS_PAPEL } from './api';
import { useSubida, ESTADOS_PAPEL } from './FilaPapel';
import { VisorBorrador } from './Borrador';

const ORDEN_CATEGORIAS = ['La asociación', 'Las cuentas', 'La actividad', 'Para firmar', 'Certificados oficiales', 'La entrega'];

export function Papeles({ documentos, borradores, tareas, onMision, onSubir, onEstado, onBorrar, onRestaurar, onDefinitivo, onCrear, onQuitarArchivo }: {
  documentos: Documento[]; borradores: Borrador[]; tareas: Tarea[];
  onMision: (d: Documento, tareaId: number | null) => void;
  onSubir: (d: Documento, f: File) => Promise<void>;
  onEstado: (d: Documento, e: EstadoPapel) => void;
  onBorrar: (d: Documento) => void;
  onRestaurar: (d: Documento) => void;
  onDefinitivo: (d: Documento) => void;
  onCrear: (categoria: string, titulo: string) => Promise<void>;
  onQuitarArchivo: (d: Documento) => void;
}) {
  const [visor, setVisor] = useState<Borrador | null>(null);
  const [nuevo, setNuevo] = useState(false);
  const [verPapelera, setVerPapelera] = useState(false);
  const vivos = documentos.filter(d => !d.borrado);
  const papelera = documentos.filter(d => d.borrado);
  const categorias = [...ORDEN_CATEGORIAS.filter(c => vivos.some(d => d.categoria === c)),
    ...Array.from(new Set(vivos.map(d => d.categoria))).filter(c => !ORDEN_CATEGORIAS.includes(c))];
  const conseguidos = vivos.filter(d => d.estado !== 'falta').length;

  return (
    <section>
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-black uppercase tracking-widest text-amber-700">El álbum de papeles</p>
          <h2 className="text-2xl font-black text-slate-900">📂 {conseguidos} de {vivos.length} papeles conseguidos</h2>
          <p className="mt-1 text-sm text-slate-600">Gris: falta. Ámbar: ya está aquí. Dorado: firmado o definitivo. Los archivos son privados: solo los ve quien sabe el código.</p>
        </div>
        <Button variant="outline" className="normal-case tracking-normal" onClick={() => setNuevo(v => !v)}><Plus className="mr-1 h-4 w-4" /> Nuevo papel</Button>
      </header>

      {nuevo && <NuevoPapel categorias={categorias} onCancelar={() => setNuevo(false)} onCrear={async (c, t) => { await onCrear(c, t); setNuevo(false); }} />}

      {categorias.map(cat => (
        <div key={cat} className="mt-6">
          <h3 className="mb-2 text-sm font-black uppercase tracking-widest text-slate-500">{cat === 'Para firmar' ? '✍️ ' : ''}{cat}</h3>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {vivos.filter(d => d.categoria === cat).map(d => (
              <Cromo key={d.id} d={d} borrador={borradores.find(b => b.clave === d.borrador) || null} tareas={tareas} onMision={onMision}
                onSubir={onSubir} onEstado={onEstado} onBorrar={onBorrar} onVerBorrador={setVisor} onQuitarArchivo={onQuitarArchivo} />
            ))}
          </div>
        </div>
      ))}

      <div className="mt-8 rounded-2xl border border-slate-200 bg-slate-50 p-3">
        <Button variant="ghost" className="normal-case tracking-normal" onClick={() => setVerPapelera(v => !v)}>
          <Trash2 className="mr-1 h-4 w-4" /> Papelera ({papelera.length}) {verPapelera ? '▲' : '▼'}
        </Button>
        {verPapelera && (
          <ul className="mt-2 space-y-2">
            {papelera.map(d => <EnPapelera key={d.id} d={d} onRestaurar={onRestaurar} onDefinitivo={onDefinitivo} />)}
            {!papelera.length && <li className="p-2 text-sm text-slate-500">Vacía. Lo que borres queda aquí hasta que lo borres del todo.</li>}
          </ul>
        )}
      </div>

      {visor && <VisorBorrador b={visor} onCerrar={() => setVisor(null)} />}
    </section>
  );
}

function Cromo({ d, borrador, tareas, onMision, onSubir, onEstado, onBorrar, onVerBorrador, onQuitarArchivo }: {
  d: Documento; borrador: Borrador | null; tareas: Tarea[]; onMision: (d: Documento, tareaId: number | null) => void;
  onSubir: (d: Documento, f: File) => Promise<void>; onEstado: (d: Documento, e: EstadoPapel) => void;
  onBorrar: (d: Documento) => void; onVerBorrador: (b: Borrador) => void; onQuitarArchivo: (d: Documento) => void;
}) {
  const s = useSubida(d, onSubir);
  const verEnNavegador = !!d.tipo && /^(application\/pdf|image\/)/.test(d.tipo);

  return (
    <div className={cn('relative flex flex-col rounded-2xl border-2 p-3 transition-all',
      d.estado === 'firmado' ? 'border-amber-400 bg-gradient-to-br from-amber-50 to-yellow-100 shadow-md shadow-amber-200/50'
        : d.estado === 'subido' ? 'border-amber-200 bg-white' : 'border-dashed border-slate-300 bg-slate-50')}
      onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); s.subir(e.dataTransfer.files?.[0]); }}>
      {d.estado === 'firmado' && (
        <span className="absolute -right-2 -top-2 rotate-12 rounded-lg border-2 border-emerald-600 bg-white px-2 py-0.5 text-[10px] font-black uppercase tracking-widest text-emerald-700 shadow">✓ Conseguido</span>
      )}
      <div className="flex items-start gap-2">
        <FileText className={cn('mt-0.5 h-5 w-5 shrink-0', d.estado === 'falta' ? 'text-slate-400' : 'text-amber-600')} />
        <div className="min-w-0 flex-1">
          <p className={cn('font-bold leading-snug', d.estado === 'falta' ? 'text-slate-600' : 'text-slate-900')}>{d.titulo}</p>
          {d.detalle && <p className="mt-0.5 text-xs text-slate-500">{d.detalle}</p>}
        </div>
        <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-black text-amber-700">+{PUNTOS_PAPEL.firmado} XP</span>
      </div>

      {d.tiene_archivo && (
        <div className="mt-2 flex items-center gap-1 rounded-xl bg-white/80 p-1.5 text-xs">
          <span className="min-w-0 flex-1 truncate pl-1 font-semibold text-slate-700" title={d.nombre || ''}>📎 {d.nombre}</span>
          {verEnNavegador && <a href={`${BASE}/documentos/${d.id}/archivo?ver=1`} target="_blank" rel="noopener" className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100" aria-label="Ver"><Eye className="h-4 w-4" /></a>}
          <a href={`${BASE}/documentos/${d.id}/archivo`} className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100" aria-label="Descargar"><Download className="h-4 w-4" /></a>
          <Button variant="ghost" className="h-7 w-7 p-0 hover:text-red-600" aria-label="Quitar el archivo" title="Quitar el archivo (el papel vuelve a «falta»)" onClick={() => onQuitarArchivo(d)}><Unlink className="h-3.5 w-3.5" /></Button>
        </div>
      )}

      <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-3">
        {borrador && (
          <Button variant="outline" className="h-8 border-fuchsia-300 px-2.5 text-[11px] normal-case tracking-normal text-fuchsia-700 hover:bg-fuchsia-50" onClick={() => onVerBorrador(borrador)}>
            <PenLine className="mr-1 h-3.5 w-3.5" /> Borrador
          </Button>
        )}
        {s.input}
        <Button variant={d.tiene_archivo ? 'outline' : 'primary'} disabled={s.subiendo} className="h-8 px-2.5 text-[11px] normal-case tracking-normal" onClick={s.abrir}>
          {s.subiendo ? <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" /> : <Upload className="mr-1 h-3.5 w-3.5" />}{d.tiene_archivo ? 'Cambiar' : 'Subir'}
        </Button>
        <select aria-label="Estado del papel" value={d.estado} onChange={e => onEstado(d, e.target.value as EstadoPapel)}
          className="h-8 rounded-lg border border-slate-200 bg-white px-1.5 text-[11px] font-bold text-slate-700">
          {ESTADOS_PAPEL.map(x => <option key={x.v} value={x.v}>{x.texto}</option>)}
        </select>
        <Button variant="ghost" className="ml-auto h-8 w-8 p-0 hover:text-red-600" aria-label="A la papelera" onClick={() => onBorrar(d)}><Trash2 className="h-4 w-4" /></Button>
      </div>
      <label className="mt-2 flex items-center gap-1 text-[11px] text-slate-500">⚔️
        <select aria-label="Misión de este papel" value={d.tarea_id ?? ''} onChange={e => onMision(d, e.target.value ? Number(e.target.value) : null)}
          className="min-w-0 flex-1 truncate rounded-lg border border-transparent bg-transparent px-1 py-0.5 hover:border-slate-200">
          <option value="">Sin misión</option>
          {tareas.map(t => <option key={t.id} value={t.id}>Fase {t.fase} · {t.titulo}</option>)}
        </select>
      </label>
      {s.error && <p className="mt-1 text-xs font-semibold text-red-600">{s.error}</p>}
    </div>
  );
}

function EnPapelera({ d, onRestaurar, onDefinitivo }: { d: Documento; onRestaurar: (d: Documento) => void; onDefinitivo: (d: Documento) => void }) {
  const [seguro, setSeguro] = useState(false);
  return (
    <li className="flex flex-wrap items-center gap-2 rounded-xl bg-white p-2 text-sm">
      <span className="min-w-0 flex-1 truncate text-slate-600">{d.titulo}{d.nombre ? ` · 📎 ${d.nombre}` : ''}</span>
      <Button variant="outline" className="h-8 px-2.5 text-[11px] normal-case tracking-normal" onClick={() => onRestaurar(d)}><RotateCcw className="mr-1 h-3.5 w-3.5" /> Recuperar</Button>
      {seguro
        ? <Button variant="primary" className="h-8 bg-red-600 px-2.5 text-[11px] normal-case tracking-normal hover:bg-red-700" onClick={() => onDefinitivo(d)}>Sí, borrar para siempre</Button>
        : <Button variant="ghost" className="h-8 px-2.5 text-[11px] normal-case tracking-normal hover:text-red-600" onClick={() => setSeguro(true)}>Borrar del todo</Button>}
    </li>
  );
}

function NuevoPapel({ categorias, onCrear, onCancelar }: { categorias: string[]; onCrear: (c: string, t: string) => Promise<void>; onCancelar: () => void }) {
  const [categoria, setCategoria] = useState(categorias[0] || 'Otros papeles');
  const [titulo, setTitulo] = useState('');
  const [error, setError] = useState('');
  const campo = 'rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none';
  return (
    <form className="mt-3 flex flex-wrap gap-2 rounded-2xl border-2 border-emerald-300 bg-emerald-50/50 p-3"
      onSubmit={async e => { e.preventDefault(); if (!titulo.trim()) return setError('Ponle un nombre.'); try { await onCrear(categoria, titulo); } catch (er: any) { setError(er.message); } }}>
      <input className={cn(campo, 'min-w-[14rem] flex-1')} placeholder="Nombre del papel" value={titulo} onChange={e => setTitulo(e.target.value)} autoFocus />
      <select className={campo} value={categoria} onChange={e => setCategoria(e.target.value)}>
        {[...categorias, ...(categorias.includes('Otros papeles') ? [] : ['Otros papeles'])].map(c => <option key={c}>{c}</option>)}
      </select>
      <Button type="submit" className="normal-case tracking-normal">Añadir</Button>
      <Button type="button" variant="ghost" className="normal-case tracking-normal" onClick={onCancelar}><X className="h-4 w-4" /></Button>
      {error && <p className="w-full text-sm font-semibold text-red-600">{error}</p>}
    </form>
  );
}
