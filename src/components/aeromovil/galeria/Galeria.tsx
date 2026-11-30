/**
 * The components gallery (2026-11-30): on top of each department, a card per component the vehicle carries (its star), and inside a
 * component its alternatives as a gallery or a table. The data is `componentes.ts`; the owner's marks (reviewed, made or bought, the
 * supplier, the pictures) are the part's record on the server (`fichas/almacen.ts`, key `parte/<id>`), readable by everybody.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpDown, Armchair, BatteryCharging, Car, CheckCircle2, CircleDot, Clock, Cog, Cpu, Disc3, DoorOpen, ExternalLink, Eye, Frame, Fuel,
  Gamepad2, Gauge, ImagePlus, LayoutGrid, Lightbulb, Navigation, Package, Palette, PanelTop, ShoppingCart, Star, Sun, Table2, Waves, Wrench, Zap,
} from 'lucide-react';
import { Button } from '../../ui/core';
import { cn } from '../../../utils/cn';
import { fmt } from '../controles';
import { eur as euros, type PreciosDiseno } from '../precios/precios';
import { subirAdjunto } from '../proveedores/datos';
import { cambiarFicha, useFichas } from '../fichas/almacen';
import { datosDelDiseno } from '../partes/datosDiseno';
import { numerosActuales } from '../partes/numeros';
import { elegidasDe, favoritaDe, opcionesDe } from '../partes/opciones';
import { partesDePestana, subsistema } from '../partes/subsistemas';
import type { IdSub, OpcionRodaje } from '../partes/tipos';
import type { ModeloTriciclo } from '../geometriaTriciclo';
import type { Parametros, Resultados } from '../geometria';
import {
  NOMBRE_ESTADO, NOMBRE_ORIGEN, ORDENES, clavePart, ordenar, tarjetaDeParte, type Estado, type MarcasParte, type Orden, type Origen, type Tarjeta,
} from './componentes';

const ICONO: Record<string, typeof Package> = {
  ruedas: CircleDot, frenos: Disc3, direccion: Navigation, suspension: Waves, motor: Zap, controlador: Cpu, reductora: Cog, termico: Fuel,
  carenado: Car, cristales: PanelTop, solar: Sun, accesos: DoorOpen, retrovisores: Eye, luces: Lightbulb, asientos: Armchair, mandos: Gamepad2,
  salpicadero: Gauge, acabado: Palette, bateria: BatteryCharging, bastidor: Frame,
};
const kgTxt = (v: number | null) => (v == null ? 'calculando…' : `${fmt(v, v < 10 ? 2 : 1)} kg`);
const eurTxt = (v: number | null) => (v == null ? 'calculando…' : euros(v));

function leerOrden(clave: string, defecto: Orden): Orden {
  try { const v = localStorage.getItem(clave); return ORDENES.some(o => o.id === v) ? (v as Orden) : defecto; } catch { return defecto; }
}
function useOrden(clave: string, defecto: Orden) {
  const [orden, setOrden] = useState<Orden>(() => leerOrden(clave, defecto));
  useEffect(() => { try { localStorage.setItem(clave, orden); } catch { /* sin almacenamiento */ } }, [clave, orden]);
  return [orden, setOrden] as const;
}

/** The options the design carries for a part: the starred one(s). */
export function elegidasDeParte(sub: IdSub, P: Parametros, lista: OpcionRodaje[] = opcionesDe(sub, P)): OpcionRodaje[] {
  if (sub === 'ruedas') { const f = favoritaDe('ruedas', P); return lista.filter(o => o.id === f.del || o.id === f.tras); }
  if (subsistema(sub).origen === 'modelo') { const ids = elegidasDe(sub, P); return lista.filter(o => ids.includes(o.id)); }
  const f = favoritaDe(sub, P); return lista.filter(o => o.id === f);
}

/** The cards of a tab: one per part it carries, with the design's own figures and the owner's marks. */
export function tarjetasDeTab(tab: string, P: Parametros, precios: PreciosDiseno | null, modelo: ModeloTriciclo | null, res: Resultados | null, leer: (k: string) => MarcasParte): (Tarjeta & { sub: IdSub; dep: string })[] {
  return partesDePestana(tab, P).map(S => {
    let delDiseno: [string, string][] = [];
    try { if (modelo && res) delDiseno = datosDelDiseno(S.id, P, modelo, res).map(([k, v]) => [String(k), String(v)] as [string, string]); } catch { /* sin datos */ }
    return { ...tarjetaDeParte(S, elegidasDeParte(S.id, P), numerosActuales(S.id, precios), leer(clavePart(S.id)), delDiseno), sub: S.id, dep: S.dep };
  });
}

