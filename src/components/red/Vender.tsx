import { useState } from 'react';
import { Coins, Tag } from 'lucide-react';
import { EJEMPLOS_VENTA, cantidadMedida, INTERCAMBIOS, MEDIDA, PROVEEDOR, fmt, puntosDeExcedente, puntosDeIntercambio, type IdMedida } from '../../data/redIntercambio';
import { cn } from '../../utils/cn';
import { aPuntos, comprarOferta, intercambiar, ponerALaVenta, retirarOferta } from './api';
import type { Comun } from './Comprar';
import { ACTIVO_ESTILO, Accion, Aviso, Campo, MEDIDA_ESTILO, claseEntrada, puntos } from './ui';

// «Vender»: what one has produced and does not use (the surplus) becomes points, or goes on sale to other people for
// points; and points buy what others sell, or what the network has. Eugenio: «si alguien tiene mucha participación de
// energía, puede venderlos por puntos en vez de por euros y luego utilizar esos puntos para intercambiar».

const cantidadTexto = cantidadMedida;

function IconoMedida({ m }: { m: IdMedida }) {
  const e = MEDIDA_ESTILO[m]; const c = ACTIVO_ESTILO[e.activo];
  return <span aria-hidden className={cn('grid h-10 w-10 shrink-0 place-items-center rounded-full', c.fondo, c.texto)}><e.Icono className="h-5 w-5" /></span>;
}

/** One line of unused production, with its two actions. */
function Excedente({ medida, cantidad, c }: { medida: IdMedida; cantidad: number; c: Comun }) {
  const a = c.estado.ajustes;
  const [modo, setModo] = useState<null | 'puntos' | 'venta'>(null);
  const [n, setN] = useState(cantidad);
  const [precio, setPrecio] = useState(puntosDeExcedente(medida, cantidad, a));
  const [msg, setMsg] = useState<{ t: string; bien: boolean } | null>(null);
  const abrir = (m: 'puntos' | 'venta') => { setModo(modo === m ? null : m); setN(cantidad); setPrecio(puntosDeExcedente(medida, cantidad, a)); setMsg(null); };
  const hacer = async () => {
    const r = modo === 'puntos' ? await aPuntos(medida, n) : await ponerALaVenta(medida, n, precio);
    if (!r.ok) return setMsg({ t: r.error, bien: false });
    setModo(null);
    setMsg({ t: modo === 'puntos' ? `Hecho: +${puntos(puntosDeExcedente(medida, n, a))}.` : 'Puesto a la venta. Aparece abajo, en «A la venta».', bien: true });
    await c.recargar();
  };
  return (
    <li className="py-3">
      <div className="grid grid-cols-[auto_1fr_auto] items-center gap-x-3 gap-y-2">
        <IconoMedida m={medida} />
        <p className="min-w-0 font-semibold text-slate-950">{cantidadTexto(medida, cantidad)}{medida === 'kwh' && <span className="block text-xs font-normal text-slate-500">Lo que no gastes en tu factura de la luz</span>}</p>
        <p className="text-right text-[13px] text-slate-500 tabular-nums">≈ {puntos(puntosDeExcedente(medida, cantidad, a))}</p>
        <div className="col-span-3 grid grid-cols-2 gap-2">
          <Accion tono="principal" onClick={() => abrir('puntos')} className={cn('px-3 py-2 bg-violet-600 hover:bg-violet-700', modo === 'puntos' && 'ring-2 ring-violet-300')}><Coins aria-hidden className="h-4 w-4" />Pasar a puntos</Accion>
          <Accion tono="suave" onClick={() => abrir('venta')} className={cn('px-3 py-2', modo === 'venta' && 'ring-2 ring-slate-400')}><Tag aria-hidden className="h-4 w-4" />Poner a la venta</Accion>
        </div>
      </div>
      {modo && (
        <div className="mt-3 grid gap-3 rounded-2xl bg-slate-50 p-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <Campo etiqueta={`Cuánto (${MEDIDA[medida].corta})`}>
            <input type="number" min={0} max={cantidad} step="any" value={n} onChange={e => { const v = Math.min(cantidad, Math.max(0, Number(e.target.value) || 0)); setN(v); setPrecio(puntosDeExcedente(medida, v, a)); }} className={claseEntrada} />
          </Campo>
          {modo === 'venta'
            ? <Campo etiqueta="Precio en puntos" ayuda={`Recibes el precio menos el ${fmt(a.comision * 100)} % de la red`}><input type="number" min={0} step="any" value={precio} onChange={e => setPrecio(Number(e.target.value))} className={claseEntrada} /></Campo>
            : <p className="text-sm text-slate-600">Recibes <strong className="text-slate-950">{puntos(puntosDeExcedente(medida, n, a))}</strong> al momento.</p>}
          <Accion onClick={hacer} disabled={!(n > 0)}>{modo === 'puntos' ? 'Pasar a puntos' : 'Poner a la venta'}</Accion>
        </div>
      )}
      <Aviso texto={msg?.t ?? null} bien={msg?.bien} />
    </li>
  );
}

