import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, ChevronDown, Sprout, Users } from 'lucide-react';
import { cn } from '../../../utils/cn';
import { miniatura } from '../../../utils/miniatura';
import { AREAS, areaDeIcono } from '../disenoUno/herramientas';
import { fotoPropia, type DatosPortada, type HitoPortada, type ProyectoPortada } from '../portadaEscaparate';
import { MARCA } from './marca';

// ============================================================================
// CÓMO HA CRECIDO LA ASOCIACIÓN LUZ & HUMANIDAD: A TREE FROM A SEED (2026-12-12, Eugenio)
// ============================================================================
// «En cómo ha crecido el laboratorio… llámalo cómo ha crecido la asociación Luz y Humanidad. Y ahí cuenta historias,
// más que poner una lista de todos los proyectos. Pone imágenes más grandes, que haya menos textos… la lista de
// proyectos… un poco colapsadas… Y que sea a nivel visual mucho más potente. Ese árbol que va creciendo, ¿no? Desde
// una semilla. Y luego se transforma en un bosque, se van sumando personas.»
//
// How it reads that (Diseño 3 and 4; it replaces the road of `SenderoDisenoTres`):
//  · One chapter per year: a big picture, one headline (the year's milestone from `config.sitio.historia` if there is
//    one, else its main project), one short line, and the year's projects folded under «Ver los N proyectos».
//  · Beside the chapters (on top on phones) a tree that grows as you read: a seed in the first year; a branch for each
//    area the year it first appears; a leaf for each project, the year it starts; the tree grows taller with the
//    projects, and other trees rise round it until it is a forest. Under it, the faces of the team join the year of
//    their first project.
//  · Nothing here is invented: years, areas and people come from the tables. A person whose projects have no year joins
//    in the last year (they are in the team today).

export type PersonaHistoria = { id: string; nombre: string; foto: string | null; proyectos: string[] };
type Capitulo = {
  ano: number; proyectos: ProyectoPortada[]; hitos: HitoPortada[]; areasNuevas: string[]; personasNuevas: PersonaHistoria[];
  acumProyectos: number; acumPersonas: number; principal: ProyectoPortada | null;
};

const areaDe = (n: string) => areaDeIcono(n, n);
const nombreArea = (id: string) => AREAS[id]?.nombre || id;
const rad = (g: number) => (g * Math.PI) / 180;
const r1 = (n: number) => Math.round(n * 10) / 10;
/** A small deterministic random, so the tree is the same on every visit. */
const azar = (semilla: number) => { let s = semilla || 1; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; };

// The scene: a 400 × 320 box, the ground at y = 282, the main tree rooted at (200, 282).
const SUELO = 282;
const BOSQUE = [
  { x: 72, s: 0.56 }, { x: 330, s: 0.6 }, { x: 122, s: 0.4 }, { x: 284, s: 0.44 }, { x: 30, s: 0.36 }, { x: 372, s: 0.38 }, { x: 160, s: 0.3 }, { x: 246, s: 0.32 },
];