export function ImagenComponente({ url, sub, alt, className }: { url?: string; sub: string; alt: string; className?: string }) {
  const [mal, setMal] = useState(false);
  const Icono = ICONO[sub] ?? Package;
  useEffect(() => setMal(false), [url]);
  return (
    <div className={cn('relative flex aspect-[4/3] items-center justify-center overflow-hidden bg-gradient-to-br from-slate-100 to-slate-200', className)}>
      {url && !mal
        ? <img src={url} alt={alt} loading="lazy" onError={() => setMal(true)} className="h-full w-full object-cover" />
        : <Icono aria-hidden className="h-10 w-10 text-slate-400" strokeWidth={1.4} />}
    </div>
  );
}

export function ChipEstado({ estado, alCambiar }: { estado: Estado; alCambiar?: (e: Estado) => void }) {
  const ok = estado === 'ok', Ic = ok ? CheckCircle2 : Clock;
  const cls = cn('inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[10px] font-semibold', ok ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800');
  if (!alCambiar) return <span className={cls}><Ic className="h-3 w-3" />{ok ? 'OK!' : 'Pendiente'}</span>;
  return (
    <Button variant="ghost" onClick={e => { e.stopPropagation(); alCambiar(ok ? 'pendiente' : 'ok'); }} title={`${NOMBRE_ESTADO[estado]}: pulsa para cambiarlo`}
      className={cn(cls, 'h-auto normal-case tracking-normal hover:opacity-80')}><Ic className="h-3 w-3" />{ok ? 'OK!' : 'Pendiente'}</Button>
  );
}

export function ChipOrigen({ origen }: { origen: Origen }) {
  const Ic = origen === 'externa' ? ShoppingCart : Wrench;
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[10px] font-semibold', origen === 'externa' ? 'bg-sky-100 text-sky-800' : origen === 'propia' ? 'bg-violet-100 text-violet-800' : 'bg-slate-200 text-slate-700')}>
      <Ic className="h-3 w-3" />{NOMBRE_ORIGEN[origen]}
    </span>
  );
}

export function SelectorOrden({ orden, alCambiar, opciones = ORDENES.map(o => o.id) }: { orden: Orden; alCambiar: (o: Orden) => void; opciones?: Orden[] }) {
  return (
    <label className="flex items-center gap-1 text-[11px] text-slate-600">
      <ArrowUpDown className="h-3.5 w-3.5" /><span className="sr-only sm:not-sr-only">Ordenar por</span>
      <select value={orden} onChange={e => alCambiar(e.target.value as Orden)} className="rounded border border-slate-200 bg-white px-1.5 py-1 text-[11px] text-slate-800">
        {ORDENES.filter(o => opciones.includes(o.id)).map(o => <option key={o.id} value={o.id}>{o.nombre}</option>)}
      </select>
    </label>
  );
}

