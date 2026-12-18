import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  Atom, Contrast, Earth, Footprints, Map as MapaIcono, Network, Pause, Play, SkipBack, SkipForward, Sparkles, Sun,
  VenetianMask, Waves, Moon, Compass,
} from 'lucide-react';
import '@fontsource/cinzel/400.css';
import '@fontsource/cinzel/700.css';
import '@fontsource/josefin-sans/400.css';
import '@fontsource/josefin-sans/600.css';
import '@fontsource/josefin-sans/700.css';
import '@fontsource/josefin-sans/400-italic.css';
import { cn } from '../../utils/cn';
import { BotonOscuro, BotonLibre } from '../conciencia/botones';
import {
  ANILLOS, CONEXIONES, NIVEL, NIVELES, NODOS, PADRE, POS_JERARQUIA, POS_MAPA, RECORRIDOS, TIPOS,
  type IdAnillo, type IdNodo, type Nodo,
} from './contenido';

// ============================================================================
// EL MAPA DE LA PSIQUE DE JUNG (2026-12-18, Eugenio)
// ============================================================================
// «Crea una nueva página dentro del área de innovación de consciencia que sea el mapa mental de Jung… un esquema
// animado donde al hacer hover se explica la conexión entre uno y otro… qué está dentro, qué está supervisando, cómo
// se conectan en diferentes órdenes de jerarquía y cómo nos sirve para navegar el mundo exterior y el mundo interior…
// de forma espectacularmente atractiva y bonita. Inspírate en el otro diseño que tenemos de conciencia… y en el
// diseño original de Jung.»
//
// One drawing, four ways to read it (the tabs):
//  · «El mapa»: a human head in profile, looking left at the outer world (12:38, Eugenio: «una esfera con una nariz
//    y un ojo de perfil… la persona como lo que el mundo exterior ve… el resto de mecanismos ordenados de izquierda a
//    derecha… hasta el mundo interior, que está a la derecha del todo»). Inside, nested spheres — the shape of Jung's
//    mandalas and of Jacobi's diagram — each shifted right of the one that holds it, so depth reads left to right;
//    behind the head, the starry inner world. Hover or tap a figure, a sphere or a line: the panel explains it and
//    its lines light up and flow.
//  · «Quién supervisa»: the same figures glide into a tree — who orders whom (`PADRE`), in four levels.
//  · «Hacia fuera» / «Hacia dentro»: two animated walks, how the psyche goes out to the world and the way of
//    individuation inwards.
// Content in components/jung/contenido.ts. The page of the project (`config.aplicacion` = 'mapa-jung', migration
// 0282, `conciencia/mapa-de-jung`), under the site bar like the other consciousness pages.

type Modo = 'mapa' | 'jerarquia' | 'fuera' | 'dentro';
type Foco = { tipo: 'nodo'; id: IdNodo } | { tipo: 'arista'; i: number } | { tipo: 'anillo'; id: IdAnillo } | null;

const SERIF = { fontFamily: '"Cinzel", Georgia, serif' };
const PASO_MS = 6000;
const R_NODO = 30;

const COLOR: Record<IdNodo, string> = {
  exterior: '#fbbf24', persona: '#e2e8f0', ego: '#fcd34d', sombra: '#a78bfa', complejos: '#f0abfc',
  anima: '#f9a8d4', arquetipos: '#818cf8', self: '#fde68a', interior: '#67e8f9',
};
const ICONO: Record<IdNodo, typeof Sun> = {
  exterior: Earth, persona: VenetianMask, ego: Sun, sombra: Moon, complejos: Atom, anima: Contrast,
  arquetipos: Sparkles, self: Sun, interior: Waves,
};
const COLOR_ANILLO: Record<IdAnillo, { c: string; o: number }> = {
  persona: { c: '#e2e8f0', o: 0.13 },
  consciencia: { c: '#fbbf24', o: 0.1 },
  personal: { c: '#8b5cf6', o: 0.16 },
  umbral: { c: '#f472b6', o: 0.13 },
  colectivo: { c: '#1e1b4b', o: 0.75 },
};
const ARQUETIPOS = [
  { n: 'Gran Madre', a: 150 }, { n: 'Héroe', a: -160 }, { n: 'Viejo Sabio', a: -70 },
  { n: 'Embaucador', a: -25 }, { n: 'Niño', a: 40 }, { n: 'Padre', a: 95 },
];

const nodoPorId = Object.fromEntries(NODOS.map(n => [n.id, n])) as Record<IdNodo, Nodo>;
const anilloPorId = Object.fromEntries(ANILLOS.map(a => [a.id, a]));
const HIJOS: Partial<Record<IdNodo, IdNodo[]>> = {};
for (const [h, p] of Object.entries(PADRE) as [IdNodo, IdNodo][]) (HIJOS[p] ||= []).push(h);
const esJerarquia = (i: number) => PADRE[CONEXIONES[i].a] === CONEXIONES[i].de || PADRE[CONEXIONES[i].de] === CONEXIONES[i].a;

/** The head in profile: the persona's sphere with a nose, looking left. */
const CABEZA = 'M86,430 A420,420 0 1 1 87,575 C52,568 22,558 20,546 C20,532 46,482 86,430 Z';
const SELF_X = 748;
/** A fixed starfield (the same on every visit): the inner world behind the head, and the deep of the collective. */
const ESTRELLAS = (() => {
  let s = 7;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const out: { x: number; y: number; r: number; d: number }[] = [];
  while (out.length < 170) {
    const x = 560 + r() * 640, y = -30 + r() * 1050;
    const fuera = Math.hypot(x - 500, y - 500) > 445;
    const hondo = Math.hypot(x - 690, y - 500) < 172 && Math.hypot(x - SELF_X, y - 500) > 70;
    if (!fuera && !hondo) continue;
    out.push({ x, y, r: 0.6 + r() * 1.6, d: r() * 6 });
  }
  return out;
})();

