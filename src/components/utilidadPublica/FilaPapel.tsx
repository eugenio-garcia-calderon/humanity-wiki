// One paper as a compact row inside its mission: state, draft to sign, upload in place, open the file.
import { useRef, useState } from 'react';
import { Upload, Download, Eye, PenLine, Loader2 } from 'lucide-react';
import { Button } from '../ui/core';
import { cn } from '../../utils/cn';
import { type Documento, type Borrador, type EstadoPapel, BASE, ACEPTA } from './api';

export const ESTADOS_PAPEL: Array<{ v: EstadoPapel; texto: string }> = [
  { v: 'falta', texto: 'Falta' }, { v: 'subido', texto: 'Subido' }, { v: 'firmado', texto: 'Firmado / listo' },
];

/** The hidden file input and the button that opens it, shared by the row and the card. Also takes a dropped file. */
export function useSubida(d: Documento, onSubir: (d: Documento, f: File) => Promise<void>) {
  const entrada = useRef<HTMLInputElement>(null);
  const [subiendo, setSubiendo] = useState(false);
  const [error, setError] = useState('');
  const subir = async (f: File | undefined) => {
    if (!f) return;
    setSubiendo(true); setError('');
    try { await onSubir(d, f); } catch (e: any) { setError(e.message); } finally { setSubiendo(false); if (entrada.current) entrada.current.value = ''; }
  };
  const input = <input ref={entrada} type="file" accept={ACEPTA} className="hidden" data-papel={d.id} onChange={e => subir(e.target.files?.[0])} />;
  return { input, abrir: () => entrada.current?.click(), subir, subiendo, error };
}

export function FilaPapel({ d, borrador, onSubir, onEstado, onVerBorrador }: {
  d: Documento; borrador: Borrador | null;
  onSubir: (d: Documento, f: File) => Promise<void>; onEstado: (d: Documento, e: EstadoPapel) => void; onVerBorrador: (b: Borrador) => void;
}) {
  const s = useSubida(d, onSubir);
  const verEnNavegador = !!d.tipo && /^(application\/pdf|image\/)/.test(d.tipo);
  return (
    <li className={cn('flex flex-wrap items-center gap-1.5 rounded-xl border px-2 py-1.5 text-xs',
      d.estado === 'firmado' ? 'border-amber-300 bg-amber-50' : d.estado === 'subido' ? 'border-amber-200 bg-white' : 'border-dashed border-slate-300 bg-slate-50')}
      onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); s.subir(e.dataTransfer.files?.[0]); }}>
      {d.estado === 'falta'
        ? <span className="mx-1 h-2.5 w-2.5 shrink-0 rounded-full bg-slate-300" aria-label="Falta" />
        : <span className="shrink-0">{d.estado === 'firmado' ? '🏅' : '📄'}</span>}
      <span className={cn('min-w-0 flex-1 font-semibold', d.estado === 'falta' ? 'text-slate-600' : 'text-slate-900')}>
        {d.titulo}{d.nombre && <span className="ml-1 font-normal text-slate-500">· {d.nombre}</span>}
      </span>
      {borrador && (
        <Button variant="outline" className="h-7 border-fuchsia-300 px-2 text-[11px] normal-case tracking-normal text-fuchsia-700 hover:bg-fuchsia-50" onClick={() => onVerBorrador(borrador)}>
          <PenLine className="mr-1 h-3 w-3" /> Borrador
        </Button>
      )}
      {d.tiene_archivo && verEnNavegador && <a href={`${BASE}/documentos/${d.id}/archivo?ver=1`} target="_blank" rel="noopener" className="rounded-lg p-1 text-slate-600 hover:bg-slate-100" aria-label="Ver"><Eye className="h-4 w-4" /></a>}
      {d.tiene_archivo && <a href={`${BASE}/documentos/${d.id}/archivo`} className="rounded-lg p-1 text-slate-600 hover:bg-slate-100" aria-label="Descargar"><Download className="h-4 w-4" /></a>}
      {s.input}
      <Button variant={d.tiene_archivo ? 'outline' : 'primary'} disabled={s.subiendo} className="h-7 px-2 text-[11px] normal-case tracking-normal" onClick={s.abrir}>
        {s.subiendo ? <Loader2 className="mr-1 h-3 w-3 animate-spin" /> : <Upload className="mr-1 h-3 w-3" />}{d.tiene_archivo ? 'Cambiar' : 'Subir'}
      </Button>
      <select aria-label="Estado del papel" value={d.estado} onChange={e => onEstado(d, e.target.value as EstadoPapel)}
        className="h-7 rounded-lg border border-slate-200 bg-white px-1 text-[11px] font-bold text-slate-700">
        {ESTADOS_PAPEL.map(x => <option key={x.v} value={x.v}>{x.texto}</option>)}
      </select>
      {s.error && <p className="w-full font-semibold text-red-600">{s.error}</p>}
    </li>
  );
}