/** One card: picture, title, supplier, cost, weight, main figures, reviewed or not, made or bought. */
export function TarjetaGaleria({ t, sub, activa, alAbrir, estrella, alEstado, pie }: {
  t: Tarjeta; sub: string; activa?: boolean; alAbrir?: () => void;
  /** the star of the card: shown always on a part card; on an alternative, its button */
  estrella?: React.ReactNode;
  alEstado?: (e: Estado) => void;
  pie?: React.ReactNode;
}) {
  const cuerpo = (
    <>
      <div className="relative">
        <ImagenComponente url={t.imagen} sub={sub} alt={t.titulo} />
        <div className="absolute left-1.5 top-1.5">{estrella ?? (t.estrella && <span className="inline-flex items-center rounded-full bg-white/90 p-1 shadow-sm"><Star className="h-3.5 w-3.5 fill-amber-400 text-amber-600" aria-label="en el vehículo" /></span>)}</div>
        <div className="absolute right-1.5 top-1.5"><ChipEstado estado={t.estado} alCambiar={alEstado} /></div>
        <div className="absolute bottom-1.5 left-1.5"><ChipOrigen origen={t.origen} /></div>
      </div>
      <div className="flex flex-1 flex-col gap-1 p-2.5">
        <p className="text-sm font-semibold leading-tight text-slate-900">{t.titulo}</p>
        <p className="line-clamp-2 text-[11px] leading-snug text-slate-600">{t.subtitulo}</p>
        <p className="truncate text-[11px] text-slate-500" title={t.proveedor}>{t.proveedor}</p>
        <div className="flex items-baseline justify-between gap-2 font-mono text-[13px] font-semibold tabular-nums text-slate-900">
          <span>{eurTxt(t.eur)}{t.precioPublicado && <span className="ml-1 font-sans text-[9px] font-medium text-emerald-700">publicado</span>}</span><span>{kgTxt(t.kg)}</span>
        </div>
        {t.por && <p className="-mt-1 text-right text-[10px] text-slate-500">{t.por}</p>}
        {t.caracteristicas.length > 0 && (
          <dl className="mt-0.5 flex flex-col gap-0.5 border-t border-slate-100 pt-1 text-[10.5px] leading-snug">
            {t.caracteristicas.map(([k, v]) => <div key={k} className="flex gap-1"><dt className="shrink-0 text-slate-500">{k}:</dt><dd className="min-w-0 truncate text-slate-700" title={v}>{v}</dd></div>)}
          </dl>
        )}
        {pie}
      </div>
    </>
  );
  const cls = cn('flex flex-col overflow-hidden rounded-xl border bg-white text-left transition', activa ? 'border-teal-600 ring-2 ring-teal-600/30' : 'border-slate-200 hover:border-slate-300 hover:shadow-sm');
  return alAbrir
    ? <div role="button" tabIndex={0} aria-pressed={activa} onClick={alAbrir} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); alAbrir(); } }} className={cn(cls, 'cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600')}>{cuerpo}</div>
    : <div className={cls}>{cuerpo}</div>;
}

/** On top of a department: a card per component the vehicle carries. A click opens it (its alternatives, its data); again, back to the summary. */
export function GaleriaComponentes({ tab, P, precios, modelo, res, sel, alElegir, editable, nombre }: {
  tab: string; P: Parametros; precios: PreciosDiseno | null; modelo: ModeloTriciclo | null; res: Resultados | null;
  sel: IdSub | 'resumen'; alElegir: (s: IdSub | 'resumen') => void; editable: boolean; nombre: string;
}) {
  const fichas = useFichas();
  const [orden, setOrden] = useOrden('aeromovil.galeria.orden', 'vehiculo');
  const tarjetas = useMemo(() => tarjetasDeTab(tab, P, precios, modelo, res, k => fichas.leer(k) as MarcasParte), [tab, P, precios, modelo, res, fichas]);
  if (tarjetas.length === 0) return null;
  const lista = ordenar(tarjetas, orden);
  const kg = tarjetas.reduce((a, t) => a + (t.kg ?? 0), 0), eur = tarjetas.reduce((a, t) => a + (t.eur ?? 0), 0);
  const pendientes = tarjetas.filter(t => t.estado !== 'ok').length, compras = tarjetas.filter(t => t.origen !== 'propia').length;
  return (
    <section aria-label={`Componentes: ${nombre}`} className="mb-3 flex flex-col gap-2">
      <header className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h2 className="text-base font-semibold text-slate-900">Componentes · {nombre}</h2>
        <p className="text-xs text-slate-600">{tarjetas.length} en el vehículo · {euros(eur)} · {fmt(kg, 1)} kg · {compras} de compra · <span className={pendientes ? 'text-amber-700' : 'text-emerald-700'}>{pendientes ? `${pendientes} pendientes de revisar` : 'todos revisados'}</span></p>
        <div className="flex-1" />
        <SelectorOrden orden={orden} alCambiar={setOrden} />
      </header>
      <div className="-mx-1 flex snap-x gap-2 overflow-x-auto px-1 pb-1 sm:mx-0 sm:grid sm:grid-cols-[repeat(auto-fill,minmax(176px,1fr))] sm:overflow-visible sm:px-0">
        {lista.map(t => (
          <div key={t.sub} className="w-[60vw] max-w-[220px] shrink-0 snap-start sm:w-auto sm:max-w-none">
            <TarjetaGaleria t={t} sub={t.sub} activa={sel === t.sub} alAbrir={() => alElegir(sel === t.sub ? 'resumen' : t.sub)}
              alEstado={editable ? e => cambiarFicha(clavePart(t.sub), { estado: e }) : undefined} />
          </div>
        ))}
      </div>
      <p className="text-[11px] text-slate-500">La estrella: lo que lleva el vehículo. Pulsa un componente para ver sus alternativas y sus datos{editable ? '; «OK!» / «Pendiente» se cambia pulsándolo' : ''}.</p>
    </section>
  );
}

