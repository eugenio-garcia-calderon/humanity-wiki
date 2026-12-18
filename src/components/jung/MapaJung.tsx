import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  Atom, Earth, Footprints, Map as MapaIcono, Network, Pause, Play, SkipBack, SkipForward, Sparkles, Sun,
  VenetianMask, Moon, Compass, Venus, Mars,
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
  ANCLA_MAPA, ANILLOS, ARQUETIPOS, CONEXIONES, NIVELES, NODOS, PADRE, PAREJA, POS_JERARQUIA, POS_MAPA, RECORRIDOS, TIPOS,
  type IdNodo, type Nodo,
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
//  · «El mapa»: a human head in profile looking left at the outer world, which is a big circle of its own. Inside the
//    head, nested spheres, each shifted right of the one that holds it, so depth reads left to right. Each figure IS
//    its sphere — the face is the persona, consciousness is the ego, the two halves of the personal unconscious are
//    the shadow and the complexes, the threshold is anima and animus, the collective unconscious holds the
//    archetypes, and the golden core is the Ser (Jung's Self). The threshold is cut in two: ánima above, ánimus
//    below, each with what it stands for (13:55). All the other names sit on one horizontal line. The inner
//    world is no figure: it is everything inside the head. (12:38 and 13:29, Eugenio; see contenido.ts.)
//    Hover or tap a sphere, a name, an archetype's star or a line: the panel explains it and its lines light up and
//    flow. A tap pins it, and while something is pinned hovering lights nothing else (14:05).
//  · «Quién supervisa»: the names glide into a tree — who orders whom (`PADRE`), in four levels.
//  · «Hacia fuera» / «Hacia dentro»: two animated walks, how the psyche goes out to the world and the way of
//    individuation inwards.
// Content in contenido.ts. The page of the project (`config.aplicacion` = 'mapa-jung', migration 0282,
// `conciencia/mapa-de-jung`), under the site bar like the other consciousness pages.

type Modo = 'mapa' | 'jerarquia' | 'fuera' | 'dentro';
type Foco = { tipo: 'nodo'; id: IdNodo } | { tipo: 'arista'; i: number } | { tipo: 'arquetipo'; k: number } | null;

const SERIF = { fontFamily: '"Cinzel", Georgia, serif' };
const PASO_MS = 6000;

/** Each figure's colour: its sphere, its name and its lines. */
const COLOR: Record<IdNodo, string> = {
  exterior: '#fbbf24', persona: '#2dd4bf', ego: '#fcd34d', sombra: '#a78bfa', complejos: '#f0abfc',
  anima: '#f9a8d4', animus: '#67e8f9', arquetipos: '#818cf8', self: '#fde68a',
};
/** How strongly each sphere is filled (the deep ones darker, as night). */
const RELLENO: Record<IdNodo, { c: string; o: number }> = {
  exterior: { c: '#fbbf24', o: 0.16 },
  persona: { c: '#14b8a6', o: 0.2 },
  ego: { c: '#fbbf24', o: 0.14 },
  sombra: { c: '#6d28d9', o: 0.3 },
  complejos: { c: '#a21caf', o: 0.24 },
  anima: { c: '#db2777', o: 0.22 },
  animus: { c: '#0891b2', o: 0.24 },
  arquetipos: { c: '#1e1b4b', o: 0.85 },
  self: { c: '#fbbf24', o: 0.2 },
};
const ICONO: Record<IdNodo, typeof Sun> = {
  exterior: Earth, persona: VenetianMask, ego: Sun, sombra: Moon, complejos: Atom, anima: Venus, animus: Mars,
  arquetipos: Sparkles, self: Sun,
};
/** Names too wide for their band, on two lines. */
const LINEAS: Partial<Record<IdNodo, string[]>> = { exterior: ['Mundo', 'exterior'] };
/** The line under each name: the sphere it is. */
const SUB: Record<IdNodo, string> = {
  exterior: '', persona: 'la cara', ego: 'la consciencia', sombra: 'inconsciente personal', complejos: 'inconsciente personal',
  anima: 'lo femenino interior', animus: 'lo masculino interior', arquetipos: 'inconsciente colectivo', self: 'el Self de Jung',
};
/** A second line, for the two halves of the threshold: what each stands for (13:55, Eugenio). */
const SUB2: Partial<Record<IdNodo, string>> = { anima: 'sentir · intuir · imaginar', animus: 'pensar · decidir · actuar' };
/** The figure whose connections a figure uses (the ánimus shares the ánima's), and the name a connection gives it. */
const grupo = (id: IdNodo): IdNodo => PAREJA[id] ?? id;
const nombreDe = (id: IdNodo) => (id === 'anima' ? 'Ánima y ánimus' : nodoPorId[id].nombre);