type Anuncio = { clave: string; medida: IdMedida; cantidad: number; precio: number; titulo: string; quien: string; ejemplo?: boolean; mia?: boolean; id?: number };

function FilaAnuncio({ x, c }: { x: Anuncio; c: Comun }) {
  const [msg, setMsg] = useState<{ t: string; bien: boolean } | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const saldo = c.estado.yo?.puntos ?? 0;
  const comprarlo = async () => {
    if (!c.estado.yo) return c.pedirCuenta();
    setOcupado(true);
    const r = x.mia && x.id ? await retirarOferta(x.id) : x.id ? await comprarOferta(x.id) : await intercambiar(x.medida, x.cantidad);
    setOcupado(false);
    if (!r.ok) return setMsg({ t: r.error, bien: false });
    setMsg({ t: x.mia ? 'Retirado: vuelve a tu cartera.' : `Comprado: ${cantidadTexto(x.medida, x.cantidad)} en tu cartera.`, bien: true });
    await c.recargar();
  };
  return (
    <li className="grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-2 py-3 sm:grid-cols-[auto_1fr_auto_auto]">
      <IconoMedida m={x.medida} />
      <div className="min-w-0">
        <p className="font-semibold leading-snug text-slate-950">{x.titulo}</p>
        <p className="text-[13px] text-slate-500">{x.quien}{x.ejemplo && <span className="ml-1.5 rounded-full bg-slate-100 px-1.5 py-px text-[11px] font-semibold text-slate-600">Ejemplo</span>}</p>
        <Aviso texto={msg?.t ?? null} bien={msg?.bien} />
      </div>
      <span className="col-start-2 whitespace-nowrap font-bold tabular-nums text-slate-950 sm:col-start-auto sm:text-right">{puntos(x.precio)}</span>
      <Accion tono={x.mia ? 'suave' : 'principal'} onClick={comprarlo} disabled={ocupado || (!x.mia && !!c.estado.yo && saldo < x.precio)} className="col-start-2 justify-self-start px-4 py-2 sm:col-start-auto">
        {x.mia ? 'Retirar' : !c.estado.yo ? 'Entrar' : saldo < x.precio ? 'Faltan puntos' : 'Comprar'}
      </Accion>
    </li>
  );
}

