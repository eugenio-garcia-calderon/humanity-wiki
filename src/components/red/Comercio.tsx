import { useMemo, useState } from 'react';
import { Car, Egg, Flame, Home, Leaf, PanelsTopLeft, ShieldCheck, Sun, Trees } from 'lucide-react';
import { CATEGORIAS, MEDIDA, PRODUCTO, PRODUCTOS, PROVEEDOR, fmt, type Categoria, type Producto } from '../../data/redIntercambio';
import { cn } from '../../utils/cn';
import { comprar, comprarOferta, ponerALaVenta, retirarOferta, type Estado } from './api';
import { Accion, Aviso, Campo, EnlaceLuz, Puntos, Seccion, claseEntrada } from './ui';

// The shop (catalogue from the providers), the market between people, and the wallet.

const ICONO: Record<Categoria, typeof Sun> = {
  energia: Sun, olivos: Leaf, aldeas: Home, encinares: Trees, flotas: Car, bosque: Flame, alimentos: Egg, materiales: PanelsTopLeft,
};
const cantidadDe = (p: Producto, unidades: number) => `${fmt(unidades, unidades % 1 ? 2 : 0)} ${MEDIDA[p.medida].corta}`;

export type Comun = { estado: Estado; recargar: () => Promise<void>; pedirCuenta: () => void };

/** Who backs a product: the community or project, its page, and the person who answers for it. */
function Garantia({ p }: { p: Producto }) {
  const v = PROVEEDOR[p.proveedor];
  return (
    <div className="mt-3 rounded-xl bg-stone-50 px-3 py-2 text-[13px] leading-snug text-stone-700">
      <p>{v.pagina ? <EnlaceLuz ruta={v.pagina}>{v.nombre}</EnlaceLuz> : <strong className="font-semibold">{v.nombre}</strong>}{v.lugar ? ` · ${v.lugar}` : ''}</p>
      {v.garante
        ? <p className="mt-0.5 inline-flex items-center gap-1"><ShieldCheck aria-hidden className="h-3.5 w-3.5 text-lime-800" />Garantía: {v.garante.pagina ? <EnlaceLuz ruta={v.garante.pagina}>{v.garante.nombre}</EnlaceLuz> : v.garante.nombre}</p>
        : <p className="mt-0.5 text-stone-500">Persona garante por confirmar</p>}
    </div>
  );
}

function TarjetaProducto({ p, c }: { p: Producto; c: Comun }) {
  const precio = c.estado.precios[p.id];
  const [lotes, setLotes] = useState(1);
  const [ocupado, setOcupado] = useState(false);
  const [msg, setMsg] = useState<{ t: string; bien: boolean } | null>(null);
  const Icono = ICONO[p.categoria];
  const total = precio ? Math.round(precio.total * lotes * 100) / 100 : 0;
  const alcanza = !c.estado.yo || c.estado.yo.puntos >= total;

  const pulsar = async () => {
    if (!c.estado.yo) return c.pedirCuenta();
    setOcupado(true); setMsg(null);
    const r = await comprar(p.id, lotes);
    setOcupado(false);
    if (!r.ok) return setMsg({ t: r.error, bien: false });
    setMsg({ t: `Comprado: ${cantidadDe(p, p.cantidad * lotes)}. Está en tu cartera.`, bien: true });
    await c.recargar();
  };

  return (
    <li className="flex flex-col rounded-2xl border border-stone-200 bg-white p-5">
      <div className="flex items-start gap-3">
        <span aria-hidden className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-lime-100 text-lime-900"><Icono className="h-5 w-5" /></span>
        <div>
          <h3 className="font-semibold leading-snug text-stone-900">{p.nombre}</h3>
          <p className="mt-1 text-sm leading-relaxed text-stone-600">{p.descripcion}</p>
        </div>
      </div>
      <Garantia p={p} />
      <div className="mt-auto pt-4">
        {precio && (
          <p className="text-stone-900"><Puntos n={precio.total} className="text-lg" />
            <span className="ml-2 text-xs text-stone-500">{fmt(precio.valor, precio.valor % 1 ? 2 : 0)} de valor + {fmt(precio.comision, 2)} de comisión</span></p>
        )}
        <div className="mt-3 flex items-center gap-2">
          <label className="sr-only" htmlFor={`lotes-${p.id}`}>Cuántas</label>
          <input id={`lotes-${p.id}`} type="number" min={1} max={100} value={lotes} onChange={e => setLotes(Math.max(1, Math.min(100, Math.floor(Number(e.target.value) || 1))))}
            className={cn(claseEntrada, 'w-16 text-center')} />
          <Accion onClick={pulsar} disabled={ocupado || !alcanza} className="flex-1">
            {!c.estado.yo ? 'Entrar para comprar' : alcanza ? `Comprar por ${fmt(total, total % 1 ? 2 : 0)}` : 'Faltan puntos'}
          </Accion>
        </div>
        <Aviso texto={msg?.t ?? null} bien={msg?.bien} />
      </div>
    </li>
  );
}

