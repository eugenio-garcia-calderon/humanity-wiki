import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { cn } from '../../../utils/cn';
import { miniatura } from '../../../utils/miniatura';
import { HERRAMIENTAS, AREAS, areaDeIcono } from '../disenoUno/herramientas';
import { IconoArea } from '../disenoUno/visuales/iconosAreas';
import { Beneficiarias, TINTA, plano, sinInnovacion, type Destino, type EdicionPortada, type FilaPortada, type GrupoPortada, type TextosTarjeta, type VisionArea } from '../disenoUno/PortadaDisenoUno';
import { ClavesEditables, EstadoEditable, TextoEnLinea } from '../edicion/Editables';
import type { EstadoTarjeta } from '../../tablas/TarjetaPortada';

// ============================================================================
// DISEÑO 2 DE LA PORTADA DE luzhumanidad.com: LA RUEDA DE LAS ÁREAS (2026-12-02, Eugenio)
// ============================================================================
// «Que el diseño número 2, en vez de enseñar todas las tarjetas de proyectos, enseñe todas las áreas de innovación.
// Cada una es un círculo y están todas en una circunferencia. En el centro está el logo de Luz y Humanidad, y de ahí
// salen esos radios que llevan a esos circulitos: movilidad, energía, política, economía… Si se pincha en uno de
// ellos, se mueve el circulito y deja pie a que aparezcan, como una flor que se despliega, por fuera, los proyectos.
// Cuando se hace hover en alguna bolita se agranda, igual que si se hace hover en algún proyecto. Sería una manera de
// que estuviese todo más compacto, y sustituiría a todas esas tarjetas y al menú superior de las áreas.»
//
// How it reads that:
//  · At rest: the logo in the middle, one circle per area on a ring, a spoke from the logo to each, and how many
//    projects each has. Beside it (below it on a phone), the areas as a list with their one-line motto.
//  · Choosing an area: that circle travels to the middle, the logo steps aside to the corner (it is the way back),
//    the other areas fly out, and the area's projects open around it from the centre, one after another — the
//    flower — each a round photo with its name and state, joined by its own spoke. Beside it: the area's vision,
//    its key words, its projects with one line each, and the other areas, to jump without going back.
//  · The area is kept in the address (`#area-politica`, the same ids as Diseño 1), so a link opens it unfolded.
// Same data as Diseño 1: the groups of `VistaProyectosSitio` (`sitio.sectores`), titles and lines from
// `herramientas.tsx`, the photo of each project's page, the state from the table's «Estado» column.
//
// Everything on the wheel is placed in percentages of a square stage and sized with `cqw` (the stage is a size
// container), so it is the same drawing on a phone and on a computer, only smaller.

type EstadoDe = (f: FilaPortada) => EstadoTarjeta | null;
type Seccion = { id: string; area: string; nombre: string; corto: string; lema: string; vision: VisionArea | null; filas: FilaPortada[]; clave: string };
type TextosDe = (f: FilaPortada) => TextosTarjeta;

/** Per area: the ring of its circle, the colour of its spokes. Literal classes, for Tailwind. */
const COLOR: Record<string, { anillo: string; trazo: string }> = {
  energia: { anillo: 'ring-amber-300', trazo: 'text-amber-300' },
  movilidad: { anillo: 'ring-sky-300', trazo: 'text-sky-300' },
  vivienda: { anillo: 'ring-emerald-300', trazo: 'text-emerald-300' },
  politica: { anillo: 'ring-rose-300', trazo: 'text-rose-300' },
  economia: { anillo: 'ring-indigo-300', trazo: 'text-indigo-300' },
  agricultura: { anillo: 'ring-lime-400', trazo: 'text-lime-400' },
  informatica: { anillo: 'ring-cyan-300', trazo: 'text-cyan-300' },
  conciencia: { anillo: 'ring-violet-300', trazo: 'text-violet-300' },
  salud: { anillo: 'ring-red-300', trazo: 'text-red-300' },
  seguridad: { anillo: 'ring-blue-300', trazo: 'text-blue-300' },
  relaciones: { anillo: 'ring-pink-300', trazo: 'text-pink-300' },
  educacion: { anillo: 'ring-orange-300', trazo: 'text-orange-300' },
};
const colorDe = (area: string) => COLOR[area] || COLOR.informatica;

