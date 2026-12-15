import { useEffect, useRef, useState } from 'react';
import { Minus, Plus, ShieldCheck, X } from 'lucide-react';
import { ANOS_PRECIO, MEDIDA, PARTICIPACIONES, PROVEEDOR, fmt, precioPorUnidad, rendimiento, type Participacion } from '../../data/redIntercambio';
import { cn } from '../../utils/cn';
import { miniatura } from '../../utils/miniatura';
import { comprar, type Estado } from './api';
import { Accion, Aviso, EnlaceLuz, euros } from './ui';

// The participations as cards (third version, 2026-12-15, Eugenio): «tarjetitas donde en cada tarjeta hay una imagen
// del producto real… el título de lo que se está vendiendo… la participación mínima, 500 euros. Y lo que obtienes por
// euro… el precio por litro, el precio por kilovatio hora, el precio por noche… Y luego te dice quién… quitas toda la
// parte que no sea eso». A card holds only that; tapping it opens the details and the purchase.

export type Comun = { estado: Estado; recargar: () => Promise<void>; pedirCuenta: () => void; abrirCartera: () => void };

/** The first provider of a participation and the person who answers for it, in one line. */
function quien(p: Participacion) {
  const v = PROVEEDOR[p.proveedores[0]];
  return { v, persona: v.garante?.nombre, mas: p.proveedores.length - 1 };
}
/** A unit price: two decimals, three below one euro (0,067 €), without trailing zeros. */
const precioTexto = (n: number) => `${fmt(n, n < 1 ? 3 : 2).replace(/0+$/, '').replace(/,$/, '')} €`;

function Tarjeta({ p, abrir, tengo }: { p: Participacion; abrir: () => void; tengo: number }) {
  const u = precioPorUnidad(p);
  const q = quien(p);
  return (
    <li className="min-w-0">
      <Accion tono="texto" onClick={abrir} aria-label={`${p.titulo}: ${p.producto}. Mínimo ${euros(p.euros)}`}
        className="group flex h-full w-full flex-col items-stretch justify-start gap-0 overflow-hidden rounded-3xl bg-white p-0 text-left text-slate-950 no-underline shadow-sm shadow-slate-900/5 transition-shadow hover:text-slate-950 hover:shadow-xl hover:shadow-slate-900/10">
        <span className="relative block aspect-[4/3] overflow-hidden bg-slate-200">
          <img src={miniatura(p.imagen, 400)} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04] motion-reduce:transition-none" />
          {tengo > 0 && <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold text-violet-700">Tienes {fmt(tengo)}</span>}
        </span>
        <span className="flex flex-1 flex-col px-5 pb-5 pt-4">
          <span className="text-[17px] font-semibold leading-snug">{p.titulo}</span>
          <span className="mt-0.5 text-sm text-slate-500">{p.producto}</span>
          <span className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4">
            <span><span className="block text-xs text-slate-500">Participación mínima</span><span className="text-xl font-bold tabular-nums">{euros(p.euros)}</span></span>
            {u
              ? <span><span className="block text-xs text-slate-500">Te sale a</span><span className="text-xl font-bold tabular-nums">{precioTexto(u.euros)}<span className="text-sm font-semibold text-slate-500">/{u.unidad}</span></span></span>
              : <span><span className="block text-xs text-slate-500">Te da</span><span className="text-xl font-bold tabular-nums">{fmt(p.prestamo?.interes ?? 0, 1)} %<span className="text-sm font-semibold text-slate-500"> al año</span></span></span>}
          </span>
          <span className="mt-4 flex min-w-0 items-center gap-1.5 text-[13px] text-slate-600">
            <ShieldCheck aria-hidden className={cn('h-4 w-4 shrink-0', q.v.garante ? 'text-emerald-600' : 'text-slate-400')} />
            <span className="truncate">{q.v.nombre}{q.persona ? ` · ${q.persona}` : ''}{q.mas > 0 ? ` y ${q.mas} más` : ''}</span>
          </span>
        </span>
      </Accion>
    </li>
  );
}