const f = (n: number) => Math.round(n * 10) / 10;
/** An arc to write on: clockwise above (reads left to right on top), counter-clockwise below (upright on the bottom). */
const arco = (cx: number, r: number, a0: number, a1: number) => {
  const p = (a: number) => [cx + r * Math.cos((a * Math.PI) / 180), 500 + r * Math.sin((a * Math.PI) / 180)];
  const [x0, y0] = p(a0), [x1, y1] = p(a1);
  return `M${f(x0)},${f(y0)} A${r},${r} 0 ${Math.abs(a1 - a0) > 180 ? 1 : 0} ${a1 > a0 ? 1 : 0} ${f(x1)},${f(y1)}`;
};
/** Where each sphere writes its name: along its top, stacked one under the other. */
const ARCO_NOMBRE: Record<IdAnillo, [number, number]> = {
  persona: [-118, -62], consciencia: [-118, -62], personal: [-118, -62], umbral: [-116, -64], colectivo: [-108, -16],
};
const circulo = (cx: number, r: number) => `M${cx - r},500 a${r},${r} 0 1 0 ${2 * r},0 a${r},${r} 0 1 0 ${-2 * r},0 Z`;

export default function MapaJung({ inicio = 'https://luzhumanidad.com' }: { inicio?: string; pagina?: { id: string; config?: any } | null }) {
  const [modo, setModo] = useState<Modo>('mapa');
  const [hover, setHover] = useState<Foco>(null);
  const [fijado, setFijado] = useState<Foco>(null);
  const [paso, setPaso] = useState(0);
  const [reproduciendo, setReproduciendo] = useState(false);
  const [t, setT] = useState(0); // 0 = map, 1 = hierarchy
  const tRef = useRef(0);
  // On a phone the drawing is a third of its size: bigger names, and no small writing.
  const [compacta, setCompacta] = useState(() => typeof window !== 'undefined' && !!window.matchMedia?.('(max-width: 640px)').matches);
  useEffect(() => {
    const mq = window.matchMedia?.('(max-width: 640px)');
    if (!mq) return;
    const cambio = () => setCompacta(mq.matches);
    mq.addEventListener?.('change', cambio);
    return () => mq.removeEventListener?.('change', cambio);
  }, []);

  // The figures glide between the map and the tree.
  useEffect(() => {
    const destino = modo === 'jerarquia' ? 1 : 0;
    const desde = tRef.current;
    if (desde === destino) return;
    const reducido = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reducido) { tRef.current = destino; setT(destino); return; }
    let raf = 0; const t0 = performance.now(), dur = 1100;
    const tick = (ahora: number) => {
      const u = Math.min(1, (ahora - t0) / dur);
      const e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
      tRef.current = desde + (destino - desde) * e;
      setT(tRef.current);
      if (u < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [modo]);

  const recorrido = modo === 'fuera' || modo === 'dentro' ? RECORRIDOS.find(r => r.id === modo)! : null;
  useEffect(() => {
    if (!recorrido || !reproduciendo) return;
    const id = window.setTimeout(() => {
      if (paso + 1 < recorrido.pasos.length) setPaso(paso + 1); else setReproduciendo(false);
    }, PASO_MS);
    return () => window.clearTimeout(id);
  }, [recorrido, reproduciendo, paso]);

  const elegirModo = (m: Modo) => {
    setModo(m); setFijado(null); setHover(null); setPaso(0);
    setReproduciendo(m === 'fuera' || m === 'dentro');
  };

  const pos = (id: IdNodo) => {
    const a = POS_MAPA[id], b = POS_JERARQUIA[id];
    return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
  };

  // What is lit: the walk's step, else what the pointer is on, else what was tapped.
  const foco: Foco = hover ?? fijado;
  const { nodosVivos, aristasVivas } = useMemo(() => {
    const n = new Set<IdNodo>(), a = new Set<number>();
    if (recorrido) {
      const p = recorrido.pasos[paso];
      p.nodos.forEach(x => n.add(x)); p.conexiones.forEach(x => a.add(x));
      if (foco?.tipo === 'arista') { a.add(foco.i); n.add(CONEXIONES[foco.i].de); n.add(CONEXIONES[foco.i].a); }
      if (foco?.tipo === 'nodo') n.add(foco.id);
    } else if (foco?.tipo === 'nodo') {
      n.add(foco.id);
      CONEXIONES.forEach((c, i) => { if (c.de === foco.id || c.a === foco.id) { a.add(i); n.add(c.de); n.add(c.a); } });
    } else if (foco?.tipo === 'arista') {
      a.add(foco.i); n.add(CONEXIONES[foco.i].de); n.add(CONEXIONES[foco.i].a);
    } else if (foco?.tipo === 'anillo') {
      NODOS.forEach(x => { if (x.dentroDe === foco.id) n.add(x.id); });
    }
    return { nodosVivos: n, aristasVivas: a };
  }, [foco, recorrido, paso]);
  const hayFoco = nodosVivos.size > 0 || aristasVivas.size > 0 || foco?.tipo === 'anillo';

  const entrar = (x: Foco) => setHover(x);
  const salir = () => setHover(null);
  const tocar = (x: Foco) => setFijado(prev => (JSON.stringify(prev) === JSON.stringify(x) ? null : x));

  // An edge: a curve between two figures, trimmed to their circles, bent less as the tree forms.
  const geometria = (i: number) => {
    const c = CONEXIONES[i];
    const p0 = pos(c.de), p1 = pos(c.a);
    const dx = p1.x - p0.x, dy = p1.y - p0.y, L = Math.hypot(dx, dy) || 1;
    const nx = -dy / L, ny = dx / L, k = (c.curva || 0) * (1 - t) + (esJerarquia(i) ? 0 : 40 * t);
    const cx = (p0.x + p1.x) / 2 + nx * k, cy = (p0.y + p1.y) / 2 + ny * k;
    const recorta = (p: { x: number; y: number }, hacia: { x: number; y: number }, r: number) => {
      const d = Math.hypot(hacia.x - p.x, hacia.y - p.y) || 1;
      return { x: p.x + ((hacia.x - p.x) / d) * r, y: p.y + ((hacia.y - p.y) / d) * r };
    };
    const rDe = c.de === 'self' ? 50 : R_NODO + 8, rA = c.a === 'self' ? 50 : R_NODO + 10;
    const a = recorta(p0, { x: cx, y: cy }, rDe), b = recorta(p1, { x: cx, y: cy }, rA);
    return {
      d: `M${f(a.x)},${f(a.y)} Q${f(cx)},${f(cy)} ${f(b.x)},${f(b.y)}`,
      mx: 0.25 * a.x + 0.5 * cx + 0.25 * b.x, my: 0.25 * a.y + 0.5 * cy + 0.25 * b.y,
    };
  };

  const enlace = (ruta: string) => `${inicio === '/' ? '' : inicio}${ruta}`;
  const pasoActual = recorrido?.pasos[paso];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100" style={{ fontFamily: '"Josefin Sans", ui-sans-serif, system-ui, sans-serif' }}>
      <style>{CSS}</style>
      <header className="border-b border-white/10 bg-slate-950/90">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center gap-x-8 gap-y-3 px-4 py-3">
          <div className="shrink-0">
            <h1 className="text-xl font-semibold leading-tight text-white sm:text-2xl" style={SERIF}>El mapa de la psique de Jung</h1>
            <p className="text-xs text-slate-400">Innovación en conciencia · Creado por Luz &amp; Humanidad</p>
          </div>
          <span className="hidden flex-1 lg:block" />
          <div role="tablist" aria-label="Cómo leer el mapa" className="flex max-w-full gap-0.5 overflow-x-auto rounded-xl border border-white/15 bg-white/5 p-0.5 [scrollbar-width:none]">
            {([
              ['mapa', 'El mapa', MapaIcono], ['jerarquia', 'Quién supervisa', Network],
              ['fuera', 'Hacia fuera', Compass], ['dentro', 'Hacia dentro', Footprints],
            ] as const).map(([m, nombre, Icono]) => (
              <BotonOscuro key={m} role="tab" aria-selected={modo === m} activo={modo === m} onClick={() => elegirModo(m)}
                className="h-9 shrink-0 rounded-[10px] px-3 text-[13px]">
                <Icono className="h-4 w-4" /> {nombre}
              </BotonOscuro>
            ))}
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-[1600px] gap-4 px-2 py-3 sm:px-4 lg:grid-cols-[minmax(0,1fr)_380px]">
        <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-[radial-gradient(ellipse_at_top,rgba(251,191,36,0.10),transparent_55%),radial-gradient(ellipse_at_bottom,rgba(49,46,129,0.55),transparent_65%)]">
          <svg viewBox={compacta && modo !== 'jerarquia' ? '-290 40 1540 900' : '-245 -30 1450 1050'} className="mx-auto block h-auto w-full lg:max-h-[calc(100vh-120px)]"
            role="img" aria-label="Mapa de la psique según Jung: persona, ego, sombra, complejos, ánima y ánimus, arquetipos y Self"
            onClick={() => setFijado(null)}>
            <defs>
              <radialGradient id="jg-dia" cx="0%" cy="50%" r="70%">
                <stop offset="0" stopColor="#fde68a" stopOpacity="0.35" /><stop offset="1" stopColor="#fde68a" stopOpacity="0" />
              </radialGradient>
              <linearGradient id="jg-luz" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor="#ffffff" stopOpacity="0.10" />
                <stop offset="0.45" stopColor="#ffffff" stopOpacity="0" />
                <stop offset="0.55" stopColor="#020617" stopOpacity="0" />
                <stop offset="1" stopColor="#020617" stopOpacity="0.55" />
              </linearGradient>
              <radialGradient id="jg-nucleo">
                <stop offset="0" stopColor="#fef3c7" stopOpacity="0.95" /><stop offset="0.35" stopColor="#fbbf24" stopOpacity="0.45" />
                <stop offset="1" stopColor="#fbbf24" stopOpacity="0" />
              </radialGradient>
              {NODOS.map(n => (
                <radialGradient key={n.id} id={`jg-h-${n.id}`}>
                  <stop offset="0" stopColor={COLOR[n.id]} stopOpacity="0.55" /><stop offset="1" stopColor={COLOR[n.id]} stopOpacity="0" />
                </radialGradient>
              ))}
              {Object.entries(TIPOS).map(([k, v]) => (
                <marker key={k} id={`jg-p-${k}`} viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
                  <path d="M0,0 L10,5 L0,10 Z" fill={v.color} />
                </marker>
              ))}
              {ANILLOS.map(a => (
                <path key={a.id} id={`jg-arco-${a.id}`} d={arco(a.cx, a.r - 20, ...ARCO_NOMBRE[a.id])} />
              ))}
              <path id="jg-arco-self" d={arco(500, 500, 78, 18)} />
            </defs>

            {/* The two worlds: daylight on the left, the starry inner world behind the head */}
            <g style={{ opacity: 1 - t * 0.7 }}>
              <ellipse cx="-245" cy="500" rx="330" ry="620" fill="url(#jg-dia)" />
              {Array.from({ length: 9 }, (_, k) => 120 + 15 * k).filter(g => Math.abs(g - 180) > 22).map(g => {
                const a = (g * Math.PI) / 180;
                return <path key={g} d={`M${f(500 + 478 * Math.cos(a))},${f(500 + 478 * Math.sin(a))} L${f(500 + 555 * Math.cos(a))},${f(500 + 555 * Math.sin(a))}`}
                  stroke="#fde68a" strokeOpacity="0.2" strokeWidth="2.5" strokeLinecap="round" />;
              })}
              {ESTRELLAS.map((s, k) => (
                <circle key={k} cx={f(s.x)} cy={f(s.y)} r={f(s.r)} fill="#e0e7ff" className="jg-titila" style={{ animationDelay: `${f(s.d)}s` }} />
              ))}
            </g>

            {/* The spheres */}
            <g style={{ opacity: 1 - t * 0.92, pointerEvents: t > 0.5 ? 'none' : undefined }}>
              {ANILLOS.map(a => {
                const vivo = foco?.tipo === 'anillo' && foco.id === a.id;
                return (
                  <path key={a.id} d={a.id === 'persona' ? CABEZA : circulo(a.cx, a.r)}
                    fill={COLOR_ANILLO[a.id].c} fillOpacity={vivo ? COLOR_ANILLO[a.id].o + 0.18 : COLOR_ANILLO[a.id].o}
                    stroke={COLOR_ANILLO[a.id].c} strokeOpacity={vivo ? 0.7 : 0.18} strokeWidth={vivo ? 2 : 1}
                    className="cursor-pointer transition-[fill-opacity,stroke-opacity] duration-300"
                    onMouseEnter={() => entrar({ tipo: 'anillo', id: a.id })} onMouseLeave={salir}
                    onClick={e => { e.stopPropagation(); tocar({ tipo: 'anillo', id: a.id }); }} />
                );
              })}
              <path d={CABEZA} fill="url(#jg-luz)" pointerEvents="none" />
              <path d={CABEZA} fill="none" stroke="#e2e8f0" strokeOpacity="0.5" strokeWidth="2.5" pointerEvents="none" />
              {/* the face: what the outer world sees */}
              <g pointerEvents="none" fill="none" strokeLinecap="round">
                <path d="M118,384 Q150,368 188,380" stroke="#e2e8f0" strokeOpacity="0.55" strokeWidth="4" />
                <path d="M120,416 Q150,396 182,414 Q150,432 120,416 Z" fill="#f8fafc" fillOpacity="0.9" stroke="#e2e8f0" strokeWidth="2" />
                <circle cx="137" cy="415" r="8" fill="#1e293b" />
                <circle cx="134" cy="412" r="2.4" fill="#ffffff" />
                <path d="M100,640 Q118,648 138,642" stroke="#e2e8f0" strokeOpacity="0.5" strokeWidth="3.5" />
              </g>
              {/* the threshold of consciousness */}
              <circle cx="590" cy="500" r="300" fill="none" stroke="#fde68a" strokeOpacity="0.35" strokeWidth="1.5" strokeDasharray="2 6" pointerEvents="none" />
              {/* the Self is also the whole circle */}
              <circle cx="500" cy="500" r="490" fill="none" stroke="#fde68a" strokeOpacity="0.4" strokeWidth="1.2" strokeDasharray="1 10" strokeLinecap="round"
                className="jg-gira-lento" pointerEvents="none" />
              <circle cx={SELF_X} cy="500" r="62" fill="url(#jg-nucleo)" className="jg-latido" pointerEvents="none" />
              {!compacta && ANILLOS.map(a => (
                <text key={a.id} fontSize={a.id === 'colectivo' ? 11 : 13.5} letterSpacing={a.id === 'colectivo' ? 2 : 3.5} fill={COLOR_ANILLO[a.id].c === '#1e1b4b' ? '#a5b4fc' : COLOR_ANILLO[a.id].c}
                  fillOpacity="0.75" style={SERIF} pointerEvents="none">
                  <textPath href={`#jg-arco-${a.id}`} startOffset="50%" textAnchor="middle">{a.nombre.toUpperCase()}</textPath>
                </text>
              ))}
              {!compacta && <text fontSize="13" letterSpacing="3" fill="#fde68a" fillOpacity="0.6" style={SERIF} pointerEvents="none">
                <textPath href="#jg-arco-self" startOffset="50%" textAnchor="middle">EL SELF: LO MÁS HONDO Y TAMBIÉN EL CÍRCULO ENTERO</textPath>
              </text>}
              {/* the archetypes, a constellation in the deep */}
              {ARQUETIPOS.map(({ n, a }) => {
                const x = 690 + 125 * Math.cos((a * Math.PI) / 180), y = 500 + 125 * Math.sin((a * Math.PI) / 180);
                const vivo = nodosVivos.has('arquetipos');
                return (
                  <g key={n} pointerEvents="none" style={{ opacity: hayFoco && !vivo ? 0.25 : 1 }} className="transition-opacity duration-300">
                    <path d={`M${f(x)},${f(y - 6)} L${f(x + 1.6)},${f(y - 1.6)} L${f(x + 6)},${f(y)} L${f(x + 1.6)},${f(y + 1.6)} L${f(x)},${f(y + 6)} L${f(x - 1.6)},${f(y + 1.6)} L${f(x - 6)},${f(y)} L${f(x - 1.6)},${f(y - 1.6)} Z`}
                      fill="#c7d2fe" className="jg-titila" style={{ animationDelay: `${a / 90}s` }} />
                    {!compacta && <text x={f(x)} y={f(y + 18)} textAnchor="middle" fontSize="11" fill="#c7d2fe" fillOpacity={vivo ? 0.95 : 0.5}>{n}</text>}
                  </g>
                );
              })}
            </g>

            {/* Levels of the tree */}
            {t > 0.02 && !compacta && [1, 2, 3, 4].map(nv => (
              <text key={nv} x="-230" y={[0, 40, 300, 590, 880][nv] + 5} textAnchor="start" fontSize="13" letterSpacing="3" fill="#94a3b8" fillOpacity={t * 0.9} style={SERIF}>
                {nv}. {NIVELES[nv].toUpperCase()}
              </text>
            ))}

            {/* The connections */}
            <g>
              {CONEXIONES.map((c, i) => {
                const g = geometria(i), tipo = TIPOS[c.tipo];
                const viva = aristasVivas.has(i);
                const base = modo === 'jerarquia' ? (esJerarquia(i) ? 0.75 : 0.08) : recorrido ? 0.12 : 0.26;
                const op = viva ? 1 : hayFoco ? Math.min(base, 0.1) : base;
                return (
                  <g key={i}>
                    <path d={g.d} fill="none" stroke={tipo.color} strokeOpacity={op} strokeWidth={viva ? 3 : 1.6}
                      strokeDasharray={viva ? '10 12' : tipo.guion} className={cn('transition-[stroke-opacity] duration-300', viva && 'jg-flujo')}
                      markerEnd={`url(#jg-p-${c.tipo})`} pointerEvents="none" />
                    <path d={g.d} fill="none" stroke="transparent" strokeWidth="18" className="cursor-pointer"
                      onMouseEnter={() => entrar({ tipo: 'arista', i })} onMouseLeave={salir}
                      onClick={e => { e.stopPropagation(); tocar({ tipo: 'arista', i }); }} />
                  </g>
                );
              })}
            </g>

            {/* The figures */}
            {NODOS.map(n => {
              const p = pos(n.id), Icono = ICONO[n.id];
              const vivo = nodosVivos.has(n.id);
              const apagado = hayFoco && !vivo;
              const principal = (foco?.tipo === 'nodo' && foco.id === n.id) || (recorrido && pasoActual?.nodos[0] === n.id);
              return (
                <g key={n.id} transform={`translate(${f(p.x)},${f(p.y)})`} role="button" tabIndex={0} aria-label={n.nombre}
                  className="cursor-pointer outline-none transition-opacity duration-300" style={{ opacity: apagado ? 0.28 : 1 }}
                  onMouseEnter={() => entrar({ tipo: 'nodo', id: n.id })} onMouseLeave={salir}
                  onFocus={() => entrar({ tipo: 'nodo', id: n.id })} onBlur={salir}
                  onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tocar({ tipo: 'nodo', id: n.id }); } }}
                  onClick={e => { e.stopPropagation(); tocar({ tipo: 'nodo', id: n.id }); }}>
                  <circle r={principal ? 70 : 52} fill={`url(#jg-h-${n.id})`} className={cn('transition-all duration-500', vivo && 'jg-latido')} />
                  {n.id === 'self' ? <Mandala /> : (
                    <>
                      <circle r={R_NODO} fill="#020617" fillOpacity="0.85" stroke={COLOR[n.id]} strokeWidth={vivo ? 2.5 : 1.5} />
                      <Icono x={-15} y={-15} width={30} height={30} color={COLOR[n.id]} strokeWidth={1.6} />
                    </>
                  )}
                  <text y={(n.id === 'self' ? 74 : 52) + (compacta ? 12 : 0)} textAnchor="middle" fontSize={compacta ? 31 : 19} fontWeight="700" fill="#f8fafc" style={SERIF}
                    paintOrder="stroke" stroke="#020617" strokeWidth="5" strokeOpacity="0.85">{n.nombre}</text>
                  {n.alias && !compacta && (
                    <text y={n.id === 'self' ? 93 : 70} textAnchor="middle" fontSize="13" fontStyle="italic" fill={COLOR[n.id]}
                      paintOrder="stroke" stroke="#020617" strokeWidth="4" strokeOpacity="0.85">{n.alias}</text>
                  )}
                </g>
              );
            })}

            {/* The names of the lit connections */}
            {[...aristasVivas].map(i => {
              const g = geometria(i), c = CONEXIONES[i], color = TIPOS[c.tipo].color;
              const k = compacta ? 1.9 : 1, ancho = (c.titulo.length * 7.6 + 24) * k;
              return (
                <g key={`e${i}`} transform={`translate(${f(g.mx)},${f(g.my)})`} pointerEvents="none" className="jg-aparece">
                  <rect x={-ancho / 2} y={-15 * k} width={ancho} height={28 * k} rx={14 * k} fill="#0f172a" fillOpacity="0.92" stroke={color} strokeOpacity="0.7" />
                  <text y={4 * k} textAnchor="middle" fontSize={13.5 * k} fontWeight="600" fill={color}>{c.titulo}</text>
                </g>
              );
            })}
          </svg>
          <p className="pb-3 text-center text-[11px] text-slate-400">
            {modo === 'jerarquia' ? 'De arriba abajo: quién ordena a quién. Pasa el ratón o toca una figura.' : 'De izquierda a derecha: del mundo exterior al mundo interior. Pasa el ratón o toca una figura, una esfera o una línea.'}
          </p>
        </section>

        <aside className="lg:sticky lg:top-3 lg:max-h-[calc(100vh-24px)] lg:self-start lg:overflow-y-auto">
          {recorrido ? (
            <PanelRecorrido nombre={recorrido.nombre} lema={recorrido.lema} pasos={recorrido.pasos} paso={paso}
              reproduciendo={reproduciendo} setPaso={p => { setPaso(p); setReproduciendo(false); }} alternar={() => {
                if (!reproduciendo && paso === recorrido.pasos.length - 1) setPaso(0);
                setReproduciendo(!reproduciendo);
              }} detalle={foco} />
          ) : foco?.tipo === 'nodo' ? <PanelNodo id={foco.id} entrar={entrar} salir={salir} tocar={tocar} />
            : foco?.tipo === 'arista' ? <PanelArista i={foco.i} tocar={tocar} />
            : foco?.tipo === 'anillo' ? <PanelAnillo id={foco.id} tocar={tocar} />
            : <PanelInicio modo={modo} />}
        </aside>
      </main>

      <footer className="border-t border-white/10 px-4 py-8 text-center text-xs leading-relaxed text-slate-400">
        <p className="mx-auto max-w-3xl">
          Basado en la psicología analítica de Carl Gustav Jung (1875–1961) y dibujado como sus mandalas y como el esquema de esferas que
          popularizó Jolande Jacobi. Los textos son nuestros, escritos a partir de sus ideas.
        </p>
        <p className="mt-2">
          Otros proyectos de conciencia de Luz &amp; Humanidad:{' '}
          <a href={enlace('/conciencia-del-ser-humano/teoria-sintergica')} className="text-amber-200 hover:underline">la teoría sintérgica de Jacobo Grinberg</a>,{' '}
          <a href={enlace('/conciencia/escalera-de-la-consciencia')} className="text-amber-200 hover:underline">la escalera de la consciencia</a> y{' '}
          <a href={enlace('/conciencia/piramide-del-amor')} className="text-amber-200 hover:underline">la pirámide del amor</a>.
        </p>
      </footer>
    </div>
  );
}