/** One picture uploaded for a part or an option (a session is needed; the owner only). */
export function SubirImagen({ alSubir, pieza, texto = 'Imagen' }: { alSubir: (a: { id: number; url: string; nombre: string; tipo: string; bytes: number; fecha: string }) => void; pieza: string; texto?: string }) {
  const entrada = useRef<HTMLInputElement>(null);
  const [estado, setEstado] = useState<string | null>(null);
  return (
    <span className="inline-flex items-center gap-1">
      <input ref={entrada} type="file" accept="image/*" className="hidden" onChange={async e => {
        const f = e.target.files?.[0]; if (!f) return;
        setEstado('Subiendo…');
        try { alSubir(await subirAdjunto(f, pieza)); setEstado(null); } catch (x: any) { setEstado(x?.message || 'No se ha podido subir.'); }
        if (entrada.current) entrada.current.value = '';
      }} />
      <Button variant="ghost" onClick={e => { e.stopPropagation(); entrada.current?.click(); }} className="gap-1 px-1.5 py-0.5 text-[10px] normal-case tracking-normal text-slate-600"><ImagePlus className="h-3.5 w-3.5" />{texto}</Button>
      {estado && <span className="text-[10px] text-slate-500">{estado}</span>}
    </span>
  );
}

/** The owner's marks of a part, in its panel: reviewed, made or bought, supplier, picture. Read-only for everybody else. */
export function MarcasDeParte({ sub, editable, origenDefecto }: { sub: IdSub; editable: boolean; origenDefecto: Origen }) {
  const fichas = useFichas(), clave = clavePart(sub), m = fichas.leer(clave) as MarcasParte;
  const estado = m.estado ?? 'pendiente', origen = m.origen ?? origenDefecto;
  const [prov, setProv] = useState(m.proveedor ?? '');
  useEffect(() => setProv(m.proveedor ?? ''), [m.proveedor]);
  const guardado = fichas.estado(clave);
  if (!editable) return (
    <div className="flex flex-wrap items-center gap-1.5"><ChipEstado estado={estado} /><ChipOrigen origen={origen} />{m.proveedor && <span className="text-[11px] text-slate-600">Proveedor: {m.proveedor}</span>}</div>
  );
  const boton = (activo: boolean, texto: string, alPulsar: () => void) => (
    <Button variant="outline" aria-pressed={activo} onClick={alPulsar} className={cn('px-2 py-0.5 text-[11px] normal-case tracking-normal', activo && 'border-teal-700 bg-teal-700 text-white hover:bg-teal-800')}>{texto}</Button>
  );
  return (
    <div className="flex w-full flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px]">
      <span className="flex gap-1" role="group" aria-label="Revisión">{boton(estado === 'ok', 'OK!', () => cambiarFicha(clave, { estado: 'ok' }))}{boton(estado === 'pendiente', 'Pendiente de revisar', () => cambiarFicha(clave, { estado: 'pendiente' }))}</span>
      <span className="flex gap-1" role="group" aria-label="Origen">{(['externa', 'propia', 'mixta'] as Origen[]).map(o => <span key={o}>{boton(origen === o, NOMBRE_ORIGEN[o], () => cambiarFicha(clave, { origen: o }))}</span>)}</span>
      <label className="flex items-center gap-1 text-slate-600">Proveedor
        <input value={prov} onChange={e => setProv(e.target.value)} onBlur={() => cambiarFicha(clave, { proveedor: prov.trim() || undefined })} placeholder="el del catálogo"
          className="w-40 rounded border border-slate-200 px-1.5 py-0.5 text-[11px]" maxLength={120} />
      </label>
      <SubirImagen pieza={`Componente: ${subsistema(sub).nombre}`} texto={m.imagenes?.length ? 'Cambiar imagen' : 'Añadir imagen'} alSubir={a => cambiarFicha(clave, { imagenes: [a] })} />
      {guardado.estado !== 'quieto' && <span className={cn('text-[10px]', guardado.estado === 'error' || guardado.estado === 'conflicto' ? 'text-red-700' : 'text-slate-500')}>{guardado.estado === 'guardado' ? 'Guardado' : guardado.estado === 'guardando' || guardado.estado === 'pendiente' ? 'Guardando…' : guardado.mensaje}</span>}
    </div>
  );
}

