import { useMemo, useState } from 'react';
import { Check, FileText, Gauge, Highlighter, Layers, Map as MapaIcono, MapPin, Pencil, Plus, Table2, Trash2, X } from 'lucide-react';
import Mapa, { CAPAS, leyendaWms, type CapaId, type Fondo } from '../components/alberche/Mapa';
import Ficha, { Barra, ha, miles } from '../components/alberche/Ficha';
import Documentacion from '../components/alberche/Documentacion';
import Normativa, { VisorNorma } from '../components/alberche/Normativa';
import Situacion from '../components/alberche/Situacion';
import { CLASES_SUELO, PARCELAS, SUELO, type ClaseSuelo } from '../components/alberche/datos';
import { COLOR_PUNTO, COLOR_SUELO, COLOR_ZONA, FORESTAL } from '../components/alberche/colores';
import { DOCUMENTOS, NOTION_RAIZ } from '../components/alberche/documentos';
import { TIPOS_PUNTO, nuevoId, type Notas, type Punto } from '../components/alberche/notas';
import { useNotas } from '../components/alberche/useNotas';
import { cn } from '../utils/cn';

// ============================================================================
// PROYECTO ALBERCHE (2026-12-13, Eugenio)
// ============================================================================
// «Crea un proyecto dentro de la aplicación de Luz & Humanidad que se llame Alberche, y agrega aquí la
// información de estas referencias catastrales. Haz un mapita mirando el catastro, todas las 9 parcelas…
// agrega el tema de la especial protección que hay en la zona verde y… zona salmón… empieza a agregar ahí
// información de todo lo que hay en cada una de las referencias catastrales, y hazlo en un mapa interactivo
// donde podamos agregar la información de interés de este proyecto. Para poder saber qué tipo de
// documentación podemos ir recopilando.»
//
// The page of the project (`config.aplicacion` = 'alberche', migration 0276, luzhumanidad.com/alberche),
// under the site bar (SubpaginaSitio, CON_BARRA). Five tabs (2026-12-15): the situation dashboard, the map with a
// panel per parcel, the table of the nine parcels, the documents as phased cards, and the underlined regulations. What the public maps say about each parcel is fixed data
// (components/alberche/datos.ts, with its sources); what the team writes (points on the map, a note per
// parcel, the state of each document) is `config.alberche`, saved by whoever can edit the page.
//
// components/alberche/:
//   datos.ts          the nine parcels and the Red Natura zones, with sources · documentos.ts the checklist
//   notas.ts          the shape of the shared notes and their cleaning · useNotas.ts permission, draft, saving
//   Mapa.tsx          Leaflet map · Ficha.tsx a parcel's panel · Documentacion.tsx the checklist · colores.ts
//   normativa.ts      the underlined regulations (public/alberche/normativa/*.jpg) · Normativa.tsx gallery and viewer
//   Situacion.tsx     the dashboard

type Pestana = 'situacion' | 'mapa' | 'parcelas' | 'documentos' | 'normativa';
const PESTANAS: { id: Pestana; nombre: string; Icono: typeof Layers }[] = [
  { id: 'situacion', nombre: 'Situación', Icono: Gauge },
  { id: 'mapa', nombre: 'Mapa', Icono: MapaIcono },
  { id: 'parcelas', nombre: 'Las 9 parcelas', Icono: Table2 },
  { id: 'documentos', nombre: 'Documentación', Icono: FileText },
  { id: 'normativa', nombre: 'Normativa subrayada', Icono: Highlighter },
];

const sumaHa = (f: (p: (typeof PARCELAS)[number]) => number) => PARCELAS.reduce((s, p) => s + p.superficie * f(p) / 100, 0);