/** The Self: a turning mandala of gold. */
function Mandala() {
  return (
    <g>
      <g className="jg-gira">
        <circle r="46" fill="#020617" fillOpacity="0.8" stroke="#fde68a" strokeWidth="1.6" />
        <rect x="-30" y="-30" width="60" height="60" fill="none" stroke="#fcd34d" strokeWidth="1.4" />
        <rect x="-30" y="-30" width="60" height="60" fill="none" stroke="#fcd34d" strokeWidth="1.4" transform="rotate(45)" />
        {Array.from({ length: 8 }, (_, k) => (
          <circle key={k} cx={f(38 * Math.cos((k * Math.PI) / 4))} cy={f(38 * Math.sin((k * Math.PI) / 4))} r="2.6" fill="#fde68a" />
        ))}
      </g>
      <circle r="17" fill="none" stroke="#fef3c7" strokeWidth="1.2" />
      <circle r="9" fill="#fef3c7" className="jg-latido" />
    </g>
  );
}

function Tarjeta({ color, encima, titulo, sub, children }: { color: string; encima: string; titulo: string; sub?: string; children: ReactNode }) {
  return (
    <div className="jg-aparece overflow-hidden rounded-3xl border border-white/10 bg-slate-900/70">
      <div className="px-5 pb-4 pt-5" style={{ background: `linear-gradient(135deg, ${color}33, transparent 70%)` }}>
        <p className="text-[11px] uppercase tracking-[0.2em] text-slate-300">{encima}</p>
        <h2 className="mt-1 text-2xl font-semibold leading-tight text-white" style={SERIF}>{titulo}</h2>
        {sub && <p className="mt-1 text-sm italic" style={{ color }}>{sub}</p>}
      </div>
      <div className="space-y-4 px-5 pb-5 pt-1 text-[15px] leading-relaxed text-slate-200">{children}</div>
    </div>
  );
}

