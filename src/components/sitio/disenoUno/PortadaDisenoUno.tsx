import { useEffect, useRef, useState, type ComponentType, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '../../../utils/cn';
import { HERRAMIENTAS, AREAS, areaDeIcono } from './herramientas';
import { IconoArea } from './visuales/iconosAreas';
import { miniatura } from '../../../utils/miniatura';
import { useBarraOculta } from '../barraAlBajar';
import type { EstadoTarjeta } from '../../tablas/TarjetaPortada';
import { ClavesEditables, EstadoEditable, TextoEnLinea } from '../edicion/Editables';

// ============================================================================
// DISEÑO 1 DE LA PORTADA DE luzhumanidad.com (2026-11-27, Eugenio)
// ============================================================================
// «Lo que me gusta de Política es la simpleza: se dice política y te enseña tres tarjetas muy bien generadas: una buena
// ilustración, un buen título, un buen subtítulo. Esto es lo que quiero para las herramientas fundamentales del
// laboratorio. Sacar pecho de ellas en cada ámbito: mostrar las tres más potentes de cada área y un botón debajo para
// que aparezcan más. Una ilustración de cada herramienta, profesional, en vez de imágenes reales de personas.»
// And, the same night: «un menú debajo de Luz y Humanidad con todas las áreas de innovación; al pinchar una te hace un
// scroll hacia esa sección. Tarjetas más estrechas y compactas, que en un ordenador se vea que debajo hay otra área.
// Quita texto innecesario: titular y subtítulo. Quita el "Ver más" de abajo: que aparezca en la imagen al pasar el ratón.»
//
// It receives the same groups the current home page builds (`agrupar` in VistaProyectosSitio): one per sector of
// `sitio.sectores`, inventions only. Each card takes its picture, title and line from `herramientas.tsx` by row id;
// a project that is not there yet gets its area's icon and its page's own description, so nothing new disappears.

export type FilaPortada = { id: string; pagina_id?: string | null; orden: number; pagina?: { titulo?: string | null; descripcion?: string | null; resumen?: string | null; imagen?: string | null; encuadre?: { x?: number; y?: number } | null } | null };
/** The future an area works towards (`sitio.sectores[].vision`, `sitio.visionOtros`), 2026-11-28. */
export type VisionArea = { texto?: string; claves?: string[] };
export type GrupoPortada = { titulo: string; icono?: string; vision?: VisionArea | null; filas: FilaPortada[];
  /** Where its vision is kept in the root's config: 'sector:<index in sitio.sectores>' or 'otros' (sitio.visionOtros). */
  clave?: string };
/** A card's short title and line from the table («Título en portada», «Frase en portada», 2026-12-02): they win over
 *  the code's (`herramientas.tsx`), which stays as the fallback for a row whose cells are empty. */
export type TextosTarjeta = { titulo?: string; frase?: string };
/** What the site's team can change on the home page while editing it in place (edicion/edicionSitio.tsx). */
export type EdicionPortada = {
  onTitulo: (f: FilaPortada, v: string) => void;
  onFrase: (f: FilaPortada, v: string) => void;
  opcionesEstado: EstadoTarjeta[];
  onEstado: (f: FilaPortada, id: string | null) => void;
  onVision: (clave: string, texto: string) => void;
  onClaves: (clave: string, claves: string[]) => void;
};
export type Destino = { href: string; fuera: boolean };
type EstadoDe = (f: FilaPortada) => EstadoTarjeta | null;

export const plano = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
/** «Innovación en el sector energético» → «Energía» is not derivable: the area's own name comes from AREAS. */
export const sinInnovacion = (t: string) => t.replace(/^Innovaci[oó]n en (?:el sector (?:de la |de los |del |de )?)?/i, '').replace(/^./, l => l.toUpperCase());


export default function PortadaDisenoUno({ grupos, beneficiarias, destino, nombreFila, estadoDe, textosDe, editar }: {
  grupos: GrupoPortada[];
  beneficiarias?: GrupoPortada[] | null;
  destino: (f: FilaPortada) => Destino | null;
  nombreFila: (f: FilaPortada) => string;
  /** The project's state, from the table's «Estado» column (2026-12-02): shown on every tool's card. */
  estadoDe?: EstadoDe;
  textosDe?: (f: FilaPortada) => TextosTarjeta;
  /** Present only while the site's team edits it in place. */
  editar?: EdicionPortada | null;
}) {
  const secciones = grupos.map(g => {
    const area = areaDeIcono(g.icono || '', g.titulo);
    const info = AREAS[area];
    // The most powerful first: the order chosen in herramientas.tsx, then the table's.
    const filas = [...g.filas].sort((a, b) => (HERRAMIENTAS[a.id]?.orden ?? 99) - (HERRAMIENTAS[b.id]?.orden ?? 99) || a.orden - b.orden);
    const nombre = info?.nombre || sinInnovacion(g.titulo);
    return { id: `area-${plano(nombre)}`, area, nombre, corto: info?.corto || nombre, lema: info?.lema || '', vision: g.vision || null, filas, clave: g.clave || '' };
  });
  // 2026-11-27 the areas with one or two tools were packed side by side at the end. 2026-11-28, Eugenio: «debajo
  // de cada sección de innovación pon la visión de futuro… que tenga una relevancia grande, el título del área con
  // la visión justo debajo, y los proyectos debajo de esa visión». A vision does not fit in a third of the width, so
  // every area is a row again, in the order of `sitio.sectores`; an area with a single tool puts its title and
  // vision beside the card instead of above it, which keeps most of the compactness.

  return (
    <div data-diseno="1" className="pb-10">
      <MenuAreas secciones={secciones} />
      {secciones.map(s => <SeccionArea key={s.id} id={s.id} area={s.area} nombre={s.nombre} lema={s.lema} vision={s.vision} filas={s.filas} destino={destino} nombreFila={nombreFila} estadoDe={estadoDe} textosDe={textosDe} editar={editar} clave={s.clave} />)}
      {!!beneficiarias?.length && <Beneficiarias grupos={beneficiarias} destino={destino} nombreFila={nombreFila} />}
    </div>
  );
}

// ── The areas menu: right under the site's bar, sticky, one pill per area; a click scrolls to it ──
function MenuAreas({ secciones }: { secciones: Array<{ id: string; area: string; nombre: string; corto: string }> }) {
  const [activa, setActiva] = useState<string>(secciones[0]?.id || '');
  const fila = useRef<HTMLDivElement>(null);
  const [alto, setAlto] = useState(64);
  const [bordes, setBordes] = useState({ izq: false, der: false });
  const oculta = useBarraOculta();

  // Sticks just under the site's bar, whose height changes with the screen.
  useEffect(() => {
    const cab = document.querySelector('[data-cabecera-sitio]') as HTMLElement | null;
    if (!cab) return;
    const medir = () => setAlto(cab.getBoundingClientRect().height);
    medir();
    const ro = new ResizeObserver(medir); ro.observe(cab);
    return () => ro.disconnect();
  }, []);

  // The pill of the area on screen lights up while scrolling.
  useEffect(() => {
    const io = new IntersectionObserver(es => {
      const vis = es.filter(e => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
      if (vis) setActiva(vis.target.id);
    }, { rootMargin: `-${alto + 70}px 0px -55% 0px` });
    secciones.forEach(s => { const el = document.getElementById(s.id); if (el) io.observe(el); });
    return () => io.disconnect();
  }, [secciones.map(s => s.id).join(','), alto]);

  // Arrows only when the pills do not fit.
  useEffect(() => {
    const el = fila.current; if (!el) return;
    const ver = () => setBordes({ izq: el.scrollLeft > 4, der: el.scrollLeft + el.clientWidth < el.scrollWidth - 4 });
    ver(); el.addEventListener('scroll', ver, { passive: true }); window.addEventListener('resize', ver);
    return () => { el.removeEventListener('scroll', ver); window.removeEventListener('resize', ver); };
  }, []);
  useEffect(() => { fila.current?.querySelector(`[data-area="${activa}"]`)?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }, [activa]);

  const ir = (id: string) => {
    const el = document.getElementById(id); if (!el) return;
    const y = el.getBoundingClientRect().top + window.scrollY - alto - 64;
    window.scrollTo({ top: y, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    setActiva(id);
    history.replaceState(null, '', `#${id}`);
  };
  const mover = (d: number) => fila.current?.scrollBy({ left: d * fila.current.clientWidth * 0.7, behavior: 'smooth' });

  return (
    // On a phone it leaves with the site bar when scrolling down and comes back with it (`barraAlBajar.ts`): up by
    // the bar's height plus its own. Smaller pills there, and the arrows small and at the very edges, so more areas
    // fit in one line and the arrows do not cover them (2026-11-28, Eugenio).
    <nav aria-label="Áreas de innovación" className="sticky z-30 -mx-4 mb-2 border-b border-slate-200 bg-slate-50/95 px-2 py-2 backdrop-blur transition-transform duration-300 sm:-mx-6 sm:px-6 sm:py-2.5"
      style={{ top: alto, width: '100vw', marginLeft: 'calc(50% - 50vw)',
        transform: oculta ? `translateY(calc(-100% - ${Math.ceil(alto)}px))` : undefined }}>
      <div className="relative mx-auto max-w-6xl">
        {bordes.izq && <Flecha lado="izq" onClick={() => mover(-1)} />}
        <div ref={fila} className="flex gap-1 overflow-x-auto scroll-smooth px-0.5 py-0.5 [scrollbar-width:none] sm:gap-1.5 [&::-webkit-scrollbar]:hidden [&>:first-child]:ml-auto [&>:last-child]:mr-auto">
          {secciones.map(s => (
            <a key={s.id} href={`#${s.id}`} data-area={s.id} onClick={e => { e.preventDefault(); ir(s.id); }}
              aria-current={activa === s.id ? 'true' : undefined}
              className={cn('inline-flex h-8 shrink-0 items-center gap-1 rounded-xl border bg-white pl-0.5 pr-2 text-[12.5px] font-semibold text-slate-700 shadow-sm transition sm:h-10 sm:gap-1.5 sm:rounded-2xl sm:pl-1 sm:pr-3 sm:text-[14px]',
                'hover:border-slate-300 hover:text-slate-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900',
                activa === s.id ? 'border-sky-300 text-slate-950 ring-2 ring-sky-200' : 'border-slate-200')}>
              <IconoArea area={s.area} className="h-6 w-6 sm:h-7 sm:w-7" />
              {s.corto}
            </a>
          ))}
        </div>
        {bordes.der && <Flecha lado="der" onClick={() => mover(1)} />}
      </div>
    </nav>
  );
}

function Flecha({ lado, onClick }: { lado: 'izq' | 'der'; onClick: () => void }) {
  const Icono = lado === 'izq' ? ChevronLeft : ChevronRight;
  return (
    <button type="button" onClick={onClick} aria-label={lado === 'izq' ? 'Áreas anteriores' : 'Más áreas'}
      className={cn('absolute top-1/2 z-10 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-full border border-slate-200 bg-white/95 text-slate-700 shadow-md hover:text-slate-950 sm:h-11 sm:w-11 sm:rounded-2xl',
        lado === 'izq' ? '-left-1 sm:left-0' : '-right-1 sm:right-0')}>
      <Icono className="h-4 w-4 sm:h-5 sm:w-5" />
    </button>
  );
}

// ── One area: its name big, its vision, and all its tools ──
/** Per area: the colour of the vision's bar, its eyebrow and its key words. Literal classes, for Tailwind. */
export const TINTA: Record<string, { barra: string; texto: string; chip: string }> = {
  energia: { barra: 'border-amber-400', texto: 'text-amber-600', chip: 'bg-amber-50 text-amber-800 ring-amber-200' },
  movilidad: { barra: 'border-sky-400', texto: 'text-sky-600', chip: 'bg-sky-50 text-sky-800 ring-sky-200' },
  vivienda: { barra: 'border-emerald-400', texto: 'text-emerald-600', chip: 'bg-emerald-50 text-emerald-800 ring-emerald-200' },
  politica: { barra: 'border-rose-400', texto: 'text-rose-600', chip: 'bg-rose-50 text-rose-800 ring-rose-200' },
  economia: { barra: 'border-indigo-400', texto: 'text-indigo-600', chip: 'bg-indigo-50 text-indigo-800 ring-indigo-200' },
  agricultura: { barra: 'border-lime-500', texto: 'text-lime-700', chip: 'bg-lime-50 text-lime-800 ring-lime-200' },
  informatica: { barra: 'border-cyan-400', texto: 'text-cyan-700', chip: 'bg-cyan-50 text-cyan-800 ring-cyan-200' },
  conciencia: { barra: 'border-violet-400', texto: 'text-violet-600', chip: 'bg-violet-50 text-violet-800 ring-violet-200' },
  salud: { barra: 'border-red-400', texto: 'text-red-600', chip: 'bg-red-50 text-red-800 ring-red-200' },
  seguridad: { barra: 'border-blue-400', texto: 'text-blue-700', chip: 'bg-blue-50 text-blue-800 ring-blue-200' },
  relaciones: { barra: 'border-pink-400', texto: 'text-pink-600', chip: 'bg-pink-50 text-pink-800 ring-pink-200' },
  educacion: { barra: 'border-orange-400', texto: 'text-orange-600', chip: 'bg-orange-50 text-orange-800 ring-orange-200' },
};

/** The key words of a vision, as pills in the area's colour. */
function Claves({ area, claves, onCambiar }: { area: string; claves: string[]; onCambiar?: (claves: string[]) => void }) {
  const t = TINTA[area] || TINTA.informatica;
  if (onCambiar) return <ClavesEditables claves={claves} onCambiar={onCambiar} claseChip={t.chip} />;
  return (
    <ul className="mt-3 flex list-none flex-wrap gap-1.5 p-0">
      {claves.map(c => <li key={c} className={cn('rounded-full px-3 py-1 text-[13px] font-semibold ring-1 ring-inset', t.chip)}>{c}</li>)}
    </ul>
  );
}

/** The vision: the sentence, big, behind a bar in the area's colour. */
function Vision({ area, texto, onCambiar }: { area: string; texto: string; onCambiar?: (v: string) => void }) {
  const t = TINTA[area] || TINTA.informatica;
  const clase = 'mt-1.5 text-lg font-semibold leading-snug text-slate-800 [text-wrap:pretty] lg:text-[19px] lg:leading-[1.45]';
  return (
    <div className={cn('border-l-4 pl-4 sm:pl-5', t.barra)}>
      <p className={cn('text-xs font-black uppercase tracking-[0.18em]', t.texto)}>La visión</p>
      {onCambiar
        ? <div className="mt-1.5"><TextoEnLinea valor={texto} onGuardar={onCambiar} etiqueta="La visión del área" ayuda="Escribe la visión de esta área" maximo={600}
            className="text-lg font-semibold leading-snug text-slate-800 [text-wrap:pretty] placeholder:text-slate-400 lg:text-[19px] lg:leading-[1.45]" /></div>
        : <p className={clase}>{texto}</p>}
    </div>
  );
}

// 2026-12-02, Eugenio: «para ahorrar espacio vertical, la visión puede estar a la derecha, y el título y los valores a
// la izquierda; en todas las áreas de innovación». On a computer the area is laid on the same three columns as the
// cards: name and key words in the first, the vision in the other two, and the tools underneath, all of them (same
// day: «que no haya que darle al botón de ver más»). An area with a single tool puts that card in the third column,
// beside a narrower vision, so the whole area is one row. On a tablet, name | vision; on a phone, one under the other.
function SeccionArea({ id, area, nombre, lema, vision, filas, destino, nombreFila, estadoDe, textosDe, editar, clave }: {
  id: string; area: string; nombre: string; lema: string; vision: VisionArea | null; filas: FilaPortada[];
  destino: (f: FilaPortada) => Destino | null; nombreFila: (f: FilaPortada) => string; estadoDe?: EstadoDe;
  textosDe?: (f: FilaPortada) => TextosTarjeta; editar?: EdicionPortada | null; clave: string;
}) {
  // While editing, an area without a vision shows an empty one to write in (where the vision will be), not the motto.
  const ed = editar && clave ? editar : null;
  const texto = vision?.texto || '';
  const conVision = !!texto || !!ed;
  const una = filas.length === 1;
  const tarjeta = (f: FilaPortada) => <li key={f.id}><Tarjeta f={f} area={area} destino={destino(f)} nombre={nombreFila(f)} estado={estadoDe?.(f) || null} textos={textosDe?.(f)} editar={editar} /></li>;
  return (
    <section id={id} aria-labelledby={`${id}-t`} className="pt-10 sm:pt-14">
      <div className="grid grid-cols-1 gap-x-4 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="min-w-0">
          <h2 id={`${id}-t`} className="flex items-center gap-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
            <IconoArea area={area} className="hidden h-10 w-10 sm:block" />{nombre}
          </h2>
          {conVision
            ? (ed || !!vision?.claves?.length) && <Claves area={area} claves={vision?.claves || []} onCambiar={ed ? c => ed.onClaves(clave, c) : undefined} />
            : lema && <p className="mt-1.5 text-base text-slate-600 sm:text-lg">{lema}</p>}
        </div>
        {conVision && <div className={cn('min-w-0', !una && 'lg:col-span-2')}><Vision area={area} texto={texto} onCambiar={ed ? v => ed.onVision(clave, v) : undefined} /></div>}
        {una && <ul className="m-0 grid list-none content-start p-0">{filas.map(tarjeta)}</ul>}
      </div>
      {!una && (
        <ul className="mt-5 grid list-none grid-cols-1 gap-4 p-0 sm:grid-cols-2 lg:grid-cols-3">
          {/* Every tool of the area, no «Ver más» (2026-12-02, Eugenio: «por defecto muestra todas las herramientas y
              proyectos debajo de cada área de innovación, que no haya que darle al botón de ver más»). */}
          {filas.map(tarjeta)}
        </ul>
      )}
    </section>
  );
}

// ── The card: picture, its state, title, one line. «Ver más» appears big over the picture on hover ──
// The state (2026-12-02, Eugenio: «que el estado aparezca en las tarjetas de la página de inicio») goes above the
// title, not over the picture: the illustrations have their own words in their corners, and a pill on top of them
// would cover them. Its dot takes the option's colour from the table, as on the project's page.
function Tarjeta({ f, area, destino, nombre, estado, textos, editar }: {
  f: FilaPortada; area: string; destino: Destino | null; nombre: string; estado: EstadoTarjeta | null;
  textos?: TextosTarjeta; editar?: EdicionPortada | null;
}) {
  const h = HERRAMIENTAS[f.id];
  const titulo = textos?.titulo || h?.titulo || nombre;
  const texto = textos?.frase || h?.texto || (f.pagina?.descripcion || '').trim();
  if (editar) return <TarjetaEditable f={f} area={area} destino={destino} titulo={titulo} texto={texto} estado={estado} editar={editar} />;
  const Visual: ComponentType | null = h?.Visual || null;
  const cuerpo: ReactNode = (
    <>
      <span className={cn('relative block h-36 overflow-hidden border-b border-slate-100', h?.fondo || 'bg-gradient-to-br from-slate-50 via-white to-sky-50')}>
        {Visual ? <Visual /> : <span className="grid h-full place-items-center"><IconoArea area={area} className="h-16 w-16" /></span>}
        <span aria-hidden className="absolute inset-0 grid place-items-center bg-slate-950/0 opacity-0 transition duration-300 group-hover:bg-slate-950/35 group-hover:opacity-100 group-focus-visible:bg-slate-950/35 group-focus-visible:opacity-100">
          <span className="inline-flex scale-90 items-center gap-2 rounded-full bg-white px-5 py-2.5 text-lg font-bold text-slate-900 shadow-xl transition duration-300 group-hover:scale-100">
            Ver más <ArrowRight className="h-5 w-5" />
          </span>
        </span>
      </span>
      <span className="block px-4 pb-4 pt-3">
        {estado && (
          <span className="mb-1 inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-slate-600">
            <span aria-hidden className="h-2 w-2 shrink-0 rounded-full" style={{ background: estado.color || '#94a3b8' }} />
            <span className="sr-only">Estado: </span>{estado.label}
          </span>
        )}
        <span className="block text-[17px] font-bold leading-snug text-slate-900">{titulo}</span>
        {texto && <span className="mt-1 line-clamp-2 block text-[13.5px] leading-snug text-slate-600">{texto}</span>}
      </span>
    </>
  );
  const clases = 'group block h-full overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg motion-reduce:hover:translate-y-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900';
  if (!destino) return <div className={clases}>{cuerpo}</div>;
  return destino.fuera
    ? <a href={destino.href} className={clases} aria-label={`${titulo}${estado ? ` (${estado.label})` : ''}: ver más`}>{cuerpo}</a>
    : <Link to={destino.href} className={clases} aria-label={`${titulo}${estado ? ` (${estado.label})` : ''}: ver más`}>{cuerpo}</Link>;
}

// ── The same card while the site's team edits the home page in place (2026-12-02) ──
// Identical box, picture and type. The card stops being a link (a click on its title must type, not leave): a small
// «Abrir» over the picture goes to the project. The state is a list, the title and the line are written where they are
// and saved into the table on leaving them («Título en portada», «Frase en portada», «Estado»).
function TarjetaEditable({ f, area, destino, titulo, texto, estado, editar }: {
  f: FilaPortada; area: string; destino: Destino | null; titulo: string; texto: string; estado: EstadoTarjeta | null; editar: EdicionPortada;
}) {
  const h = HERRAMIENTAS[f.id];
  const Visual: ComponentType | null = h?.Visual || null;
  return (
    <div className="group block h-full overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <span className={cn('relative block h-36 overflow-hidden border-b border-slate-100', h?.fondo || 'bg-gradient-to-br from-slate-50 via-white to-sky-50')}>
        {Visual ? <Visual /> : <span className="grid h-full place-items-center"><IconoArea area={area} className="h-16 w-16" /></span>}
        {destino && (destino.fuera
          ? <a href={destino.href} className="absolute right-2 top-2 inline-flex h-7 items-center gap-1 rounded-full bg-white/95 px-2.5 text-xs font-bold text-slate-700 shadow-sm hover:bg-white">Abrir <ArrowRight className="h-3.5 w-3.5" /></a>
          : <Link to={destino.href} className="absolute right-2 top-2 inline-flex h-7 items-center gap-1 rounded-full bg-white/95 px-2.5 text-xs font-bold text-slate-700 shadow-sm hover:bg-white">Abrir <ArrowRight className="h-3.5 w-3.5" /></Link>)}
      </span>
      <span className="block px-4 pb-4 pt-3">
        {editar.opcionesEstado.length > 0 && (
          <span className="mb-1 flex text-[12.5px]">
            <EstadoEditable estado={estado} opciones={editar.opcionesEstado} onCambiar={id => editar.onEstado(f, id)} />
          </span>
        )}
        <TextoEnLinea valor={titulo} onGuardar={v => editar.onTitulo(f, v)} etiqueta="Título de la tarjeta" obligatorio maximo={90}
          className="text-[17px] font-bold leading-snug text-slate-900" />
        <div className="mt-1">
          <TextoEnLinea valor={texto} onGuardar={v => editar.onFrase(f, v)} etiqueta="Frase de la tarjeta" ayuda="Una frase que diga qué es" maximo={200} lineas={2}
            className="text-[13.5px] leading-snug text-slate-600 placeholder:text-slate-400" />
        </div>
      </span>
    </div>
  );
}

// ── The communities that already enjoy those inventions ──
// Eugenio, 2026-11-27: «Las comunidades beneficiadas ponlas con imágenes reales y en formato galería. Una galería
// compacta donde se ven ahí todas. Todas juntas, y dentro de la imagen, en pequeñito, si corresponde a energía,
// vivienda, agricultura…». So: one grid in the table's order (not one row per area), each tile the cover photo of
// the community's page with its name over it and a small area tag in the corner. These are real photographs: the
// tools above are illustrated, the people who use them are not.
export function Beneficiarias({ grupos, destino, nombreFila }: { grupos: GrupoPortada[]; destino: (f: FilaPortada) => Destino | null; nombreFila: (f: FilaPortada) => string }) {
  const todas = grupos
    .flatMap(g => { const area = areaDeIcono(g.icono || '', g.titulo); return g.filas.map(f => ({ f, area })); })
    .sort((a, b) => a.f.orden - b.f.orden);
  // 2026-12-02, Eugenio: «haz un poco más grandes las comunidades beneficiadas, que aparezcan 3 por línea, y pon una
  // información aparte del título para entender cuál fue el impacto de ese proyecto». Three per row from `lg`, two
  // on a tablet; on a phone one per row, photo beside the text, so 19 communities do not become 19 screens.
  return (
    <section data-ancla="comunidades" aria-labelledby="beneficiarias-t" className="mt-14 scroll-mt-36 outline-none sm:mt-20 sm:scroll-mt-24">
      <h2 id="beneficiarias-t" className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">Comunidades beneficiadas</h2>
      <p className="mt-1.5 text-base text-slate-600">Personas, pueblos y comunidades que ya disfrutan de estas herramientas.</p>
      <ul className="mt-5 grid list-none grid-cols-1 gap-3 p-0 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
        {todas.map(({ f, area }, i) => <FotoComunidad key={f.id} fila={f} area={area} nombre={nombreFila(f)} destino={destino(f)} prioridad={i} />)}
      </ul>
    </section>
  );
}

/** What the community got out of it, in one or two lines: the page's own summary (`pagina.resumen`, written as the
 *  impact: «un sistema para unas 200 familias agricultoras de Magunde»), else its subtitle. The summaries open with
 *  a short heading and a colon («Riego solar en Mozambique: …») that repeats the title right above it, so that head
 *  goes. Nothing is computed or rounded here: the sentence is the page's, word for word. */
export function impactoDe(f: FilaPortada): string {
  const t = String(f.pagina?.resumen || f.pagina?.descripcion || '').trim();
  const dos = t.indexOf(': ');
  if (dos > 0 && dos <= 50) {
    const resto = t.slice(dos + 2).trim();
    if (resto.length > 20) return resto.charAt(0).toUpperCase() + resto.slice(1);
  }
  return t;
}

function FotoComunidad({ fila, area, nombre, destino, prioridad }: { fila: FilaPortada; area: string; nombre: string; destino: Destino | null; prioridad: number }) {
  const img = fila.pagina?.imagen || null;
  const enc = fila.pagina?.encuadre;
  const etiqueta = AREAS[area]?.corto || AREAS[area]?.nombre || '';
  const impacto = impactoDe(fila);
  const clases = 'group flex h-full min-h-[7rem] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm outline-none ring-slate-900 transition hover:border-slate-300 hover:shadow-md focus-visible:ring-2 max-sm:flex-row sm:flex-col';
  const cuerpo = (
    <>
      <span className="relative block shrink-0 overflow-hidden bg-slate-200 max-sm:w-[38%] sm:aspect-[16/10]">
        {img
          ? <img src={miniatura(img, 480)} alt="" loading={prioridad < 6 ? 'eager' : 'lazy'} decoding="async"
              className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              style={{ objectPosition: `${enc?.x ?? 50}% ${enc?.y ?? 40}%` }} />
          : <span className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200"><IconoArea area={area} className="h-12 w-12 opacity-70" /></span>}
        {etiqueta && (
          <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-white/90 py-0.5 pl-0.5 pr-2 text-[11px] font-semibold text-slate-700 shadow-sm backdrop-blur">
            <IconoArea area={area} className="h-4 w-4" />{etiqueta}
          </span>
        )}
      </span>
      <span className="flex min-w-0 flex-1 flex-col px-3.5 py-3 sm:px-4 sm:pb-4 sm:pt-3">
        <span className="text-[15px] font-bold leading-snug text-slate-900 sm:text-[17px]">{nombre}</span>
        {impacto && <span className="mt-1 line-clamp-3 text-[13.5px] leading-snug text-slate-600 sm:text-sm">{impacto}</span>}
      </span>
    </>
  );
  return (
    <li className="min-w-0">
      {!destino ? <span className={clases}>{cuerpo}</span>
        : destino.fuera ? <a href={destino.href} className={clases}>{cuerpo}</a>
        : <Link to={destino.href} className={clases}>{cuerpo}</Link>}
    </li>
  );
}