export default function Alberche({ pagina }: { pagina?: { id: string; config?: any } | null }) {
  const n = useNotas(pagina);
  const [pestana, setPestana] = useState<Pestana>(() => {
    const q = typeof window === 'undefined' ? '' : new URLSearchParams(window.location.search).get('pestana') || '';
    return (PESTANAS.some(x => x.id === q) ? q : 'situacion') as Pestana;
  });
  const [fondo, setFondo] = useState<Fondo>('ortofoto');
  const [capas, setCapas] = useState<Set<CapaId>>(() => new Set(['zonas']));
  const [elegida, setElegida] = useState<string | null>(null);
  const [puntoElegido, setPuntoElegido] = useState<string | null>(null);
  const [anadiendo, setAnadiendo] = useState(false);
  const [verCapas, setVerCapas] = useState(false);
  const [verNorma, setVerNorma] = useState<string | null>(null);

  const total = useMemo(() => PARCELAS.reduce((s, p) => s + p.superficie, 0), []);
  const resumen = useMemo(() => ({
    A: sumaHa(p => p.zonas.A || 0), B: sumaHa(p => p.zonas.B || 0), C: sumaHa(p => p.zonas.C || 0),
    preservado: sumaHa(p => p.montesPreservados), quemado: sumaHa(p => p.forestal.quemado || 0),
    cultivo: sumaHa(p => p.forestal.no_forestal || 0),
    construido: PARCELAS.reduce((s, p) => s + p.construcciones.reduce((t, c) => t + c.m2, 0), 0),
  }), []);
  const hechos = DOCUMENTOS.filter(d => ['revisado', 'no_aplica'].includes(n.notas.documentos[d.id]?.estado)).length
    + n.notas.extra.filter(x => ['revisado', 'no_aplica'].includes(x.estado)).length;
  const totalDocs = DOCUMENTOS.length + n.notas.extra.length;

  const parcela = PARCELAS.find(p => p.ref === elegida) || null;
  const punto = n.notas.puntos.find(p => p.id === puntoElegido) || null;

  const alternarCapa = (id: CapaId) => setCapas(c => { const s = new Set(c); if (s.has(id)) s.delete(id); else s.add(id); return s; });
  const anadirPunto = (lat: number, lon: number) => {
    const id = nuevoId();
    n.cambiar(x => ({ ...x, puntos: [...x.puntos, { id, lat, lon, titulo: '', tipo: 'otro', nota: '' }] }));
    setAnadiendo(false); setElegida(null); setPuntoElegido(id);
  };
  const cambiarPunto = (id: string, c: Partial<Punto>) => n.cambiar(x => ({ ...x, puntos: x.puntos.map(p => (p.id === id ? { ...p, ...c } : p)) }));
  const irAParcela = (ref: string) => { setPestana('mapa'); setPuntoElegido(null); setElegida(ref); };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <style>{ESTILOS}</style>
      <header className="bg-gradient-to-br from-emerald-950 via-slate-900 to-slate-950 text-white">
        <div className="mx-auto max-w-7xl px-4 pb-4 pt-5 sm:px-6 sm:pb-5 sm:pt-7">
          <div className="text-xs font-bold uppercase tracking-widest text-emerald-200/90">Proyecto · Luz &amp; Humanidad</div>
          <h1 className="mt-1 text-2xl font-black tracking-tight sm:text-4xl">Alberche</h1>
          <p className="mt-2 max-w-3xl text-[13px] leading-relaxed text-slate-300 sm:text-base">
            Una finca de nueve parcelas en Aldea del Fresno (Madrid), junto al río Alberche, entera dentro de la Red Natura 2000.
            Aquí está lo que dicen el Catastro y los mapas oficiales de cada parcela, y lo que el equipo va averiguando.
          </p>
          <div className="mt-3 grid grid-cols-2 gap-1.5 sm:mt-4 sm:grid-cols-5 sm:gap-2">
            <Dato etiqueta="Superficie" valor={`${ha(total, 1)} ha`} nota="9 parcelas catastrales" />
            <Dato etiqueta="Zona B · usos tradicionales" valor={`${ha(resumen.B * 1, 0)} ha`} nota={`C: ${ha(resumen.C, 0)} ha · A: ${ha(resumen.A, 1)} ha`} />
            <Dato etiqueta="Monte preservado" valor={`${ha(resumen.preservado, 0)} ha`} nota="encinar, Ley 16/1995" />
            <Dato etiqueta="Quemado" valor={`${ha(resumen.quemado, 0)} ha`} nota="desarbolado tras incendio" />
            <Dato etiqueta="Documentación" valor={`${hechos} de ${totalDocs}`} nota="resueltos" />
          </div>
        </div>
      </header>

      <nav className="sticky top-0 z-[1100] border-b border-slate-200 bg-white/95 backdrop-blur" aria-label="Pestañas">
        <div className="mx-auto flex max-w-7xl items-center gap-2 px-2 sm:px-4">
          <div role="tablist" className="flex min-w-0 flex-1 gap-1 overflow-x-auto py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {PESTANAS.map(({ id, nombre, Icono }) => (
              <button key={id} type="button" role="tab" aria-selected={pestana === id} onClick={() => setPestana(id)}
                className={cn('inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-2 text-sm font-bold transition-all',
                  pestana === id ? 'bg-slate-900 text-white shadow' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900')}>
                <Icono className="h-4 w-4" />{nombre}
              </button>
            ))}
          </div>
          {n.puedeEditar && !n.editando && (
            <button type="button" onClick={n.editar} className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-emerald-600 px-3 py-2 text-sm font-bold text-white hover:bg-emerald-700">
              <Pencil className="h-4 w-4" /> Editar notas
            </button>
          )}
          {n.editando && (
            <>
              <button type="button" onClick={n.descartar} className="inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-2 text-sm font-bold text-slate-600 hover:bg-slate-100"><X className="h-4 w-4" /> Descartar</button>
              <button type="button" onClick={n.guardar} disabled={n.estado === 'guardando'}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-emerald-600 px-3 py-2 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-60">
                <Check className="h-4 w-4" /> {n.estado === 'guardando' ? 'Guardando…' : 'Guardar'}
              </button>
            </>
          )}
          {!n.editando && n.estado === 'guardado' && <span className="shrink-0 text-xs font-bold text-emerald-700">Guardado</span>}
        </div>
        {n.editando && (
          <div className="border-t border-amber-200 bg-amber-50 px-4 py-1.5 text-center text-xs text-amber-900">
            Esta página es pública: no escribas precios, nombres de los vendedores ni datos personales. Eso va en la carpeta de Notion.
            {n.error && <b className="ml-2 text-red-700">{n.error}</b>}
          </div>
        )}
        {!n.editando && n.estado === 'error' && <div className="bg-red-50 px-4 py-1.5 text-center text-xs font-bold text-red-700">{n.error}</div>}
      </nav>

      <main className="mx-auto max-w-7xl px-3 py-4 sm:px-6 sm:py-6">
        {pestana === 'mapa' && (
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
            <div className="relative h-[68vh] min-h-[460px] overflow-hidden rounded-2xl border border-slate-200 bg-slate-200 shadow-sm lg:h-[calc(100svh-15rem)]">
              <Mapa fondo={fondo} capas={capas} elegida={elegida} onElegir={r => { setElegida(r); if (r) setPuntoElegido(null); }}
                puntos={n.notas.puntos} anadiendo={anadiendo} onAnadir={anadirPunto} onElegirPunto={id => { setPuntoElegido(id); setElegida(null); }} />

              <div className="absolute right-3 top-3 z-[1000] w-64 max-w-[calc(100%-4.5rem)]">
                <button type="button" onClick={() => setVerCapas(v => !v)}
                  className="ml-auto flex items-center gap-1.5 rounded-xl bg-white/95 px-3 py-2 text-sm font-bold text-slate-800 shadow hover:bg-white">
                  <Layers className="h-4 w-4" /> Capas
                </button>
                {verCapas && (
                  <div className="mt-2 max-h-[55vh] overflow-y-auto rounded-xl bg-white/95 p-3 text-xs shadow-lg">
                    <div className="mb-2 flex gap-1">
                      {(['ortofoto', 'mapa'] as Fondo[]).map(f => (
                        <button key={f} type="button" onClick={() => setFondo(f)}
                          className={cn('flex-1 rounded-lg px-2 py-1 font-bold', fondo === f ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200')}>
                          {f === 'ortofoto' ? 'Foto aérea' : 'Mapa'}
                        </button>
                      ))}
                    </div>
                    {CAPAS.map(c => (
                      <label key={c.id} className="flex cursor-pointer items-start gap-2 py-1">
                        <input type="checkbox" checked={capas.has(c.id)} onChange={() => alternarCapa(c.id)} className="mt-0.5 accent-emerald-600" />
                        <span className="flex-1">
                          <span className="font-semibold text-slate-800">{c.nombre}</span>
                          {capas.has(c.id) && c.id === 'zonas' && (
                            <span className="mt-1 block space-y-0.5">
                              {(['A', 'B', 'C'] as const).map(z => (
                                <span key={z} className="flex items-center gap-1.5 text-[11px] text-slate-600"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: COLOR_ZONA[z].relleno }} />{COLOR_ZONA[z].nombre}</span>
                              ))}
                            </span>
                          )}
                          {capas.has(c.id) && leyendaWms(c.id) && <img src={leyendaWms(c.id)!} alt={`Leyenda: ${c.nombre}`} className="mt-1 max-w-full" loading="lazy" />}
                        </span>
                      </label>
                    ))}
                    <p className="mt-2 border-t border-slate-200 pt-2 text-[10px] leading-snug text-slate-500">Capas servidas en directo por la Comunidad de Madrid (IDEM), el Catastro y el IGN.</p>
                  </div>
                )}
              </div>

              {!verCapas && capas.has('zonas') && (
                <div className="pointer-events-none absolute bottom-8 left-2 z-[1000] rounded-xl bg-white/90 px-2.5 py-1.5 text-[11px] shadow">
                  {(['A', 'B', 'C'] as const).map(z => (
                    <div key={z} className="flex items-center gap-1.5 text-slate-700"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: COLOR_ZONA[z].relleno }} />{COLOR_ZONA[z].nombre}</div>
                  ))}
                </div>
              )}

              {n.editando && (
                <button type="button" onClick={() => setAnadiendo(a => !a)}
                  className={cn('absolute bottom-8 left-1/2 z-[1000] inline-flex -translate-x-1/2 items-center gap-1.5 rounded-full px-4 py-2 text-sm font-bold shadow-lg',
                    anadiendo ? 'bg-amber-400 text-slate-900' : 'bg-emerald-600 text-white hover:bg-emerald-700')}>
                  {anadiendo ? <><X className="h-4 w-4" /> Pincha en el mapa donde va el punto</> : <><Plus className="h-4 w-4" /> Añadir un punto</>}
                </button>
              )}
            </div>

            <aside className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm lg:h-[calc(100svh-15rem)]">
              {parcela ? <Ficha p={parcela} notas={n.notas} editando={n.editando} cambiar={n.cambiar} onCerrar={() => setElegida(null)} />
                : punto ? <PanelPunto p={punto} editando={n.editando} cambiar={c => cambiarPunto(punto.id, c)}
                    quitar={() => { n.cambiar(x => ({ ...x, puntos: x.puntos.filter(q => q.id !== punto.id) })); setPuntoElegido(null); }} cerrar={() => setPuntoElegido(null)} />
                : <PanelInicio notas={n.notas} onParcela={r => setElegida(r)} onPunto={id => setPuntoElegido(id)} />}
            </aside>
          </div>
        )}

        {pestana === 'parcelas' && <TablaParcelas resumen={resumen} total={total} onParcela={irAParcela} />}
        {pestana === 'situacion' && <Situacion notas={n.notas} onVerNorma={setVerNorma} onIr={p => { setPestana(p); window.scrollTo({ top: 0 }); }} />}
        {pestana === 'documentos' && <Documentacion notas={n.notas} editando={n.editando} cambiar={n.cambiar} onVerNorma={setVerNorma} />}
        {pestana === 'normativa' && <Normativa onVer={setVerNorma} />}
        <VisorNorma id={verNorma} onCerrar={() => setVerNorma(null)} />

        <footer className="mt-8 border-t border-slate-200 pt-4 text-xs leading-relaxed text-slate-500">
          <p><b className="text-slate-700">De dónde salen los datos.</b> Geometría, superficies, cultivos y construcciones: Dirección General del Catastro (13 de diciembre de 2026).
            Zonas del plan de gestión de Red Natura 2000, mapa forestal, montes preservados, hábitats, cauces, vía pecuaria y coto: Infraestructura de Datos Espaciales de la Comunidad de Madrid (IDEM), cruzados con cada parcela.
            Los porcentajes de mapa forestal y afecciones son estimaciones cercanas (±1 %), no una medición en campo. Esto ayuda a saber qué preguntar; no sustituye a un informe técnico ni jurídico.</p>
          <p className="mt-2"><a href={NOTION_RAIZ} target="_blank" rel="noopener noreferrer" className="font-bold text-emerald-700 hover:underline">Carpeta del proyecto en Notion</a></p>
        </footer>
      </main>
    </div>
  );
}