function Chip({ id, tocar, entrar, salir }: { id: IdNodo; tocar(x: Foco): void; entrar?(x: Foco): void; salir?(): void }) {
  return (
    <BotonLibre onClick={() => tocar({ tipo: 'nodo', id })} onMouseEnter={() => entrar?.({ tipo: 'nodo', id })} onMouseLeave={() => salir?.()}
      className="inline-flex items-center gap-1.5 rounded-full bg-white/5 px-3 py-1 text-[13px] text-slate-100 ring-1 ring-white/15 hover:bg-white/10">
      <span className="h-2 w-2 rounded-full" style={{ background: COLOR[id] }} /> {nodoPorId[id].nombre}
    </BotonLibre>
  );
}

function Dato({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <div>
      <p className="mb-1.5 text-[11px] uppercase tracking-[0.18em] text-slate-400">{titulo}</p>
      <div className="flex flex-wrap gap-1.5">{children}</div>
    </div>
  );
}

function PanelNodo({ id, entrar, salir, tocar }: { id: IdNodo; entrar(x: Foco): void; salir(): void; tocar(x: Foco): void }) {
  const n = nodoPorId[id];
  const padre = PADRE[id], hijos = HIJOS[id] || [];
  const conexiones = CONEXIONES.map((c, i) => ({ c, i })).filter(({ c }) => c.de === id || c.a === id);
  return (
    <Tarjeta color={COLOR[id]} encima={id === 'self' ? 'En el centro y en todo' : n.dentroDe ? `Dentro de: ${anilloPorId[n.dentroDe].nombre}` : 'Fuera de la psique'}
      titulo={n.nombre} sub={n.lema}>
      <p>{n.texto}</p>
      <p className="rounded-2xl bg-white/5 px-4 py-3 text-sm text-slate-300"><b className="text-slate-100">Por ejemplo: </b>{n.ejemplo}</p>
      {(padre || hijos.length > 0) && (
        <div className="grid gap-3">
          {padre && <Dato titulo="Lo ordena"><Chip id={padre} tocar={tocar} /></Dato>}
          {hijos.length > 0 && <Dato titulo="Ordena a">{hijos.map(h => <Chip key={h} id={h} tocar={tocar} />)}</Dato>}
        </div>
      )}
      <div>
        <p className="mb-1.5 text-[11px] uppercase tracking-[0.18em] text-slate-400">Sus conexiones</p>
        <ul className="space-y-1">
          {conexiones.map(({ c, i }) => {
            const otro = c.de === id ? c.a : c.de;
            return (
              <li key={i}>
                <BotonLibre onClick={() => tocar({ tipo: 'arista', i })} onMouseEnter={() => entrar({ tipo: 'arista', i })} onMouseLeave={salir}
                  className="flex w-full items-center justify-start gap-3 rounded-xl px-2 py-1.5 text-left hover:bg-white/5">
                  <span className="h-0.5 w-6 shrink-0 rounded" style={{ background: TIPOS[c.tipo].color }} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-slate-100">{c.titulo}</span>
                    <span className="block text-xs text-slate-400">{c.de === id ? '→' : '←'} {nodoPorId[otro].nombre} · {TIPOS[c.tipo].nombre.toLowerCase()}</span>
                  </span>
                </BotonLibre>
              </li>
            );
          })}
        </ul>
      </div>
    </Tarjeta>
  );
}

