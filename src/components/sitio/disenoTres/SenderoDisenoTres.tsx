import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Sparkles } from 'lucide-react';
import { cn } from '../../../utils/cn';
import { miniatura } from '../../../utils/miniatura';
import { AREAS, HERRAMIENTAS, areaDeIcono } from '../disenoUno/herramientas';
import { anosDe, fotoPropia, type DatosPortada, type HitoPortada, type ProyectoPortada } from '../portadaEscaparate';
import { EmblemaArea } from './emblemas';
import { MARCA } from './marca';

// ============================================================================
// DISEÑO 3 · HOW THE LAB GREW, AS A PATH (2026-12-12, Eugenio)
// ============================================================================
// «Y luego el cómo ha crecido el laboratorio, hazlo como un camino… un sendero que tiene curvas… que tenga
// ramificaciones, ampliación… cambios, cosas que se añaden, áreas que se añaden.»
//
// How it reads that:
//  · A road winding down the page, one bend per year. Each year sits on the outside of its bend: the projects that
//    started that year (their «Fecha Inicio», as in the old timeline, so a new project appears with nothing to
//    touch), and the written milestones with their source (`config.sitio.historia`).
//  · The road is a bundle of lanes, one per area. When an area appears for the first time («Se suma Movilidad»),
//    its lane branches in from that year and the road widens: the road is as wide as the lab is broad.
//  · On a phone the road runs down the left edge and every year is on its right.
//  · The road draws itself the first time it comes into view (not with reduced motion).
//
// Layout: the years' heights are measured in the page (their text wraps differently in each language and width),
// then the bends are placed so a year never overlaps the next one on its own side.

type Bloque = { ano: number; proyectos: ProyectoPortada[]; hitos: HitoPortada[]; nuevas: string[] };
type Pt = { x: number; y: number };

const suave = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
const r1 = (n: number) => Math.round(n * 10) / 10;
const areaDe = (nombre: string) => areaDeIcono(nombre, nombre);
const nombreArea = (id: string) => AREAS[id]?.corto || AREAS[id]?.nombre || id;

/** A rough height before the page has measured it, so the first paint is already close. */
const estimar = (b: Bloque, estrecho: boolean) => 48 + (b.nuevas.length ? 46 : 0) + Math.ceil(b.proyectos.length / (estrecho ? 1 : 2)) * 38 + b.hitos.length * 76;