function Dato({ etiqueta, valor, nota }: { etiqueta: string; valor: string; nota?: string }) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/5 px-2.5 py-1.5 sm:rounded-2xl sm:px-3 sm:py-2">
      <div className="text-[10px] font-bold uppercase tracking-wide text-slate-400 sm:text-[11px]">{etiqueta}</div>
      <div className="text-lg font-black sm:text-xl">{valor}</div>
      {nota && <div className="text-[11px] text-slate-400">{nota}</div>}
    </div>
  );
}

function PanelInicio({ notas, onParcela, onPunto }: { notas: Notas; onParcela: (ref: string) => void; onPunto: (id: string) => void }) {
  return (
    <div className="h-full overflow-y-auto p-4 text-sm">
      <h3 className="text-base font-black text-slate-900">Pincha en una parcela</h3>
      <p className="mt-1 text-slate-600">Verás qué dice el Catastro, en qué zona de Red Natura está, qué marca el mapa forestal, qué afecciones tiene y qué documentos la afectan.</p>
      <div className="mt-3 grid grid-cols-3 gap-1.5">
        {PARCELAS.map(p => (
          <button key={p.ref} type="button" onClick={() => onParcela(p.ref)}
            className="rounded-xl border border-slate-200 px-2 py-2 text-left hover:border-emerald-400 hover:bg-emerald-50">
            <div className="text-sm font-black text-slate-900">{p.poligono}-{p.parcela}</div>
            <div className="text-[11px] text-slate-500">{ha(p.superficie, 1)} ha</div>
          </button>
        ))}
      </div>
      <h3 className="mt-5 text-xs font-black uppercase tracking-wide text-slate-500">Puntos de interés</h3>
      {notas.puntos.length === 0
        ? <p className="mt-1 text-slate-400">Todavía no hay ninguno. Quien puede editar la página los añade con «Editar notas».</p>
        : <ul className="mt-1 space-y-1">
            {notas.puntos.map(p => (
              <li key={p.id}>
                <button type="button" onClick={() => onPunto(p.id)} className="flex w-full items-center gap-2 rounded-lg px-1 py-1 text-left hover:bg-slate-50">
                  <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: COLOR_PUNTO[p.tipo] }} />
                  <span className="flex-1 truncate">{p.titulo || 'Punto sin título'}</span>
                  <MapPin className="h-3.5 w-3.5 text-slate-400" />
                </button>
              </li>
            ))}
          </ul>}
    </div>
  );
}