export function Tienda({ c }: { c: Comun }) {
  const [cat, setCat] = useState<Categoria | 'todas'>('todas');
  const lista = PRODUCTOS.filter(p => cat === 'todas' || p.categoria === cat);
  return (
    <Seccion titulo="Participaciones de las comunidades"
      entradilla={<>Cada participación es una cantidad de una medida estándar, respaldada por un proyecto de Luz & Humanidad y una persona que responde por ella. El precio es su valor en puntos más un {fmt(c.estado.ajustes.comision * 100)} % de comisión para la red. Los puntos no caducan nunca.</>}>
      <div className="mb-5 flex flex-wrap gap-2" role="group" aria-label="Filtrar por tipo">
        {[{ id: 'todas' as const, nombre: 'Todas' }, ...CATEGORIAS].map(x => (
          <Accion key={x.id} tono="suave" aria-pressed={cat === x.id} onClick={() => setCat(x.id)}
            className={cn('px-3 py-1.5', cat === x.id && 'border-lime-900 bg-lime-900 text-lime-50 hover:bg-lime-900')}>{x.nombre}</Accion>
        ))}
      </div>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{lista.map(p => <TarjetaProducto key={p.id} p={p} c={c} />)}</ul>
    </Seccion>
  );
}

// ── Market between people ──
export function Mercado({ c }: { c: Comun }) {
  const [msg, setMsg] = useState<Record<number, { t: string; bien: boolean }>>({});
  const accion = async (id: number, fn: () => Promise<{ ok: boolean; error?: string }>, bien: string) => {
    const r = await fn();
    setMsg(m => ({ ...m, [id]: { t: r.ok ? bien : (r.error || 'No se ha podido.'), bien: r.ok } }));
    if (r.ok) await c.recargar();
  };
  return (
    <Seccion titulo="Mercado entre personas"
      entradilla={<>Lo que otras personas de la red revenden. Quien vende recibe el precio menos el {fmt(c.estado.ajustes.comision * 100)} % de comisión de la red. Para vender lo tuyo, ve a <strong>Mi cartera</strong>.</>}>
      {c.estado.mercado.length === 0
        ? <p className="rounded-2xl border border-dashed border-stone-300 p-6 text-stone-600">Todavía no hay nada a la venta entre personas. Compra una participación en la tienda y ponla a la venta desde tu cartera: será la primera.</p>
        : <ul className="divide-y divide-stone-200 rounded-2xl border border-stone-200 bg-white">
          {c.estado.mercado.map(o => {
            const p = PRODUCTO[o.producto_id];
            return (
              <li key={o.id} className="flex flex-wrap items-center gap-3 p-4">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-stone-900">{p ? cantidadDe(p, o.unidades) : o.producto_id}</p>
                  <p className="text-sm text-stone-600">{p?.nombre} · vende {o.mia ? 'tú' : o.vendedor}</p>
                  <Aviso texto={msg[o.id]?.t ?? null} bien={msg[o.id]?.bien} />
                </div>
                <Puntos n={o.precio} className="text-stone-900" />
                {o.mia
                  ? <Accion tono="suave" onClick={() => accion(o.id, () => retirarOferta(o.id), 'Retirada: las unidades vuelven a tu cartera.')}>Retirar</Accion>
                  : <Accion onClick={() => c.estado.yo ? accion(o.id, () => comprarOferta(o.id), 'Comprado. Está en tu cartera.') : c.pedirCuenta()}>Comprar</Accion>}
              </li>
            );
          })}
        </ul>}
    </Seccion>
  );
}

// ── Wallet ──
const TIPO_MOV: Record<string, string> = { regalo: 'Regalo de bienvenida', compra: 'Compra en la tienda', compra_mercado: 'Compra en el mercado', venta: 'Venta en el mercado', comision: 'Comisión' };

