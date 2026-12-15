// Received invoices: drop the papers, the AI proposes, the person checks them one by one against the original.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FileText, Loader2, Plus, Trash2 } from 'lucide-react';
import { Aviso, Boton, Cantidad, Eleccion, Entrada, Hoja, Importe, useAccion } from './piezas';
import { llamar, type Contraparte, type Estado, type Factura } from './api';
import { autorepercute, cerrar as sumar, ivaAutorepercutido, REGIMENES, type Desglose, type Regimen } from '../../utils/contabilidad/facturas';
import { GASTOS, NOMBRE_CUENTA } from '../../utils/contabilidad/cuentas';
import { hoy } from '../../utils/contabilidad/fechas';
import { euros, porcentaje } from '../../utils/contabilidad/dinero';
import { esHeic, esImagenTratable, heicAJpg, comprimirHasta } from '../../utils/prepararImagen';

export type Papel = { archivo?: File; drive?: { id: string; url: string }; nombre: string; traer?: () => Promise<File> };
type Leida = { archivo: string; huella: string; propuesta: any | null; error: string | null };
type Form = { c: Contraparte; numero: string; fecha: string; vencimiento: string; concepto: string; regimen: Regimen; cuenta: string; actividad: string; deducible: number; desglose: Desglose[]; retencion: number; retencion_tipo: string };
const NUEVO: Form = { c: { nombre: '', nif: '', pais: 'ES', direccion: '', email: '' }, numero: '', fecha: '', vencimiento: '', concepto: '', regimen: 'interior', cuenta: '629', actividad: 'economica', deducible: 100, desglose: [{ tipo: 21, base: 0, cuota: 0 }], retencion: 0, retencion_tipo: 'profesional' };

