import { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Landmark, Sparkles, Undo2, Upload } from 'lucide-react';
import { cn } from '../../utils/cn';
import { Aviso, Boton, Cantidad, Chapa, Eleccion, Espera, Hoja, Importe, Panel, Pestanas, Titulo, Vacio, useAccion } from './piezas';
import { leerHoja, llamar, textoDe, type Estado, type MovimientoBanco, type Pendiente, type Prestamo } from './api';
import { esN43, leerFilas, leerN43 } from '../../utils/contabilidad/extracto';
import { CATEGORIAS_BANCO } from '../../utils/contabilidad/cuentas';
import { cuadro, retencionDe } from '../../utils/contabilidad/prestamos';
import { corta } from '../../utils/contabilidad/fechas';
import { euros } from '../../utils/contabilidad/dinero';

const TEXTO_CAT: Record<string, string> = { ...Object.fromEntries(CATEGORIAS_BANCO.map(c => [c.id, c.texto])), prestamo: 'Préstamo' };
export default function BancoVista({ estado, anio, recargar }: { estado: Estado; anio: number; recargar: () => void }) {
  const [d, setD] = useState<{ movimientos: MovimientoBanco[]; pendientes: Pendiente[] } | null>(null), [ver, setVer] = useState<'pendiente' | 'todos'>('pendiente'), [abierto, setAbierto] = useState<MovimientoBanco | null>(null), [dicho, setDicho] = useState('');
  const { ocupado, error, setError, hacer } = useAccion(), elegir = useRef<HTMLInputElement>(null);
  const cargar = useCallback(() => llamar(`/movimientos?anio=${anio}`).then(setD).catch(e => setError(e.message)), [anio, setError]);
  useEffect(() => { setD(null); void cargar(); }, [cargar]);
  const subir = (f: File) => hacer('subir', async () => {
    setDicho(''); let l;
    if (/\.(n43|q43|aeb|txt|csb)$/i.test(f.name)) { const t = await textoDe(f); l = esN43(t) ? leerN43(t) : leerFilas(await leerHoja(f)); } else l = leerFilas(await leerHoja(f));
    if (!l.movimientos.length) throw new Error('El archivo no trae ningún movimiento.');
    if (l.cuadra === false) throw new Error('Los saldos del extracto no cuadran entre sí: falta o sobra algún movimiento. Vuelve a descargarlo del banco.');
    const r = await llamar<{ nuevos: number; repetidos: number; anteriores: number }>('/movimientos/importar', 'POST', { iban4: l.iban4, movimientos: l.movimientos });
    setDicho(`${r.nuevos} movimientos nuevos${r.repetidos ? `, ${r.repetidos} ya estaban` : ''}${r.anteriores ? `, ${r.anteriores} de antes del ${corta(estado.ajustes.inicio)} se han dejado fuera, porque son de los libros de la asesoría` : ''}${l.saltadas ? `. ${l.saltadas} filas sin fecha o importe se han dejado fuera: revísalas` : ''}.`); await cargar(); recargar();
  });
  const pend = d?.movimientos.filter(m => m.estado === 'pendiente') || [], lista = ver === 'pendiente' ? pend : d?.movimientos || [];
  return (
    <>
      <Titulo detalle="Cada movimiento del banco, con la factura, el préstamo o el gasto del que viene." acciones={<>
        <input ref={elegir} type="file" accept=".xls,.xlsx,.csv,.txt,.n43,.q43,.aeb" className="hidden" onChange={e => { const f = e.target.files?.[0]; if (f) void subir(f); e.target.value = ''; }} />
        {!!pend.length && <Boton tono="outline" cargando={ocupado === 'solo'} onClick={() => hacer('solo', async () => { const r = await llamar('/movimientos/solo', 'POST', {}); setDicho(r.hechos ? `${r.hechos} cuadrados. Quedan ${r.quedan} por mirar.` : 'Ninguno es lo bastante claro: hay que mirarlos uno a uno.'); await cargar(); })}><Sparkles className="h-4 w-4" /> Cuadrar los claros</Boton>}
        <Boton cargando={ocupado === 'subir'} onClick={() => elegir.current?.click()}><Upload className="h-4 w-4" /> Subir extracto</Boton></>}>Banco</Titulo>
      {error && <Aviso tono="rojo" className="mb-4">{error}</Aviso>}{dicho && <Aviso tono="verde" className="mb-4">{dicho}</Aviso>}
      {!!estado.bancos.length && <div className="mb-5 flex flex-wrap gap-3">{estado.bancos.map(b => <div key={b.id} className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3"><Landmark className="h-5 w-5 text-slate-400" /><div><p className="text-xs text-slate-500">{b.nombre}{b.hasta && ` · hasta ${corta(b.hasta)}`}</p><p className="text-lg font-bold">{b.saldo === null ? '—' : <Cantidad c={b.saldo} />}</p></div></div>)}</div>}
      <Pestanas valor={ver} cambiar={setVer} opciones={[{ id: 'pendiente', texto: 'Por cuadrar', n: pend.length }, { id: 'todos', texto: `Todos ${anio}`, n: d?.movimientos.length }]} />
      <Panel>{!d ? <Espera /> : !lista.length ? <Vacio>{d.movimientos.length ? 'Todo cuadrado.' : 'En la web del banco, descarga los movimientos en Excel y súbelos aquí.'}</Vacio> : <ul>{lista.map(m => {
        const p = m.propuestas?.[0], f = p && d.pendientes.find(x => x.id === p.id), cat = !f && m.sugerida ? CATEGORIAS_BANCO.find(c => c.id === m.sugerida) : null;
        return (
          <li key={m.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-slate-100 px-4 py-3 first:border-0">
            <span className="w-20 shrink-0 text-sm text-slate-500">{corta(m.fecha)}</span>
            <div className="order-3 min-w-40 basis-full sm:order-none sm:flex-1 sm:basis-0"><p className="text-sm text-slate-900">{m.concepto}</p>
              {m.estado === 'cuadrado' ? <p className="mt-0.5 flex items-center gap-1 text-xs text-emerald-800"><Check className="h-3.5 w-3.5" />{[...(m.facturas || []).map(x => `${x.nombre} ${x.numero || ''}`), ...(m.prestamos || []).map(x => `Préstamo de ${x.nombre}`), !m.prestamos && m.categoria ? TEXTO_CAT[m.categoria] : ''].filter(Boolean).join(' · ')}</p>
                : f ? <p className="mt-0.5 text-xs text-slate-500">¿{f.nombre} {f.numero}? ({p!.motivo})</p> : cat ? <p className="mt-0.5 text-xs text-slate-500">¿{cat.texto}?</p> : null}</div>
            <Cantidad c={m.importe} className={cn('ml-auto text-sm font-semibold sm:ml-0', m.importe > 0 && 'text-emerald-800')} />
            <div className="order-4 flex w-full justify-end gap-2 sm:order-none sm:w-auto">{m.estado === 'cuadrado' ? <Boton tono="ghost" aria-label="Deshacer" title="Deshacer" cargando={ocupado === m.id} onClick={() => hacer(m.id, async () => { await llamar(`/movimientos/${m.id}/deshacer`, 'POST', {}); await cargar(); })}><Undo2 className="h-4 w-4" /></Boton> : <>
              {(f || cat) && <Boton tono="outline" cargando={ocupado === m.id} onClick={() => hacer(m.id, async () => { await llamar(`/movimientos/${m.id}/cuadrar`, 'POST', f ? { facturas: [f.id] } : { categoria: cat!.id }); await cargar(); })}>Sí, es eso</Boton>}
              <Boton tono={f || cat ? 'ghost' : 'outline'} onClick={() => setAbierto(m)}>{f || cat ? 'Es otra cosa' : 'Cuadrar'}</Boton></>}</div>
          </li>);
      })}</ul>}</Panel>
      {abierto && d && <Cuadrar m={abierto} pendientes={d.pendientes} cerrar={() => setAbierto(null)} hecho={() => { setAbierto(null); void cargar(); }} />}
    </>
  );
}
function Cuadrar({ m, pendientes, cerrar, hecho }: { m: MovimientoBanco; pendientes: Pendiente[]; cerrar: () => void; hecho: () => void }) {
  const [modo, setModo] = useState<'facturas' | 'prestamo' | 'otro'>(pendientes.some(p => Math.sign(p.tipo === 'emitida' ? p.pendiente : -p.pendiente) === Math.sign(m.importe)) ? 'facturas' : 'otro'), [ids, setIds] = useState<string[]>([]), [cat, setCat] = useState('');
  const [prestamos, setPrestamos] = useState<Prestamo[] | null>(null), [pid, setPid] = useState(''), [x, setX] = useState({ capital: 0, interes: 0, retencion: 0 }), { ocupado, error, hacer, setError } = useAccion();
  useEffect(() => { if (modo === 'prestamo' && !prestamos) llamar<{ prestamos: Prestamo[] }>('/prestamos').then(r => setPrestamos(r.prestamos)).catch(e => setError(e.message)); }, [modo, prestamos, setError]);
  const signo = (p: Pendiente) => (p.tipo === 'emitida' ? 1 : -1) * p.pendiente, suma = pendientes.filter(p => ids.includes(p.id)).reduce((s, p) => s + signo(p), 0), resto = m.importe - suma;
  const parcial = ids.length === 1 && Math.sign(suma) === Math.sign(m.importe) && Math.abs(m.importe) < Math.abs(suma);
  const cats = CATEGORIAS_BANCO.filter(c => !c.signo || c.signo === Math.sign(m.importe)), utiles = (prestamos || []).filter(p => p.pendiente > 0 && (p.sentido === 'recibido' ? m.importe < 0 : m.importe > 0));
  const elegirPrestamo = (id: string) => {
    setPid(id); const p = utiles.find(y => y.id === id); if (!p) return;
    // First guess: the next instalment if it adds up; if not, all of it as capital, for the person to split.
    const c = cuadro({ principal: p.principal, interes: p.interes, inicio: p.inicio, meses: p.meses, cada: p.cada, metodo: p.metodo })[p.pagos.length], total = Math.abs(m.importe);
    const ret = c && p.sentido === 'recibido' ? retencionDe(c.interes, p.retencion) : 0;
    setX(c && c.capital + c.interes - ret === total ? { capital: c.capital, interes: c.interes, retencion: ret } : { capital: Math.min(total, p.pendiente), interes: 0, retencion: 0 });
  };
  const prestamo = utiles.find(p => p.id === pid), neto = x.capital + x.interes - x.retencion;
  return (
    <Hoja titulo={`${corta(m.fecha)} · ${euros(m.importe)}`} cerrar={cerrar} pie={<Boton cargando={ocupado === 'ok'} disabled={modo === 'facturas' ? !ids.length || (!!resto && !parcial && !cat) : modo === 'otro' ? !cat : !pid || neto !== Math.abs(m.importe)} onClick={() => hacer('ok', async () => { await llamar(`/movimientos/${m.id}/cuadrar`, 'POST', modo === 'facturas' ? { facturas: ids, ...(resto && !parcial ? { categoria: cat } : {}) } : modo === 'otro' ? { categoria: cat } : { prestamo: { id: pid, ...x } }); hecho(); })}>Cuadrar</Boton>}>
      <p className="mb-4 text-sm text-slate-700">{m.concepto}</p>{error && <Aviso tono="rojo" className="mb-4">{error}</Aviso>}
      <Pestanas valor={modo} cambiar={v => { setModo(v); setCat(''); }} opciones={[{ id: 'facturas', texto: 'Una o varias facturas' }, { id: 'prestamo', texto: 'Un préstamo' }, { id: 'otro', texto: 'Otra cosa' }]} />
      {modo === 'facturas' && (pendientes.length ? <><ul className="max-h-72 overflow-y-auto rounded-xl border border-slate-200">{pendientes.map(p => ({ p, q: Math.abs(signo(p) - m.importe) })).sort((a, b) => a.q - b.q).map(({ p }) => (
        <li key={p.id} className="border-t border-slate-100 first:border-0"><label className="flex cursor-pointer items-center gap-3 px-3 py-2.5 text-sm hover:bg-slate-50"><input type="checkbox" className="h-4 w-4 accent-emerald-700" checked={ids.includes(p.id)} onChange={e => setIds(l => (e.target.checked ? [...l, p.id] : l.filter(y => y !== p.id)))} /><span className="flex-1">{p.nombre} <span className="text-slate-500">{p.numero} · {corta(p.fecha)}</span></span><Cantidad c={signo(p)} /></label></li>))}</ul>
        {!!ids.length && !!resto && (parcial ? <Aviso tono="azul" className="mt-3">Es un pago a cuenta: quedarán {euros(Math.abs(suma) - Math.abs(m.importe))} pendientes.</Aviso> : <Eleccion className="mt-3" texto={`Diferencia de ${euros(resto)}: ¿qué es?`} valor={cat} cambiar={setCat} opciones={[{ id: '', texto: 'Elige' }, ...CATEGORIAS_BANCO.filter(c => !c.signo || c.signo === Math.sign(resto))]} />)}</> : <Vacio>No hay facturas pendientes de cobrar o pagar.</Vacio>)}
      {modo === 'otro' && <Eleccion texto="Qué es" valor={cat} cambiar={setCat} opciones={[{ id: '', texto: 'Elige' }, ...cats]} ayuda="Si es un gasto con factura, súbela en Facturas y vuelve: sin factura no se deduce el IVA." />}
      {modo === 'prestamo' && (!prestamos ? <Espera /> : !utiles.length ? <Vacio>No hay préstamos con capital pendiente que encajen. Si es dinero que acaba de entrar, da de alta el préstamo y elige «Otra cosa: entrada de un préstamo nuevo».</Vacio> : <div className="space-y-3">
        <Eleccion texto="Préstamo" valor={pid} cambiar={elegirPrestamo} opciones={[{ id: '', texto: 'Elige' }, ...utiles.map(p => ({ id: p.id, texto: `${p.nombre}${p.proyecto ? ` · ${p.proyecto}` : ''} (quedan ${euros(p.pendiente)})` }))]} />
        {prestamo && <><div className="grid gap-3 sm:grid-cols-3"><Importe texto="Capital" valor={x.capital} cambiar={capital => setX({ ...x, capital })} /><Importe texto="Intereses brutos" valor={x.interes} cambiar={interes => setX({ ...x, interes, retencion: prestamo.sentido === 'recibido' ? retencionDe(interes, prestamo.retencion) : 0 })} /><Importe texto="Retención" valor={x.retencion} cambiar={retencion => setX({ ...x, retencion })} /></div>
          {neto !== Math.abs(m.importe) && <Aviso>Suma {euros(neto)} y el movimiento es de {euros(Math.abs(m.importe))}. <button type="button" className="font-semibold underline" onClick={() => setX({ ...x, capital: Math.max(0, Math.abs(m.importe) - x.interes + x.retencion) })}>Ajustar el capital</button></Aviso>}</>}</div>)}
    </Hoja>
  );
}
