import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CloudDownload, FileSpreadsheet, Paperclip, Plus, Search, Upload } from 'lucide-react';
import { cn } from '../../utils/cn';
import { Aviso, Boton, Cantidad, Espera, Panel, Pestanas, TABLA, Titulo, Vacio, useAccion } from './piezas';
import { bajarExcel, llamar, traerBytes, type Estado, type Factura } from './api';
import { EditorEmitida, EstadoPago, FichaFactura } from './FacturaEmitida';
import SubirRecibidas, { type Papel } from './FacturaRecibida';
import { corta, hoy, trimestreDe } from '../../utils/contabilidad/fechas';
import { euros } from '../../utils/contabilidad/dinero';

export default function Facturas({ estado, anio, recargar }: { estado: Estado; anio: number; recargar: () => void }) {
  const [lista, setLista] = useState<Factura[] | null>(null), [tipo, setTipo] = useState<'emitida' | 'recibida'>('emitida'), [t, setT] = useState('0'), [q, setQ] = useState(''), [avisos, setAvisos] = useState<string[]>([]);
  const [editor, setEditor] = useState<{ f: Factura | null } | null>(null), [ficha, setFicha] = useState<Factura | null>(null), [papeles, setPapeles] = useState<Papel[] | null>(null), [encima, setEncima] = useState(false);
  const { ocupado, error, setError, hacer } = useAccion(), elegir = useRef<HTMLInputElement>(null);
  const cargar = useCallback(() => llamar<{ facturas: Factura[] }>(`/facturas?anio=${anio}`).then(r => setLista(r.facturas)).catch(e => setError(e.message)), [anio, setError]);
  useEffect(() => { setLista(null); void cargar(); }, [cargar]);
  const ver = useMemo(() => (lista || []).filter(f => f.tipo === tipo && f.estado !== 'anulada' && (t === '0' || String(trimestreDe(f.fecha_iva)) === t) && (!q || `${f.numero} ${f.contraparte.nombre} ${f.contraparte.nif} ${f.concepto}`.toLowerCase().includes(q.toLowerCase()))), [lista, tipo, t, q]);
  const firmes = ver.filter(f => f.estado === 'registrada'), suma = (k: 'base' | 'iva' | 'total') => firmes.reduce((s, f) => s + f[k], 0), pendiente = firmes.reduce((s, f) => s + f.total - f.pagado, 0);
  const subir = (l: FileList | File[]) => { const a = [...l].filter(x => /pdf|image\//.test(x.type) || /\.(hei[cf]|pdf)$/i.test(x.name)); if (!a.length) { setError('Sube facturas en PDF o en foto.'); return; } setTipo('recibida'); setPapeles(a.map(archivo => ({ archivo, nombre: archivo.name }))); };
  const deDrive = () => hacer('drive', async () => {
    const tr = t === '0' ? trimestreDe(hoy()) : Number(t), r = await llamar<{ archivos: Array<{ id: string; nombre: string; tipo: string; url: string }> }>(`/drive/nuevas?anio=${anio}&trimestre=${tr}`);
    if (!r.archivos.length) { setAvisos([`No hay facturas nuevas en Drive, en el ${tr}.º trimestre de ${anio}.`]); return; }
    setPapeles(r.archivos.map(a => ({ nombre: a.nombre, drive: { id: a.id, url: a.url }, traer: async () => new File([await traerBytes(`/drive/archivo/${a.id}`)], a.nombre, { type: a.tipo }) })));
  });
  const excel = () => hacer('excel', () => bajarExcel(`Facturas ${tipo === 'emitida' ? 'emitidas' : 'recibidas'} ${anio}`, { Facturas: [['Número', 'Fecha', 'Fecha IVA', 'Nombre', 'NIF', 'Concepto', 'Cuenta', 'Base', 'IVA', 'Retención', 'Total', 'Pagado', 'IVA deducible %'], ...firmes.map(f => [f.numero, corta(f.fecha), corta(f.fecha_iva), f.contraparte.nombre, f.contraparte.nif, f.concepto, f.cuenta, f.base / 100, f.iva / 100, f.retencion / 100, f.total / 100, f.pagado / 100, f.tipo === 'recibida' ? f.deducible : null])] }));
  return (
    <div onDragOver={e => { if (e.dataTransfer.types.includes('Files')) { e.preventDefault(); setEncima(true); } }} onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setEncima(false); }} onDrop={e => { e.preventDefault(); setEncima(false); subir(e.dataTransfer.files); }}>
      <Titulo acciones={<>
        <input ref={elegir} type="file" multiple accept="application/pdf,image/*,.heic,.heif" className="hidden" onChange={e => { if (e.target.files) subir(e.target.files); e.target.value = ''; }} />
        {estado.conexiones.drive && <Boton tono="outline" cargando={ocupado === 'drive'} onClick={deDrive}><CloudDownload className="h-4 w-4" /> Traer de Drive</Boton>}
        <Boton tono="outline" onClick={() => elegir.current?.click()}><Upload className="h-4 w-4" /> Subir recibidas</Boton>
        <Boton onClick={() => setEditor({ f: null })}><Plus className="h-4 w-4" /> Nueva factura</Boton></>}>Facturas</Titulo>
      {error && <Aviso tono="rojo" className="mb-4">{error}</Aviso>}{avisos.map(a => <Aviso key={a} className="mb-3">{a}</Aviso>)}
      <Pestanas valor={tipo} cambiar={setTipo} opciones={[{ id: 'emitida', texto: 'Emitidas', n: lista?.filter(f => f.tipo === 'emitida').length }, { id: 'recibida', texto: 'Recibidas', n: lista?.filter(f => f.tipo === 'recibida' && f.estado !== 'anulada').length }]} />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="relative min-w-52 flex-1 sm:max-w-xs"><Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" /><input value={q} onChange={e => setQ(e.target.value)} aria-label="Buscar facturas" placeholder="Buscar" className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm focus:border-emerald-600 focus:outline-none" /></div>
        <select aria-label="Trimestre" value={t} onChange={e => setT(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"><option value="0">Todo {anio}</option>{[1, 2, 3, 4].map(x => <option key={x} value={x}>{x}.º trimestre</option>)}</select>
        {tipo === 'recibida' && <button type="button" onClick={() => setPapeles([{ nombre: '' }])} className="text-sm font-semibold text-emerald-800 hover:underline">Apuntar una sin archivo</button>}
        {!!firmes.length && <Boton tono="ghost" className="ml-auto" cargando={ocupado === 'excel'} onClick={excel}><FileSpreadsheet className="h-4 w-4" /> Excel</Boton>}
      </div>
      <Panel className={cn('overflow-hidden', encima && 'ring-2 ring-emerald-600')}>
        {!lista ? <Espera /> : !ver.length ? <Vacio>{q ? 'Nada coincide con la búsqueda.' : tipo === 'emitida' ? `Todavía no hay facturas emitidas en ${anio}.` : 'Arrastra aquí las facturas en PDF o en foto, varias a la vez.'}</Vacio> : (
          <div className="overflow-x-auto"><table className={TABLA.tabla}><thead><tr>{['Número', 'Fecha', tipo === 'emitida' ? 'Cliente' : 'Proveedor', 'Base', 'IVA', 'Total', ''].map((h, i) => <th key={i} className={cn(TABLA.th, i > 2 && i < 6 && 'text-right', (i === 3 || i === 4) && 'hidden md:table-cell', i === 1 && 'hidden sm:table-cell')}>{h}</th>)}</tr></thead>
            <tbody>{ver.map(f => (
              <tr key={f.id} className={cn(TABLA.fila, 'cursor-pointer hover:bg-slate-50')} onClick={() => (f.estado === 'borrador' ? setEditor({ f }) : setFicha(f))}>
                <td className={cn(TABLA.td, 'whitespace-nowrap font-semibold')}><button type="button" className="text-left text-slate-900 hover:underline">{f.numero || (f.estado === 'borrador' ? 'Borrador' : 'Sin número')}</button><p className="text-xs font-normal text-slate-500 sm:hidden">{corta(f.fecha)}</p></td><td className={cn(TABLA.td, 'hidden whitespace-nowrap text-slate-600 sm:table-cell')}>{corta(f.fecha)}</td>
                <td className={cn(TABLA.td, 'sm:min-w-44')}><p className="text-slate-900">{f.contraparte.nombre} {f.con_archivo && f.tipo === 'recibida' && <Paperclip className="inline h-3.5 w-3.5 text-slate-400" aria-label="Con archivo" />}</p><p className="line-clamp-1 text-xs text-slate-500">{f.concepto}</p></td>
                <td className={cn(TABLA.td, 'hidden text-right md:table-cell')}><Cantidad c={f.base} /></td><td className={cn(TABLA.td, 'hidden text-right text-slate-600 md:table-cell')}><Cantidad c={f.iva} /></td><td className={cn(TABLA.td, 'text-right font-semibold')}><Cantidad c={f.total} /></td><td className={cn(TABLA.td, 'text-right')}><EstadoPago f={f} /></td>
              </tr>))}</tbody>
            <tfoot><tr className="border-t border-slate-200 bg-slate-50 text-sm font-semibold"><td className="hidden sm:table-cell" /><td className={TABLA.td} colSpan={2}>{firmes.length} facturas{pendiente ? ` · ${euros(Math.abs(pendiente))} ${tipo === 'emitida' ? 'por cobrar' : 'por pagar'}` : ''}</td><td className={cn(TABLA.td, 'hidden text-right md:table-cell')}><Cantidad c={suma('base')} /></td><td className={cn(TABLA.td, 'hidden text-right md:table-cell')}><Cantidad c={suma('iva')} /></td><td className={cn(TABLA.td, 'text-right')}><Cantidad c={suma('total')} /></td><td /></tr></tfoot></table></div>)}
      </Panel>
      {editor && <EditorEmitida key={editor.f?.id || 'nueva'} estado={estado} inicial={editor.f} cerrar={() => { setEditor(null); void cargar(); }} guardada={(f, a) => { setEditor(null); setAvisos(a || []); void cargar(); recargar(); if (f.estado === 'registrada') setFicha(f); }} />}
      {ficha && <FichaFactura key={ficha.id} f={ficha} estado={estado} cerrar={() => setFicha(null)} cambiada={f => { setFicha(f); void cargar(); }} duplicar={() => { setEditor({ f: ficha }); setFicha(null); }} rectificar={f => { setFicha(null); setEditor({ f }); void cargar(); }} />}
      {papeles && <SubirRecibidas estado={estado} papeles={papeles} cerrar={() => { setPapeles(null); recargar(); }} guardada={(_f, a) => { if (a.length) setAvisos(x => [...new Set([...x, ...a])]); void cargar(); }} />}
    </div>
  );
}
