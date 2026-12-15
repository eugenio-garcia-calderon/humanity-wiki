// Writing an invoice, and what can be done with it once issued.
import { useMemo, useState } from 'react';
import { Copy, Download, ExternalLink, Mail, Plus, Send, Trash2 } from 'lucide-react';
import { Aviso, Boton, Cantidad, Chapa, Eleccion, Entrada, Hoja, Importe, useAccion } from './piezas';
import { llamar, urlArchivo, type Contraparte, type Estado, type Factura } from './api';
import { limpiarNif, nifValido, REGIMENES, TIPOS_IVA, totales, type Linea, type Regimen } from '../../utils/contabilidad/facturas';
import { INGRESOS, NOMBRE_CUENTA } from '../../utils/contabilidad/cuentas';
import { corta, hoy } from '../../utils/contabilidad/fechas';
import { euros, numero } from '../../utils/contabilidad/dinero';

const VACIA: Contraparte = { nombre: '', nif: '', pais: 'ES', direccion: '', email: '' };
export function EditorEmitida({ estado, inicial, cerrar, guardada }: { estado: Estado; inicial: Factura | null; cerrar: () => void; guardada: (f: Factura, avisos?: string[]) => void }) {
  const copia = inicial && inicial.estado !== 'borrador';
  const [id, setId] = useState(inicial && !copia ? inicial.id : ''), [c, setC] = useState<Contraparte>(inicial ? { ...VACIA, ...inicial.contraparte } : VACIA), [fecha, setFecha] = useState(inicial && !copia ? inicial.fecha : hoy()), [vence, setVence] = useState(inicial && !copia ? inicial.vencimiento || '' : '');
  const [regimen, setRegimen] = useState<Regimen>(inicial?.regimen || 'interior'), [cuenta, setCuenta] = useState(inicial?.cuenta || '705'), [actividad, setActividad] = useState(inicial?.actividad || 'economica'), [ret, setRet] = useState(String(inicial?.retencion_pct || 0));
  const [lineas, setLineas] = useState<Linea[]>(inicial?.lineas?.length ? inicial.lineas : [{ concepto: '', cantidad: 1, precio: 0, iva: 21 }]), [seguro, setSeguro] = useState(false);
  const rectifica = !!inicial?.rectifica_id && !copia, { ocupado, error, hacer } = useAccion();
  const t = useMemo(() => totales(lineas.map(l => ({ ...l, cantidad: Number.isFinite(l.cantidad) ? l.cantidad : 0 })), regimen, Number(ret) || 0), [lineas, regimen, ret]);
  const linea = (i: number, x: Partial<Linea>) => setLineas(l => l.map((y, j) => (j === i ? { ...y, ...x } : y)));
  const elegir = (nombre: string) => { const k = estado.contactos.find(x => x.nombre === nombre); setC(k ? { nombre: k.nombre, nif: k.nif || '', pais: k.pais, direccion: k.direccion || '', email: k.email || '' } : { ...c, nombre }); };
  const guardar = async () => { const r = await llamar<{ factura: Factura }>('/facturas/emitidas', 'POST', { id: id || undefined, contraparte: c, fecha, vencimiento: vence || null, regimen, cuenta, actividad, retencion_pct: Number(ret) || 0, lineas, notas: inicial?.notas }); setId(r.factura.id); return r.factura; };
  const datos = estado.ajustes.entidad, faltan = !datos.nombre || !datos.nif || !datos.direccion, antes = fecha < estado.ajustes.inicio;
  return (
    <Hoja titulo={rectifica ? 'Factura rectificativa' : id ? 'Borrador de factura' : 'Nueva factura'} cerrar={cerrar} ancho="max-w-4xl" pie={seguro ? <>
      <p className="mr-auto max-w-md text-sm text-slate-700">Se va a emitir por <b>{euros(t.total)}</b> a {c.nombre || 'el cliente'}. Después no se puede cambiar ni borrar: solo rectificar.</p>
      <Boton tono="ghost" onClick={() => setSeguro(false)}>Volver</Boton>
      <Boton cargando={ocupado === 'emitir'} onClick={() => hacer('emitir', async () => { const f = rectifica ? inicial! : await guardar(); const r = await llamar<{ factura: Factura; avisos: string[] }>(`/facturas/${f.id}/emitir`, 'POST', {}); guardada(r.factura, r.avisos); })}>Sí, emitir</Boton>
    </> : <>
      {(id || rectifica) && <a href={urlArchivo(id || inicial!.id)} target="_blank" rel="noreferrer" className="mr-auto text-sm font-semibold text-emerald-800 hover:underline">Ver el borrador guardado en PDF</a>}
      {!rectifica && <Boton tono="outline" cargando={ocupado === 'guardar'} onClick={() => hacer('guardar', async () => { guardada(await guardar()); })}>Guardar borrador</Boton>}
      <Boton disabled={faltan || antes} onClick={() => setSeguro(true)}><Send className="h-4 w-4" /> Emitir factura</Boton>
    </>}>
      {error && <Aviso tono="rojo" className="mb-4">{error}</Aviso>}
      {faltan && <Aviso className="mb-4">Para emitir, completa antes en Ajustes el nombre, el NIF y la dirección de la asociación. Mientras tanto puedes guardar borradores.</Aviso>}
      {antes && <Aviso className="mb-4">Aquí se emite desde el {corta(estado.ajustes.inicio)}, que es cuando empiezan los libros. Hasta entonces, las facturas se siguen haciendo como ahora, para que la asesoría las tenga todas. Puedes dejar esta en borrador.</Aviso>}
      {rectifica && <Aviso tono="azul" className="mb-4">Anula entera la factura original. Motivo: {inicial!.notas}. Si hay que cobrar otro importe, emite después una factura normal.</Aviso>}
      <fieldset disabled={rectifica || seguro} className="space-y-5">
        <div className="grid gap-3 sm:grid-cols-6">
          <Entrada className="sm:col-span-3" texto="Cliente" valor={c.nombre} cambiar={elegir} list="conta-clientes" autoComplete="off" placeholder="Nombre o razón social" />
          <datalist id="conta-clientes">{estado.contactos.map(x => <option key={x.id} value={x.nombre} />)}</datalist>
          <Entrada className="sm:col-span-2" texto="NIF" valor={c.nif} cambiar={nif => setC({ ...c, nif })} ayuda={c.nif && c.pais === 'ES' && !nifValido(limpiarNif(c.nif)) ? <span className="text-red-700">No es un NIF válido</span> : undefined} />
          <Entrada texto="País" valor={c.pais} maxLength={2} cambiar={p => setC({ ...c, pais: p.toUpperCase() })} />
          <Entrada className="sm:col-span-4" texto="Dirección completa" valor={c.direccion} cambiar={direccion => setC({ ...c, direccion })} placeholder="Calle, número, código postal, ciudad" />
          <Entrada className="sm:col-span-2" texto="Correo (para enviársela)" type="email" valor={c.email} cambiar={email => setC({ ...c, email })} />
        </div>
        <div className="grid gap-3 sm:grid-cols-4">
          <Entrada texto="Fecha" type="date" valor={fecha} max={hoy()} cambiar={setFecha} /><Entrada texto="Vencimiento" type="date" valor={vence} cambiar={setVence} />
          <Eleccion className="sm:col-span-2" texto="IVA" valor={regimen} cambiar={v => setRegimen(v as Regimen)} opciones={REGIMENES} ayuda={REGIMENES.find(r => r.id === regimen)?.ayudaEmitida} />
        </div>
        <div className="rounded-xl border border-slate-200">
          {lineas.map((l, i) => (
            <div key={i} className="grid grid-cols-12 items-end gap-2 border-b border-slate-100 p-3 last:border-0">
              <Entrada className="col-span-12 sm:col-span-4" texto="Concepto" valor={l.concepto} cambiar={concepto => linea(i, { concepto })} />
              <Entrada className="col-span-3 sm:col-span-1" texto="Cant." type="number" step="any" valor={String(Number.isFinite(l.cantidad) ? l.cantidad : '')} cambiar={v => linea(i, { cantidad: v === '' ? NaN : Number(v) })} />
              <Importe className="col-span-5 sm:col-span-2" texto="Precio sin IVA" valor={l.precio} cambiar={precio => linea(i, { precio })} />
              <Eleccion className="col-span-4 sm:col-span-2" texto="IVA" valor={String(l.iva)} disabled={regimen !== 'interior'} cambiar={v => linea(i, { iva: Number(v) })} opciones={TIPOS_IVA.map(x => ({ id: String(x), texto: `${x} %` }))} />
              <p className="col-span-10 pb-2 text-right text-sm font-semibold tabular-nums sm:col-span-2">{numero(Math.round((l.cantidad || 0) * l.precio))} €</p>
              <button type="button" aria-label="Quitar línea" disabled={lineas.length === 1} onClick={() => setLineas(x => x.filter((_, j) => j !== i))} className="col-span-2 justify-self-end rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-700 disabled:opacity-30 sm:col-span-1"><Trash2 className="h-4 w-4" /></button>
            </div>))}
          {!rectifica && <div className="p-2"><Boton tono="ghost" onClick={() => setLineas(l => [...l, { concepto: '', cantidad: 1, precio: 0, iva: 21 }])}><Plus className="h-4 w-4" /> Añadir línea</Boton></div>}
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="grid content-start gap-3">
            <Eleccion texto="Qué ingreso es" valor={cuenta} cambiar={setCuenta} opciones={INGRESOS.map(x => ({ id: x, texto: NOMBRE_CUENTA[x] }))} />
            <Eleccion texto="Para el Impuesto sobre Sociedades" valor={actividad} cambiar={v => setActividad(v as any)} opciones={[{ id: 'economica', texto: 'Actividad económica (ventas, servicios)' }, { id: 'propia', texto: 'Fines propios (cuotas, donaciones)' }]} />
            <Eleccion texto="Retención de IRPF que aplica el cliente" valor={ret} cambiar={setRet} opciones={['0', '7', '15', '19'].map(x => ({ id: x, texto: x === '0' ? 'Ninguna (lo normal en una asociación)' : `${x} %` }))} />
          </div>
          <dl className="content-start space-y-1.5 rounded-xl bg-slate-50 p-4 text-sm">
            <div className="flex justify-between"><dt>Base imponible</dt><dd><Cantidad c={t.base} /></dd></div>
            {regimen === 'interior' && t.desglose.map(d => <div key={d.tipo} className="flex justify-between text-slate-600"><dt>IVA {d.tipo} %</dt><dd><Cantidad c={d.cuota} /></dd></div>)}
            {!!t.retencion && <div className="flex justify-between text-slate-600"><dt>Retención {ret} %</dt><dd><Cantidad c={-t.retencion} /></dd></div>}
            <div className="flex justify-between border-t border-slate-200 pt-2 text-lg font-bold"><dt>Total</dt><dd><Cantidad c={t.total} /></dd></div>
          </dl>
        </div>
      </fieldset>
    </Hoja>
  );
}