function PanelPunto({ p, editando, cambiar, quitar, cerrar }: { p: Punto; editando: boolean; cambiar: (c: Partial<Punto>) => void; quitar: () => void; cerrar: () => void }) {
  const tipo = TIPOS_PUNTO.find(t => t.id === p.tipo);
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-start gap-2 border-b border-slate-200 p-4">
        <span className="mt-1.5 h-3.5 w-3.5 shrink-0 rounded-full" style={{ background: COLOR_PUNTO[p.tipo] }} />
        <div className="min-w-0 flex-1">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">{tipo?.nombre}</div>
          <h3 className="text-lg font-black leading-tight">{p.titulo || 'Punto sin título'}</h3>
          <div className="font-mono text-[11px] text-slate-400">{p.lat.toFixed(5)}, {p.lon.toFixed(5)}</div>
        </div>
        <button type="button" onClick={cerrar} aria-label="Cerrar" className="rounded-full p-1 text-slate-400 hover:bg-slate-100"><X className="h-5 w-5" /></button>
      </div>
      <div className="flex-1 space-y-3 overflow-y-auto p-4 text-sm">
        {editando ? (
          <>
            <input autoFocus value={p.titulo} onChange={e => cambiar({ titulo: e.target.value })} placeholder="Qué es (p. ej. «Pozo junto a la nave»)"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 font-bold focus:border-emerald-500 focus:outline-none" />
            <select value={p.tipo} onChange={e => cambiar({ tipo: e.target.value as Punto['tipo'] })} className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2">
              {TIPOS_PUNTO.map(t => <option key={t.id} value={t.id}>{t.nombre}</option>)}
            </select>
            <textarea value={p.nota} onChange={e => cambiar({ nota: e.target.value })} rows={6} placeholder="Lo que sabemos, qué hay que preguntar, enlaces…"
              className="w-full rounded-xl border border-slate-300 p-3 focus:border-emerald-500 focus:outline-none" />
            <button type="button" onClick={quitar} className="inline-flex items-center gap-1 rounded-full border border-slate-300 px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-red-50 hover:text-red-700">
              <Trash2 className="h-3.5 w-3.5" /> Quitar este punto
            </button>
            <p className="text-xs text-slate-500">Se guarda con «Guardar», arriba.</p>
          </>
        ) : p.nota ? <p className="whitespace-pre-wrap text-slate-700">{p.nota}</p> : <p className="text-slate-400">Sin notas.</p>}
      </div>
    </div>
  );
}