function PanelArista({ i, tocar }: { i: number; tocar(x: Foco): void }) {
  const c = CONEXIONES[i], tipo = TIPOS[c.tipo];
  return (
    <Tarjeta color={tipo.color} encima={tipo.nombre} titulo={c.titulo} sub={`${nodoPorId[c.de].nombre} → ${nodoPorId[c.a].nombre}`}>
      <p>{c.texto}</p>
      <Dato titulo="Une"><Chip id={c.de} tocar={tocar} /><Chip id={c.a} tocar={tocar} /></Dato>
    </Tarjeta>
  );
}

function PanelAnillo({ id, tocar }: { id: IdAnillo; tocar(x: Foco): void }) {
  const a = anilloPorId[id];
  const dentro = NODOS.filter(n => n.dentroDe === id);
  const orden = ANILLOS.findIndex(x => x.id === id);
  return (
    <Tarjeta color={COLOR_ANILLO[id].c === '#1e1b4b' ? '#a5b4fc' : COLOR_ANILLO[id].c} encima={`Esfera ${orden + 1} de ${ANILLOS.length}, de fuera a dentro`} titulo={a.nombre}>
      <p>{a.texto}</p>
      {dentro.length > 0 && <Dato titulo="Aquí viven">{dentro.map(n => <Chip key={n.id} id={n.id} tocar={tocar} />)}</Dato>}
      {orden > 0 && <p className="text-sm text-slate-400">La contiene: {ANILLOS[orden - 1].nombre}.</p>}
    </Tarjeta>
  );
}