export function FichaFactura({ f, estado, cerrar, cambiada, duplicar, rectificar }: { f: Factura; estado: Estado; cerrar: () => void; cambiada: (f: Factura | null, avisos?: string[]) => void; duplicar: () => void; rectificar: (f: Factura) => void }) {
  const { ocupado, error, hacer } = useAccion(), emitida = f.tipo === 'emitida', queda = f.total - f.pagado;
  const [modo, setModo] = useState<'' | 'correo' | 'rectificar' | 'cobro' | 'anular'>(''), [para, setPara] = useState(f.contraparte.email || estado.contactos.find(c => c.id === f.contraparte.id)?.email || ''), [motivo, setMotivo] = useState(''), [fecha, setFecha] = useState(hoy()), [desde, setDesde] = useState('caja'), [dicho, setDicho] = useState('');
  const dato = (k: string, v: React.ReactNode) => <div><dt className="text-xs font-semibold text-slate-500">{k}</dt><dd className="mt-0.5 text-slate-900">{v || '—'}</dd></div>;
  return (
    <Hoja titulo={`${emitida ? 'Factura emitida' : 'Factura recibida'} ${f.numero || ''}`} cerrar={cerrar} ancho={f.con_archivo ? 'max-w-6xl' : 'max-w-3xl'}>
      <div className={f.con_archivo ? 'grid gap-6 lg:grid-cols-2' : ''}>
        <div className="space-y-4">
          {error && <Aviso tono="rojo">{error}</Aviso>}{dicho && <Aviso tono="verde">{dicho}</Aviso>}
          <div className="flex items-start justify-between gap-4"><div><p className="text-lg font-bold text-slate-900">{f.contraparte.nombre}</p><p className="text-sm text-slate-600">{f.contraparte.nif}{f.contraparte.direccion && ` · ${f.contraparte.direccion}`}</p></div><div className="text-right"><p className="text-2xl font-bold"><Cantidad c={f.total} /></p><EstadoPago f={f} /></div></div>
          <dl className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-4 text-sm sm:grid-cols-3">
            {dato('Fecha', corta(f.fecha))}{dato('Trimestre del IVA', `${Math.ceil(Number(f.fecha_iva.slice(5, 7)) / 3)}.º de ${f.fecha_iva.slice(0, 4)}`)}{dato('Vencimiento', corta(f.vencimiento))}
            {dato('Base', <Cantidad c={f.base} />)}{dato('IVA', <Cantidad c={f.iva} />)}{dato('Retención', f.retencion ? <Cantidad c={-f.retencion} /> : '')}
            {dato(emitida ? 'Ingreso' : 'Gasto', estado.cuentas.find(c => c.codigo === f.cuenta)?.nombre || f.cuenta)}{dato('Actividad', f.actividad === 'economica' ? 'Económica' : 'Fines propios')}{!emitida && dato('IVA deducible', `${f.deducible} %`)}
          </dl>
          <p className="text-sm text-slate-700">{f.concepto}</p>{f.notas && <p className="text-sm text-slate-500">{f.notas}</p>}
          <div className="flex flex-wrap gap-2">
            {f.con_archivo && <a href={urlArchivo(f.id, true)} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"><Download className="h-4 w-4" /> Descargar</a>}
            {f.drive_url ? <a href={f.drive_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"><ExternalLink className="h-4 w-4" /> Ver en Drive</a> : estado.conexiones.drive && f.con_archivo && <Boton tono="outline" cargando={ocupado === 'drive'} onClick={() => hacer('drive', async () => cambiada((await llamar(`/facturas/${f.id}/drive`, 'POST', {})).factura))}>Guardar en Drive</Boton>}
            {emitida && <Boton tono="outline" onClick={() => setModo(modo === 'correo' ? '' : 'correo')}><Mail className="h-4 w-4" /> Enviar por correo</Boton>}
            {emitida && <Boton tono="outline" onClick={duplicar}><Copy className="h-4 w-4" /> Duplicar</Boton>}
            {!!queda && f.estado === 'registrada' && <Boton tono="outline" onClick={() => setModo(modo === 'cobro' ? '' : 'cobro')}>{emitida ? 'Cobrada en efectivo' : 'Pagada sin el banco'}</Boton>}
            {emitida && !f.rectifica_id && <Boton tono="peligro" onClick={() => setModo(modo === 'rectificar' ? '' : 'rectificar')}>Rectificar</Boton>}
            {!emitida && f.estado === 'registrada' && <Boton tono="peligro" onClick={() => setModo(modo === 'anular' ? '' : 'anular')}>Anular</Boton>}
          </div>
          {modo === 'correo' && <div className="space-y-3 rounded-xl border border-slate-200 p-4"><Entrada texto="Se enviará a" type="email" valor={para} cambiar={setPara} /><Boton cargando={ocupado === 'correo'} disabled={!para} onClick={() => hacer('correo', async () => { await llamar(`/facturas/${f.id}/correo`, 'POST', { para }); setDicho(`Enviada a ${para}.`); setModo(''); })}>Enviar la factura</Boton></div>}
          {modo === 'rectificar' && <div className="space-y-3 rounded-xl border border-slate-200 p-4"><Entrada texto="Motivo de la rectificación" valor={motivo} cambiar={setMotivo} placeholder="Importe equivocado, devolución…" /><Boton cargando={ocupado === 'rect'} disabled={!motivo.trim()} onClick={() => hacer('rect', async () => rectificar((await llamar(`/facturas/${f.id}/rectificar`, 'POST', { motivo })).factura))}>Preparar la rectificativa</Boton></div>}
          {modo === 'cobro' && <div className="grid items-end gap-3 rounded-xl border border-slate-200 p-4 sm:grid-cols-3"><Entrada texto="Fecha" type="date" valor={fecha} cambiar={setFecha} /><Eleccion texto="Con qué" valor={desde} cambiar={setDesde} opciones={[{ id: 'caja', texto: 'Efectivo de la caja' }, { id: 'socio', texto: emitida ? 'La cobró una persona del equipo' : 'La pagó una persona del equipo' }]} /><Boton cargando={ocupado === 'cobro'} onClick={() => hacer('cobro', async () => cambiada((await llamar(`/facturas/${f.id}/cobro`, 'POST', { fecha, desde })).factura))}>Apuntar {euros(Math.abs(queda))}</Boton></div>}
          {modo === 'anular' && <Aviso tono="rojo">La factura deja de contar en los libros y en el IVA. <Boton tono="peligro" className="ml-2 bg-white" cargando={ocupado === 'anular'} onClick={() => hacer('anular', async () => { await llamar(`/facturas/${f.id}`, 'DELETE'); cambiada(null); })}>Sí, anularla</Boton></Aviso>}
          {!!f.pagado && <button type="button" className="text-xs font-semibold text-slate-500 underline" onClick={() => hacer('quitar', async () => cambiada((await llamar(`/facturas/${f.id}/cobro`, 'DELETE')).factura))}>Quitar el pago apuntado a mano</button>}
          {emitida && f.vf && <div className="rounded-xl border border-slate-200 p-4 text-sm"><p className="font-semibold text-slate-900">Registro de facturación</p>
            <p className="mt-1 text-slate-600">{f.vf.estado === 'enviado' ? `Hacienda la tiene. Código ${f.vf.csv || '—'}.` : f.vf.estado === 'rechazado' ? `Hacienda la ha rechazado: ${f.vf.error}` : 'Guardado y encadenado con la anterior. No se ha enviado a Hacienda.'}</p>
            {f.vf.prueba && <p className="mt-1 text-slate-600">Prueba: {f.vf.prueba.aceptada ? 'aceptada por el entorno de pruebas de Hacienda' : `rechazada (${f.vf.prueba.error || f.vf.prueba.estado})`}.</p>}
            <p className="mt-1 break-all font-mono text-[10px] text-slate-400">{f.vf.huella}</p>
            {estado.ajustes.verifactu !== 'apagado' && f.vf.estado !== 'enviado' && <Boton className="mt-3" tono="outline" cargando={ocupado === 'aeat'} onClick={() => hacer('aeat', async () => cambiada((await llamar(`/facturas/${f.id}/hacienda`, 'POST', {})).factura))}>{estado.ajustes.verifactu === 'real' ? 'Enviar a Hacienda' : 'Enviar al entorno de pruebas'}</Boton>}</div>}
        </div>
        {f.con_archivo && <div className="min-h-[60vh] overflow-hidden rounded-xl border border-slate-200 bg-slate-100">{/\.(jpg|png|webp)$/.test(f.archivo_nombre || '') ? <img src={urlArchivo(f.id)} alt="Factura" className="w-full" /> : <iframe title="Factura" src={urlArchivo(f.id)} className="h-full min-h-[60vh] w-full" />}</div>}
      </div>
    </Hoja>
  );
}
export function EstadoPago({ f }: { f: Factura }) {
  if (f.estado === 'borrador') return <Chapa>Borrador</Chapa>;
  if (f.estado === 'anulada') return <Chapa>Anulada</Chapa>;
  const queda = f.total - f.pagado;
  if (!queda) return <Chapa tono="verde">{f.tipo === 'emitida' ? 'Cobrada' : 'Pagada'}</Chapa>;
  if (f.total < 0) return <Chapa tono="ambar">{f.tipo === 'emitida' ? 'Por devolver' : 'Nos lo deben'}</Chapa>;
  if (f.pagado) return <Chapa tono="ambar">Faltan {euros(Math.abs(queda))}</Chapa>;
  if (f.vencimiento && f.vencimiento < hoy()) return <Chapa tono="rojo">Vencida</Chapa>;
  return <Chapa tono="ambar">{f.tipo === 'emitida' ? 'Por cobrar' : 'Por pagar'}</Chapa>;
}