function TablaParcelas({ resumen, total, onParcela }: { resumen: Record<string, number>; total: number; onParcela: (ref: string) => void }) {
  const vina = PARCELAS.reduce((s, p) => s + p.cultivos.filter(c => c.codigo === 'V-').reduce((t, c) => t + c.m2, 0), 0);
  const regadio = PARCELAS.reduce((s, p) => s + p.cultivos.filter(c => c.codigo === 'CR').reduce((t, c) => t + c.m2, 0), 0);
  const encinar = PARCELAS.reduce((s, p) => s + p.cultivos.filter(c => c.codigo === 'FE').reduce((t, c) => t + c.m2, 0), 0);
  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
        <h2 className="text-base font-black">Lo que dicen los datos</h2>
        <ul className="mt-2 grid gap-2 text-sm leading-relaxed text-slate-700 md:grid-cols-2">
          <li><b>Las Normas de 1997 la clasifican como suelo no urbanizable protegido:</b> sobre todo Clase V de interés edafológico (agricultura, sin vivienda), con la franja del río y los arroyos en Clase I.2 y el encinar en Clases II y III.</li>
          <li><b>Toda la finca está en Red Natura 2000</b> (ZEC y ZEPA del Alberche y el Cofio). El plan de gestión la reparte así: {ha(resumen.B, 1)} ha en zona B, {ha(resumen.C, 1)} ha en zona C y {ha(resumen.A, 1)} ha en zona A, junto al río.</li>
          <li><b>Según el Catastro</b> hay {ha(vina, 1)} ha de viña de secano, {ha(regadio, 1)} ha de regadío, {ha(encinar, 1)} ha de encinar y el resto pastos y labor de secano, con {miles(resumen.construido)} m² construidos en las parcelas 19-1, 19-2 y 19-28.</li>
          <li><b>El encinar de las parcelas 14-4 y 15-177 es monte preservado</b> ({ha(resumen.preservado, 1)} ha) y dehesa de encina, un hábitat protegido.</li>
          <li><b>Unas {ha(resumen.quemado, 0)} ha de la parcela 19-2 figuran como desarbolado tras un incendio.</b> Es lo primero que hay que aclarar: la Ley de Montes impide, salvo excepciones, cambiar el uso forestal de un terreno quemado durante 30 años.</li>
          <li><b>El mapa forestal y el Catastro no siempre coinciden.</b> Donde el Catastro ve viña o pasto, el mapa forestal a veces ve matorral o retamar. Solo {ha(resumen.cultivo, 0)} de las {ha(total, 0)} ha quedan fuera del terreno forestal: eso pesa en lo que se podrá cultivar.</li>
          <li><b>Tres arroyos, el río y una vía pecuaria.</b> Los arroyos de la Berciana, Serrantes y Alto Peral cruzan la finca, y el Cordel de las Merinas toca las parcelas 14-4 y 15-177.</li>
        </ul>
      </section>

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
        <table className="w-full min-w-[1000px] text-sm">
          <thead className="bg-slate-50 text-left text-[11px] font-black uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-3 py-2">Parcela</th><th className="px-3 py-2">Paraje</th><th className="px-3 py-2 text-right">Hectáreas</th>
              <th className="px-3 py-2">Clase de suelo (1997)</th><th className="px-3 py-2">Zonas Red Natura</th><th className="px-3 py-2">Mapa forestal</th>
              <th className="px-3 py-2 text-right">Monte preservado</th><th className="px-3 py-2 text-right">Construido</th><th className="px-3 py-2">Agua y vías</th>
            </tr>
          </thead>
          <tbody>
            {PARCELAS.map(p => {
              const construido = p.construcciones.reduce((s, c) => s + c.m2, 0);
              return (
                <tr key={p.ref} onClick={() => onParcela(p.ref)} className="cursor-pointer border-t border-slate-100 hover:bg-emerald-50/60">
                  <td className="px-3 py-2"><div className="font-black">{p.poligono}-{p.parcela}</div><div className="font-mono text-[10px] text-slate-400">{p.ref}</div></td>
                  <td className="px-3 py-2">{p.paraje}</td>
                  <td className="px-3 py-2 text-right font-bold tabular-nums">{ha(p.superficie)}</td>
                  <td className="w-40 px-3 py-2">
                    <Barra partes={(Object.entries(SUELO[p.ref] || {}) as [ClaseSuelo, number][]).map(([k, v]) => ({ pct: v, color: COLOR_SUELO[k], nombre: CLASES_SUELO[k].nombre }))} />
                    <div className="mt-0.5 text-[10px] text-slate-500">{(Object.entries(SUELO[p.ref] || {}) as [ClaseSuelo, number][]).filter(([, v]) => v >= 2).map(([k, v]) => `${k === 'I2' ? 'I.2' : k} ${v} %`).join(' · ')}</div>
                  </td>
                  <td className="w-40 px-3 py-2">
                    <Barra partes={(['A', 'B', 'C'] as const).map(z => ({ pct: p.zonas[z] || 0, color: COLOR_ZONA[z].relleno, nombre: COLOR_ZONA[z].nombre }))} />
                    <div className="mt-0.5 text-[10px] text-slate-500">{(['A', 'B', 'C'] as const).filter(z => (p.zonas[z] || 0) >= 1).map(z => `${z} ${Math.round(p.zonas[z] || 0)} %`).join(' · ')}</div>
                  </td>
                  <td className="w-40 px-3 py-2">
                    <Barra partes={Object.entries(p.forestal).map(([k, v]) => ({ pct: v, color: FORESTAL[k]?.color || '#94a3b8', nombre: FORESTAL[k]?.nombre || k }))} />
                    {(p.forestal.quemado || 0) > 0 && <div className="mt-0.5 text-[10px] font-bold text-red-700">{Math.round(p.forestal.quemado)} % quemado</div>}
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums">{p.montesPreservados >= 1 ? `${Math.round(p.montesPreservados)} %` : '—'}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{construido ? `${miles(construido)} m²` : '—'}</td>
                  <td className="px-3 py-2 text-xs text-slate-600">{[...p.arroyos.map(a => a.replace(/^(Arroyo|Barranco) (de la |del |de )?/, '')), p.viaPecuaria].filter(Boolean).join(' · ') || '—'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// Labels of the parcels on the map, and Leaflet's panes kept under the site's sticky bar.
const ESTILOS = `
.alb-etiqueta span{display:inline-block;padding:1px 6px;border-radius:9999px;background:rgba(15,23,42,.82);color:#fde047;font:800 11px/16px system-ui,sans-serif;white-space:nowrap;transform:translateX(-50%);margin-left:22px}
.alb-mapa.leaflet-container{font-family:inherit;background:#e2e8f0}
`;