function Detalle({ p, c, cerrar }: { p: Participacion; c: Comun; cerrar: () => void }) {
  const [n, setN] = useState(1);
  const [ocupado, setOcupado] = useState(false);
  const [msg, setMsg] = useState<{ t: string; bien: boolean } | null>(null);
  const caja = useRef<HTMLDivElement>(null);
  const r = rendimiento(p, c.estado.ajustes);
  const u = precioPorUnidad(p);
  const m = p.produce ? MEDIDA[p.produce.medida] : null;
  useEffect(() => {
    caja.current?.focus();
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && cerrar();
    window.addEventListener('keydown', esc); return () => window.removeEventListener('keydown', esc);
  }, [cerrar]);
  const pulsar = async () => {
    if (!c.estado.yo) return c.pedirCuenta();
    setOcupado(true); setMsg(null);
    const res = await comprar(p.id, n);
    setOcupado(false);
    if (!res.ok) return setMsg({ t: res.error, bien: false });
    setMsg({ t: p.produce ? 'Hecho. Su producción del primer año ya está en tu cartera.' : 'Hecho. Tu participación en el préstamo ya está en tu cartera.', bien: true });
    await c.recargar();
  };
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 sm:items-center sm:p-6" onMouseDown={e => e.target === e.currentTarget && cerrar()}>
      <div ref={caja} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="red-detalle-titulo"
        className="max-h-[calc(100dvh-2rem)] w-full max-w-3xl overflow-y-auto rounded-t-3xl bg-white outline-none sm:rounded-3xl">
        <div className="relative h-36 bg-slate-200 sm:h-44">
          <img src={miniatura(p.imagen, 800)} alt="" className="h-full w-full object-cover" />
          {p.pie && <p className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/70 to-transparent px-4 pb-2 pt-6 text-xs text-white/90">{p.pie}</p>}
          <Accion tono="claro" aria-label="Cerrar" onClick={cerrar} className="absolute right-3 top-3 h-10 w-10 p-0"><X className="h-5 w-5" /></Accion>
        </div>
        <div className="grid gap-6 p-5 sm:grid-cols-[minmax(0,1fr)_16rem] sm:p-7">
          <div>
            <h2 id="red-detalle-titulo" className="text-2xl font-bold tracking-tight text-slate-950">{p.titulo}</h2>
            <p className="mt-1 text-slate-500">{p.producto}</p>
            <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-3 text-sm sm:grid-cols-3">
              <div><dt className="text-slate-500">Participación mínima</dt><dd className="font-semibold text-slate-950">{euros(p.euros)} · {p.unidad}</dd></div>
              {p.produce && m && u && <>
                <div><dt className="text-slate-500">Produce al año</dt><dd className="font-semibold text-slate-950">{fmt(p.produce.cantidad, p.produce.cantidad % 1 ? 1 : 0)} {m.corta}</dd></div>
                <div><dt className="text-slate-500">Te sale a</dt><dd className="font-semibold text-slate-950">{precioTexto(u.euros)}/{u.unidad}</dd></div>
                <div><dt className="text-slate-500">Precio de mercado</dt><dd className="font-semibold text-slate-950">{precioTexto(c.estado.ajustes.euros[p.produce.medida] / (p.produce.medida === 'km' ? 10 : 1))}/{u.unidad}</dd></div>
                <div><dt className="text-slate-500">Vale al año</dt><dd className="font-semibold text-slate-950">≈ {euros(r.euros)}</dd></div>
                <div><dt className="text-slate-500">Se cuenta durante</dt><dd className="font-semibold text-slate-950">{ANOS_PRECIO} años</dd></div>
              </>}
              {p.prestamo && <>
                <div><dt className="text-slate-500">Interés</dt><dd className="font-semibold text-slate-950">{fmt(p.prestamo.interes, 1)} % al año</dd></div>
                <div><dt className="text-slate-500">Plazo</dt><dd className="font-semibold text-slate-950">{p.prestamo.plazo}</dd></div>
                <div><dt className="text-slate-500">Intereses al año</dt><dd className="font-semibold text-slate-950">{euros(r.euros, 2)} por cada {euros(p.euros)}</dd></div>
              </>}
            </dl>
            <p className="mt-5 text-sm leading-relaxed text-slate-700">{p.descripcion} {p.uso}</p>
            <ul className="mt-3 space-y-1.5 text-sm text-slate-700">
              {p.produce
                ? <>
                  <li>• Recibes su producción cada año, durante toda la vida de la comunidad.</li>
                  <li>• Puedes revender tu participación a otra persona de la red.</li>
                  <li>• Los precios y la producción de esta web piloto son ilustrativos.</li>
                </>
                : <>
                  <li>• Prestas directamente a la entidad, con un contrato firmado entre las dos partes.</li>
                  <li>• Un préstamo tiene riesgo: no prestes dinero que puedas necesitar antes del plazo.</li>
                  <li>• <a href={p.prestamo!.enlace} target="_blank" rel="noreferrer" className="font-medium text-indigo-700 hover:underline">Ver el préstamo, sus condiciones y el contrato</a>.</li>
                </>}
            </ul>
            <h3 className="mt-5 text-sm font-semibold text-slate-950">Quién lo produce y lo garantiza</h3>
            <ul className="mt-2 space-y-2">
              {p.proveedores.map(id => {
                const v = PROVEEDOR[id];
                return (
                  <li key={id} className="flex items-start gap-2 text-sm">
                    <ShieldCheck aria-hidden className={cn('mt-0.5 h-4 w-4 shrink-0', v.garante ? 'text-emerald-600' : 'text-slate-400')} />
                    <span>
                      {v.pagina ? <EnlaceLuz ruta={v.pagina}>{v.nombre}</EnlaceLuz> : <span className="font-medium text-slate-950">{v.nombre}</span>}
                      <span className="block text-xs text-slate-500">{v.lugar}{v.lugar ? ' · ' : ''}{v.garante ? <>responsable: {v.garante.pagina ? <EnlaceLuz ruta={v.garante.pagina}>{v.garante.nombre}</EnlaceLuz> : v.garante.nombre}</> : 'persona responsable por confirmar'}</span>
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
          <div className="self-start rounded-2xl bg-slate-50 p-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-slate-600">Participaciones</span>
              <span className="inline-flex items-center gap-1 rounded-full bg-white p-1">
                <Accion tono="suave" aria-label="Una menos" onClick={() => setN(Math.max(1, n - 1))} className="h-8 w-8 p-0"><Minus className="h-4 w-4" /></Accion>
                <span className="w-7 text-center font-semibold tabular-nums" aria-live="polite">{n}</span>
                <Accion tono="suave" aria-label="Una más" onClick={() => setN(Math.min(20, n + 1))} className="h-8 w-8 p-0"><Plus className="h-4 w-4" /></Accion>
              </span>
            </div>
            <p className="mt-3 flex items-baseline justify-between"><span className="text-sm text-slate-600">Total</span><span className="text-3xl font-bold tabular-nums text-slate-950">{euros(p.euros * n)}</span></p>
            <Accion onClick={pulsar} disabled={ocupado} className="mt-3 w-full py-3">{c.estado.yo ? `Comprar · ${euros(p.euros * n)}` : 'Entrar para comprar'}</Accion>
            <p className="mt-2 text-center text-xs text-slate-500">Pago de prueba: no se cobra nada.</p>
            <Aviso texto={msg?.t ?? null} bien={msg?.bien} />
          </div>
        </div>
      </div>
    </div>
  );
}

export function Comprar({ c }: { c: Comun }) {
  const [abierta, setAbierta] = useState<Participacion | null>(null);
  return (
    <>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
        {PARTICIPACIONES.filter(p => !p.oculta).map(p => <Tarjeta key={p.id} p={p} abrir={() => setAbierta(p)} tengo={c.estado.yo?.participaciones.find(x => x.id === p.id)?.unidades ?? 0} />)}
      </ul>
      {abierta && <Detalle p={abierta} c={c} cerrar={() => setAbierta(null)} />}
    </>
  );
}
