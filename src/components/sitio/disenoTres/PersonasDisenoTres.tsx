import { useMemo, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { cn } from '../../../utils/cn';
import { miniatura } from '../../../utils/miniatura';
import { AREAS, areaDeIcono } from '../disenoUno/herramientas';
import { MARCA } from './marca';

// ============================================================================
// DISEÑO 3 · THE PEOPLE, IN GROUPS THAT MOVE (2026-12-12, Eugenio)
// ============================================================================
// «Y luego la parte de personas, en vez de ser tan cuadriculado y matricial, que estén ahí un poco intermezclados…
// animados y se muevan… por clusters también según el proyecto en el que trabajan.»
// Earlier the same day: «que las personas solo pongan su nombre» — under each photo, still only the name.
//
// How it reads that:
//  · Each person goes to one group: the project of theirs that has the most people. A project that ends up with one
//    person only does not make a group: that person joins the group of the project's area («Vivienda», «Energía»).
//    People with no project in the table form one more group. The group's name is the project's or the area's.
//  · Someone who is in nearly every project (today, Eugenio) does not belong to one group: they sit on their own,
//    first and centred, with the groups around and below.
//  · Inside a group the photos are scattered like seeds in a sunflower, on a soft blob; the groups wrap with
//    uneven heights. Every photo floats a little, each at its own pace (still with reduced motion).
//  · Hovering a person rings the other groups they also work in (a group stands for its project, or for its
//    members' projects when it is an area's).
// Everything comes from the Personas table and its Proyectos relation: a person added to a project moves there with
// nothing to deploy.

export type PersonaD3 = { id: string; nombre: string; foto: string | null; proyectos: string[] };
export type ProyectoD3 = { titulo: string; area: string | null };
/** `proyectos`: the projects the group stands for (its own, or its members' main ones when it is an area's). */
type Grupo = { clave: string; nombre: string | null; miembros: PersonaD3[]; proyectos: Set<string>; centro?: boolean };

/** Someone in this many projects or more is in the middle, not in a group. */
const EN_TODO = 6;

function agrupar(personas: PersonaD3[], proyectoDe: (id: string) => ProyectoD3 | null): Grupo[] {
  const centro = personas.filter(p => p.proyectos.length >= EN_TODO);
  const resto = personas.filter(p => p.proyectos.length < EN_TODO);
  const cuantos = new Map<string, number>();
  for (const p of resto) for (const x of p.proyectos) if (proyectoDe(x)) cuantos.set(x, (cuantos.get(x) || 0) + 1);
  const principal = (p: PersonaD3) => p.proyectos.filter(x => proyectoDe(x)).sort((a, b) => (cuantos.get(b) || 0) - (cuantos.get(a) || 0))[0] || null;
  const areaClave = (x: string) => { const a = proyectoDe(x)?.area; return a ? areaDeIcono(a, a) : null; };

  // First by project; a project left with a single person gives way to its area.
  const porProyecto = new Map<string, PersonaD3[]>();
  for (const p of resto) { const x = principal(p); const k = x ? `p:${x}` : 'otros'; porProyecto.set(k, [...(porProyecto.get(k) || []), p]); }
  const grupos = new Map<string, Grupo>();
  const meter = (clave: string, nombre: string | null, p: PersonaD3) => {
    const g = grupos.get(clave) || { clave, nombre, miembros: [], proyectos: new Set<string>() };
    g.miembros.push(p); grupos.set(clave, g);
    const x = principal(p); if (x) g.proyectos.add(x);
  };
  for (const [k, ps] of porProyecto) {
    if (k === 'otros') { ps.forEach(p => meter('otros', 'En el laboratorio', p)); continue; }
    const x = k.slice(2);
    if (ps.length >= 2) { ps.forEach(p => meter(k, proyectoDe(x)?.titulo || null, p)); continue; }
    const a = areaClave(x);
    ps.forEach(p => (a ? meter(`a:${a}`, AREAS[a]?.corto || AREAS[a]?.nombre || null, p) : meter(k, proyectoDe(x)?.titulo || null, p)));
  }
  // The people in every project first, then the biggest groups, the ones without a project last.
  const lista = [...grupos.values()].filter(g => g.clave !== 'otros').sort((a, b) => b.miembros.length - a.miembros.length);
  if (centro.length) lista.unshift({ clave: 'centro', nombre: null, miembros: centro, proyectos: new Set(), centro: true });
  const otros = grupos.get('otros');
  if (otros) lista.push(otros);
  return lista;
}

/** Where each member sits in its group, in node boxes (1 = a node's width across, a node's height down): two boxes
 *  never overlap. Up to four, hand-placed and a little uneven; more, the seeds of a sunflower pushed apart. */
const PEQUENOS: Array<Array<{ x: number; y: number }>> = [
  [],
  [{ x: 0, y: 0 }],
  [{ x: -0.52, y: -0.22 }, { x: 0.52, y: 0.22 }],
  [{ x: 0.08, y: -0.52 }, { x: -0.5, y: 0.5 }, { x: 0.55, y: 0.56 }],
  [{ x: -0.5, y: -0.5 }, { x: 0.5, y: -0.34 }, { x: -0.46, y: 0.52 }, { x: 0.56, y: 0.68 }],
];
function semillas(n: number): Array<{ x: number; y: number }> {
  if (n < PEQUENOS.length) return PEQUENOS[n].map(p => ({ ...p }));
  const ps = Array.from({ length: n }, (_, k) => { const r = 0.6 * Math.sqrt(k + 0.5), t = k * 2.39996; return { x: r * Math.cos(t), y: r * Math.sin(t) }; });
  for (let it = 0; it < 120; it++) for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    const dx = ps[j].x - ps[i].x, dy = ps[j].y - ps[i].y;
    const px = 1 - Math.abs(dx), py = 1 - Math.abs(dy);
    if (px > 0 && py > 0) {
      // Out along the axis that needs the shorter push.
      if (px < py) { const e = (px / 2) * Math.sign(dx || 1); ps[i].x -= e; ps[j].x += e; }
      else { const e = (py / 2) * Math.sign(dy || 1); ps[i].y -= e; ps[j].y += e; }
    }
  }
  return ps;
}

