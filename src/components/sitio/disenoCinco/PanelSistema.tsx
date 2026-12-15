import { cloneElement, isValidElement, useEffect, useState, type ComponentType, type ReactElement, type ReactNode } from 'react';
import {
  ArrowLeftRight, ArrowRight, ArrowUpRight, Axe, BatteryCharging, Bike, BookOpen, Building2, Cable, Car, ChartPie, Clapperboard, Flame, FolderKanban, Fuel,
  Gauge, Globe, GraduationCap, HandHeart, Heater, Laptop, Lightbulb, Link, ListChecks, MapPin, Network, Newspaper, PlugZap, Server, Share2, Store, Sun,
  Users, Waves, Wind, X, Zap,
} from 'lucide-react';
import { FLUJOS, type Sistema } from './sistemas';
import { PROVEEDOR } from '../../../data/redIntercambio';
import { miniatura } from '../../../utils/miniatura';
import type { ProyectoPortada } from '../portadaEscaparate';

// ============================================================================
// DISEÑO 5: AN AREA AS A SYSTEM, DRAWN AS A CIRCLE (2026-12-15, 11:39 and 13:39, Eugenio)
// ============================================================================
// 11:39: «en el menú derecho te dice aprendizajes… sistemas… proveedores… personas… proyectos, vídeos, contenido».
// 13:39: «que me aparezca como un diagrama de cómo funciona la energía y todo lo que está integrado en forma de círculo
// y todos los elementos que hay… un diagrama con varias capas… la capa de los sistemas que están ahí dibujados dentro,
// y luego… los proveedores… ejemplos, aprendizajes, proyectos, contenidos… en vez de ser una lista, un poco más
// visual»; and «si pincho en leña del bosque, me tiene que aparecer en la ventana lateral información sobre la leña».
//
// Three layers. In the middle, what receives: the aldea (its hogares and its social centre). Round it, the components
// of the system, with its flows as moving arrows coloured by what runs through them. Outside, the ways in: learning,
// suppliers, people, projects, videos and press. Every element is a button; its detail opens under the circle. A
// component chosen on the map is chosen here too, and the other way round.

type Video = { id: string; titulo: string; miniatura: string; proyectos: Array<{ titulo: string; url: string }> };
type Noticia = { titulo: string; url: string; medio: string; fechaTexto: string | null; imagen: string | null; video: boolean; proyectos: Array<{ titulo: string; url: string }> };

/** The videos and the press of the site, once per visit: the diagram shows those of the area's projects. */
let pedido: Promise<{ videos: Video[]; noticias: Noticia[] }> | null = null;
function useNoticias(raizId: string | null) {
  const [datos, setDatos] = useState<{ videos: Video[]; noticias: Noticia[] } | null>(null);
  useEffect(() => {
    if (!raizId) { setDatos({ videos: [], noticias: [] }); return; }
    let vivo = true;
    pedido ||= fetch(`/api/sitio/noticias/${encodeURIComponent(raizId)}`).then(r => (r.ok ? r.json() : null))
      .then(j => ({ videos: Array.isArray(j?.videos) ? j.videos : [], noticias: Array.isArray(j?.noticias) ? j.noticias : [] }))
      .catch(() => { pedido = null; return { videos: [], noticias: [] }; });
    pedido.then(d => { if (vivo) setDatos(d); });
    return () => { vivo = false; };
  }, [raizId]);
  return datos;
}

type IdNodo = 'soluciones' | 'aprender' | 'proveedores' | 'personas' | 'proyectos' | 'videos' | 'contenido';
type Icono = ComponentType<{ className?: string; x?: number; y?: number; width?: number; height?: number; strokeWidth?: number }>;
const ICONO_PIEZA: Record<string, Icono> = {
  // aldea
  fotovoltaica: Sun, baterias: BatteryCharging, generador: Fuel, biomasa: Flame, calefaccion: Heater, bosque: Axe,
  // individuo
  mochila: Sun, bateriaPortatil: BatteryCharging, luzSolar: Lightbulb, portatil: Laptop, bici: Bike, saberSolar: GraduationCap,
  // hogar
  pergolaSolar: Sun, inversor: Zap, bateriaCasa: BatteryCharging, contador: Gauge, estufa: Heater, cocheFam: Car,
  // pueblo
  tejados: Sun, ayuntamiento: Users, reparto: ChartPie, bateriaPueblo: BatteryCharging, rio: Waves, aparcamiento: PlugZap,
  // ciudad
  eolica: Wind, redCiudad: Network, autoconsumoRemoto: Share2, datos: Server, redCalor: Flame, rehabilitacion: Building2,
  // país
  plantaSolar: Sun, eolicaPais: Wind, presa: Waves, redElectrica: Zap, intercambio: ArrowLeftRight, autoconsumoPais: Share2,
  // continente
  eolicaMar: Wind, solarSur: Sun, superred: Cable, interconexiones: Link, almacenCont: BatteryCharging,
  // planeta
  solarPlaneta: Sun, cablesIntercont: Cable, minirredes: Lightbulb, accesoUniversal: HandHeart, proyectosInt: Globe,
};