// ── The geometry, in % of the stage's side ──
const ANILLO = 36;     // radius of the ring of areas
const D_AREA = 15.5;   // an area's circle, at rest
const D_LOGO = 23;     // the logo, at rest
const D_CENTRO = 25;   // the chosen area, in the middle
const PETALOS = 31;    // radius of the ring of projects
/** A project's circle: smaller the more there are, so neighbours and their names never touch. */
const dPetalo = (n: number) => (n <= 5 ? 17 : n <= 7 ? 15 : n <= 9 ? 13 : 10.5);
/** The first one on top, then clockwise; two go left and right. */
const anguloPetalo = (i: number, n: number) => (n === 2 ? 0 : -90) + (360 / n) * i;
const punto = (r: number, grados: number) => {
  const a = (grados * Math.PI) / 180;
  return { x: 50 + r * Math.cos(a), y: 50 + r * Math.sin(a) };
};
const MOVIMIENTO = 'transition-[left,top,width,opacity] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none';
const letra = (min: number, cqw: number, max: number): CSSProperties => ({ fontSize: `clamp(${min}px, ${cqw}cqw, ${max}px)` });

export default function PortadaDisenoDos({ grupos, beneficiarias, destino, nombreFila, estadoDe, textosDe, editar, logo, marca }: {
  grupos: GrupoPortada[];
  beneficiarias?: GrupoPortada[] | null;
  destino: (f: FilaPortada) => Destino | null;
  nombreFila: (f: FilaPortada) => string;
  estadoDe?: EstadoDe;
  /** The card texts from the table, and the in-place editing (see PortadaDisenoUno, 2026-12-02). */
  textosDe?: TextosDe;
  editar?: EdicionPortada | null;
  /** The site's logo (`config.icono` of the root page) and its name. */
  logo?: string | null;
  marca: string;
}) {
  const secciones: Seccion[] = grupos.map(g => {
    const area = areaDeIcono(g.icono || '', g.titulo);
    const info = AREAS[area];
    const filas = [...g.filas].sort((a, b) => (HERRAMIENTAS[a.id]?.orden ?? 99) - (HERRAMIENTAS[b.id]?.orden ?? 99) || a.orden - b.orden);
    const nombre = info?.nombre || sinInnovacion(g.titulo);
    return { id: `area-${plano(nombre)}`, area, nombre, corto: info?.corto || nombre, lema: info?.lema || '', vision: g.vision || null, filas, clave: g.clave || '' };
  });

  const [elegida, setElegida] = useState<string | null>(() => {
    const h = typeof window === 'undefined' ? '' : decodeURIComponent(window.location.hash.slice(1));
    return secciones.some(s => s.id === h) ? h : null;
  });
  // The flower opens one frame after the area is chosen, so its petals start at the centre and travel out.
  const [abierta, setAbierta] = useState(false);
  useEffect(() => {
    setAbierta(false);
    if (!elegida) return;
    let b = 0;
    const a = requestAnimationFrame(() => { b = requestAnimationFrame(() => setAbierta(true)); });
    return () => { cancelAnimationFrame(a); cancelAnimationFrame(b); };
  }, [elegida]);

  const elegir = (id: string | null) => {
    setElegida(id);
    history.replaceState(history.state, '', `${window.location.pathname}${window.location.search}${id ? `#${id}` : ''}`);
  };
  useEffect(() => {
    if (!elegida) return;
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') elegir(null); };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [elegida]);

  const actual = secciones.find(s => s.id === elegida) || null;
  const total = secciones.reduce((n, s) => n + s.filas.length, 0);

  return (
    <div data-diseno="2" className="pb-10">
      {/* Top-aligned, and on a computer the wheel stays in view while the column beside it is read: an area with a
          long vision and seven projects makes that column taller than the screen, and centred the wheel slid down out
          of sight (seen in production with Política, 2026-12-02). */}
      <section aria-label="Áreas de innovación" className="grid items-start gap-x-10 gap-y-6 pt-4 sm:pt-8 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <div className="min-w-0 lg:sticky lg:top-24">
          <Rueda secciones={secciones} actual={actual} abierta={abierta} elegir={elegir} logo={logo} marca={marca}
            destino={destino} nombreFila={nombreFila} estadoDe={estadoDe} textosDe={textosDe} />
        </div>
        <div id="rueda-panel" className="min-w-0">
          {actual
            ? <PanelArea s={actual} otras={secciones.filter(s => s !== actual)} elegir={elegir} destino={destino} nombreFila={nombreFila} estadoDe={estadoDe} textosDe={textosDe} editar={editar} />
            : <PanelInicio secciones={secciones} total={total} elegir={elegir} />}
        </div>
      </section>
      {!!beneficiarias?.length && <Beneficiarias grupos={beneficiarias} destino={destino} nombreFila={nombreFila} />}
    </div>
  );
}

// ── The wheel ──
function Rueda({ secciones, actual, abierta, elegir, logo, marca, destino, nombreFila, estadoDe, textosDe }: {
  secciones: Seccion[]; actual: Seccion | null; abierta: boolean; elegir: (id: string | null) => void;
  logo?: string | null; marca: string;
  destino: (f: FilaPortada) => Destino | null; nombreFila: (f: FilaPortada) => string; estadoDe?: EstadoDe; textosDe?: TextosDe;
}) {
  const n = secciones.length;
  const anguloArea = (i: number) => -90 + (360 / n) * i;
  const petalos = actual?.filas || [];
  const np = petalos.length;
  const dp = dPetalo(np);
  const c = actual ? colorDe(actual.area) : null;

  return (
    <div className="relative mx-auto aspect-square w-full max-w-[min(680px,calc(100vh-130px))] select-none [container-type:inline-size]">
      {/* The circumference and the spokes */}
      <svg viewBox="0 0 100 100" aria-hidden className="pointer-events-none absolute inset-0 h-full w-full overflow-visible">
        <circle cx={50} cy={50} r={ANILLO} fill="none" strokeWidth={0.3}
          className={cn('stroke-slate-200 transition-opacity duration-500', actual ? 'opacity-0' : 'opacity-100')} />
        {secciones.map((s, i) => {
          const p = punto(ANILLO, anguloArea(i));
          return <line key={s.id} x1={50} y1={50} x2={p.x} y2={p.y} stroke="currentColor" strokeWidth={0.45} strokeLinecap="round"
            className={cn(colorDe(s.area).trazo, 'transition-opacity duration-500', actual ? 'opacity-0' : 'opacity-100')} />;
        })}
        {actual && (
          <circle cx={50} cy={50} r={PETALOS} fill="none" strokeWidth={0.3} strokeDasharray="0.6 1.4"
            className={cn('stroke-slate-300 transition-opacity duration-700', abierta ? 'opacity-100' : 'opacity-0')} />
        )}
        {petalos.map((f, i) => {
          const p = punto(PETALOS, anguloPetalo(i, np));
          return <line key={f.id} x1={50} y1={50} x2={p.x} y2={p.y} stroke="currentColor" strokeWidth={0.5} strokeLinecap="round"
            pathLength={1} strokeDasharray={1} strokeDashoffset={abierta ? 0 : 1}
            className={cn(c!.trazo, 'motion-reduce:transition-none')}
            style={{ transition: 'stroke-dashoffset 600ms cubic-bezier(0.22,1,0.36,1)', transitionDelay: abierta ? `${60 + i * 60}ms` : '0ms' }} />;
        })}
      </svg>

      {/* The logo: in the middle at rest; in the corner, as the way back, while an area is open */}
      <div className={cn('absolute z-20 aspect-square -translate-x-1/2 -translate-y-1/2', MOVIMIENTO)}
        style={actual ? { left: '9%', top: '9%', width: '11%' } : { left: '50%', top: '50%', width: `${D_LOGO}%` }}>
        <button type="button" onClick={() => elegir(null)} disabled={!actual} aria-label={actual ? 'Volver a todas las áreas' : marca}
          className={cn('grid h-full w-full place-items-center rounded-full bg-white shadow-lg ring-1 ring-slate-200 transition-transform duration-300',
            actual ? 'cursor-pointer hover:scale-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900' : 'cursor-default')}>
          {logo && /^(https?:|\/)/.test(logo)
            ? <img src={miniatura(logo, 256)} alt="" className="h-[62%] w-[62%] object-contain" draggable={false} />
            : <span className="font-black text-slate-900" style={letra(12, 3, 26)}>{logo || marca}</span>}
        </button>
        <span className={cn('pointer-events-none absolute left-1/2 top-full mt-[8%] w-[220%] -translate-x-1/2 text-center font-semibold text-slate-500 transition-opacity duration-500', actual ? 'opacity-100' : 'opacity-0')}
          style={letra(9, 1.6, 13)}>Todas las áreas</span>
      </div>

      {/* The areas */}
      {secciones.map((s, i) => {
        const esta = actual?.id === s.id;
        const fuera = !!actual && !esta;
        const p = esta ? { x: 50, y: 50 } : punto(fuera ? 47 : ANILLO, anguloArea(i));
        const d = esta ? D_CENTRO : fuera ? 4 : D_AREA;
        // On a phone 15.5 % is 56 px, too small for «Agricultura»: at least 62 px, which the ring still has room for.
        return (
          <div key={s.id} className={cn('absolute aspect-square -translate-x-1/2 -translate-y-1/2 hover:z-30', esta ? 'z-20' : 'z-10', MOVIMIENTO, fuera && 'pointer-events-none')}
            style={{ left: `${p.x}%`, top: `${p.y}%`, width: fuera ? `${d}%` : `max(${d}%, ${esta ? 92 : 62}px)`, opacity: fuera ? 0 : 1 }}>
            <button type="button" onClick={() => elegir(esta ? null : s.id)} tabIndex={fuera ? -1 : undefined} aria-hidden={fuera || undefined}
              aria-expanded={esta} aria-controls="rueda-panel"
              aria-label={esta ? `${s.nombre}: cerrar y volver a todas las áreas` : `${s.nombre}: ${s.filas.length} ${s.filas.length === 1 ? 'proyecto' : 'proyectos'}`}
              className={cn('relative block h-full w-full rounded-full bg-white shadow-md ring-2 transition-[transform,box-shadow] duration-300 hover:scale-110 hover:shadow-xl motion-reduce:hover:scale-100',
                'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900', colorDe(s.area).anillo, esta && 'ring-4')}>
              <span className="absolute inset-0 flex flex-col items-center justify-center gap-[4%] px-[10%] text-center">
                <IconoArea area={s.area} className={esta ? 'h-[40%] w-[40%]' : 'h-[46%] w-[46%]'} />
                <span className="font-bold leading-[1.1] text-slate-800" style={esta ? letra(12, 2.6, 21) : letra(9, 1.95, 15)}>{esta ? s.nombre : s.corto}</span>
              </span>
              {!esta && (
                <span aria-hidden className="absolute -right-[3%] -top-[3%] grid aspect-square w-[30%] place-items-center rounded-full bg-slate-900 font-bold text-white shadow"
                  style={letra(8.5, 1.5, 13)}>{s.filas.length}</span>
              )}
            </button>
          </div>
        );
      })}

      {/* The flower: the chosen area's projects */}
      {actual && petalos.map((f, i) => {
        const p = punto(PETALOS, anguloPetalo(i, np));
        const h = HERRAMIENTAS[f.id];
        const tx = textosDe?.(f);
        const titulo = tx?.titulo || h?.titulo || nombreFila(f);
        const estado = estadoDe?.(f) || null;
        const img = f.pagina?.imagen || null;
        const enc = f.pagina?.encuadre;
        const estilo: CSSProperties = abierta
          ? { left: `${p.x}%`, top: `${p.y}%`, width: `${dp}%`, opacity: 1, transitionDelay: `${60 + i * 60}ms` }
          : { left: '50%', top: '50%', width: '0%', opacity: 0 };
        return (
          <div key={`${actual.id}-${f.id}`} className={cn('absolute z-10 aspect-square -translate-x-1/2 -translate-y-1/2 hover:z-30 focus-within:z-30', MOVIMIENTO)} style={estilo}>
            <Enlace destino={destino(f)} etiqueta={`${titulo}${estado ? ` (${estado.label})` : ''}`} titulo={tx?.frase || h?.texto || f.pagina?.descripcion || undefined}
              className="group block h-full w-full rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-slate-900">
              <span className={cn('block h-full w-full overflow-hidden rounded-full bg-white shadow-lg ring-[3px] transition-transform duration-300 group-hover:scale-[1.18] group-focus-visible:scale-[1.18] motion-reduce:group-hover:scale-100', c!.anillo)}>
                {img
                  ? <img src={miniatura(img, 320)} alt="" loading="lazy" decoding="async" draggable={false} className="h-full w-full object-cover"
                      style={{ objectPosition: `${enc?.x ?? 50}% ${enc?.y ?? 40}%` }} />
                  : <span className="grid h-full w-full place-items-center bg-slate-50"><IconoArea area={actual.area} className="h-1/2 w-1/2" /></span>}
              </span>
              <span className="absolute left-1/2 top-full mt-[7%] w-[160%] -translate-x-1/2 text-center" style={letra(9.5, 1.9, 14.5)}>
                <span className="line-clamp-2 font-bold leading-tight text-slate-800 group-hover:text-slate-950">
                  {estado && <span aria-hidden className="mr-1 inline-block h-[0.6em] w-[0.6em] rounded-full align-[0.05em]" style={{ background: estado.color || '#94a3b8' }} />}
                  {titulo}
                </span>
              </span>
            </Enlace>
          </div>
        );
      })}
    </div>
  );
}

function Enlace({ destino, etiqueta, titulo, className, children }: { destino: Destino | null; etiqueta: string; titulo?: string; className?: string; children: ReactNode }) {
  if (!destino) return <span className={className} title={titulo}>{children}</span>;
  return destino.fuera
    ? <a href={destino.href} className={className} aria-label={`${etiqueta}: ver más`} title={titulo}>{children}</a>
    : <Link to={destino.href} className={className} aria-label={`${etiqueta}: ver más`} title={titulo}>{children}</Link>;
}

// ── Beside the wheel, at rest: every area with its motto, as a list (the wheel's text twin) ──
function PanelInicio({ secciones, total, elegir }: { secciones: Seccion[]; total: number; elegir: (id: string) => void }) {
  return (
    <div>
      <p className="text-xs font-black uppercase tracking-[0.18em] text-slate-500">Áreas de innovación</p>
      <h2 className="mt-1.5 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
        {secciones.length} áreas, {total} proyectos
      </h2>
      <p className="mt-1.5 text-base text-slate-600">Elige un área para desplegar sus proyectos.</p>
      {/* Only beside the wheel, on a computer: on a phone the list would add a screen of scrolling to say what the
          wheel right above already says. */}
      <ul className="mt-4 hidden list-none grid-cols-1 gap-1 p-0 lg:grid">
        {secciones.map(s => (
          <li key={s.id} className="min-w-0">
            <button type="button" onClick={() => elegir(s.id)}
              className="group flex w-full items-center gap-3 rounded-xl px-2 py-1.5 text-left transition-colors hover:bg-white hover:shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-slate-900">
              <IconoArea area={s.area} className="h-8 w-8 shrink-0 transition-transform duration-300 group-hover:scale-110" />
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-bold leading-tight text-slate-900">{s.nombre} <span className="font-semibold text-slate-400">· {s.filas.length}</span></span>
                {s.lema && <span className="block truncate text-[13px] text-slate-500">{s.lema}</span>}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ── Beside the wheel, with an area open: its vision, its projects, the other areas ──
function PanelArea({ s, otras, elegir, destino, nombreFila, estadoDe, textosDe, editar }: {
  s: Seccion; otras: Seccion[]; elegir: (id: string | null) => void;
  destino: (f: FilaPortada) => Destino | null; nombreFila: (f: FilaPortada) => string; estadoDe?: EstadoDe;
  textosDe?: TextosDe; editar?: EdicionPortada | null;
}) {
  const t = TINTA[s.area] || TINTA.informatica;
  const texto = s.vision?.texto || '';
  const ed = editar && s.clave ? editar : null;
  return (
    <div>
      <button type="button" onClick={() => elegir(null)}
        className="inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-sm font-semibold text-slate-500 transition-colors hover:bg-white hover:text-slate-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-slate-900">
        <ArrowLeft className="h-4 w-4" /> Todas las áreas
      </button>
      <h2 className="mt-2 flex items-center gap-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
        <IconoArea area={s.area} className="h-10 w-10 shrink-0" />{s.nombre}
      </h2>
      {ed
        ? <ClavesEditables claves={s.vision?.claves || []} onCambiar={c => ed.onClaves(s.clave, c)} claseChip={t.chip} />
        : !!s.vision?.claves?.length && (
          <ul className="mt-3 flex list-none flex-wrap gap-1.5 p-0">
            {s.vision.claves.map(k => <li key={k} className={cn('rounded-full px-3 py-1 text-[13px] font-semibold ring-1 ring-inset', t.chip)}>{k}</li>)}
          </ul>
        )}
      {texto || ed
        ? (
          <div className={cn('mt-4 border-l-4 pl-4', t.barra)}>
            <p className={cn('text-xs font-black uppercase tracking-[0.18em]', t.texto)}>La visión</p>
            {ed
              ? <div className="mt-1.5"><TextoEnLinea valor={texto} onGuardar={v => ed.onVision(s.clave, v)} etiqueta="La visión del área" ayuda="Escribe la visión de esta área" maximo={600}
                  className="text-lg font-semibold leading-snug text-slate-800 [text-wrap:pretty] placeholder:text-slate-400" /></div>
              : <p className="mt-1.5 text-lg font-semibold leading-snug text-slate-800 [text-wrap:pretty]">{texto}</p>}
          </div>
        )
        : s.lema && <p className="mt-3 text-base text-slate-600 sm:text-lg">{s.lema}</p>}

      <ul className="mt-5 grid list-none grid-cols-1 gap-1 p-0">
        {s.filas.map(f => {
          const h = HERRAMIENTAS[f.id];
          const tx = textosDe?.(f);
          const titulo = tx?.titulo || h?.titulo || nombreFila(f);
          const linea = tx?.frase || h?.texto || (f.pagina?.descripcion || '').trim();
          const estado = estadoDe?.(f) || null;
          const img = f.pagina?.imagen || null;
          if (editar) return <FilaEditable key={f.id} f={f} area={s.area} titulo={titulo} linea={linea} estado={estado} img={img} destino={destino(f)} editar={editar} />;
          const cuerpo = (
            <>
              <span className="relative block h-11 w-11 shrink-0 overflow-hidden rounded-full bg-slate-100 ring-1 ring-slate-200 transition-transform duration-300 group-hover:scale-110">
                {img ? <img src={miniatura(img, 96)} alt="" loading="lazy" className="h-full w-full object-cover" /> : <IconoArea area={s.area} className="h-full w-full p-2" />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-bold leading-tight text-slate-900">{titulo}</span>
                <span className="mt-0.5 flex min-w-0 items-center gap-1.5 text-[13px] text-slate-500">
                  {estado && (
                    <span className="inline-flex shrink-0 items-center gap-1 font-semibold text-slate-600">
                      <span aria-hidden className="h-2 w-2 rounded-full" style={{ background: estado.color || '#94a3b8' }} />{estado.label}
                    </span>
                  )}
                  {estado && linea && <span aria-hidden>·</span>}
                  {linea && <span className="truncate">{linea}</span>}
                </span>
              </span>
              <ArrowRight aria-hidden className="h-4 w-4 shrink-0 text-slate-300 transition-colors group-hover:text-slate-700" />
            </>
          );
          const d = destino(f);
          const clases = 'group flex items-center gap-3 rounded-xl px-2 py-1.5 transition-colors hover:bg-white hover:shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-slate-900';
          return (
            <li key={f.id} className="min-w-0">
              {!d ? <span className={clases}>{cuerpo}</span>
                : d.fuera ? <a href={d.href} className={clases}>{cuerpo}</a>
                : <Link to={d.href} className={clases}>{cuerpo}</Link>}
            </li>
          );
        })}
      </ul>

      <p className="mt-6 text-xs font-black uppercase tracking-[0.18em] text-slate-400">Otras áreas</p>
      <ul className="mt-2 flex list-none flex-wrap gap-1.5 p-0">
        {otras.map(o => (
          <li key={o.id}>
            <button type="button" onClick={() => elegir(o.id)}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-slate-200 bg-white pl-1 pr-3 text-[13px] font-semibold text-slate-700 shadow-sm transition hover:scale-105 hover:border-slate-300 hover:text-slate-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-slate-900">
              <IconoArea area={o.area} className="h-7 w-7" />{o.corto}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ── A project of the open area while the site's team edits in place (2026-12-02): the same row, written in ──
function FilaEditable({ f, area, titulo, linea, estado, img, destino, editar }: {
  f: FilaPortada; area: string; titulo: string; linea: string; estado: EstadoTarjeta | null; img: string | null; destino: Destino | null; editar: EdicionPortada;
}) {
  return (
    <li className="min-w-0">
      <div className="flex items-start gap-3 rounded-xl px-2 py-1.5">
        <span className="relative mt-0.5 block h-11 w-11 shrink-0 overflow-hidden rounded-full bg-slate-100 ring-1 ring-slate-200">
          {img ? <img src={miniatura(img, 96)} alt="" loading="lazy" className="h-full w-full object-cover" /> : <IconoArea area={area} className="h-full w-full p-2" />}
        </span>
        <span className="min-w-0 flex-1">
          <TextoEnLinea valor={titulo} onGuardar={v => editar.onTitulo(f, v)} etiqueta="Título del proyecto" obligatorio maximo={90}
            className="text-[15px] font-bold leading-tight text-slate-900" />
          {editar.opcionesEstado.length > 0 && (
            <span className="mt-0.5 flex text-[13px]"><EstadoEditable estado={estado} opciones={editar.opcionesEstado} onCambiar={id => editar.onEstado(f, id)} /></span>
          )}
          <TextoEnLinea valor={linea} onGuardar={v => editar.onFrase(f, v)} etiqueta="Frase del proyecto" ayuda="Una frase que diga qué es" maximo={200}
            className="mt-0.5 text-[13px] leading-snug text-slate-500 placeholder:text-slate-400" />
        </span>
        {destino && (destino.fuera
          ? <a href={destino.href} aria-label={`Abrir ${titulo}`} className="mt-1 grid h-8 w-8 shrink-0 place-items-center rounded-full text-slate-400 hover:bg-white hover:text-slate-800"><ArrowRight className="h-4 w-4" /></a>
          : <Link to={destino.href} aria-label={`Abrir ${titulo}`} className="mt-1 grid h-8 w-8 shrink-0 place-items-center rounded-full text-slate-400 hover:bg-white hover:text-slate-800"><ArrowRight className="h-4 w-4" /></Link>)}
      </div>
    </li>
  );
}