export default function ArbolHistoria({ datos, enlace, personas, oscuro = false }: {
  datos: DatosPortada; enlace: (p: ProyectoPortada) => string; personas?: PersonaHistoria[] | null; oscuro?: boolean;
}) {
  const capitulos: Capitulo[] = useMemo(() => {
    const porAno = new Map<number, Capitulo>();
    const de = (a: number) => porAno.get(a) || (porAno.set(a, { ano: a, proyectos: [], hitos: [], areasNuevas: [], personasNuevas: [], acumProyectos: 0, acumPersonas: 0, principal: null }), porAno.get(a)!);
    const valido = (a: number) => a > 1900 && a < 2200;
    for (const p of datos.proyectos) { const a = Number(p.ano); if (valido(a)) de(a).proyectos.push(p); }
    for (const h of datos.historia || []) { const a = Number(h.ano); if (valido(a)) de(a).hitos.push(h); }
    const lista = [...porAno.values()].sort((a, b) => a.ano - b.ano);
    if (!lista.length) return [];
    const anoDeFila = new Map(datos.proyectos.filter(p => p.fila && valido(Number(p.ano))).map(p => [p.fila!, Number(p.ano)]));
    for (const persona of personas || []) {
      const anos = persona.proyectos.map(f => anoDeFila.get(f)).filter((a): a is number => !!a);
      const a = anos.length ? Math.min(...anos) : lista[lista.length - 1].ano;
      (lista.find(c => c.ano === a) || lista[lista.length - 1]).personasNuevas.push(persona);
    }
    const vistas = new Set<string>();
    let p = 0, g = 0;
    for (const c of lista) {
      for (const pr of c.proyectos) for (const n of pr.areas || []) { const id = areaDe(n); if (!vistas.has(id)) { vistas.add(id); c.areasNuevas.push(id); } }
      p += c.proyectos.length; g += c.personasNuevas.length;
      c.acumProyectos = p; c.acumPersonas = g;
      // The year's picture: the project its milestone names, else one with its own photo and the longest line.
      const conFoto = c.proyectos.filter(x => fotoPropia(x.portada));
      c.principal = c.proyectos.find(x => c.hitos.some(h => h.proyecto && h.proyecto === x.pagina) && fotoPropia(x.portada))
        || [...conFoto].sort((a, b) => (b.descripcion || '').length - (a.descripcion || '').length)[0] || c.proyectos[0] || null;
    }
    return lista;
  }, [datos, personas]);

  const [activo, setActivo] = useState(0);
  const refs = useRef<Array<HTMLElement | null>>([]);
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') { setActivo(capitulos.length - 1); return; }
    const io = new IntersectionObserver(es => {
      const visibles = es.filter(e => e.isIntersecting).map(e => Number((e.target as HTMLElement).dataset.indice));
      if (visibles.length) setActivo(Math.max(...visibles));
    }, { rootMargin: '-40% 0px -50% 0px' });
    refs.current.forEach(el => el && io.observe(el));
    return () => io.disconnect();
  }, [capitulos.length]);

  const total = capitulos.length ? capitulos[capitulos.length - 1].acumProyectos : 0;
  const totalPersonas = capitulos.length ? capitulos[capitulos.length - 1].acumPersonas : 0;
  if (capitulos.length < 2) return null;
  const actual = capitulos[Math.min(activo, capitulos.length - 1)];
  const t = oscuro
    ? { tinta: 'rgb(255 251 234)', suave: 'rgb(255 251 234 / 0.65)', tarjeta: 'bg-white/[0.06] ring-white/15', escena: 'rgb(30 22 62)', tronco: 'rgb(236 210 130)' }
    : { tinta: 'rgb(46 34 92)', suave: 'rgb(46 34 92 / 0.6)', tarjeta: 'bg-white ring-slate-200', escena: 'rgb(255 251 234)', tronco: 'rgb(120 82 45)' };

  return (
    <section data-ancla="historia" aria-labelledby="titulo-historia" className="mt-20 scroll-mt-36 outline-none sm:scroll-mt-24"
      style={{ ...MARCA, '--tinta': t.tinta, '--suave': t.suave } as CSSProperties}>
      <div className="text-center">
        <p className="text-xs font-black uppercase tracking-[0.2em] text-[var(--suave)]">Nuestra historia</p>
        <h2 id="titulo-historia" className="mx-auto mt-2 max-w-3xl text-3xl font-black tracking-tight text-[var(--tinta)] sm:text-4xl">Cómo ha crecido la asociación Luz &amp; Humanidad</h2>
        <p className="mt-3 text-sm font-semibold text-[var(--suave)]">
          De una semilla en {capitulos[0].ano} a {total} proyectos{totalPersonas ? ` y ${totalPersonas} personas` : ''} hoy
        </p>
      </div>

      <div className="mx-auto mt-10 grid max-w-6xl gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
        {/* The tree, sticky while the chapters go by */}
        <div className="sticky top-16 z-10 -mx-4 self-start px-4 pb-2 sm:top-20 lg:top-24 lg:mx-0 lg:px-0">
          <div className="overflow-hidden rounded-[2rem] shadow-xl ring-1 ring-[rgb(236_210_130/0.35)]" style={{ background: oscuro ? 'radial-gradient(circle at 50% 30%, rgb(58 44 112), rgb(24 17 50) 80%)' : 'radial-gradient(circle at 50% 25%, rgb(255 253 240), rgb(240 233 205) 85%)' }}>
            <div className="flex items-baseline justify-between px-4 pt-3 sm:px-5 sm:pt-4">
              <span className="text-3xl font-black tabular-nums tracking-tight text-[var(--tinta)] transition-all sm:text-5xl">{actual.ano}</span>
              <span className="text-right text-xs font-bold text-[var(--suave)] sm:text-sm">
                {actual.acumProyectos} {actual.acumProyectos === 1 ? 'proyecto' : 'proyectos'}
                {totalPersonas > 0 && <> · {actual.acumPersonas} {actual.acumPersonas === 1 ? 'persona' : 'personas'}</>}
              </span>
            </div>
            <Escena capitulos={capitulos} activo={activo} total={total} tronco={t.tronco} oscuro={oscuro} />
            {totalPersonas > 0 && <Gente capitulos={capitulos} activo={activo} oscuro={oscuro} />}
          </div>
        </div>

        {/* The chapters */}
        <ol className="relative z-0 list-none space-y-10 p-0 lg:space-y-24 lg:py-[12vh]">
          {capitulos.map((c, i) => (
            <li key={c.ano} ref={el => { refs.current[i] = el; }} data-indice={i}
              className={cn('rounded-[2rem] p-4 ring-1 transition-opacity duration-500 sm:p-5', t.tarjeta, i === activo ? 'opacity-100' : 'opacity-60 lg:opacity-45')}>
              <Capitulo c={c} primero={i === 0} enlace={enlace} oscuro={oscuro} />
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function Capitulo({ c, primero, enlace, oscuro }: { c: Capitulo; primero: boolean; enlace: (p: ProyectoPortada) => string; oscuro: boolean }) {
  const hito = c.hitos[0] || null;
  const p = c.principal;
  const foto = p ? fotoPropia(p.portada) : null;
  const titular = hito?.texto || (p ? (primero ? `La semilla: ${p.titulo}` : p.titulo) : `${c.proyectos.length} proyectos`);
  const linea = hito ? null : (p?.descripcion || '');
  const chip = oscuro ? 'bg-white/10 text-[var(--tinta)] ring-white/20' : 'bg-[rgb(46_34_92/0.06)] text-[var(--tinta)] ring-[rgb(46_34_92/0.12)]';
  return (
    <article>
      <div className="flex items-center gap-3">
        <span className="rounded-full bg-[rgb(252_228_56)] px-3 py-1 text-sm font-black tabular-nums text-[rgb(46_34_92)]">{c.ano}</span>
        {c.ano > new Date().getFullYear() && <span className="rounded-full px-2.5 py-0.5 text-xs font-black uppercase tracking-wider text-[var(--tinta)] ring-1 ring-[rgb(252_228_56)]">Lo que viene</span>}
        {c.proyectos.length > 0 && <span className="text-xs font-bold text-[var(--suave)]">{c.proyectos.length} {c.proyectos.length === 1 ? 'proyecto nuevo' : 'proyectos nuevos'}</span>}
      </div>
      {foto && p && (
        <Link to={enlace(p)} className="group mt-4 block overflow-hidden rounded-[1.5rem]">
          <img src={miniatura(foto, 1200)} alt={p.titulo} loading="lazy" decoding="async" className="aspect-[16/10] w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]" />
        </Link>
      )}
      <h3 className="mt-4 line-clamp-3 text-xl font-black leading-tight tracking-tight text-[var(--tinta)] sm:text-2xl" title={titular}>{titular}</h3>
      {hito?.fuente?.url && <a href={hito.fuente.url} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex items-center gap-1 text-xs font-bold text-[var(--suave)] hover:underline">{hito.fuente.nombre} <ArrowUpRight className="h-3 w-3" /></a>}
      {linea && <p className="mt-2 line-clamp-2 text-[15px] leading-relaxed text-[var(--suave)]">{linea}</p>}
      {(c.areasNuevas.length > 0 || c.personasNuevas.length > 0) && (
        <div className="mt-3 flex flex-wrap gap-2">
          {c.areasNuevas.map(a => <span key={a} className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ring-1', chip)}><Sprout className="h-3.5 w-3.5 text-emerald-500" /> Nueva rama: {nombreArea(a)}</span>)}
          {c.personasNuevas.length > 0 && <span className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ring-1', chip)}><Users className="h-3.5 w-3.5" /> Se {c.personasNuevas.length === 1 ? 'suma' : 'suman'} {c.personasNuevas.length === 1 ? c.personasNuevas[0].nombre : `${c.personasNuevas.length} personas`}</span>}
        </div>
      )}
      {c.proyectos.length > 0 && (
        <details className="group/lista mt-4">
          <summary className="inline-flex cursor-pointer list-none items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-black text-[var(--tinta)] ring-1 ring-[rgb(236_210_130/0.6)] hover:bg-[rgb(252_228_56/0.15)] [&::-webkit-details-marker]:hidden">
            Ver {c.proyectos.length === 1 ? 'el proyecto' : `los ${c.proyectos.length} proyectos`} de {c.ano} <ChevronDown className="h-4 w-4 transition-transform group-open/lista:rotate-180" />
          </summary>
          <ul className="mt-3 grid list-none gap-1.5 p-0 sm:grid-cols-2">
            {c.proyectos.map(x => (
              <li key={x.pagina}>
                <Link to={enlace(x)} className="flex items-center gap-2 rounded-xl px-2 py-1.5 text-sm font-semibold text-[var(--tinta)] hover:bg-[rgb(252_228_56/0.15)]">
                  <span aria-hidden className="h-2 w-2 shrink-0 rounded-full" style={{ background: x.color || 'rgb(252 228 56)' }} />
                  <span className="truncate">{x.titulo}</span>
                </Link>
              </li>
            ))}
          </ul>
        </details>
      )}
    </article>
  );
}

/** The tree: computed whole once (every branch and leaf in its final place), and shown up to the active year. */
function Escena({ capitulos, activo, total, tronco, oscuro }: { capitulos: Capitulo[]; activo: number; total: number; tronco: string; oscuro: boolean }) {
  const forma = useMemo(() => {
    const areas = capitulos.flatMap(c => c.areasNuevas.map(a => ({ a, ano: c.ano })));
    const k = Math.max(areas.length, 1);
    const ramas = areas.map(({ a, ano }, i) => {
      const ang = -68 + (136 * (i + 0.5)) / k;
      const base = { x: 200, y: 226 - (i % 4) * 22 };
      const largo = 74 + (i % 3) * 14;
      const fin = { x: base.x + largo * Math.sin(rad(ang)), y: base.y - largo * Math.cos(rad(ang)) };
      const ctrl = { x: base.x + largo * 0.45 * Math.sin(rad(ang * 0.6)), y: base.y - largo * 0.75 };
      return { a, ano, base, fin, d: `M${r1(base.x)},${r1(base.y)} Q${r1(ctrl.x)},${r1(ctrl.y)} ${r1(fin.x)},${r1(fin.y)}` };
    });
    const indice = new Map(ramas.map((r, i) => [r.a, i]));
    const cuenta = new Map<number, number>();
    const rnd = azar(7 + total);
    const hojas = capitulos.flatMap(c => c.proyectos.map(p => {
      const ids = (p.areas || []).map(areaDe);
      const i = ids.map(id => indice.get(id)).find(x => x !== undefined) ?? Math.floor(rnd() * ramas.length);
      const r = ramas[i] || { fin: { x: 200, y: 110 } };
      const m = cuenta.get(i) || 0; cuenta.set(i, m + 1);
      const rho = 6 + 7 * Math.sqrt(m), th = rad(m * 137.5 + i * 40);
      return { ano: c.ano, i, x: r.fin.x + rho * Math.cos(th), y: r.fin.y + rho * Math.sin(th) * 0.85, r: 7 + rnd() * 3.5, tono: rnd() };
    }));
    return { ramas, hojas };
  }, [capitulos, total]);

  const ano = capitulos[Math.min(activo, capitulos.length - 1)].ano;
  const acum = capitulos[Math.min(activo, capitulos.length - 1)].acumProyectos;
  const crec = total ? acum / total : 1;
  const escala = 0.28 + 0.72 * crec;
  const verde = ['rgb(74 222 128)', 'rgb(34 197 94)', 'rgb(163 230 53)', 'rgb(252 228 56)'];
  const transicion = 'transform 900ms cubic-bezier(0.34,1.3,0.64,1), opacity 600ms ease-out';
  return (
    <svg viewBox="0 0 400 320" preserveAspectRatio="xMidYMax slice" className="block h-[25vh] max-h-[220px] w-full sm:h-auto sm:max-h-none" role="img"
      aria-label={`En ${ano}: ${acum} proyectos, ${forma.ramas.filter(r => r.ano <= ano).length} áreas`}>
      {/* A soft sun behind the tree: a glow that fades out, not a flat disc (a flat translucent yellow reads grey on
          the purple, seen in production) */}
      <defs>
        <radialGradient id="luz-arbol-sol">
          <stop offset="0" stopColor="rgb(252 228 56)" stopOpacity={oscuro ? 0.42 : 0.6} />
          <stop offset="0.55" stopColor="rgb(252 228 56)" stopOpacity={oscuro ? 0.12 : 0.22} />
          <stop offset="1" stopColor="rgb(252 228 56)" stopOpacity={0} />
        </radialGradient>
      </defs>
      <circle cx={200} cy={120} r={120} fill="url(#luz-arbol-sol)" style={{ transform: `scale(${0.6 + 0.4 * crec})`, transformOrigin: '200px 120px', transition: transicion }} />
      {/* The forest that rises round it */}
      {BOSQUE.map((b, i) => {
        const visible = crec >= (i + 1) / (BOSQUE.length + 1);
        return (
          <g key={i} style={{ transform: `translate(${b.x}px, ${SUELO}px) scale(${visible ? b.s : 0})`, transition: transicion, transitionDelay: `${i * 60}ms` }}>
            <path d="M0,0 L0,-70" stroke={tronco} strokeWidth={7} strokeLinecap="round" />
            <circle cx={0} cy={-92} r={34} fill={verde[i % 3]} opacity={oscuro ? 0.75 : 0.85} />
            <circle cx={-20} cy={-72} r={22} fill={verde[(i + 1) % 3]} opacity={0.8} />
            <circle cx={21} cy={-74} r={24} fill={verde[(i + 2) % 3]} opacity={0.8} />
          </g>
        );
      })}
      {/* The ground */}
      <path d={`M0,${SUELO} Q200,${SUELO - 10} 400,${SUELO} L400,320 L0,320 Z`} fill={oscuro ? 'rgb(20 14 42)' : 'rgb(214 200 150)'} />
      <path d={`M0,${SUELO} Q200,${SUELO - 10} 400,${SUELO}`} fill="none" stroke="rgb(236 210 130)" strokeOpacity={0.6} strokeWidth={1.5} />
      {/* The seed, always at the root */}
      <g style={{ opacity: activo === 0 ? 1 : 0.85, transition: transicion }}>
        <ellipse cx={200} cy={SUELO + 12} rx={9} ry={6} fill="rgb(180 120 60)" stroke="rgb(236 210 130)" strokeWidth={1.2} />
        <path d={`M200,${SUELO + 7} C196,${SUELO} 204,${SUELO - 4} 200,${SUELO - 10}`} fill="none" stroke="rgb(74 222 128)" strokeWidth={2} strokeLinecap="round" />
      </g>
      {/* The main tree, growing from its root */}
      <g style={{ transform: `scale(${escala})`, transformOrigin: `200px ${SUELO}px`, transition: transicion }}>
        <path d={`M193,${SUELO} C196,240 196,180 199,120 L201,120 C204,180 204,240 207,${SUELO} Z`} fill={tronco} />
        {forma.ramas.map(r => {
          const visible = r.ano <= ano;
          return <path key={r.a} d={r.d} pathLength={1} fill="none" stroke={tronco} strokeWidth={5} strokeLinecap="round"
            style={{ strokeDasharray: 1, strokeDashoffset: visible ? 0 : 1, transition: 'stroke-dashoffset 900ms ease-out' }} />;
        })}
        {/* The crown of each branch, a soft green that swells with its leaves */}
        {forma.ramas.map((r, i) => {
          const n = forma.hojas.filter(h => h.i === i && h.ano <= ano).length;
          return <circle key={`copa-${r.a}`} cx={r1(r.fin.x)} cy={r1(r.fin.y)} r={r1(10 + 8 * Math.sqrt(n))} fill="rgb(74 222 128)" opacity={n ? (oscuro ? 0.18 : 0.22) : 0}
            style={{ transition: 'r 900ms ease-out, opacity 600ms' }} />;
        })}
        {forma.hojas.map((h, i) => {
          const visible = h.ano <= ano;
          return <circle key={i} cx={r1(h.x)} cy={r1(h.y)} r={r1(h.r)} fill={verde[Math.floor(h.tono * verde.length)]} stroke={oscuro ? 'rgb(30 22 62 / 0.5)' : 'rgb(255 255 255 / 0.7)'} strokeWidth={1}
            style={{ transform: `scale(${visible ? 1 : 0})`, transformOrigin: `${r1(h.x)}px ${r1(h.y)}px`, transition: transicion, transitionDelay: visible ? `${(i % 9) * 45}ms` : '0ms' }} />;
        })}
      </g>
    </svg>
  );
}

/** The team, joining under the tree the year of their first project. */
function Gente({ capitulos, activo, oscuro }: { capitulos: Capitulo[]; activo: number; oscuro: boolean }) {
  const todas = capitulos.flatMap((c, i) => c.personasNuevas.map(p => ({ p, i })));
  const MAX = 28;
  const vistas = todas.slice(0, MAX);
  const dentro = todas.filter(x => x.i <= activo).length;
  return (
    <div className="flex flex-wrap items-center justify-center gap-1 px-3 pb-3 pt-1 sm:min-h-[3.25rem] sm:px-4 sm:pb-4">
      {vistas.map(({ p, i }, k) => {
        const esta = i <= activo;
        return (
          <span key={p.id} title={p.nombre}
            className="grid h-6 w-6 place-items-center overflow-hidden rounded-full bg-[rgb(252_228_56)] text-[10px] font-black text-[rgb(46_34_92)] ring-2 ring-[rgb(236_210_130)] sm:h-8 sm:w-8 sm:text-xs"
            style={{ transform: esta ? 'scale(1) translateY(0)' : 'scale(0) translateY(10px)', opacity: esta ? 1 : 0, transition: 'transform 600ms cubic-bezier(0.34,1.5,0.64,1), opacity 400ms', transitionDelay: esta ? `${(k % 8) * 70}ms` : '0ms' }}>
            {p.foto ? <img src={miniatura(p.foto, 96)} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" /> : p.nombre.charAt(0).toUpperCase()}
          </span>
        );
      })}
      {todas.length > MAX && dentro > MAX && <span className="text-xs font-bold text-[var(--suave)]">+{dentro - MAX}</span>}
    </div>
  );
}