// The circle's geometry, in its own units.
const T = 480, C = T / 2, R_NUCLEO = 54, R_SIS = 122, R_FUERA = 192, N_SIS = 26, N_FUERA = 23;
const punto = (r: number, g: number) => [C + r * Math.cos((g * Math.PI) / 180), C + r * Math.sin((g * Math.PI) / 180)] as const;

/** A name in at most two lines of about `n` letters, for the circle. */
function lineas(t: string, n = 15): string[] {
  const palabras = t.split(' '), out: string[] = [];
  for (const p of palabras) {
    const u = out[out.length - 1];
    if (u !== undefined && (u + ' ' + p).length <= n) out[out.length - 1] = u + ' ' + p;
    else out.push(p);
  }
  return out.length > 2 ? [out[0], out.slice(1).join(' ').slice(0, n - 1) + '…'] : out;
}

export function PanelSistema({ sistema, nombre, area, aprender, personas, proyectos, enlaceProyecto, raizId, pieza, elegirPieza, soluciones, todas }: {
  sistema: Sistema;
  /** The area's name, for the circle's description («Energía»). */
  area: string;
  /** Every solution of the area at this scale, those without a piece on the map too. */
  todas: ReactNode;
  /** Where: «una aldea» (the scale's own words). */
  nombre: string;
  aprender: ReactNode;
  personas: ReactNode;
  proyectos: ProyectoPortada[];
  enlaceProyecto: (p: ProyectoPortada) => string;
  raizId: string | null;
  /** The piece chosen on the map (or here). */
  pieza: string | null;
  elegirPieza: (id: string | null) => void;
  /** The solutions of a piece at this scale, in any area, as cards. */
  soluciones: (pieza: string) => ReactNode;
}) {
  const datos = useNoticias(raizId);
  const [nodo, setNodo] = useState<IdNodo | null>(null);
  const comp = sistema.componentes.find(c => c.pieza === pieza) || null;
  // Choosing a component on the map closes whatever outer element was open.
  useEffect(() => { if (comp) setNodo(null); }, [comp]);
  const urls = new Set(proyectos.map(p => p.url));
  const deAqui = (lista: Array<{ url: string }>) => lista.some(x => urls.has(x.url));
  const videos = (datos?.videos || []).filter(v => deAqui(v.proyectos));
  const noticias = (datos?.noticias || []).filter(n => !n.video && deAqui(n.proyectos));
  const proveedores = sistema.proveedores.map(id => PROVEEDOR[id]).filter(Boolean);

  // The components round the middle, the first at the top.
  const angulo = (i: number) => -90 + (i * 360) / sistema.componentes.length;
  const pos = Object.fromEntries(sistema.componentes.map((c, i) => [c.pieza, punto(R_SIS, angulo(i))])) as Record<string, readonly [number, number]>;
  const alCentro = (id: string) => !pos[id];
  // One arrow per pair and kind: «to the hogares» and «to the social centre» both run to the middle.
  const flechas = [...new Map(sistema.flujos.map(f => [`${f.de}>${alCentro(f.a) ? 'centro' : f.a}>${f.tipo}`, f])).values()];
  const FUERA: Array<{ id: IdNodo; nombre: string; icono: Icono; dato: string }> = [
    { id: 'soluciones', nombre: 'Soluciones', icono: ListChecks, dato: '' },
    { id: 'aprender', nombre: 'Aprendizajes', icono: BookOpen, dato: '3 niveles' },
    { id: 'proveedores', nombre: 'Proveedores', icono: Store, dato: String(proveedores.length) },
    { id: 'personas', nombre: 'Personas', icono: Users, dato: '' },
    { id: 'proyectos', nombre: 'Proyectos', icono: FolderKanban, dato: String(proyectos.length) },
    { id: 'videos', nombre: 'Vídeos', icono: Clapperboard, dato: datos ? String(videos.length) : '…' },
    { id: 'contenido', nombre: 'Contenido', icono: Newspaper, dato: datos ? String(noticias.length) : '…' },
  ];
  const elegirNodo = (id: IdNodo) => { elegirPieza(null); setNodo(n => (n === id ? null : id)); };

  return (
    <div className="mt-2">
      <svg viewBox={`0 0 ${T} ${T}`} className="mx-auto block w-full max-w-[520px]" role="group" aria-label={`Cómo funciona ${area.toLowerCase()} en ${nombre}`}>
        <defs>
          {Object.entries(FLUJOS).map(([k, f]) => (
            <marker key={k} id={`flecha-${k}`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
              <path d="M0 0 10 5 0 10z" fill={f.color} />
            </marker>
          ))}
        </defs>
        <style>{'@keyframes luz5-corre { to { stroke-dashoffset: -26; } } .luz5-flujo { animation: luz5-corre 1.6s linear infinite; } @media (prefers-reduced-motion: reduce) { .luz5-flujo { animation: none; } }'}</style>
        {/* The layers */}
        <circle cx={C} cy={C} r={R_FUERA} fill="none" stroke="rgb(168 132 40 / 0.35)" strokeWidth={1.2} strokeDasharray="3 6" />
        <circle cx={C} cy={C} r={R_SIS} fill="rgb(250 246 234)" stroke="rgb(168 132 40 / 0.55)" strokeWidth={1.2} />

        {/* The flows: piece to piece along a curve, piece to the middle straight in */}
        {flechas.map(f => {
          const [x1, y1] = pos[f.de];
          let d: string;
          if (alCentro(f.a)) {
            const l = Math.hypot(x1 - C, y1 - C), ux = (C - x1) / l, uy = (C - y1) / l;
            const sx = x1 + ux * (N_SIS + 4), sy = y1 + uy * (N_SIS + 4), ex = C - ux * (R_NUCLEO + 8), ey = C - uy * (R_NUCLEO + 8);
            d = `M${sx.toFixed(1)} ${sy.toFixed(1)} L${ex.toFixed(1)} ${ey.toFixed(1)}`;
          } else {
            const [x2, y2] = pos[f.a];
            const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, cx = C + (mx - C) * 0.45, cy = C + (my - C) * 0.45;
            const recorta = (ax: number, ay: number, bx: number, by: number) => { const l = Math.hypot(bx - ax, by - ay); return [ax + (bx - ax) * (N_SIS + 4) / l, ay + (by - ay) * (N_SIS + 4) / l]; };
            const [sx, sy] = recorta(x1, y1, cx, cy), [ex, ey] = recorta(x2, y2, cx, cy);
            d = `M${sx.toFixed(1)} ${sy.toFixed(1)} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`;
          }
          const luce = !comp || comp.pieza === f.de || comp.pieza === f.a;
          return (
            <path key={`${f.de}-${f.a}-${f.tipo}`} d={d} fill="none" stroke={FLUJOS[f.tipo].color} strokeWidth={3.2} strokeLinecap="round"
              strokeDasharray="8 5" className="luz5-flujo" markerEnd={`url(#flecha-${f.tipo})`} opacity={luce ? 1 : 0.18} />
          );
        })}

        {/* What receives: the aldea */}
        <circle cx={C} cy={C} r={R_NUCLEO} fill="var(--noche)" />
        <text x={C} y={C - 8 + (2 - Math.min(2, sistema.centro.sub.flatMap(t => lineas(t, 13)).length)) * 6} textAnchor="middle" className="fill-white text-[17px] font-black">{sistema.centro.titulo}</text>
        {/* The lines under the title, each wrapped to the circle's width («700 – 5.000 personas» spilled out) */}
        {sistema.centro.sub.flatMap(t => lineas(t, 13)).slice(0, 2).map((t, i, todas) => (
          <text key={i} x={C} y={C + 9 + (2 - todas.length) * 6 + i * 13} textAnchor="middle" className="fill-[rgb(236_210_130)] text-[10.5px] font-bold">{t}</text>
        ))}

        {/* The components */}
        {sistema.componentes.map(c => {
          const [x, y] = pos[c.pieza], I = ICONO_PIEZA[c.pieza] || MapPin, act = comp?.pieza === c.pieza;
          const elegir = () => { setNodo(null); elegirPieza(act ? null : c.pieza); };
          return (
            <g key={c.pieza} role="button" tabIndex={0} aria-pressed={act} aria-label={c.nombre} data-nodo-componente={c.pieza} className="cursor-pointer outline-none"
              onClick={elegir} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); elegir(); } }}>
              <circle cx={x} cy={y} r={N_SIS + 6} fill="transparent" />
              <circle cx={x} cy={y} r={N_SIS} fill={act ? 'rgb(252 228 56)' : '#fff'} stroke={act ? 'var(--noche)' : 'rgb(245 196 0)'} strokeWidth={act ? 2.5 : 2} />
              <I x={x - 11} y={y - 11} width={22} height={22} strokeWidth={1.8} className="text-[rgb(30_24_60)]" />
              <text x={x} y={y + N_SIS + 15} textAnchor="middle" className="fill-[rgb(30_24_60)] text-[12px] font-black">
                {lineas(c.corto).map((l, i) => <tspan key={i} x={x} dy={i ? 13 : 0}>{l}</tspan>)}
              </text>
            </g>
          );
        })}

        {/* The ways in */}
        {FUERA.map((n, i) => {
          const [x, y] = punto(R_FUERA, -90 + (i * 360) / FUERA.length), I = n.icono, act = nodo === n.id;
          return (
            <g key={n.id} role="button" tabIndex={0} aria-pressed={act} aria-label={n.nombre} data-nodo={n.id} className="cursor-pointer outline-none"
              onClick={() => elegirNodo(n.id)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); elegirNodo(n.id); } }}>
              <circle cx={x} cy={y} r={N_FUERA + 6} fill="transparent" />
              <circle cx={x} cy={y} r={N_FUERA} fill={act ? 'rgb(252 228 56)' : 'var(--noche)'} stroke={act ? 'var(--noche)' : 'rgb(236 210 130 / 0.8)'} strokeWidth={1.5} />
              <I x={x - 10} y={y - 10} width={20} height={20} strokeWidth={1.9} className={act ? 'text-[rgb(30_24_60)]' : 'text-[rgb(252_228_56)]'} />
              <text x={x} y={y + N_FUERA + 14} textAnchor="middle" className="fill-[rgb(30_24_60)] text-[12px] font-black">{n.nombre}</text>
              {n.dato && <text x={x} y={y + N_FUERA + 27} textAnchor="middle" className="fill-slate-500 text-[10.5px] font-bold">{n.dato}</text>}
            </g>
          );
        })}
      </svg>

      {/* What runs, by colour */}
      {sistema.flujos.length > 0 && <ul className="mt-1 flex flex-wrap justify-center gap-x-3.5 gap-y-1" aria-label="Flujos">
        {Object.entries(FLUJOS).filter(([k]) => sistema.flujos.some(f => f.tipo === k)).map(([k, f]) => (
          <li key={k} className="flex items-center gap-1.5 text-[12px] font-semibold text-slate-600" title={f.texto}>
            <span aria-hidden className="h-1 w-4 rounded-full" style={{ background: f.color }} />{f.nombre}
          </li>
        ))}
      </ul>}

      {/* The chosen element */}
      <div className="mt-3">
        {comp ? <FichaComponente c={comp} sistema={sistema} soluciones={soluciones(comp.pieza)} proveedores={proveedores} cerrar={() => elegirPieza(null)} />
          : nodo === 'aprender' ? (isValidElement(aprender) ? cloneElement(aprender as ReactElement<{ abierto?: boolean }>, { abierto: true }) : aprender)
          : nodo ? (
            <Tarjeta titulo={FUERA.find(f => f.id === nodo)!.nombre} cerrar={() => setNodo(null)}>
              {nodo === 'soluciones' && <div className="bg-white p-2.5">{todas}</div>}
              {nodo === 'proveedores' && <ListaProveedores proveedores={proveedores} />}
              {nodo === 'personas' && <div className="bg-white p-3">{personas || <p className="text-[13px] text-slate-600">Todavía no hay nadie en esta área. ¿Te sumas?</p>}</div>}
              {nodo === 'proyectos' && (proyectos.length ? (
                <ul className="grid gap-px bg-white/10">
                  {proyectos.map(p => (
                    <li key={p.pagina}>
                      <a href={enlaceProyecto(p)} className="group flex min-h-[52px] items-center gap-3 bg-[var(--noche)] px-3.5 py-2 hover:bg-[rgb(60_46_118)]">
                        {p.portada ? <img src={miniatura(p.portada, 120)} alt="" loading="lazy" className="h-9 w-12 shrink-0 rounded-md object-cover" /> : <span className="h-9 w-12 shrink-0 rounded-md bg-white/10" />}
                        <span className="min-w-0 flex-1">
                          <span className="block text-[14px] font-black leading-snug">{p.titulo}</span>
                          {p.descripcion && <span className="line-clamp-1 block text-[12px] text-white/70">{p.descripcion}</span>}
                        </span>
                        <ArrowUpRight className="h-4 w-4 shrink-0 text-white/60 group-hover:text-white" />
                      </a>
                    </li>
                  ))}
                </ul>
              ) : <Vacio t="Todavía no hay proyectos en marcha en esta área." />)}
              {nodo === 'videos' && (videos.length ? (
                <ul className="grid grid-cols-2 gap-2 p-3 sm:grid-cols-3">
                  {videos.slice(0, 9).map(v => (
                    <li key={v.id}>
                      <a href={`https://www.youtube.com/watch?v=${v.id}`} target="_blank" rel="noopener noreferrer" className="group block">
                        <img src={v.miniatura} alt="" loading="lazy" className="aspect-video w-full rounded-lg object-cover ring-1 ring-white/10 transition-opacity group-hover:opacity-90" />
                        <span className="mt-1 line-clamp-2 block text-[12px] font-bold leading-snug text-white/90">{v.titulo}</span>
                      </a>
                    </li>
                  ))}
                </ul>
              ) : <Vacio t={datos ? 'Todavía no hay vídeos de estos proyectos.' : 'Cargando…'} />)}
              {nodo === 'contenido' && (noticias.length ? (
                <ul className="grid gap-px bg-white/10">
                  {noticias.slice(0, 12).map(n => (
                    <li key={n.url}>
                      <a href={n.url} target="_blank" rel="noopener noreferrer" className="group flex min-h-[48px] items-center gap-3 bg-[var(--noche)] px-3.5 py-2 hover:bg-[rgb(60_46_118)]">
                        <span className="min-w-0 flex-1">
                          <span className="block text-[10.5px] font-black uppercase tracking-wider text-[rgb(236_210_130)]">{n.medio}{n.fechaTexto ? ` · ${n.fechaTexto}` : ''}</span>
                          <span className="line-clamp-2 block text-[13px] font-bold leading-snug">{n.titulo}</span>
                        </span>
                        <ArrowUpRight className="h-4 w-4 shrink-0 text-white/60 group-hover:text-white" />
                      </a>
                    </li>
                  ))}
                </ul>
              ) : <Vacio t={datos ? 'Todavía no hay artículos sobre estos proyectos.' : 'Cargando…'} />)}
            </Tarjeta>
          ) : (
            <p className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 px-4 py-3 text-center text-[13px] leading-snug text-slate-600">
              Pulsa un elemento del círculo (o del mapa) para ver qué es, quién lo hace y cómo aprenderlo.
            </p>
          )}
      </div>
    </div>
  );
}