export function Vender({ c }: { c: Comun }) {
  const a = c.estado.ajustes;
  const yo = c.estado.yo;
  const anuncios: Anuncio[] = [
    ...c.estado.mercado.map(o => ({ clave: `o${o.id}`, id: o.id, medida: o.medida, cantidad: o.cantidad, precio: o.precio, mia: o.mia,
      titulo: cantidadTexto(o.medida, o.cantidad), quien: o.mia ? 'Lo vendes tú' : `Vende ${o.vendedor}` })),
    ...EJEMPLOS_VENTA.map(e => ({ clave: `e${e.medida}`, medida: e.medida, cantidad: e.cantidad, precio: puntosDeIntercambio(e.medida, e.cantidad, a), titulo: e.texto, quien: e.quien, ejemplo: true })),
  ];
  return (
    <div className="grid items-start gap-3 xl:grid-cols-3">
      <div className="rounded-3xl bg-white px-4 py-2 sm:px-5">
        <h3 className="pt-3 text-[15px] font-semibold text-slate-950">Tu producción de este año</h3>
        <p className="text-[13px] text-slate-500">Usa lo que necesites. Lo que te sobre, pásalo a puntos al momento o ponlo a la venta para que otra persona te lo compre con sus puntos.</p>
        {!yo ? (
          <div className="py-3 text-sm text-slate-600">
            <p>Lo que producen tus participaciones y no usas lo puedes pasar a puntos o vender a otras personas.</p>
            <Accion onClick={c.pedirCuenta} className="mt-3">Entrar y recibir 100 puntos</Accion>
          </div>
        ) : yo.existencias.length === 0
          ? <p className="py-3 text-sm text-slate-600">Todavía no tienes producción. Compra una participación y aquí aparecerá lo que produce.</p>
          : <ul className="divide-y divide-slate-100">{yo.existencias.map(e => <Excedente key={e.medida} medida={e.medida} cantidad={e.cantidad} c={c} />)}</ul>}
      </div>

      <div className="rounded-3xl bg-white px-4 py-2 sm:px-5">
        <h3 className="pt-3 text-[15px] font-semibold text-slate-950">De otras personas</h3>
        <p className="text-[13px] text-slate-500">Lo que les sobra a otras personas de la red, por puntos.</p>
        <ul className="divide-y divide-slate-100">{anuncios.map(x => <FilaAnuncio key={x.clave} x={x} c={c} />)}</ul>
      </div>

      <div className="rounded-3xl bg-white px-4 py-4 sm:px-5">
        <h3 className="text-[15px] font-semibold text-slate-950">Del banco de la red</h3>
        <p className="text-[13px] text-slate-500">Lo que la red tiene en sus bancos, por puntos y con un {fmt(a.comision * 100)} % de comisión.</p>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">
          {INTERCAMBIOS.map(i => {
            const x: Anuncio = { clave: `r${i.medida}`, medida: i.medida, cantidad: i.cantidad, precio: puntosDeIntercambio(i.medida, i.cantidad, a), titulo: cantidadTexto(i.medida, i.cantidad), quien: PROVEEDOR[i.proveedor]?.nombre ?? '' };
            return <TileRed key={x.clave} x={x} c={c} />;
          })}
        </ul>
      </div>
    </div>
  );
}

function TileRed({ x, c }: { x: Anuncio; c: Comun }) {
  const [msg, setMsg] = useState<{ t: string; bien: boolean } | null>(null);
  const saldo = c.estado.yo?.puntos ?? 0;
  const ir = async () => {
    if (!c.estado.yo) return c.pedirCuenta();
    const r = await intercambiar(x.medida, x.cantidad);
    setMsg(r.ok ? { t: 'Hecho.', bien: true } : { t: r.error, bien: false });
    if (r.ok) await c.recargar();
  };
  return (
    <li className="flex flex-col gap-2 rounded-2xl bg-slate-50 p-3">
      <div className="flex items-center gap-2"><IconoMedida m={x.medida} /><p className="text-sm font-semibold leading-tight text-slate-950">{x.titulo}</p></div>
      <div className="mt-auto flex items-center justify-between gap-2">
        <span className="whitespace-nowrap text-sm font-bold tabular-nums">{puntos(x.precio)}</span>
        <Accion tono="principal" onClick={ir} disabled={!!c.estado.yo && saldo < x.precio} className="px-3 py-1.5 text-[13px]">{c.estado.yo ? 'Comprar' : 'Entrar'}</Accion>
      </div>
      <Aviso texto={msg?.t ?? null} bien={msg?.bien} />
    </li>
  );
}