export default function PersonasDisenoTres({ titulo, personas, proyectoDe, enlace }: {
  titulo: string; personas: PersonaD3[]; proyectoDe: (id: string) => ProyectoD3 | null; enlace: (id: string) => string;
}) {
  const grupos = useMemo(() => agrupar(personas, proyectoDe), [personas, proyectoDe]);
  const [encima, setEncima] = useState<PersonaD3 | null>(null);
  // The groups of the other projects of whoever is under the pointer.
  const tambien = useMemo(() => {
    if (!encima || encima.proyectos.length >= EN_TODO) return new Set<string>();
    return new Set(grupos.filter(g => !g.miembros.includes(encima) && encima.proyectos.some(x => g.proyectos.has(x))).map(g => g.clave));
  }, [encima, grupos]);
  let indice = 0;

  return (
    <section data-ancla="personas" style={MARCA} className="mt-20 scroll-mt-36 [--foto:4.25rem] [--nh:7.75rem] [--nw:5.75rem] sm:scroll-mt-24 sm:[--foto:5.75rem] sm:[--nh:8.6rem] sm:[--nw:7.5rem]">
      <style>{'@keyframes luz-flota{0%,100%{transform:translate(0,0)}25%{transform:translate(3px,-4px)}50%{transform:translate(-1px,-7px)}75%{transform:translate(-4px,-2px)}}.luz-flota{animation:luz-flota var(--dur,7s) ease-in-out var(--ret,0s) infinite}@media (prefers-reduced-motion:reduce){.luz-flota{animation:none}}'}</style>
      <h2 className="mx-auto max-w-3xl text-center text-3xl font-black tracking-tight text-[var(--morado)] sm:text-4xl">{titulo}</h2>
      <ul role="list" className="mx-auto mt-10 flex max-w-6xl list-none flex-wrap items-center justify-center gap-x-4 gap-y-6 p-0 sm:gap-x-8 sm:gap-y-10" onMouseLeave={() => setEncima(null)}>
        {grupos.map((g, gi) => {
          const pos = semillas(g.miembros.length);
          // Node box in px: a photo and up to two lines of name. Phones get smaller ones (the CSS variable swaps).
          const xs = pos.map(p => p.x), ys = pos.map(p => p.y);
          const ancho = Math.max(...xs) - Math.min(...xs), alto = Math.max(...ys) - Math.min(...ys);
          const desfase = [0, 22, -10, 30, 6, -18, 14][gi % 7];
          const resaltado = tambien.has(g.clave);
          return (
            <li key={g.clave} data-grupo={g.clave} className={cn('relative flex flex-col items-center', g.centro && 'basis-full')} style={{ marginTop: g.centro ? 0 : desfase, '--gx': ancho, '--gy': alto } as CSSProperties}>
              {g.nombre && (
                <p className={cn('mb-1.5 max-w-[min(17rem,calc(100vw-2rem))] text-balance text-center text-[11px] font-black uppercase leading-snug tracking-[0.14em] text-[var(--morado)]/65 transition-colors', resaltado && 'text-[var(--morado)]')}>{g.nombre}</p>
              )}
              <div className={cn('relative rounded-[46%] transition-[box-shadow,background-color] duration-300',
                g.centro ? 'bg-[var(--amarillo-claro)]' : 'bg-[var(--lavanda)]',
                resaltado && 'shadow-[0_0_0_3px_var(--amarillo)]')}
                style={{ width: 'calc(var(--gx) * var(--nw) + var(--nw) + 1.75rem)', height: 'calc(var(--gy) * var(--nh) + var(--nh) + 1.5rem)' } as CSSProperties}>
                {g.miembros.map((p, k) => {
                  const n = indice++;
                  const estilo = {
                    left: `calc(0.875rem + (${r2(pos[k].x - Math.min(...xs))}) * var(--nw))`,
                    top: `calc(0.875rem + (${r2(pos[k].y - Math.min(...ys))}) * var(--nh))`,
                    '--dur': `${6 + ((n * 1.7) % 4)}s`, '--ret': `-${(n * 0.9) % 6}s`,
                  } as CSSProperties;
                  return (
                    <div key={p.id} className="luz-flota absolute w-[var(--nw)]" style={estilo} data-persona={p.id}>
                      <Link to={enlace(p.id)} onMouseEnter={() => setEncima(p)} onFocus={() => setEncima(p)} onBlur={() => setEncima(null)}
                        className="group flex flex-col items-center text-center outline-none">
                        {p.foto
                          ? <img src={miniatura(p.foto, 200)} alt="" loading="lazy" decoding="async"
                              className="aspect-square w-[var(--foto)] rounded-full object-cover shadow-[0_6px_16px_-8px_rgb(46_34_92/0.5)] ring-[3px] ring-white transition-transform duration-300 group-hover:scale-110 group-focus-visible:ring-[var(--morado)]" />
                          : <span className="grid aspect-square w-[var(--foto)] place-items-center rounded-full bg-white text-2xl font-black text-[var(--morado)]/50 ring-[3px] ring-white">{p.nombre.slice(0, 1)}</span>}
                        <span className="mt-1.5 line-clamp-3 text-[13px] font-bold leading-tight text-[var(--morado)] group-hover:underline sm:line-clamp-2 sm:text-sm">{p.nombre}</span>
                      </Link>
                    </div>
                  );
                })}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

const r2 = (n: number) => Math.round(n * 100) / 100;