function Tarjeta({ titulo, cerrar, children }: { titulo: string; cerrar: () => void; children: ReactNode }) {
  return (
    <section className="overflow-hidden rounded-2xl bg-[var(--noche)] text-white shadow-[0_10px_30px_-12px_rgb(30_22_62/0.6)]">
      <div className="flex items-center gap-2 px-3.5 py-2.5">
        <h4 className="min-w-0 flex-1 text-[15px] font-black">{titulo}</h4>
        <button type="button" onClick={cerrar} aria-label="Cerrar" className="grid h-8 w-8 place-items-center rounded-full text-white/70 hover:bg-white/10 hover:text-white"><X className="h-4 w-4" /></button>
      </div>
      <div className="border-t border-white/10">{children}</div>
    </section>
  );
}
const Vacio = ({ t }: { t: string }) => <p className="px-3.5 py-3 text-[13px] leading-snug text-white/75">{t}</p>;

function ListaProveedores({ proveedores }: { proveedores: Array<(typeof PROVEEDOR)[string]> }) {
  return (
    <ul className="grid gap-px bg-white/10">
      {proveedores.map(p => (
        <li key={p.id}>
          <a href={p.pagina || '/economia/red-de-intercambio'} className="group flex min-h-[52px] items-center gap-3 bg-[var(--noche)] px-3.5 py-2 hover:bg-[rgb(60_46_118)]">
            <span className="min-w-0 flex-1">
              <span className="block text-[14px] font-black">{p.nombre}</span>
              <span className="mt-0.5 block text-[12px] leading-snug text-white/75">{[p.lugar, p.garante && `Garante: ${p.garante.nombre}`].filter(Boolean).join(' · ')}</span>
            </span>
            <ArrowUpRight className="h-4 w-4 shrink-0 text-white/60 group-hover:text-white" />
          </a>
        </li>
      ))}
      <li>
        <a href="/economia/red-de-intercambio" className="flex min-h-[44px] items-center bg-[var(--noche)] px-3.5 text-[13px] font-black text-[rgb(252_228_56)] hover:bg-[rgb(60_46_118)]">
          ¿Ofreces algo de esto? Hazte proveedor de la Red de Intercambio
        </a>
      </li>
    </ul>
  );
}

