import { useMemo, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { cn } from '../../../utils/cn';
import { miniatura } from '../../../utils/miniatura';
import { MARCA } from './marca';

// ============================================================================
// DISEÑO 3 · THE PEOPLE, IN GROUPS THAT MOVE (2026-12-12, Eugenio)
// ============================================================================
// «Y luego la parte de personas, en vez de ser tan cuadriculado y matricial, que estén ahí un poco intermezclados…
// animados y se muevan… por clusters también según el proyecto en el que trabajan.»
// Earlier the same day: «que las personas solo pongan su nombre» — under each photo, still only the name.
//
// How it reads that:
//  · Each person goes to one group, by AREA. 2026-12-12 (later), Eugenio: «no los agrupes por proyectos, sino por
//    áreas… y en vivienda, en vez de vivienda, pon comunidad». A person's area is their own (the Áreas column of
//    Personas) or, failing that, the area of their project with the most people. «Vivienda» is written «Comunidad».
//    People with no area and no project form «En el laboratorio».
//  · The coordination goes first: whoever has «coordina…» in their «Rol» cell, plus anyone in nearly every project.
//    Its name is that Rol («Coordinación de proyectos», migrations 0265 and 0269). Since 2026-12-12 (20:59, Eugenio:
//    «ponlo a la misma altura de donde está energía, movilidad, etcétera, para que no esté encima. Y pon a María y
//    Eugenio al mismo plano, en horizontal») it sits in the same row as the areas, its people side by side. The Rol is
//    never written under the photo.
//  · Inside a group the photos are scattered like seeds in a sunflower, on a soft blob; the groups wrap with
//    uneven heights. Every photo floats a little, each at its own pace (still with reduced motion).
//  · Hovering a person rings the other groups they also work in (a group stands for its members' projects).
// Everything comes from the Personas table and its relations: a person given an area moves there with nothing to deploy.

export type PersonaD3 = { id: string; nombre: string; foto: string | null; proyectos: string[]; areas?: string[]; rol?: string };
export type ProyectoD3 = { titulo: string; area: string | null };
/** `proyectos`: the projects the group stands for (its members' main ones). */
type Grupo = { clave: string; nombre: string | null; miembros: PersonaD3[]; proyectos: Set<string>; centro?: boolean };

/** Someone in this many projects or more is in the coordination, whatever their Rol says. */
const EN_TODO = 6;
const COORDINA = /coordina/i;
const plano = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
/** How an area is written over its group. */
const nombreDeArea = (a: string) => (plano(a) === 'vivienda' ? 'Comunidad' : a);

function agrupar(personas: PersonaD3[], proyectoDe: (id: string) => ProyectoD3 | null): Grupo[] {
  const coordinan = personas.filter(p => COORDINA.test(p.rol || '') || p.proyectos.length >= EN_TODO);
  const resto = personas.filter(p => !coordinan.includes(p));
  const cuantos = new Map<string, number>();
  for (const p of resto) for (const x of p.proyectos) if (proyectoDe(x)) cuantos.set(x, (cuantos.get(x) || 0) + 1);
  const principal = (p: PersonaD3) => p.proyectos.filter(x => proyectoDe(x)).sort((a, b) => (cuantos.get(b) || 0) - (cuantos.get(a) || 0))[0] || null;
  const areaDe = (p: PersonaD3) => {
    const propia = (p.areas || []).find(a => a && a.trim());
    if (propia) return propia.trim();
    const x = principal(p);
    return (x && proyectoDe(x)?.area) || null;
  };

  const grupos = new Map<string, Grupo>();
  for (const p of resto) {
    const a = areaDe(p);
    const clave = a ? `a:${plano(nombreDeArea(a))}` : 'otros';
    const g = grupos.get(clave) || { clave, nombre: a ? nombreDeArea(a) : 'En el laboratorio', miembros: [], proyectos: new Set<string>() };
    g.miembros.push(p);
    for (const x of p.proyectos) if (proyectoDe(x)) g.proyectos.add(x);
    grupos.set(clave, g);
  }
  // The coordination first, then the biggest groups (same size: by name), the ones without an area last.
  const lista = [...grupos.values()].filter(g => g.clave !== 'otros')
    .sort((a, b) => b.miembros.length - a.miembros.length || String(a.nombre).localeCompare(String(b.nombre), 'es'));
  if (coordinan.length) {
    const nombre = coordinan.map(p => (p.rol || '').trim()).find(r => COORDINA.test(r)) || 'Coordinación de proyectos';
    lista.unshift({ clave: 'centro', nombre, miembros: coordinan, proyectos: new Set(coordinan.flatMap(p => p.proyectos)), centro: true });
  }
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

export default function PersonasDisenoTres({ titulo, personas, proyectoDe, enlace, oscuro = false }: {
  titulo: string; personas: PersonaD3[]; proyectoDe: (id: string) => ProyectoD3 | null; enlace: (id: string) => string;
  /** On Diseño 4's purple page (2026-12-12): light text and translucent blobs. */
  oscuro?: boolean;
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
    <section data-ancla="personas" style={{ ...MARCA, '--tinta': oscuro ? 'rgb(255 251 234)' : 'rgb(46 34 92)' } as CSSProperties} className="mt-20 scroll-mt-36 [--foto:4.25rem] [--nh:7.75rem] [--nw:5.75rem] sm:scroll-mt-24 sm:[--foto:5.75rem] sm:[--nh:8.6rem] sm:[--nw:7.5rem]">
      <style>{'@keyframes luz-flota{0%,100%{transform:translate(0,0)}25%{transform:translate(3px,-4px)}50%{transform:translate(-1px,-7px)}75%{transform:translate(-4px,-2px)}}.luz-flota{animation:luz-flota var(--dur,7s) ease-in-out var(--ret,0s) infinite}@media (prefers-reduced-motion:reduce){.luz-flota{animation:none}}'}</style>
      <h2 className="mx-auto max-w-3xl text-center text-3xl font-black tracking-tight text-[var(--tinta)] sm:text-4xl">{titulo}</h2>
      <ul role="list" className="mx-auto mt-10 flex max-w-6xl list-none flex-wrap items-center justify-center gap-x-4 gap-y-6 p-0 sm:gap-x-8 sm:gap-y-10" onMouseLeave={() => setEncima(null)}>
        {grupos.map((g, gi) => {
          // The coordination in one row, side by side; the areas, scattered like seeds.
          const pos = g.centro ? g.miembros.map((_, k) => ({ x: (k - (g.miembros.length - 1) / 2) * 1.08, y: 0 })) : semillas(g.miembros.length);
          // Node box in px: a photo and up to two lines of name. Phones get smaller ones (the CSS variable swaps).
          const xs = pos.map(p => p.x), ys = pos.map(p => p.y);
          const ancho = Math.max(...xs) - Math.min(...xs), alto = Math.max(...ys) - Math.min(...ys);
          const desfase = [0, 22, -10, 30, 6, -18, 14][gi % 7];
          const resaltado = tambien.has(g.clave);
          return (
            <li key={g.clave} data-grupo={g.clave} className="relative flex flex-col items-center" style={{ marginTop: desfase, '--gx': ancho, '--gy': alto } as CSSProperties}>
              {g.nombre && (
                <p className={cn('mb-1.5 max-w-[min(17rem,calc(100vw-2rem))] text-balance text-center text-[11px] font-black uppercase leading-snug tracking-[0.14em] text-[var(--tinta)]/70 transition-colors', resaltado && 'text-[var(--tinta)]')}>{g.nombre}</p>
              )}
              <div className={cn('relative rounded-[46%] transition-[box-shadow,background-color] duration-300',
                g.centro ? (oscuro ? 'bg-white/[0.1] shadow-[inset_0_0_0_1.5px_rgb(252_228_56/0.6)]' : 'bg-[var(--amarillo-claro)]')
                  : (oscuro ? 'bg-white/[0.07] shadow-[inset_0_0_0_1px_rgb(255_255_255/0.1)]' : 'bg-[var(--lavanda)]'),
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
                        <span className="mt-1.5 line-clamp-3 text-[13px] font-bold leading-tight text-[var(--tinta)] group-hover:underline sm:line-clamp-2 sm:text-sm">{p.nombre}</span>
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