function PanelInicio({ modo }: { modo: Modo }) {
  return (
    <Tarjeta color="#fde68a" encima="Cómo leerlo" titulo={modo === 'jerarquia' ? 'Quién supervisa a quién' : 'Una psique, muchas capas'}
      sub={modo === 'jerarquia' ? 'El Self lo ordena todo; el ego, solo la consciencia' : 'De la máscara al centro'}>
      {modo === 'jerarquia' ? (
        <p>Las mismas figuras, ordenadas por autoridad. Arriba, el Self. Debajo, sus dos centros: el ego, que dirige la consciencia, y los
          arquetipos, que dan forma a lo inconsciente. Abajo del todo, los dos mundos que hay que navegar.</p>
      ) : (
        <>
          <p>La cabeza de perfil es un ser humano mirando al <b>mundo exterior</b>, a la izquierda. Lo que el mundo ve de él es su cara: la
            <b> persona</b>.</p>
          <p>Hacia dentro, de izquierda a derecha, cada esfera está dentro de la anterior: la <b>consciencia</b> con el ego, el
            <b> inconsciente personal</b> con la sombra y los complejos, el umbral del <b>ánima y el ánimus</b>, el <b>inconsciente
            colectivo</b> con los arquetipos y, en lo más hondo, el <b>Self</b>. Detrás, a la derecha del todo, el cielo del
            <b> mundo interior</b>.</p>
        </>
      )}
      <div>
        <p className="mb-2 text-[11px] uppercase tracking-[0.18em] text-slate-400">Las líneas</p>
        <ul className="grid gap-1.5 text-sm">
          {Object.entries(TIPOS).map(([k, v]) => (
            <li key={k} className="flex items-center gap-3">
              <svg width="34" height="8" aria-hidden className="shrink-0">
                <line x1="1" y1="4" x2="33" y2="4" stroke={v.color} strokeWidth="2.4" strokeDasharray={v.guion} strokeLinecap="round" />
              </svg>
              <span className="text-slate-300">{v.nombre}</span>
            </li>
          ))}
        </ul>
      </div>
    </Tarjeta>
  );
}