export default function SenderoDisenoTres({ datos, enlace, oscuro = false }: {
  datos: DatosPortada; enlace: (p: ProyectoPortada) => string;
  /** On Diseño 4's purple page (2026-12-12): light text, and a deeper purple road so it still shows. */
  oscuro?: boolean;
}) {
  const anos = anosDe(datos.proyectos);
  const bloques: Bloque[] = useMemo(() => {
    const porAno = new Map<number, Bloque>();
    const de = (a: number) => porAno.get(a) || (porAno.set(a, { ano: a, proyectos: [], hitos: [], nuevas: [] }), porAno.get(a)!);
    for (const p of datos.proyectos) { const a = Number(p.ano); if (a) de(a).proyectos.push(p); }
    for (const h of datos.historia || []) { const a = Number(h.ano); if (a) de(a).hitos.push(h); }
    const lista = [...porAno.values()].sort((a, b) => a.ano - b.ano);
    // The year each area first appears, in the order its projects come.
    const vistas = new Set<string>();
    for (const b of lista) for (const p of b.proyectos) for (const n of p.areas || []) {
      const id = areaDe(n);
      if (!vistas.has(id)) { vistas.add(id); b.nuevas.push(id); }
    }
    return lista;
  }, [datos]);

  const caja = useRef<HTMLDivElement>(null);
  const refs = useRef<Array<HTMLLIElement | null>>([]);
  const [ancho, setAncho] = useState(0);
  const [alturas, setAlturas] = useState<number[]>([]);
  useLayoutEffect(() => {
    const el = caja.current;
    if (!el) return;
    const medir = () => {
      setAncho(w => (Math.abs(w - el.clientWidth) > 1 ? el.clientWidth : w));
      const hs = refs.current.slice(0, bloques.length).map(b => (b ? b.offsetHeight : 0));
      setAlturas(prev => (hs.length === prev.length && hs.every((h, i) => Math.abs(h - prev[i]) <= 1) ? prev : hs));
    };
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    refs.current.forEach(b => b && ro.observe(b));
    return () => ro.disconnect();
  }, [bloques.length]);

  // The road draws itself once, when it first comes into view. Without IntersectionObserver, or in a hidden tab
  // (which never intersects anything), it is simply there; and it is there after a few seconds whatever happens.
  const [visto, setVisto] = useState(() => typeof IntersectionObserver === 'undefined' || typeof document === 'undefined' || document.hidden);
  useEffect(() => {
    if (visto || !caja.current) return;
    const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) setVisto(true); }, { rootMargin: '0px 0px -15% 0px' });
    io.observe(caja.current);
    const t = window.setTimeout(() => setVisto(true), 8000);
    return () => { io.disconnect(); window.clearTimeout(t); };
  }, [visto]);

  const id = useId().replace(/:/g, '');
  const estrecho = ancho > 0 && ancho < 640;

  const plano = useMemo(() => {
    if (!ancho) return null;
    const totalAreas = new Set(bloques.flatMap(b => b.nuevas)).size;
    const s = estrecho ? 3.4 : 6.5;
    const borde = estrecho ? 4 : 6;
    const mitadMax = (totalAreas * s) / 2 + borde;
    const c = ancho / 2, A = Math.max(80, Math.min(130, ancho * 0.1));
    const anchoBloque = estrecho ? ancho - 66 : c - A - mitadMax - 28;
    const lado = (i: number): 'izq' | 'der' => (estrecho ? 'der' : i % 2 ? 'der' : 'izq');
    const apice = (i: number) => (estrecho ? (i % 2 ? 34 : 22) : i % 2 ? c + A : c - A);
    const alto = (i: number) => alturas[i] || estimar(bloques[i], estrecho);

    // The bends: a year never overlaps the next year on its own side.
    const ys: number[] = [];
    bloques.forEach((_, i) => {
      if (i === 0) ys.push(50);
      else if (estrecho) ys.push(ys[i - 1] + alto(i - 1) + 30);
      else ys.push(Math.max(ys[i - 1] + 120, i >= 2 ? ys[i - 2] + alto(i - 2) + 28 : 0));
    });
    const sitio = bloques.map((_, i) => ({ x: lado(i) === 'izq' ? 0 : estrecho ? 66 : ancho - anchoBloque, y: ys[i] - 24, ancho: anchoBloque, lado: lado(i) }));
    const fin = Math.max(...sitio.map((b, i) => b.y + alto(i))) + 30;

    // The road's centre: from the top, through every bend (vertical at each bend), and on a little past the last.
    const nodos: Pt[] = [{ x: apice(0), y: 0 }, ...ys.map((y, i) => ({ x: apice(i), y })), { x: estrecho ? 28 : c, y: fin }];
    const centro: Array<Pt & { nx: number; ny: number }> = [];
    for (let k = 0; k < nodos.length - 1; k++) {
      const a = nodos[k], b = nodos[k + 1], d = b.y - a.y;
      const pasos = Math.max(2, Math.ceil(d / 4));
      for (let j = k ? 1 : 0; j <= pasos; j++) {
        const t = j / pasos, u = 1 - t;
        // Cubic with control points straight below a and straight above b.
        const x = u * u * u * a.x + 3 * u * u * t * a.x + 3 * u * t * t * b.x + t * t * t * b.x;
        const y = u * u * u * a.y + 3 * u * u * t * (a.y + d / 2) + 3 * u * t * t * (b.y - d / 2) + t * t * t * b.y;
        const dx = 6 * u * t * (b.x - a.x), dy = 3 * u * u * (d / 2) + 6 * u * t * (b.y - d / 2 - a.y - d / 2) + 3 * t * t * (d / 2);
        const l = Math.hypot(dx, dy) || 1;
        // The normal pointing to the walker's right (+x going down), so a higher lane order sits further right.
        centro.push({ x, y, nx: dy / l, ny: -dx / l });
      }
    }

    // The lanes: one per area, from the year it appears, entering on the side of that year's text.
    type Carril = { area: string; desde: number; orden: number; i: number };
    const carriles: Carril[] = [];
    let menor = 0, mayor = 0;
    const rampa = estrecho ? 46 : 64;
    bloques.forEach((b, i) => b.nuevas.forEach(area => {
      const primero = !carriles.length;
      const orden = primero ? 0 : lado(i) === 'izq' ? --menor : ++mayor;
      carriles.push({ area, desde: primero ? -rampa : ys[i] + 10, orden, i });
    }));
    const porOrden = [...carriles].sort((a, b) => a.orden - b.orden);
    const peso = (k: Carril, y: number) => suave((y - k.desde) / rampa);
    const desplazar = (y: number) => {
      const ws = porOrden.map(k => peso(k, y) * s);
      const total = ws.reduce((a, b) => a + b, 0);
      let acc = -total / 2;
      const out = new Map<string, number>();
      porOrden.forEach((k, j) => { out.set(k.area, acc + ws[j] / 2); acc += ws[j]; });
      return { out, total };
    };
    const offs = centro.map(p => desplazar(p.y));
    const bandaIzq = centro.map((p, j) => `${r1(p.x - p.nx * (offs[j].total / 2 + borde))},${r1(p.y - p.ny * (offs[j].total / 2 + borde))}`);
    const bandaDer = centro.map((p, j) => `${r1(p.x + p.nx * (offs[j].total / 2 + borde))},${r1(p.y + p.ny * (offs[j].total / 2 + borde))}`);
    const banda = `M${bandaIzq.join('L')}L${bandaDer.reverse().join('L')}Z`;
    const lineas = carriles.map(k => {
      const pts = centro.map((p, j) => ({ p, j })).filter(({ p }) => p.y >= k.desde + rampa);
      if (!pts.length) return null;
      const d = pts.map(({ p, j }) => { const o = offs[j].out.get(k.area) || 0; return `${r1(p.x + p.nx * o)},${r1(p.y + p.ny * o)}`; }).join('L');
      // Where it comes from: the year's text, at the height of its «Se suma» line.
      let entrada = '';
      if (k.desde > 0) {
        const b = sitio[k.i], q = pts[0], o = offs[q.j].out.get(k.area) || 0;
        const fx = q.p.x + q.p.nx * o, fy = q.p.y + q.p.ny * o;
        const sx = b.lado === 'izq' ? b.x + b.ancho : b.x, sy = b.y + 56;
        entrada = `M${r1(sx)},${r1(sy)}C${r1((sx + fx) / 2)},${r1(sy)} ${r1(fx)},${r1(fy - 34)} ${r1(fx)},${r1(fy)}`;
      }
      return { area: k.area, d: `M${d}`, entrada };
    }).filter(Boolean) as Array<{ area: string; d: string; entrada: string }>;

    return { sitio, ys, fin, banda, lineas, apice };
  }, [ancho, alturas, bloques, estrecho]);

  if (anos.length < 2 || !bloques.length) return null;
  const conAno = bloques.reduce((n, b) => n + b.proyectos.length, 0);

  return (
    <section data-ancla="historia" aria-labelledby="titulo-historia"
      style={{ ...MARCA, '--tinta': oscuro ? 'rgb(255 251 234)' : 'rgb(46 34 92)', '--camino': oscuro ? 'rgb(30 22 62)' : 'rgb(46 34 92)' } as CSSProperties} className="mt-20 scroll-mt-36 outline-none sm:scroll-mt-24">
      <div className="text-center">
        <p className="text-xs font-black uppercase tracking-[0.2em] text-[var(--tinta)]/55">Nuestra historia</p>
        <h2 id="titulo-historia" className="mx-auto mt-2 max-w-2xl text-3xl font-black tracking-tight text-[var(--tinta)] sm:text-4xl">Cómo ha crecido el laboratorio</h2>
        <p className="mt-3 text-sm font-semibold text-[var(--tinta)]/60">{conAno} proyectos · {anos[0]}–{anos[anos.length - 1]}</p>
      </div>

      <div ref={caja} className="relative mx-auto mt-10 max-w-6xl" style={{ height: plano ? plano.fin : undefined }} data-sendero={estrecho ? 'estrecho' : 'ancho'}>
        {plano && (
          <svg aria-hidden width={ancho} height={plano.fin} viewBox={`0 0 ${ancho} ${plano.fin}`} className="absolute inset-0 overflow-visible">
            <defs>
              <linearGradient id={`${id}-fin`} x1="0" y1="0" x2="0" y2="1">
                <stop offset={Math.max(0, 1 - 140 / plano.fin)} stopColor="white" />
                <stop offset="1" stopColor="white" stopOpacity="0" />
              </linearGradient>
              <mask id={`${id}-m`}><rect width={ancho} height={plano.fin} fill={`url(#${id}-fin)`} /></mask>
            </defs>
            <g mask={`url(#${id}-m)`}
              className="transition-[clip-path] duration-[2600ms] ease-out motion-reduce:transition-none"
              style={{ clipPath: visto ? 'inset(0 0 0 0)' : 'inset(0 0 100% 0)' }}>
              <path d={plano.banda} className="fill-[var(--camino)]" />
              {plano.lineas.map(l => (
                <g key={l.area} data-carril={l.area}>
                  {/* The branch: a small road of its own, with its lane, from the year's «Se suma» into the main road */}
                  {l.entrada && <path d={l.entrada} fill="none" strokeWidth={estrecho ? 5 : 8} strokeLinecap="round" className="stroke-[var(--camino)]" />}
                  {l.entrada && <path d={l.entrada} fill="none" strokeWidth={estrecho ? 1.2 : 1.6} strokeLinecap="round" className="stroke-[var(--amarillo)]" />}
                  <path d={l.d} fill="none" strokeWidth={estrecho ? 1.2 : 1.6} strokeLinecap="round" className="stroke-[var(--amarillo)]" />
                </g>
              ))}
              {plano.ys.map((y, i) => (
                <circle key={i} cx={r1(plano.apice(i))} cy={r1(y)} r={estrecho ? 6 : 8.5} strokeWidth={estrecho ? 2.5 : 3} className="fill-[var(--amarillo)] stroke-[var(--camino)]" />
              ))}
            </g>
          </svg>
        )}

        <ol role="list" className="m-0 list-none p-0">
          {bloques.map((b, i) => {
            const lugar = plano?.sitio[i];
            const izq = lugar?.lado === 'izq';
            return (
              <li key={b.ano} ref={el => { refs.current[i] = el; }} data-ano={b.ano}
                className={cn('absolute', izq ? 'text-right' : 'text-left', !plano && 'invisible')}
                style={lugar ? { left: lugar.x, top: lugar.y, width: lugar.ancho } : { left: 0, top: 0, width: 320 }}>
                <p className={cn('flex items-baseline gap-2', izq && 'justify-end')}>
                  <span className="text-[1.75rem] font-black leading-none tracking-tight tabular-nums text-[var(--tinta)] sm:text-[2rem]">{b.ano}</span>
                  {b.proyectos.length > 0 && <span className="text-xs font-bold text-[var(--tinta)]/55">{b.proyectos.length} {b.proyectos.length === 1 ? 'proyecto' : 'proyectos'}</span>}
                </p>
                {b.nuevas.length > 0 && (
                  <ul role="list" className={cn('mt-2 flex list-none flex-wrap gap-1.5 p-0', izq && 'justify-end')}>
                    {b.nuevas.map((a, k) => (
                      <li key={a} className="inline-flex items-center gap-1.5 rounded-full bg-[var(--amarillo)] py-0.5 pl-0.5 pr-3 text-[12.5px] font-black text-[var(--morado)]">
                        <span className="h-7 w-7 shrink-0 rounded-full bg-[var(--crema)] p-0.5"><EmblemaArea area={a} /></span>
                        {i === 0 && k === 0 ? `Nace con ${nombreArea(a)}` : `Se suma ${nombreArea(a)}`}
                      </li>
                    ))}
                  </ul>
                )}
                {b.proyectos.length > 0 && (
                  <ul role="list" className={cn('mt-2.5 flex list-none flex-wrap gap-1.5 p-0', izq && 'justify-end')}>
                    {b.proyectos.map(p => <Piedra key={p.pagina} p={p} enlace={enlace(p)} />)}
                  </ul>
                )}
                {b.hitos.map(h => (
                  <p key={h.texto} className={cn('mt-3 flex gap-2 text-sm leading-snug text-[var(--tinta)]/80', izq && 'flex-row-reverse')}>
                    <Sparkles aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-[var(--tinta)]" />
                    <span>
                      {h.texto}{' '}
                      <a href={h.fuente.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-0.5 whitespace-nowrap font-bold text-[var(--tinta)] underline decoration-[var(--amarillo)] decoration-2 underline-offset-2 hover:decoration-[var(--tinta)]">
                        {h.fuente.nombre}<ArrowUpRight aria-hidden className="h-3.5 w-3.5" />
                      </a>
                    </span>
                  </p>
                ))}
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}

/** A project on the path: its photo (a community) or its area's emblem (a tool, or anything without a photo). */
function Piedra({ p, enlace }: { p: ProyectoPortada; enlace: string }) {
  const herramienta = !!(p.fila && HERRAMIENTAS[p.fila]);
  const foto = herramienta ? null : fotoPropia(p.portada);
  const area = areaDe((p.areas || []).join(' '));
  return (
    <li className="max-w-full">
      <Link to={enlace} data-interno="" title={p.descripcion || undefined}
        className="group inline-flex max-w-full items-center gap-2 rounded-full bg-white py-1 pl-1 pr-3 text-left shadow-[0_1px_3px_rgb(46_34_92/0.12)] outline-none ring-1 ring-[var(--morado)]/12 transition hover:-translate-y-0.5 hover:ring-[var(--morado)]/35 focus-visible:ring-2 focus-visible:ring-[var(--morado)]">
        {foto
          ? <img src={miniatura(foto, 32)} alt="" loading="lazy" decoding="async" className="h-7 w-7 shrink-0 rounded-full object-cover" />
          : <span aria-hidden className="h-7 w-7 shrink-0 rounded-full bg-[var(--crema)] p-0.5 ring-1 ring-[var(--amarillo)]"><EmblemaArea area={area} /></span>}
        <span className="truncate text-[13px] font-bold text-[var(--morado)]">{p.titulo}</span>
      </Link>
    </li>
  );
}