export default function SubirRecibidas({ estado, papeles, cerrar, guardada }: { estado: Estado; papeles: Papel[]; cerrar: () => void; guardada: (f: Factura, avisos: string[]) => void }) {
  const [i, setI] = useState(0), [leida, setLeida] = useState<Leida | null>(null), [vista, setVista] = useState<{ url: string; pdf: boolean } | null>(null), [f, setF] = useState<Form>(NUEVO), [leyendo, setLeyendo] = useState(false), [hechas, setHechas] = useState(0);
  const { ocupado, error, setError, hacer } = useAccion(), papel = papeles[i], turno = useRef(0);
  const pon = (x: Partial<Form>) => setF(y => ({ ...y, ...x }));
  useEffect(() => {
    const yo = ++turno.current; let url = '';
    setF(NUEVO); setLeida(null); setVista(null); setError('');
    if (!papel || (!papel.archivo && !papel.traer)) return;
    setLeyendo(true);
    (async () => {
      let a = papel.archivo || (await papel.traer!());
      if (esHeic(a)) a = await heicAJpg(a);
      if (a.type.startsWith('image/') && esImagenTratable(a)) a = await comprimirHasta(a, 1.8 * 1024 * 1024, 2400);
      if (yo !== turno.current) return;
      url = URL.createObjectURL(a); setVista({ url, pdf: a.type === 'application/pdf' });
      const r = await llamar<Leida>(`/leer?type=${encodeURIComponent(a.type)}`, 'POST', a);
      if (yo !== turno.current) return;
      setLeida(r); const p = r.propuesta;
      if (p) setF({ c: { nombre: p.nombre, nif: p.nif, pais: p.pais, direccion: p.direccion, email: '' }, numero: p.numero, fecha: p.fecha || '', vencimiento: p.vencimiento || '', concepto: p.concepto, regimen: p.regimen, cuenta: p.cuenta, actividad: 'economica', deducible: p.deducible, desglose: p.desglose.length ? p.desglose : NUEVO.desglose, retencion: p.retencion, retencion_tipo: p.retencion_tipo || 'profesional' });
    })().catch(e => { if (yo === turno.current) setError(e.message); }).finally(() => { if (yo === turno.current) setLeyendo(false); });
    return () => { if (url) URL.revokeObjectURL(url); };
  }, [i, papel, setError]);
  const siguiente = useCallback(() => { if (i + 1 < papeles.length) setI(i + 1); else cerrar(); }, [i, papeles.length, cerrar]);
  const t = useMemo(() => sumar(f.desglose.map(d => ({ ...d, cuota: f.regimen === 'interior' ? d.cuota : 0 })), 0, f.retencion), [f]);
  const linea = (k: number, x: Partial<Desglose>) => pon({ desglose: f.desglose.map((d, j) => { if (j !== k) return d; const y = { ...d, ...x }; return x.base !== undefined || x.tipo !== undefined ? { ...y, cuota: porcentaje(y.base, y.tipo) } : y; }) });
  const elegir = (nombre: string) => { const k = estado.contactos.find(x => x.nombre === nombre); pon(k ? { c: { nombre: k.nombre, nif: k.nif || '', pais: k.pais, direccion: k.direccion || '', email: k.email || '' }, cuenta: k.cuenta && GASTOS.includes(k.cuenta) ? k.cuenta : f.cuenta, regimen: k.regimen || f.regimen } : { c: { ...f.c, nombre } }); };
  const guardar = () => hacer('guardar', async () => {
    const r = await llamar<{ factura: Factura; avisos: string[] }>('/facturas/recibidas', 'POST', { contraparte: f.c, numero: f.numero, fecha: f.fecha, vencimiento: f.vencimiento || null, concepto: f.concepto, regimen: f.regimen, cuenta: f.cuenta, actividad: f.actividad, deducible: f.deducible, desglose: f.desglose, retencion: f.retencion, retencion_tipo: f.retencion_tipo, archivo: leida?.archivo, huella: leida?.huella, drive_id: papel?.drive?.id, drive_url: papel?.drive?.url });
    setHechas(h => h + 1); guardada(r.factura, r.avisos); siguiente();
  });
  const conPapel = !!papel && (!!papel.archivo || !!papel.traer), avisos: string[] = leida?.propuesta?.avisos || [];
  return (
    <Hoja titulo={papeles.length > 1 ? `Factura ${i + 1} de ${papeles.length}` : 'Factura recibida'} cerrar={cerrar} ancho={conPapel ? 'max-w-6xl' : 'max-w-3xl'} pie={<>
      {!!hechas && <p className="mr-auto text-sm text-slate-500">{hechas} guardadas</p>}
      {papeles.length > 1 && <Boton tono="ghost" onClick={siguiente}>Saltar esta</Boton>}
      <Boton disabled={leyendo || !f.c.nombre || !f.fecha || !t.base} cargando={ocupado === 'guardar'} onClick={guardar}>{i + 1 < papeles.length ? 'Guardar y siguiente' : 'Guardar'}</Boton></>}>
      <div className={conPapel ? 'grid gap-6 lg:grid-cols-2' : ''}>
        {conPapel && <div className="order-2 min-h-64 overflow-hidden rounded-xl border border-slate-200 bg-slate-100 lg:order-1">{vista ? vista.pdf ? <iframe title="Factura" src={vista.url} className="h-[70vh] w-full" /> : <img src={vista.url} alt="Factura" className="w-full" /> : <div className="grid h-64 place-items-center text-slate-400"><FileText className="h-8 w-8" /></div>}</div>}
        <div className="order-1 space-y-4 lg:order-2">
          {leyendo && <Aviso tono="azul"><span className="flex items-center gap-2"><Loader2 className="h-4 w-4 animate-spin" /> {papel?.drive && !vista ? 'Trayéndola de Drive…' : 'Leyendo la factura…'}</span></Aviso>}
          {error && <Aviso tono="rojo">{error}</Aviso>}{leida?.error && <Aviso>{leida.error}</Aviso>}
          {!!avisos.length && <Aviso><ul className="list-disc space-y-1 pl-4">{avisos.map(a => <li key={a}>{a}</li>)}</ul></Aviso>}
          {leida?.propuesta && !avisos.length && <Aviso tono="verde">Leída. Compárala con el papel antes de guardar.</Aviso>}
          <div className="grid grid-cols-6 gap-3">
            <Entrada className="col-span-6" texto="Proveedor" valor={f.c.nombre} cambiar={elegir} list="conta-proveedores" autoComplete="off" /><datalist id="conta-proveedores">{estado.contactos.map(x => <option key={x.id} value={x.nombre} />)}</datalist>
            <Entrada className="col-span-4" texto="NIF" valor={f.c.nif} cambiar={nif => pon({ c: { ...f.c, nif } })} /><Entrada className="col-span-2" texto="País" maxLength={2} valor={f.c.pais} cambiar={p => pon({ c: { ...f.c, pais: p.toUpperCase() } })} />
            <Entrada className="col-span-3" texto="Número de factura" valor={f.numero} cambiar={numero => pon({ numero })} /><Entrada className="col-span-3" texto="Fecha" type="date" max={hoy()} valor={f.fecha} cambiar={fecha => pon({ fecha })} />
            <Entrada className="col-span-6" texto="Qué se ha comprado" valor={f.concepto} cambiar={concepto => pon({ concepto })} />
            <Eleccion className="col-span-6 sm:col-span-3" texto="Tipo de gasto" valor={f.cuenta} cambiar={cuenta => pon({ cuenta })} opciones={GASTOS.map(x => ({ id: x, texto: NOMBRE_CUENTA[x] }))} />
            <Eleccion className="col-span-6 sm:col-span-3" texto="IVA" valor={f.regimen} cambiar={v => pon({ regimen: v as Regimen })} opciones={REGIMENES} />
          </div>
          <p className="-mt-2 text-xs text-slate-500">{REGIMENES.find(r => r.id === f.regimen)?.ayudaRecibida}</p>
          <div className="space-y-2 rounded-xl border border-slate-200 p-3">
            {f.desglose.map((d, k) => (
              <div key={k} className="grid grid-cols-12 items-end gap-2">
                <Importe className="col-span-4" texto="Base" valor={d.base} cambiar={base => linea(k, { base })} />
                {f.regimen === 'interior' && <><Eleccion className="col-span-3" texto="Tipo" valor={String(d.tipo)} cambiar={v => linea(k, { tipo: Number(v) })} opciones={[21, 10, 5, 4, 0].map(x => ({ id: String(x), texto: `${x} %` }))} /><Importe className="col-span-4" texto="Cuota de IVA" valor={d.cuota} cambiar={cuota => linea(k, { cuota })} /></>}
                {f.desglose.length > 1 && <button type="button" aria-label="Quitar" onClick={() => pon({ desglose: f.desglose.filter((_, j) => j !== k) })} className="col-span-1 rounded-lg p-2 text-slate-400 hover:text-red-700"><Trash2 className="h-4 w-4" /></button>}
              </div>))}
            <button type="button" className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-800" onClick={() => pon({ desglose: [...f.desglose, { tipo: 10, base: 0, cuota: 0 }] })}><Plus className="h-3.5 w-3.5" /> Otro tipo de IVA</button>
            {autorepercute(f.regimen) && <p className="text-xs text-slate-600">Se declaran {euros(ivaAutorepercutido(t.base))} de IVA y se deducen a la vez: el resultado es cero si es deducible del todo.</p>}
          </div>
          <div className="grid grid-cols-6 gap-3">
            <Importe className="col-span-3" texto="Retención de IRPF" valor={f.retencion} cambiar={retencion => pon({ retencion })} />{!!f.retencion && <Eleccion className="col-span-3" texto="Es de" valor={f.retencion_tipo} cambiar={v => pon({ retencion_tipo: v })} opciones={[{ id: 'profesional', texto: 'Un profesional (111)' }, { id: 'alquiler', texto: 'Un alquiler (115)' }]} />}
            <Eleccion className="col-span-6" texto="Para qué es" valor={f.actividad} cambiar={v => pon({ actividad: v, deducible: v === 'propia' ? 0 : 100 })} opciones={[{ id: 'economica', texto: 'Actividad económica (el IVA se deduce)' }, { id: 'propia', texto: 'Fines propios de la asociación (el IVA no se deduce)' }]} />
            <Eleccion className="col-span-6" texto="IVA que se deduce" valor={String(f.deducible)} cambiar={v => pon({ deducible: Number(v) })} opciones={[...new Set([100, 50, 0, f.deducible])].sort((a, b) => b - a).map(x => ({ id: String(x), texto: x === 100 ? 'Todo' : x === 0 ? 'Nada (ticket sin NIF, fines propios…)' : `${x} %` }))} />
          </div>
          <p className="flex justify-between rounded-xl bg-slate-50 px-4 py-3 text-lg font-bold"><span>A pagar</span><Cantidad c={t.total} /></p>
        </div>
      </div>
    </Hoja>
  );
}