const nodoPorId = Object.fromEntries(NODOS.map(n => [n.id, n])) as Record<IdNodo, Nodo>;
const anilloPorId = Object.fromEntries(ANILLOS.map(a => [a.id, a]));
const HIJOS: Partial<Record<IdNodo, IdNodo[]>> = {};
for (const [h, p] of Object.entries(PADRE) as [IdNodo, IdNodo][]) (HIJOS[p] ||= []).push(h);
const esJerarquia = (i: number) => PADRE[CONEXIONES[i].a] === CONEXIONES[i].de || PADRE[CONEXIONES[i].de] === CONEXIONES[i].a;

// The geometry of the head and its spheres (contenido.ts ANILLOS holds the circles).
const A = (id: string) => anilloPorId[id];
const CAB = A('persona'), CON = A('consciencia'), PER = A('personal'), UMB = A('umbral'), COL = A('colectivo');
/** The head in profile: the persona's sphere with a nose, looking left. */
const CABEZA = (() => {
  const x = (y: number) => CAB.cx - Math.sqrt(CAB.r * CAB.r - (y - 500) ** 2);
  const a = x(430), b = x(575), punta = x(500) - 66;
  return `M${f(a)},430 A${CAB.r},${CAB.r} 0 1 1 ${f(b)},575 C${f(b - 36)},568 ${f(punta + 4)},558 ${f(punta)},546 C${f(punta)},532 ${f(a - 40)},482 ${f(a)},430 Z`;
})();
const SER = { cx: 862, r: 86 };
const EXT = { cx: -110, r: 122 };
/** A fixed starfield (the same on every visit), in the deep of the collective unconscious. */
const ESTRELLAS = (() => {
  let s = 7;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const out: { x: number; y: number; r: number; d: number }[] = [];
  while (out.length < 70) {
    const x = COL.cx - COL.r + r() * 2 * COL.r, y = 500 - COL.r + r() * 2 * COL.r;
    if (Math.hypot(x - COL.cx, y - 500) > COL.r - 8 || Math.hypot(x - SER.cx, y - 500) < SER.r + 10) continue;
    if (Math.abs(y - 500) < 46 && x < SER.cx) continue; // keep the line of names clear
    out.push({ x, y, r: 0.6 + r() * 1.5, d: r() * 6 });
  }
  return out;
})();

function f(n: number) { return Math.round(n * 10) / 10; }
/** An arc to write on, counter-clockwise when it runs backwards (upright along a bottom). */
const arco = (cx: number, r: number, a0: number, a1: number) => {
  const p = (a: number) => [cx + r * Math.cos((a * Math.PI) / 180), 500 + r * Math.sin((a * Math.PI) / 180)];
  const [x0, y0] = p(a0), [x1, y1] = p(a1);
  return `M${f(x0)},${f(y0)} A${r},${r} 0 ${Math.abs(a1 - a0) > 180 ? 1 : 0} ${a1 > a0 ? 1 : 0} ${f(x1)},${f(y1)}`;
};
const circulo = (cx: number, r: number) => `M${cx - r},500 a${r},${r} 0 1 0 ${2 * r},0 a${r},${r} 0 1 0 ${-2 * r},0 Z`;
/** The path of each figure's sphere (the shadow and the complexes share one, cut in two by the line of names). */
const ESFERA: Record<IdNodo, { d: string; clip?: string }> = {
  exterior: { d: circulo(EXT.cx, EXT.r) },
  persona: { d: CABEZA },
  ego: { d: circulo(CON.cx, CON.r) },
  sombra: { d: circulo(PER.cx, PER.r), clip: 'url(#jg-arriba)' },
  complejos: { d: circulo(PER.cx, PER.r), clip: 'url(#jg-abajo)' },
  anima: { d: circulo(UMB.cx, UMB.r), clip: 'url(#jg-arriba)' },
  animus: { d: circulo(UMB.cx, UMB.r), clip: 'url(#jg-abajo)' },
  arquetipos: { d: circulo(COL.cx, COL.r) },
  self: { d: circulo(SER.cx, SER.r) },
};
const ORDEN_ESFERAS: IdNodo[] = ['exterior', 'persona', 'ego', 'sombra', 'complejos', 'anima', 'animus', 'arquetipos', 'self'];

