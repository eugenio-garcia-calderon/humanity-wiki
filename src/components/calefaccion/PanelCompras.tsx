import { CheckCircle2, Download, ListChecks, ShoppingCart, Truck } from 'lucide-react';
import { Anillo } from './Graficas';
import { Cifra, Tarjeta } from './ui';
import { GRUPOS, euros, fmt, type Linea } from './modelo';
import type { Compra, EstadoCompra } from './estado';
import { COLOR_GRUPO } from './PanelEconomico';
import { cn } from '../../utils/cn';

const C = (c: string) => `var(--color-${c})`;
export const ESTADOS: { id: EstadoCompra; nombre: string; clase: string; color: string }[] = [
  { id: 'pendiente', nombre: 'Por pedir', clase: 'bg-slate-100 text-slate-700', color: C('slate-300') },
  { id: 'presupuesto', nombre: 'Presupuesto pedido', clase: 'bg-amber-100 text-amber-800', color: C('amber-400') },
  { id: 'pedido', nombre: 'Pedido', clase: 'bg-sky-100 text-sky-800', color: C('sky-500') },
  { id: 'recibido', nombre: 'Recibido', clase: 'bg-violet-100 text-violet-800', color: C('violet-500') },
  { id: 'instalado', nombre: 'Instalado', clase: 'bg-emerald-100 text-emerald-800', color: C('emerald-500') },
];
const VACIA: Compra = { estado: 'pendiente', proveedor: '', fecha: '', notas: '' };

/** The order things should be bought in, by how long they take to arrive and what they depend on. */
const ORDEN = ['ais-ventanas', 'ais-muros', 'hidroestufa', 'aerotermia', 'deposito', 'humos', 'radiadores', 'ais-cubierta', 'ais-camara', 'ais-suelo', 'bombas', 'tuberias', 'valvuleria', 'control', 'electrica', 'ais-sellado', 'manoobra', 'legal'];

