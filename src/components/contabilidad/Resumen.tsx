import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Aviso, Cantidad, Espera, Panel, Titulo, Vacio } from './piezas';
import { llamar, type Estado, type Factura, type Impuestos, type Prestamo } from './api';
import { EstadoModelo, finDe, periodoTexto } from './Impuestos';
import { PASOS } from '../../utils/contabilidad/pasos';
import { anioDe, corta, hoy, trimestreDe } from '../../utils/contabilidad/fechas';
import { euros } from '../../utils/contabilidad/dinero';

export default function Resumen({ estado, anio }: { estado: Estado; anio: number }) {
  const [d, setD] = useState<{ f: Factura[]; i: Impuestos[]; p: Prestamo[]; sin: number } | null>(null), [error, setError] = useState('');
  useEffect(() => {
    let vivo = true; setD(null);
    Promise.all([llamar<{ facturas: Factura[] }>(`/facturas?anio=${anio}`), llamar<Impuestos>(`/impuestos?anio=${anioDe(hoy()) - 1}`), llamar<Impuestos>(`/impuestos?anio=${anioDe(hoy())}`), llamar<{ prestamos: Prestamo[] }>('/prestamos'), llamar<{ movimientos: Array<{ estado: string }> }>(`/movimientos?anio=${anio}`)])
      .then(([f, i0, i1, p, m]) => { if (vivo) setD({ f: f.facturas.filter(x => x.estado === 'registrada'), i: [i0, i1], p: p.prestamos, sin: m.movimientos.filter(x => x.estado === 'pendiente').length }); }).catch(e => vivo && setError(e.message));
    return () => { vivo = false; };
  }, [anio]);
  if (error) return <Aviso tono="rojo">{error}</Aviso>; if (!d) return <Espera />;
  const deAnio = d.f.filter(x => anioDe(x.fecha) === anio), suma = (l: Factura[], g: (f: Factura) => number) => l.reduce((s, f) => s + g(f), 0), em = deAnio.filter(x => x.tipo === 'emitida'), re = deAnio.filter(x => x.tipo === 'recibida');
  const cobrar = suma(em, f => f.total - f.pagado), pagar = suma(re, f => f.total - f.pagado), debemos = d.p.filter(p => p.sentido === 'recibido').reduce((s, p) => s + p.pendiente, 0), banco = estado.bancos.reduce((s, b) => s + (b.saldo || 0), 0);
  const proximos = d.i.flatMap(i => i.vencimientos.filter(v => !v.presentado && v.hasta >= hoy()).map(v => ({ v, nuestro: finDe(v) >= i.inicio }))).sort((a, b) => a.v.hasta.localeCompare(b.v.hasta)).slice(0, 6);
  const pasos = PASOS.filter(p => !estado.pasos.find(x => x.id === p.id)?.hecho_at), t = [1, 2, 3, 4].map(k => ({ k, i: suma(em.filter(f => trimestreDe(f.fecha) === k), f => f.base), g: suma(re.filter(f => trimestreDe(f.fecha) === k), f => f.base) })), max = Math.max(1, ...t.flatMap(x => [Math.abs(x.i), Math.abs(x.g)]));
  const cifra = (k: string, c: number, a: string, nota: string) => <Link to={`/contabilidad/${a}`} className="rounded-2xl border border-slate-200 bg-white p-4 hover:border-emerald-600"><p className="text-sm text-slate-600">{k}</p><p className="mt-1 text-2xl font-bold tracking-tight"><Cantidad c={c} /></p><p className="mt-1 text-xs text-slate-500">{nota}</p></Link>;
  return (
    <>
      <Titulo>Resumen {anio}</Titulo>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {cifra('En el banco', banco, 'banco', estado.bancos[0]?.hasta ? `Extracto hasta el ${corta(estado.bancos[0].hasta)}${d.sin ? `, ${d.sin} sin cuadrar` : ''}` : 'Sin extracto todavía')}{cifra('Por cobrar', cobrar, 'facturas', `${em.filter(f => f.total !== f.pagado).length} facturas`)}{cifra('Por pagar a proveedores', pagar, 'facturas', `${re.filter(f => f.total !== f.pagado).length} facturas`)}{cifra('Préstamos que debemos', debemos, 'prestamos', `${d.p.filter(p => p.sentido === 'recibido' && p.pendiente).length} préstamos vivos`)}
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Panel titulo="Próximos impuestos" acciones={<Link to="/contabilidad/impuestos" className="text-sm font-semibold text-emerald-800 hover:underline">Ver todos</Link>}><ul>{proximos.map(({ v, nuestro }) => <li key={`${v.modelo}${v.periodo}${v.ejercicio}`} className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-slate-100 px-4 py-3 text-sm first:border-0"><b className="w-9">{v.modelo}</b><div className="min-w-40 flex-1"><p>{v.titulo}</p><p className="text-xs text-slate-500">{periodoTexto(v.periodo, v.ejercicio)} · hasta el {corta(v.hasta)}{!nuestro && ' · lo presenta la asesoría'}</p></div><EstadoModelo v={v} nuestro={nuestro} /></li>)}</ul></Panel>
        <Panel titulo="Pasos pendientes" acciones={<Link to="/contabilidad/pasos" className="text-sm font-semibold text-emerald-800 hover:underline">Ver los {pasos.length}</Link>}>{pasos.length ? <ol>{pasos.slice(0, 5).map(p => <li key={p.id} className="border-t border-slate-100 first:border-0"><Link to="/contabilidad/pasos" className="flex items-center justify-between gap-3 px-4 py-3 text-sm hover:bg-slate-50">{p.titulo}<ArrowRight className="h-4 w-4 shrink-0 text-slate-400" /></Link></li>)}</ol> : <Vacio>Todo hecho.</Vacio>}</Panel>
        <Panel className="lg:col-span-2" titulo={`Facturado y gastado por trimestre, sin IVA`}>{!deAnio.length ? <Vacio>Aparecerá con las primeras facturas de {anio}.</Vacio> : <div className="grid gap-4 p-4 sm:grid-cols-4">{t.map(x => <div key={x.k}><p className="mb-2 text-xs font-semibold text-slate-500">{x.k}.º trimestre</p>{([['Facturado', x.i, 'bg-emerald-600'], ['Gastado', x.g, 'bg-slate-400']] as const).map(([k, c, color]) => <div key={k} className="mb-2"><div className="flex justify-between text-xs"><span className="text-slate-600">{k}</span><span className="tabular-nums">{euros(c)}</span></div><div className="mt-1 h-2 rounded-full bg-slate-100"><div className={`h-full rounded-full ${color}`} style={{ width: `${(Math.abs(c) / max) * 100}%` }} /></div></div>)}</div>)}</div>}</Panel>
      </div>
    </>
  );
}