/** The alternatives of a part, collapsed behind a button: a gallery or a table, sortable; the star picks the one the vehicle carries. */
export function GaleriaAlternativas({ sub, tarjetas, alEstrella, ejes, editable, detalle }: {
  sub: IdSub; tarjetas: Tarjeta[];
  alEstrella: (id: string, eje?: 'del' | 'tras') => void;
  /** the wheels: one star per axle */
  ejes?: { del: string; tras: string };
  editable: boolean;
  /** the full option sheets (pros, cons, bill of materials, sources): the old cards */
  detalle: React.ReactNode;
}) {
  const [abierta, setAbierta] = useState(false);
  const [vista, setVista] = useState<'galeria' | 'tabla' | 'fichas'>(() => { try { const v = localStorage.getItem('aeromovil.galeria.vista'); return v === 'tabla' || v === 'fichas' ? v : 'galeria'; } catch { return 'galeria'; } });
  useEffect(() => { try { localStorage.setItem('aeromovil.galeria.vista', vista); } catch { /* sin almacenamiento */ } }, [vista]);
  const [orden, setOrden] = useOrden('aeromovil.galeria.ordenAlt', 'vehiculo');
  const clave = clavePart(sub);
  const lista = ordenar(tarjetas, orden);
  const ponerEstado = (id: string, e: Estado) => cambiarFicha(clave, f => ({ ...f, estadoOpcion: { ...(f.estadoOpcion ?? {}), [id]: e } }));
  const ponerImagen = (id: string, a: Parameters<Parameters<typeof SubirImagen>[0]['alSubir']>[0]) => cambiarFicha(clave, f => ({ ...f, imagenesOpcion: { ...(f.imagenesOpcion ?? {}), [id]: a } }));
  const estrella = (t: Tarjeta) => ejes
    ? (
      <span className="flex gap-0.5 rounded-full bg-white/90 p-0.5 shadow-sm">
        {(['del', 'tras'] as const).map(e => {
          const on = ejes[e] === t.id;
          return <Button key={e} variant="ghost" aria-pressed={on} title={`${on ? 'La lleva' : 'Ponerla'} ${e === 'del' ? 'delante' : 'detrás'}`} onClick={ev => { ev.stopPropagation(); alEstrella(t.id, e); }}
            className={cn('gap-0.5 px-1 py-0.5 text-[9px] normal-case tracking-normal', on ? 'text-amber-700' : 'text-slate-500')}><Star className={cn('h-3.5 w-3.5', on && 'fill-amber-400')} />{e === 'del' ? 'del.' : 'tras.'}</Button>;
        })}
      </span>)
    : (
      <Button variant="ghost" aria-pressed={t.estrella} aria-label={t.estrella ? 'La lleva el vehículo' : 'Ponerla en el vehículo'} title={t.estrella ? 'La lleva el vehículo' : 'Ponerla en el vehículo'}
        onClick={ev => { ev.stopPropagation(); if (!t.estrella) alEstrella(t.id); }} className="rounded-full bg-white/90 p-1 shadow-sm">
        <Star className={cn('h-4 w-4', t.estrella ? 'fill-amber-400 text-amber-600' : 'text-slate-400')} />
      </Button>);

  return (
    <div className="flex flex-col gap-2">
      <Button variant="outline" aria-expanded={abierta} onClick={() => setAbierta(v => !v)} className="w-full justify-center gap-1.5 bg-white px-3 py-2 text-[13px] normal-case tracking-normal">
        <LayoutGrid className="h-4 w-4" />{abierta ? 'Ocultar las alternativas' : `Ver las alternativas y la comparativa (${tarjetas.length})`}
      </Button>
      {abierta && (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <span className="flex gap-1" role="group" aria-label="Vista">
              {([['galeria', 'Galería', LayoutGrid], ['tabla', 'Tabla', Table2], ['fichas', 'Fichas completas', Package]] as const).map(([v, n, Ic]) => (
                <Button key={v} variant="outline" aria-pressed={vista === v} onClick={() => setVista(v)} className={cn('gap-1 px-2 py-1 text-[11px] normal-case tracking-normal', vista === v && 'border-teal-700 bg-teal-700 text-white hover:bg-teal-800')}><Ic className="h-3.5 w-3.5" />{n}</Button>
              ))}
            </span>
            <div className="flex-1" />
            {vista !== 'fichas' && <SelectorOrden orden={orden} alCambiar={setOrden} />}
          </div>
          {vista === 'galeria' && (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-[repeat(auto-fill,minmax(176px,1fr))]">
              {lista.map(t => (
                <TarjetaGaleria key={t.id} t={t} sub={sub} activa={t.estrella} estrella={estrella(t)}
                  alEstado={editable ? e => ponerEstado(t.id, e) : undefined}
                  pie={(editable || t.enlace) && (
                    <div className="mt-auto flex items-center justify-between gap-1 pt-1">
                      {t.enlace ? <a href={t.enlace} target="_blank" rel="noreferrer" onClick={e => e.stopPropagation()} className="inline-flex items-center gap-0.5 text-[10px] text-teal-700 underline">fuente<ExternalLink className="h-2.5 w-2.5" /></a> : <span />}
                      {editable && <SubirImagen pieza={`Alternativa: ${t.titulo}`} alSubir={a => ponerImagen(t.id, a)} />}
                    </div>)} />
              ))}
            </div>
          )}
          {vista === 'tabla' && (
            <div className="overflow-x-auto rounded-lg border border-slate-200">
              <table className="w-full min-w-[760px] text-xs">
                <thead><tr className="border-b border-slate-200 bg-slate-50 text-left text-slate-500">
                  <th className="px-2 py-1.5 font-medium"><span className="sr-only">En el vehículo</span>★</th><th className="px-2 font-medium" /><th className="px-2 font-medium">Componente</th><th className="px-2 font-medium">Proveedor</th>
                  <th className="px-2 font-medium">Origen</th><th className="px-2 text-right font-medium">Peso</th><th className="px-2 text-right font-medium">Precio</th><th className="px-2 font-medium">Características</th><th className="px-2 font-medium">Estado</th>
                </tr></thead>
                <tbody>{lista.map(t => (
                  <tr key={t.id} className={cn('border-b border-slate-100 align-top', t.estrella && 'bg-amber-50/60')}>
                    <td className="px-1 py-1">{estrella(t)}</td>
                    <td className="w-14 px-1 py-1"><ImagenComponente url={t.imagen} sub={sub} alt={t.titulo} className="w-14 rounded" /></td>
                    <td className="px-2 py-1.5 font-semibold text-slate-900">{t.titulo}</td>
                    <td className="px-2 py-1.5 text-slate-600">{t.enlace ? <a href={t.enlace} target="_blank" rel="noreferrer" className="text-teal-700 underline">{t.proveedor}</a> : t.proveedor}</td>
                    <td className="px-2 py-1.5"><ChipOrigen origen={t.origen} /></td>
                    <td className="px-2 py-1.5 text-right font-mono tabular-nums">{kgTxt(t.kg)}</td>
                    <td className="px-2 py-1.5 text-right font-mono tabular-nums">{eurTxt(t.eur)}{t.por && <span className="block font-sans text-[10px] text-slate-500">{t.por}</span>}</td>
                    <td className="px-2 py-1.5 text-slate-600">{t.caracteristicas.map(([k, v]) => `${k}: ${v}`).join(' · ')}</td>
                    <td className="px-2 py-1.5"><ChipEstado estado={t.estado} alCambiar={editable ? e => ponerEstado(t.id, e) : undefined} /></td>
                  </tr>))}</tbody>
              </table>
            </div>
          )}
          {vista === 'fichas' && detalle}
        </>
      )}
    </div>
  );
}