function PanelRecorrido({ nombre, lema, pasos, paso, reproduciendo, setPaso, alternar, detalle }: {
  nombre: string; lema: string; pasos: { titulo: string; texto: string }[]; paso: number; reproduciendo: boolean;
  setPaso(p: number): void; alternar(): void; detalle: Foco;
}) {
  const p = pasos[paso];
  return (
    <div className="space-y-3">
      <Tarjeta color="#5eead4" encima={`${nombre} · paso ${paso + 1} de ${pasos.length}`} titulo={p.titulo} sub={lema}>
        <p key={paso} className="jg-aparece">{p.texto}</p>
        <div className="flex items-center gap-2">
          <BotonOscuro onClick={() => setPaso(Math.max(0, paso - 1))} disabled={paso === 0} aria-label="Paso anterior" className="h-9 w-9 justify-center ring-1 ring-white/15">
            <SkipBack className="h-4 w-4" />
          </BotonOscuro>
          <BotonOscuro onClick={alternar} className="h-9 flex-1 justify-center bg-teal-300/15 text-sm text-teal-50 ring-1 ring-teal-300/40">
            {reproduciendo ? <><Pause className="h-4 w-4" /> Pausa</> : <><Play className="h-4 w-4" /> {paso === pasos.length - 1 ? 'Otra vez' : 'Seguir'}</>}
          </BotonOscuro>
          <BotonOscuro onClick={() => setPaso(Math.min(pasos.length - 1, paso + 1))} disabled={paso === pasos.length - 1} aria-label="Paso siguiente" className="h-9 w-9 justify-center ring-1 ring-white/15">
            <SkipForward className="h-4 w-4" />
          </BotonOscuro>
        </div>
        <div className="flex gap-1" aria-hidden>
          {pasos.map((_, k) => (
            <span key={k} className={cn('h-1 flex-1 rounded-full', k < paso ? 'bg-teal-300/70' : k === paso ? 'bg-teal-200' : 'bg-white/10')}>
              {k === paso && reproduciendo && <span className="jg-barra block h-full rounded-full bg-teal-50" style={{ animationDuration: `${PASO_MS}ms` }} />}
            </span>
          ))}
        </div>
      </Tarjeta>
      {detalle?.tipo === 'nodo' && <PanelBreve titulo={nodoPorId[detalle.id].nombre} texto={nodoPorId[detalle.id].texto} color={COLOR[detalle.id]} />}
      {detalle?.tipo === 'arista' && <PanelBreve titulo={CONEXIONES[detalle.i].titulo} texto={CONEXIONES[detalle.i].texto} color={TIPOS[CONEXIONES[detalle.i].tipo].color} />}
      <ol className="space-y-1 rounded-3xl border border-white/10 bg-slate-900/50 p-3">
        {pasos.map((x, k) => (
          <li key={k}>
            <BotonLibre onClick={() => setPaso(k)}
              className={cn('flex w-full items-center justify-start gap-3 rounded-xl px-2 py-1.5 text-left text-sm', k === paso ? 'bg-white/10 text-white' : 'text-slate-400 hover:bg-white/5 hover:text-slate-200')}>
              <span className={cn('grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs', k === paso ? 'bg-teal-200 text-slate-900' : 'bg-white/10')}>{k + 1}</span>
              {x.titulo}
            </BotonLibre>
          </li>
        ))}
      </ol>
    </div>
  );
}

