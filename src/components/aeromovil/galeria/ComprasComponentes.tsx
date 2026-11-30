/**
 * «Compras» as the components purchasing centre (2026-11-30, Eugenio: «Haz que el programa se transforme también en un centro de
 * compras de componentes»): every component the vehicle carries, of every department, in one gallery — what is bought outside and
 * what is made, what is reviewed and what is not, sortable. A click takes you to that component in its department.
 */
import { useMemo, useState } from 'react';
import { ShoppingCart } from 'lucide-react';
import { Button } from '../../ui/core';
import { cn } from '../../../utils/cn';
import { fmt } from '../controles';
import { eur as euros, type PreciosDiseno } from '../precios/precios';
import { useFichas } from '../fichas/almacen';
import { NOMBRE_DEP, PESTANAS_CON_PARTES } from '../partes/subsistemas';
import type { IdSub } from '../partes/tipos';
import type { ModeloTriciclo } from '../geometriaTriciclo';
import type { Parametros, Resultados } from '../geometria';
import { ordenar, type MarcasParte, type Orden } from './componentes';
import { SelectorOrden, TarjetaGaleria, tarjetasDeTab } from './Galeria';

type Filtro = 'todos' | 'externa' | 'propia' | 'pendiente';
const FILTROS: { id: Filtro; nombre: string }[] = [
  { id: 'todos', nombre: 'Todos' }, { id: 'externa', nombre: 'Compra externa' }, { id: 'propia', nombre: 'Fabricación propia' }, { id: 'pendiente', nombre: 'Pendientes de revisar' },
];

export function ComprasComponentes({ P, precios, modelo, res, alAbrir }: {
  P: Parametros; precios: PreciosDiseno | null; modelo: ModeloTriciclo | null; res: Resultados | null;
  alAbrir: (tab: string, sub: IdSub) => void;
}) {
  const fichas = useFichas();
  const [filtro, setFiltro] = useState<Filtro>('todos');
  const [orden, setOrden] = useState<Orden>('vehiculo');
  const todas = useMemo(() => PESTANAS_CON_PARTES.flatMap(tab => tarjetasDeTab(tab, P, precios, modelo, res, k => fichas.leer(k) as MarcasParte).map(t => ({ ...t, tab }))), [P, precios, modelo, res, fichas]);
  const lista = ordenar(todas.filter(t => filtro === 'todos' || (filtro === 'pendiente' ? t.estado !== 'ok' : filtro === 'externa' ? t.origen !== 'propia' : t.origen !== 'externa')), orden);
  const suma = (l: typeof todas) => ({ eur: l.reduce((a, t) => a + (t.eur ?? 0), 0), kg: l.reduce((a, t) => a + (t.kg ?? 0), 0) });
  const comprar = suma(todas.filter(t => t.origen !== 'propia')), fabricar = suma(todas.filter(t => t.origen === 'propia'));
  const pendientes = todas.filter(t => t.estado !== 'ok').length;
  return (
    <section aria-label="Componentes del vehículo" className="mx-auto mb-4 flex max-w-6xl flex-col gap-3 rounded-xl border border-slate-200 bg-white p-3 sm:p-4">
      <header className="flex flex-col gap-1">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900"><ShoppingCart className="h-5 w-5 text-teal-700" />Centro de compras: los componentes del vehículo</h2>
        <p className="text-sm text-slate-600">Todos los componentes que lleva el diseño abierto, de todos los departamentos: {todas.length} componentes, {pendientes} pendientes de revisar.</p>
        <dl className="mt-1 grid grid-cols-2 gap-2 sm:max-w-xl">
          <div className="rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1.5"><dt className="text-[11px] text-sky-800">A comprar fuera</dt><dd className="font-mono text-base font-semibold tabular-nums text-slate-900">{euros(comprar.eur)} · {fmt(comprar.kg, 1)} kg</dd></div>
          <div className="rounded-lg border border-violet-200 bg-violet-50 px-2.5 py-1.5"><dt className="text-[11px] text-violet-800">A fabricar</dt><dd className="font-mono text-base font-semibold tabular-nums text-slate-900">{euros(fabricar.eur)} · {fmt(fabricar.kg, 1)} kg</dd></div>
        </dl>
      </header>
      <div className="flex flex-wrap items-center gap-2">
        <span className="flex flex-wrap gap-1" role="group" aria-label="Filtro">
          {FILTROS.map(f => <Button key={f.id} variant="outline" aria-pressed={filtro === f.id} onClick={() => setFiltro(f.id)} className={cn('px-2 py-1 text-[11px] normal-case tracking-normal', filtro === f.id && 'border-teal-700 bg-teal-700 text-white hover:bg-teal-800')}>{f.nombre}</Button>)}
        </span>
        <div className="flex-1" />
        <SelectorOrden orden={orden} alCambiar={setOrden} />
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-[repeat(auto-fill,minmax(176px,1fr))]">
        {lista.map(t => (
          <TarjetaGaleria key={t.sub} t={t} sub={t.sub} alAbrir={() => alAbrir(t.tab, t.sub)}
            pie={<p className="mt-auto pt-1 text-[10px] uppercase tracking-wider text-slate-400">{NOMBRE_DEP[t.tab as keyof typeof NOMBRE_DEP] ?? t.tab}</p>} />
        ))}
      </div>
      {lista.length === 0 && <p className="text-sm text-slate-500">Ningún componente con este filtro.</p>}
      <p className="text-[11px] text-slate-500">El precio y el peso son los del diseño (los mismos de «Masas» y «Proyecto»); compra o fabricación, revisión, proveedor e imagen los marca el dueño dentro de cada componente. Debajo, el catálogo de la carrocería.</p>
    </section>
  );
}