export default function PanelCompras({ lineas, compras, setCompras }: {
  lineas: Linea[]; compras: Record<string, Compra>; setCompras: (f: (c: Record<string, Compra>) => Record<string, Compra>) => void;
}) {
  const aComprar = lineas.filter(l => !l.tengo).sort((a, b) => (ORDEN.indexOf(a.id) + 99) % 99 - (ORDEN.indexOf(b.id) + 99) % 99);
  const de = (id: string) => compras[id] || VACIA;
  const poner = (id: string, v: Partial<Compra>) => setCompras(c => ({ ...c, [id]: { ...(c[id] || VACIA), ...v } }));
  const porEstado = ESTADOS.map(e => ({ ...e, n: aComprar.filter(l => de(l.id).estado === e.id).length, euros: aComprar.filter(l => de(l.id).estado === e.id).reduce((s, l) => s + l.total, 0) }));
  const total = aComprar.reduce((s, l) => s + l.total, 0);
  const hecho = aComprar.filter(l => ['pedido', 'recibido', 'instalado'].includes(de(l.id).estado)).reduce((s, l) => s + l.total, 0);
  const maxPlazo = Math.max(1, ...aComprar.map(l => l.plazo)) + 2;

  const exportar = () => {
    const filas = [['Partida', 'Grupo', 'Cantidad', 'Unidad', 'Precio (€)', 'Total (€)', 'Plazo (semanas)', 'Estado', 'Proveedor', 'Fecha', 'Notas'],
      ...aComprar.map(l => { const c = de(l.id); return [l.nombre, GRUPOS[l.grupo], String(l.cantidad), l.unidad, String(l.precio), String(l.total), String(l.plazo), ESTADOS.find(e => e.id === c.estado)!.nombre, c.proveedor, c.fecha, c.notas]; })];
    const csv = '﻿' + filas.map(f => f.map(x => `"${String(x).replace(/"/g, '""')}"`).join(';')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a'); a.href = url; a.download = 'compras-calefaccion-renovable.csv'; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  };

  return (
    <div className="space-y-5">
      <div className="grid gap-4 lg:grid-cols-[280px_1fr]">
        <Tarjeta titulo="Cómo vamos" icono={<ShoppingCart className="h-4 w-4" />}>
          <Anillo centro={<><Cifra valor={total ? hecho / total * 100 : 0} />%</>} sub="del dinero ya comprometido" partes={porEstado.map(e => ({ nombre: e.nombre, valor: e.euros, color: e.color }))} />
          <ul className="mt-4 space-y-1.5 text-sm">
            {porEstado.map(e => (
              <li key={e.id} className="flex items-center gap-2"><span className="h-3 w-3 rounded-full" style={{ background: e.color }} />
                <span className="flex-1 text-slate-700">{e.nombre}</span><span className="text-xs text-slate-500">{e.n}</span><b className="w-20 text-right tabular-nums">{euros(e.euros)}</b></li>
            ))}
          </ul>
        </Tarjeta>
        <Tarjeta titulo="Calendario de compra: lo que tarda en llegar cada cosa" icono={<Truck className="h-4 w-4" />}>
          <p className="mb-3 text-sm text-slate-600">Primero lo que más tarda. Lo ideal es tenerlo todo instalado antes de octubre: los instaladores se llenan en otoño. Semanas orientativas desde el pedido.</p>
          <div className="space-y-1.5">
            {aComprar.filter(l => l.plazo > 0).map((l, i) => (
              <div key={l.id} className="grid grid-cols-[minmax(0,10rem)_1fr] items-center gap-2 text-xs sm:grid-cols-[minmax(0,14rem)_1fr]">
                <span className="truncate font-bold text-slate-700" title={l.nombre}>{l.nombre}</span>
                <div className="relative h-5 rounded-full bg-slate-100">
                  <div className="cr-crecer absolute inset-y-0 left-0 flex items-center justify-end rounded-full pr-2 text-[10px] font-black text-white"
                    style={{ width: `${(l.plazo + 0.6) / maxPlazo * 100}%`, background: COLOR_GRUPO[l.grupo], animationDelay: `${i * 60}ms` }}>{fmt(l.plazo)} sem</div>
                  {de(l.id).estado !== 'pendiente' && <CheckCircle2 className="absolute -right-1 -top-1 h-4 w-4 rounded-full bg-white text-emerald-600" />}
                </div>
              </div>
            ))}
          </div>
        </Tarjeta>
      </div>

      <Tarjeta titulo="La lista de la compra" icono={<ListChecks className="h-4 w-4" />}
        accion={<button type="button" onClick={exportar} className="inline-flex items-center gap-1 rounded-full bg-slate-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-slate-700"><Download className="h-3.5 w-3.5" />Descargar CSV</button>}>
        <div className="space-y-2">
          {aComprar.map(l => {
            const c = de(l.id);
            const est = ESTADOS.find(e => e.id === c.estado)!;
            return (
              <div key={l.id} className="rounded-2xl border border-slate-200 bg-white p-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: COLOR_GRUPO[l.grupo] }} />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-black text-slate-900">{l.nombre}</div>
                    <div className="text-xs text-slate-500">{fmt(l.cantidad)} {l.unidad} × {euros(l.precio)} = <b>{euros(l.total)}</b> · llega en ~{fmt(l.plazo)} semanas</div>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {ESTADOS.map(e => (
                      <button key={e.id} type="button" onClick={() => poner(l.id, { estado: e.id })} aria-pressed={c.estado === e.id}
                        className={cn('rounded-full px-2 py-1 text-[11px] font-bold transition-all', c.estado === e.id ? cn(e.clase, 'ring-2 ring-slate-900/10') : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700')}>{e.nombre}</button>
                    ))}
                  </div>
                </div>
                <div className="mt-2 grid gap-2 sm:grid-cols-[1fr_10rem_1.5fr]">
                  <input value={c.proveedor} onChange={e => poner(l.id, { proveedor: e.target.value })} placeholder="Proveedor o instalador" aria-label={`Proveedor de ${l.nombre}`}
                    className="rounded-lg border border-slate-200 px-2 py-1 text-sm focus:border-emerald-500 focus:outline-none" />
                  <input type="date" value={c.fecha} onChange={e => poner(l.id, { fecha: e.target.value })} aria-label={`Fecha de ${l.nombre}`}
                    className="rounded-lg border border-slate-200 px-2 py-1 text-sm focus:border-emerald-500 focus:outline-none" />
                  <input value={c.notas} onChange={e => poner(l.id, { notas: e.target.value })} placeholder="Notas: modelo, referencia, teléfono…" aria-label={`Notas de ${l.nombre}`}
                    className="rounded-lg border border-slate-200 px-2 py-1 text-sm focus:border-emerald-500 focus:outline-none" />
                </div>
                {est.id === 'instalado' && <div className="mt-1 text-xs font-bold text-emerald-700">✓ Instalado</div>}
              </div>
            );
          })}
          {!aComprar.length && <p className="text-sm text-slate-500">No queda nada por comprar: todo está marcado como «lo tengo» en el presupuesto.</p>}
        </div>
      </Tarjeta>

      <Tarjeta titulo="Antes de pagar nada" icono={<CheckCircle2 className="h-4 w-4 text-emerald-600" />}>
        <ul className="grid gap-2 text-sm text-slate-700 md:grid-cols-2">
          {[
            'Pide al menos tres presupuestos de instalación y compara con los precios de esta página.',
            'Que la hidroestufa tenga marcado CE, certificado de emisiones (Ecodiseño) y válvula de descarga térmica o serpentín de seguridad.',
            'Que la aerotermia pueda trabajar con prioridad solar: una entrada de «excedentes» o un relé que la active solo con sol.',
            'El depósito, con al menos cuatro conexiones (dos fuentes, ida y retorno) y aislamiento de 100 mm.',
            'Pregunta por ayudas de tu comunidad autónoma a la biomasa y a la aerotermia antes de comprar: algunas no se conceden si ya has pagado.',
            'Guarda las facturas: con la memoria técnica son las que pide cualquier ayuda o el seguro de la casa.',
          ].map((t, i) => <li key={i} className="flex gap-2 rounded-2xl bg-slate-50 px-3 py-2"><span className="text-emerald-600">✓</span>{t}</li>)}
        </ul>
      </Tarjeta>
    </div>
  );
}