/** A component, chosen on the map or in the circle: what it is, what it receives and gives, its solutions. */
function FichaComponente({ c, sistema, soluciones, proveedores, cerrar }: {
  c: Sistema['componentes'][number]; sistema: Sistema; soluciones: ReactNode;
  proveedores: Array<(typeof PROVEEDOR)[string]>; cerrar: () => void;
}) {
  const I = ICONO_PIEZA[c.pieza] || MapPin;
  const nombreDe = (id: string) => sistema.componentes.find(x => x.pieza === id)?.nombre || sistema.lugares[id]?.nombre || id;
  const recibe = sistema.flujos.filter(f => f.a === c.pieza), da = sistema.flujos.filter(f => f.de === c.pieza);
  const Flujo = ({ f, de }: { f: Sistema['flujos'][number]; de: boolean }) => (
    <li className="flex items-center gap-1.5 rounded-full bg-white py-1 pl-2 pr-2.5 text-[12px] font-bold text-slate-700 ring-1 ring-slate-200">
      <span aria-hidden className="h-1 w-3.5 rounded-full" style={{ background: FLUJOS[f.tipo].color }} />
      {de ? <>{FLUJOS[f.tipo].nombre} <ArrowRight className="h-3 w-3" /> {nombreDe(f.a)}</> : <>{nombreDe(f.de)} <ArrowRight className="h-3 w-3" /> {FLUJOS[f.tipo].nombre.toLowerCase()}</>}
    </li>
  );
  return (
    <section data-ficha={c.pieza} className="rounded-2xl border border-[rgb(245_196_0)] bg-[rgb(255_252_236)] p-3.5">
      <div className="flex items-start gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[rgb(252_228_56)] text-[rgb(30_24_60)]"><I className="h-5 w-5" /></span>
        <div className="min-w-0 flex-1">
          <h4 className="text-[16px] font-black leading-tight text-slate-900">{c.nombre}</h4>
          <p className="mt-1 text-[13.5px] leading-snug text-slate-700">{c.texto}</p>
        </div>
        <button type="button" onClick={cerrar} aria-label="Cerrar" className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-slate-500 hover:bg-black/5 hover:text-slate-900"><X className="h-4 w-4" /></button>
      </div>
      {(recibe.length > 0 || da.length > 0) && (
        <div className="mt-2.5 grid gap-1.5">
          {recibe.length > 0 && <div className="flex flex-wrap items-center gap-1.5"><span className="text-[11px] font-black uppercase tracking-wider text-slate-500">Recibe</span><ul className="flex flex-wrap gap-1.5">{recibe.map((f, i) => <Flujo key={i} f={f} de={false} />)}</ul></div>}
          {da.length > 0 && <div className="flex flex-wrap items-center gap-1.5"><span className="text-[11px] font-black uppercase tracking-wider text-slate-500">Da</span><ul className="flex flex-wrap gap-1.5">{da.map((f, i) => <Flujo key={i} f={f} de />)}</ul></div>}
        </div>
      )}
      <div className="mt-3">{soluciones}</div>
      {proveedores.length > 0 && (
        <p className="mt-3 flex flex-wrap items-center gap-1.5 text-[12px] text-slate-600">
          <Store className="h-3.5 w-3.5" />En la red:
          {proveedores.map(p => <a key={p.id} href={p.pagina || '/economia/red-de-intercambio'} className="font-black text-[var(--morado)] hover:underline">{p.nombre}</a>)}
        </p>
      )}
    </section>
  );
}