function Vender({ producto, maximo, c }: { producto: string; maximo: number; c: Comun }) {
  const p = PRODUCTO[producto];
  const sugerido = useMemo(() => {
    const pr = c.estado.precios[producto];
    return pr && p ? Math.round((pr.total / p.cantidad) * maximo * 100) / 100 : 1;
  }, [c.estado.precios, producto, p, maximo]);
  const [abierto, setAbierto] = useState(false);
  const [unidades, setUnidades] = useState(maximo);
  const [precio, setPrecio] = useState(sugerido);
  const [msg, setMsg] = useState<{ t: string; bien: boolean } | null>(null);
  if (!abierto) return <Accion tono="suave" onClick={() => { setAbierto(true); setUnidades(maximo); setPrecio(sugerido); }}>Vender</Accion>;
  const enviar = async () => {
    const r = await ponerALaVenta(producto, unidades, precio);
    if (!r.ok) return setMsg({ t: r.error, bien: false });
    setMsg({ t: 'Puesto a la venta en el mercado.', bien: true }); setAbierto(false); await c.recargar();
  };
  return (
    <div className="mt-3 grid w-full gap-3 rounded-xl bg-stone-50 p-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
      <Campo etiqueta={`Cuánto (${MEDIDA[p.medida].corta})`} ayuda={`Tienes ${fmt(maximo, maximo % 1 ? 2 : 0)}`}>
        <input type="number" min={0} max={maximo} step="any" value={unidades} onChange={e => setUnidades(Number(e.target.value))} className={claseEntrada} />
      </Campo>
      <Campo etiqueta="Precio en puntos" ayuda="Recibirás el precio menos la comisión">
        <input type="number" min={0} step="any" value={precio} onChange={e => setPrecio(Number(e.target.value))} className={claseEntrada} />
      </Campo>
      <div className="flex gap-2"><Accion onClick={enviar}>Poner a la venta</Accion><Accion tono="texto" onClick={() => setAbierto(false)}>Cancelar</Accion></div>
      <Aviso texto={msg?.t ?? null} bien={msg?.bien} />
    </div>
  );
}

export function Cartera({ c }: { c: Comun }) {
  const yo = c.estado.yo;
  if (!yo) return (
    <Seccion titulo="Mi cartera">
      <div className="rounded-2xl border border-stone-200 bg-white p-6">
        <p className="text-stone-700">Entra con tu cuenta de Luz & Humanidad, o crea una, y recibirás <strong>100 puntos de prueba</strong> para comprar participaciones.</p>
        <Accion className="mt-4" onClick={c.pedirCuenta}>Entrar o crear cuenta</Accion>
      </div>
    </Seccion>
  );
  return (
    <Seccion titulo="Mi cartera" entradilla="Tus puntos de prueba, tus participaciones y lo que ha pasado con ellos. Los puntos no caducan nunca.">
      <div className="grid gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className="rounded-2xl bg-lime-950 p-6 text-lime-50">
          <p className="text-sm text-lime-200">Saldo</p>
          <p className="mt-1"><Puntos n={yo.puntos} grande /></p>
          <p className="mt-3 text-sm text-lime-200">Puntos de prueba de este piloto: no tienen valor en dinero.</p>
        </div>
        <div className="rounded-2xl border border-stone-200 bg-white p-5">
          <h3 className="font-semibold text-stone-900">Tus participaciones</h3>
          {yo.tenencias.length === 0
            ? <p className="mt-2 text-sm text-stone-600">Todavía no tienes ninguna. Empieza por la tienda.</p>
            : <ul className="mt-2 divide-y divide-stone-100">
              {yo.tenencias.map(t => {
                const p = PRODUCTO[t.producto];
                return (
                  <li key={t.producto} className="flex flex-wrap items-center gap-2 py-3">
                    <div className="min-w-0 flex-1"><p className="font-semibold text-stone-900">{p ? cantidadDe(p, t.unidades) : t.producto}</p>
                      <p className="text-sm text-stone-600">{p?.nombre} · {PROVEEDOR[p?.proveedor ?? '']?.nombre}</p></div>
                    <Vender producto={t.producto} maximo={t.unidades} c={c} />
                  </li>
                );
              })}
            </ul>}
        </div>
      </div>
      <div className="mt-5 rounded-2xl border border-stone-200 bg-white p-5">
        <h3 className="font-semibold text-stone-900">Movimientos</h3>
        <ul className="mt-2 divide-y divide-stone-100 text-sm">
          {yo.movimientos.map((m, i) => (
            <li key={i} className="flex items-center gap-3 py-2">
              <span className="w-14 shrink-0 text-stone-500 tabular-nums sm:w-24">{new Date(m.created_at).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })}</span>
              <span className="min-w-0 flex-1 text-stone-700">{TIPO_MOV[m.tipo] || m.tipo}{m.detalle && m.tipo !== 'regalo' ? ` · ${m.detalle}` : ''}</span>
              <span className={cn('font-semibold tabular-nums', m.puntos >= 0 ? 'text-lime-800' : 'text-stone-900')}>{m.puntos >= 0 ? '+' : '−'}{fmt(Math.abs(m.puntos), Math.abs(m.puntos) % 1 ? 2 : 0)}</span>
            </li>
          ))}
        </ul>
      </div>
    </Seccion>
  );
}