function PanelBreve({ titulo, texto, color }: { titulo: string; texto: string; color: string }) {
  return (
    <div className="jg-aparece rounded-2xl border border-white/10 bg-slate-900/70 px-4 py-3 text-sm leading-relaxed text-slate-300">
      <p className="mb-1 font-semibold" style={{ color }}>{titulo}</p>{texto}
    </div>
  );
}

const CSS = `
.jg-flujo { animation: jg-flujo 1.1s linear infinite; }
@keyframes jg-flujo { to { stroke-dashoffset: -22; } }
.jg-latido { animation: jg-latido 3.2s ease-in-out infinite; transform-box: fill-box; transform-origin: center; }
@keyframes jg-latido { 0%, 100% { transform: scale(1); opacity: .9; } 50% { transform: scale(1.12); opacity: 1; } }
.jg-gira { animation: jg-gira 48s linear infinite; transform-box: fill-box; transform-origin: center; }
.jg-gira-lento { animation: jg-gira 240s linear infinite; transform-box: fill-box; transform-origin: center; }
@keyframes jg-gira { to { transform: rotate(360deg); } }
.jg-titila { animation: jg-titila 4.5s ease-in-out infinite; }
@keyframes jg-titila { 0%, 100% { opacity: .25; } 50% { opacity: .95; } }
.jg-aparece { animation: jg-aparece .35s ease-out; }
@keyframes jg-aparece { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: none; } }
.jg-barra { animation-name: jg-barra; animation-timing-function: linear; animation-fill-mode: both; }
@keyframes jg-barra { from { width: 0; } to { width: 100%; } }
@media (prefers-reduced-motion: reduce) {
  .jg-flujo, .jg-latido, .jg-gira, .jg-gira-lento, .jg-titila, .jg-aparece, .jg-barra { animation: none !important; }
}
`;