export default function MapaJung({ inicio = 'https://luzhumanidad.com' }: { inicio?: string; pagina?: { id: string; config?: any } | null }) {
  const [modo, setModo] = useState<Modo>('mapa');
  const [hover, setHover] = useState<Foco>(null);
  const [fijado, setFijado] = useState<Foco>(null);
  const [paso, setPaso] = useState(0);
  const [reproduciendo, setReproduciendo] = useState(false);
  const [t, setT] = useState(0); // 0 = map, 1 = hierarchy
  const tRef = useRef(0);
  // On a phone the drawing is a quarter of its size: bigger names, and no small writing.
  const [compacta, setCompacta] = useState(() => typeof window !== 'undefined' && !!window.matchMedia?.('(max-width: 640px)').matches);
  useEffect(() => {
    const mq = window.matchMedia?.('(max-width: 640px)');
    if (!mq) return;
    const cambio = () => setCompacta(mq.matches);
    mq.addEventListener?.('change', cambio);
    return () => mq.removeEventListener?.('change', cambio);
  }, []);

  // The names glide between the map and the tree.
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
  /** Where a connection starts or ends: the figure's name, or, for a pair, the point between its two halves. */
  const ancla = (id: IdNodo) => {
    const m = ANCLA_MAPA[id];
    if (!m) return pos(id);
    const otra = (Object.keys(PAREJA) as IdNodo[]).find(k => PAREJA[k] === id)!;
    const b = { x: (POS_JERARQUIA[id].x + POS_JERARQUIA[otra].x) / 2, y: POS_JERARQUIA[id].y - 46 };
    return { x: m.x + (b.x - m.x) * t, y: m.y + (b.y - m.y) * t };
  };

  // What is lit: the walk's step, else what was tapped, else what the pointer is on. Once something is tapped the
  // pointer lights nothing until it is let go (14:05, Eugenio: «cuando se pinche en un elemento, que luego el efecto
  // hover desaparezca. El hover es cuando no se ha pinchado en nada todavía»).
  const foco: Foco = fijado ?? hover;
  const { nodosVivos, aristasVivas } = useMemo(() => {
    const n = new Set<IdNodo>(), a = new Set<number>();
    // A connection of the pair lights both its halves.
    const extremo = (id: IdNodo) => { n.add(id); if (id === 'anima') n.add('animus'); };
    if (recorrido) {
      const p = recorrido.pasos[paso];
      p.nodos.forEach(x => n.add(x)); p.conexiones.forEach(x => a.add(x));
      if (foco?.tipo === 'arista') { a.add(foco.i); extremo(CONEXIONES[foco.i].de); extremo(CONEXIONES[foco.i].a); }
      if (foco?.tipo === 'nodo') n.add(foco.id);
    } else if (foco?.tipo === 'nodo') {
      n.add(foco.id);
      const g = grupo(foco.id);
      CONEXIONES.forEach((c, i) => {
        if (c.de === g || c.a === g) { a.add(i); [c.de, c.a].forEach(x => (x === g ? n.add(x) : extremo(x))); }
      });
    } else if (foco?.tipo === 'arista') {
      a.add(foco.i); extremo(CONEXIONES[foco.i].de); extremo(CONEXIONES[foco.i].a);
    } else if (foco?.tipo === 'arquetipo') {
      n.add('arquetipos');
    }
    return { nodosVivos: n, aristasVivas: a };
  }, [foco, recorrido, paso]);
  const hayFoco = nodosVivos.size > 0 || aristasVivas.size > 0;
  const principal = foco?.tipo === 'nodo' ? foco.id : foco?.tipo === 'arquetipo' ? 'arquetipos' : recorrido ? recorrido.pasos[paso].nodos[0] : null;

  const entrar = (x: Foco) => setHover(x);
  const salir = () => setHover(null);
  const tocar = (x: Foco) => setFijado(prev => (JSON.stringify(prev) === JSON.stringify(x) ? null : x));
  const eventos = (id: IdNodo) => ({
    onMouseEnter: () => entrar({ tipo: 'nodo', id }), onMouseLeave: salir,
    onClick: (e: React.MouseEvent) => { e.stopPropagation(); tocar({ tipo: 'nodo', id }); },
  });

  // An edge: a curve between two names, trimmed so it does not cross them, bent less as the tree forms.
  const geometria = (i: number) => {
    const c = CONEXIONES[i];
    const p0 = ancla(c.de), p1 = ancla(c.a);
    const dx = p1.x - p0.x, dy = p1.y - p0.y, L = Math.hypot(dx, dy) || 1;
    const nx = -dy / L, ny = dx / L, k = (c.curva || 0) * (1 - t) + (esJerarquia(i) ? 0 : 40 * t);
    const cx = (p0.x + p1.x) / 2 + nx * k, cy = (p0.y + p1.y) / 2 + ny * k;
    const recorta = (p: { x: number; y: number }, hacia: { x: number; y: number }, r: number) => {
      const d = Math.hypot(hacia.x - p.x, hacia.y - p.y) || 1;
      return { x: p.x + ((hacia.x - p.x) / d) * r, y: p.y + ((hacia.y - p.y) / d) * r };
    };
    const r = (id: IdNodo) => (ANCLA_MAPA[id] ? 10 : t > 0.5 ? 52 : id === 'self' ? 60 : id === 'exterior' ? 70 : 40);
    const a = recorta(p0, { x: cx, y: cy }, r(c.de)), b = recorta(p1, { x: cx, y: cy }, r(c.a) + 4);
    return {
      d: `M${f(a.x)},${f(a.y)} Q${f(cx)},${f(cy)} ${f(b.x)},${f(b.y)}`,
      mx: 0.25 * a.x + 0.5 * cx + 0.25 * b.x, my: 0.25 * a.y + 0.5 * cy + 0.25 * b.y,
    };
  };

  const enlace = (ruta: string) => `${inicio === '/' ? '' : inicio}${ruta}`;
  const tam = compacta ? 30 : 19;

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
        <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-[radial-gradient(ellipse_at_left,rgba(251,191,36,0.12),transparent_55%),radial-gradient(ellipse_at_right,rgba(49,46,129,0.5),transparent_65%)]">
          <svg viewBox="-250 -40 1400 1080" className="mx-auto block h-auto w-full lg:max-h-[calc(100vh-120px)]"
            role="img" aria-label="Mapa de la psique según Jung: una cabeza de perfil que mira al mundo exterior; dentro, de fuera a dentro, persona, ego, sombra y complejos, ánima y ánimus, arquetipos y el Ser"
            onClick={() => setFijado(null)}>
            <defs>
              <clipPath id="jg-arriba"><rect x="-300" y="-100" width="1600" height="600" /></clipPath>
              <clipPath id="jg-abajo"><rect x="-300" y="500" width="1600" height="600" /></clipPath>
              <linearGradient id="jg-luz" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor="#ffffff" stopOpacity="0.10" />
                <stop offset="0.45" stopColor="#ffffff" stopOpacity="0" />
                <stop offset="0.6" stopColor="#020617" stopOpacity="0" />
                <stop offset="1" stopColor="#020617" stopOpacity="0.45" />
              </linearGradient>
              <radialGradient id="jg-mundo" cx="35%" cy="35%" r="75%">
                <stop offset="0" stopColor="#fde68a" stopOpacity="0.55" /><stop offset="1" stopColor="#f59e0b" stopOpacity="0.08" />
              </radialGradient>
              <radialGradient id="jg-nucleo">
                <stop offset="0" stopColor="#fef3c7" stopOpacity="0.9" /><stop offset="0.45" stopColor="#fbbf24" stopOpacity="0.35" />
                <stop offset="1" stopColor="#fbbf24" stopOpacity="0" />
              </radialGradient>
              {Object.entries(TIPOS).map(([k, v]) => (
                <marker key={k} id={`jg-p-${k}`} viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
                  <path d="M0,0 L10,5 L0,10 Z" fill={v.color} />
                </marker>
              ))}
              <path id="jg-arco-ser" d={arco(CAB.cx, CAB.r + 82, 78, 18)} />
            </defs>

            {/* The spheres: the outer world apart, then the head and everything inside it */}
            <g style={{ opacity: 1 - t * 0.9, pointerEvents: t > 0.5 ? 'none' : undefined }}>
              {/* rays of the outer world, away from the face */}
              {Array.from({ length: 16 }, (_, k) => k * 22.5).filter(g => g > 40 && g < 320).map(g => {
                const a = (g * Math.PI) / 180;
                return <path key={g} d={`M${f(EXT.cx + (EXT.r + 14) * Math.cos(a))},${f(500 + (EXT.r + 14) * Math.sin(a))} L${f(EXT.cx + (EXT.r + 46) * Math.cos(a))},${f(500 + (EXT.r + 46) * Math.sin(a))}`}
                  stroke="#fde68a" strokeOpacity="0.35" strokeWidth="3" strokeLinecap="round" />;
              })}
              {/* the Ser is also the whole circle */}
              <circle cx={CAB.cx} cy="500" r={CAB.r + 68} fill="none" stroke="#fde68a" strokeOpacity="0.4" strokeWidth="1.2" strokeDasharray="1 10" strokeLinecap="round"
                className="jg-gira-lento" pointerEvents="none" />
              {ORDEN_ESFERAS.map(id => {
                // The sphere in focus glows; the ones it connects with only light their edge; the rest dim.
                const vivo = nodosVivos.has(id), centro = principal === id || (foco?.tipo === 'arista' && vivo);
                const e = ESFERA[id], r = RELLENO[id];
                const relleno = id === 'exterior' ? 'url(#jg-mundo)' : r.c;
                return (
                  <g key={id} clipPath={e.clip}>
                    <path d={e.d} fill={relleno} fillOpacity={id === 'exterior' ? (hayFoco && !vivo ? 0.6 : 1) : centro ? Math.min(1, r.o + 0.18) : hayFoco && !vivo ? r.o * 0.6 : r.o}
                      stroke={COLOR[id]} strokeOpacity={centro ? 0.95 : vivo ? 0.7 : id === 'persona' ? 0.55 : 0.25} strokeWidth={centro ? 3 : vivo ? 2.2 : 1.5}
                      className="cursor-pointer transition-[fill-opacity,stroke-opacity] duration-300"
                      style={centro ? { filter: `drop-shadow(0 0 14px ${COLOR[id]})` } : undefined} {...eventos(id)} />
                    {id === 'persona' && <path d={CABEZA} fill="url(#jg-luz)" pointerEvents="none" />}
                  </g>
                );
              })}
              {/* the lines that cut the personal unconscious (shadow above, complexes below) and the threshold (ánima above,
                  ánimus below) in two */}
              <path d={`M${PER.cx - PER.r},500 L${UMB.cx - UMB.r},500`} stroke="#e9d5ff" strokeOpacity="0.35" strokeDasharray="3 6" pointerEvents="none" />
              <path d={`M${UMB.cx - UMB.r},500 L${COL.cx - COL.r},500`} stroke="#fbcfe8" strokeOpacity="0.4" strokeDasharray="3 6" pointerEvents="none" />
              {/* the face: what the outer world sees */}
              <g pointerEvents="none" fill="none" strokeLinecap="round">
                <path d="M152,384 Q186,368 226,380" stroke="#ccfbf1" strokeOpacity="0.6" strokeWidth="4" />
                <path d="M154,416 Q186,396 220,414 Q186,432 154,416 Z" fill="#f8fafc" fillOpacity="0.92" stroke="#ccfbf1" strokeWidth="2" />
                <circle cx="172" cy="415" r="8" fill="#134e4a" />
                <circle cx="169" cy="412" r="2.4" fill="#ffffff" />
                <path d="M140,650 Q158,658 178,652" stroke="#ccfbf1" strokeOpacity="0.55" strokeWidth="3.5" />
              </g>
              {/* the deep: stars and the archetypes' names */}
              {ESTRELLAS.map((s, k) => (
                <circle key={k} cx={f(s.x)} cy={f(s.y)} r={f(s.r)} fill="#e0e7ff" className="jg-titila" pointerEvents="none" style={{ animationDelay: `${f(s.d)}s` }} />
              ))}
              {ARQUETIPOS.map(({ nombre: n, a }, k) => {
                const x = COL.cx + 140 * Math.cos((a * Math.PI) / 180), y = 500 + 140 * Math.sin((a * Math.PI) / 180);
                const este = foco?.tipo === 'arquetipo' && foco.k === k;
                const vivo = este || nodosVivos.has('arquetipos');
                const e = este ? 1.9 : 1;
                return (
                  <g key={n} role="button" tabIndex={0} aria-label={`Arquetipo: ${n}`}
                    style={{ opacity: hayFoco && !vivo ? 0.3 : 1 }} className="cursor-pointer outline-none transition-opacity duration-300"
                    onMouseEnter={() => entrar({ tipo: 'arquetipo', k })} onMouseLeave={salir}
                    onFocus={() => entrar({ tipo: 'arquetipo', k })} onBlur={salir}
                    onKeyDown={ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); tocar({ tipo: 'arquetipo', k }); } }}
                    onClick={ev => { ev.stopPropagation(); tocar({ tipo: 'arquetipo', k }); }}>
                    <circle cx={f(x)} cy={f(y + 6)} r={compacta ? 34 : 26} fill="transparent" />
                    {este && <circle cx={f(x)} cy={f(y)} r="22" fill="#c7d2fe" fillOpacity="0.18" className="jg-latido" />}
                    <path d={`M${f(x)},${f(y - 6 * e)} L${f(x + 1.6 * e)},${f(y - 1.6 * e)} L${f(x + 6 * e)},${f(y)} L${f(x + 1.6 * e)},${f(y + 1.6 * e)} L${f(x)},${f(y + 6 * e)} L${f(x - 1.6 * e)},${f(y + 1.6 * e)} L${f(x - 6 * e)},${f(y)} L${f(x - 1.6 * e)},${f(y - 1.6 * e)} Z`}
                      fill={este ? '#ffffff' : '#c7d2fe'} className={este ? undefined : 'jg-titila'} style={{ animationDelay: `${a / 90}s` }} />
                    {!compacta && <text x={f(x)} y={f(y + (este ? 24 : 18))} textAnchor="middle" fontSize={este ? 13 : 11} fontWeight={este ? 700 : 400}
                      fill={este ? '#ffffff' : '#c7d2fe'} fillOpacity={vivo ? 0.95 : 0.6}>{n}</text>}
                  </g>
                );
              })}
              {/* the Ser: a golden core with a turning mandala */}
              <circle cx={SER.cx} cy="500" r={SER.r + 30} fill="url(#jg-nucleo)" className="jg-latido" pointerEvents="none" />
              <g transform={`translate(${SER.cx},500) scale(1.5)`} pointerEvents="none" opacity="0.5"><Mandala /></g>
              {!compacta && <text fontSize="13" letterSpacing="3" fill="#fde68a" fillOpacity="0.6" style={SERIF} pointerEvents="none">
                <textPath href="#jg-arco-ser" startOffset="50%" textAnchor="middle">EL SER: LO MÁS HONDO Y TAMBIÉN EL CÍRCULO ENTERO</textPath>
              </text>}
            </g>

            {/* Levels of the tree */}
            {t > 0.02 && !compacta && [1, 2, 3, 4].map(nv => (
              <text key={nv} x="-235" y={[0, 40, 300, 590, 880][nv] + 5} textAnchor="start" fontSize="13" letterSpacing="3" fill="#94a3b8" fillOpacity={t * 0.9} style={SERIF}>
                {nv}. {NIVELES[nv].toUpperCase()}
              </text>
            ))}

            {/* The connections */}
            <g>
              {CONEXIONES.map((c, i) => {
                const g = geometria(i), tipo = TIPOS[c.tipo];
                const viva = aristasVivas.has(i);
                const base = modo === 'jerarquia' ? (esJerarquia(i) ? 0.75 : 0.08) : recorrido ? 0.1 : 0.22;
                const op = viva ? 1 : hayFoco ? Math.min(base, 0.08) : base;
                return (
                  <g key={i}>
                    <path d={g.d} fill="none" stroke={tipo.color} strokeOpacity={op} strokeWidth={viva ? 3.2 : 1.6}
                      strokeDasharray={viva ? '10 12' : tipo.guion} className={cn('transition-[stroke-opacity] duration-300', viva && 'jg-flujo')}
                      markerEnd={`url(#jg-p-${c.tipo})`} pointerEvents="none" />
                    <path d={g.d} fill="none" stroke="transparent" strokeWidth="16" className="cursor-pointer"
                      onMouseEnter={() => entrar({ tipo: 'arista', i })} onMouseLeave={salir}
                      onClick={e => { e.stopPropagation(); tocar({ tipo: 'arista', i }); }} />
                  </g>
                );
              })}
            </g>

            {/* The names, all on one line in the map; in the tree, each in its own label */}
            {NODOS.map(n => {
              const p = pos(n.id), Icono = ICONO[n.id];
              const vivo = nodosVivos.has(n.id);
              const lineas = LINEAS[n.id] || [n.nombre];
              const alto = (lineas.length - 1) * (tam + 3);
              const ancho = Math.max(Math.max(...lineas.map(l => l.length)) * tam * 0.72 + 56, SUB2[n.id] ? 150 : 0);
              return (
                <g key={n.id} transform={`translate(${f(p.x)},${f(p.y)})`} role="button" tabIndex={0} aria-label={n.nombre}
                  className="cursor-pointer outline-none transition-opacity duration-300" style={{ opacity: hayFoco && !vivo ? 0.3 : 1 }}
                  {...eventos(n.id)}
                  onFocus={() => entrar({ tipo: 'nodo', id: n.id })} onBlur={salir}
                  onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tocar({ tipo: 'nodo', id: n.id }); } }}>
                  {/* the tree's label (a rounded box, not a circle), fading in as the spheres fade out */}
                  {t > 0.02 && (
                    <rect x={-ancho / 2} y={-46 - alto / 2} width={ancho} height={84 + alto + (SUB2[n.id] ? 16 : 0)} rx="22" fill="#0f172a" fillOpacity={0.92 * t}
                      stroke={COLOR[n.id]} strokeOpacity={(vivo ? 0.9 : 0.5) * t} strokeWidth={vivo ? 2.5 : 1.5} />
                  )}
                  {principal === n.id && <circle r="64" fill={COLOR[n.id]} fillOpacity="0.12" className="jg-latido" />}
                  {!compacta && <Icono x={-12} y={-40 - alto / 2} width={24} height={24} color={COLOR[n.id]} strokeWidth={1.7} />}
                  {lineas.map((l, k) => (
                    <text key={k} y={6 - alto / 2 + k * (tam + 3)} textAnchor="middle" fontSize={tam} fontWeight="700" fill="#f8fafc" style={SERIF}
                      paintOrder="stroke" stroke="#020617" strokeWidth="5" strokeOpacity="0.8">{l}</text>
                  ))}
                  {SUB[n.id] && !compacta && (
                    <text y={26 + alto / 2} textAnchor="middle" fontSize="12.5" fontStyle="italic" fill={COLOR[n.id]}
                      paintOrder="stroke" stroke="#020617" strokeWidth="4" strokeOpacity="0.8">{SUB[n.id]}</text>
                  )}
                  {SUB2[n.id] && !compacta && (
                    <text y={43 + alto / 2} textAnchor="middle" fontSize="11.5" fill="#e2e8f0" fillOpacity="0.85"
                      paintOrder="stroke" stroke="#020617" strokeWidth="4" strokeOpacity="0.8">{SUB2[n.id]}</text>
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
            {modo === 'jerarquia' ? 'De arriba abajo: quién ordena a quién. Pasa el ratón o toca un nombre.' : 'De izquierda a derecha: del mundo exterior a lo más hondo. Pasa el ratón por una esfera, un nombre, una estrella o una línea; pincha para fijarla y pincha fuera para soltarla.'}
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
            : foco?.tipo === 'arquetipo' ? <PanelArquetipo k={foco.k} tocar={tocar} />
            : foco?.tipo === 'arista' ? <PanelArista i={foco.i} tocar={tocar} />
            : <PanelInicio modo={modo} />}
        </aside>
      </main>

      <footer className="border-t border-white/10 px-4 py-8 text-center text-xs leading-relaxed text-slate-400">
        <p className="mx-auto max-w-3xl">
          Basado en la psicología analítica de Carl Gustav Jung (1875–1961) y dibujado como sus mandalas y como el esquema de esferas que
          popularizó Jolande Jacobi. Lo que Jung llamó Self aquí se llama Ser. Los textos son nuestros, escritos a partir de sus ideas.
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

/** The Ser: a turning mandala of gold. */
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
  const g = grupo(id);
  const conexiones = CONEXIONES.map((c, i) => ({ c, i })).filter(({ c }) => c.de === g || c.a === g);
  return (
    <Tarjeta color={COLOR[id]} encima={id === 'self' ? 'Lo más hondo, y el todo' : n.dentroDe ? `La esfera: ${anilloPorId[n.dentroDe].nombre}` : 'Fuera de la cabeza'}
      titulo={n.nombre} sub={n.alias ? `${n.lema} · ${n.alias}` : n.lema}>
      <p>{n.texto}</p>
      {n.dentroDe && <p className="text-sm text-slate-400">{anilloPorId[n.dentroDe].texto}</p>}
      <p className="rounded-2xl bg-white/5 px-4 py-3 text-sm text-slate-300"><b className="text-slate-100">Por ejemplo: </b>{n.ejemplo}</p>
      {id === 'arquetipos' && (
        <Dato titulo="Algunos arquetipos (pincha en uno)">
          {ARQUETIPOS.map((x, k) => <ChipArquetipo key={x.nombre} k={k} tocar={tocar} />)}
        </Dato>
      )}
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
            const otro = c.de === g ? c.a : c.de;
            return (
              <li key={i}>
                <BotonLibre onClick={() => tocar({ tipo: 'arista', i })} onMouseEnter={() => entrar({ tipo: 'arista', i })} onMouseLeave={salir}
                  className="flex w-full items-center justify-start gap-3 rounded-xl px-2 py-1.5 text-left hover:bg-white/5">
                  <span className="h-0.5 w-6 shrink-0 rounded" style={{ background: TIPOS[c.tipo].color }} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-slate-100">{c.titulo}</span>
                    <span className="block text-xs text-slate-400">{c.de === g ? '→' : '←'} {nombreDe(otro)} · {TIPOS[c.tipo].nombre.toLowerCase()}</span>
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

function ChipArquetipo({ k, tocar }: { k: number; tocar(x: Foco): void }) {
  return (
    <BotonLibre onClick={() => tocar({ tipo: 'arquetipo', k })}
      className="inline-flex items-center gap-1.5 rounded-full bg-indigo-300/10 px-3 py-1 text-[13px] text-indigo-50 ring-1 ring-indigo-300/30 hover:bg-indigo-300/20">
      <Sparkles className="h-3 w-3 text-indigo-200" /> {ARQUETIPOS[k].nombre}
    </BotonLibre>
  );
}

function PanelArquetipo({ k, tocar }: { k: number; tocar(x: Foco): void }) {
  const a = ARQUETIPOS[k];
  return (
    <Tarjeta color={COLOR.arquetipos} encima="Un arquetipo · inconsciente colectivo" titulo={a.nombre} sub={a.lema}>
      <p>{a.texto}</p>
      <p className="rounded-2xl bg-white/5 px-4 py-3 text-sm text-slate-300"><b className="text-slate-100">Por ejemplo: </b>{a.ejemplo}</p>
      <Dato titulo="Forma parte de"><Chip id="arquetipos" tocar={tocar} /></Dato>
      <Dato titulo="Otros arquetipos">
        {ARQUETIPOS.map((x, j) => (j === k ? null : <ChipArquetipo key={x.nombre} k={j} tocar={tocar} />))}
      </Dato>
    </Tarjeta>
  );
}

function PanelArista({ i, tocar }: { i: number; tocar(x: Foco): void }) {
  const c = CONEXIONES[i], tipo = TIPOS[c.tipo];
  return (
    <Tarjeta color={tipo.color} encima={tipo.nombre} titulo={c.titulo} sub={`${nombreDe(c.de)} → ${nombreDe(c.a)}`}>
      <p>{c.texto}</p>
      <Dato titulo="Une">{[c.de, c.a].flatMap(x => (x === 'anima' ? ['anima', 'animus'] as IdNodo[] : [x])).map(x => <Chip key={x} id={x} tocar={tocar} />)}</Dato>
    </Tarjeta>
  );
}

function PanelInicio({ modo }: { modo: Modo }) {
  return (
    <Tarjeta color="#fde68a" encima="Cómo leerlo" titulo={modo === 'jerarquia' ? 'Quién supervisa a quién' : 'Una psique, muchas capas'}
      sub={modo === 'jerarquia' ? 'El Ser lo ordena todo; el ego, solo la consciencia' : 'De la cara a lo más hondo'}>
      {modo === 'jerarquia' ? (
        <p>Las mismas figuras, ordenadas por autoridad. Arriba, el Ser. Debajo, sus dos centros: el ego, que dirige la consciencia, y los
          arquetipos, que dan forma a lo inconsciente. Abajo del todo, el mundo exterior, al que se sale con la persona.</p>
      ) : (
        <>
          <p>La cabeza de perfil es un ser humano mirando al <b>mundo exterior</b>, el gran círculo de la izquierda. Lo que el mundo
            ve de él es su cara: la <b>persona</b>.</p>
          <p>Todo lo que hay dentro de la cabeza es el mundo interior. Cada esfera está dentro de la anterior y se lee de izquierda a
            derecha, de fuera a dentro: el <b>ego</b> (la consciencia), la <b>sombra</b> y los <b>complejos</b> (las dos mitades del
            inconsciente personal), el <b>ánima</b> y el <b>ánimus</b> (las dos mitades del umbral: lo femenino y lo masculino interior), los <b>arquetipos</b> (el inconsciente colectivo) y, en lo
            más hondo, el <b>Ser</b>.</p>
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
      {detalle?.tipo === 'arquetipo' && <PanelBreve titulo={ARQUETIPOS[detalle.k].nombre} texto={ARQUETIPOS[detalle.k].texto} color={COLOR.arquetipos} />}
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
