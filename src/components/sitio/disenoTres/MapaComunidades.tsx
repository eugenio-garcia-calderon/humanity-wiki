import { useEffect, useMemo, useState, type CSSProperties, type FocusEvent } from 'react';
import { Link } from 'react-router-dom';
import { geoConicConformal, geoNaturalEarth1 } from 'd3-geo';
import { ArrowRight, MapPin, X } from 'lucide-react';
import { cn } from '../../../utils/cn';
import { miniatura } from '../../../utils/miniatura';
import { PUNTOS_PORTADA as P } from '../mapaPortadaPuntos';
import { impactoDe, type Destino, type FilaPortada, type GrupoPortada } from '../disenoUno/PortadaDisenoUno';
import type { DatosPortada, LugarPortada } from '../portadaEscaparate';

// ============================================================================
// DISEÑO 3 · THE COMMUNITIES ON A WORLD MAP (2026-12-12, Eugenio)
// ============================================================================
// «Las comunidades beneficiadas… ponlas en un mapa mundi… que se pueda entender que están por todos lados. No tenemos
// todavía ninguno en Asia… que estos países donde tenemos proyectos sean más grandes, y de hecho España, que es el
// más grande de todos, tiene que tener un tamaño mayor y que esté más centrado… cuando se haga hover en ese mapa
// mundi… tiene que aparecer resaltado… imágenes también… que aunque esté de una manera artística, se pueda respetar
// que aparezcan imágenes.»
//
// How it reads that:
//  · The whole world, as the dot map the site already ships (`mapaPortadaPuntos.ts`, Natural Earth, public domain),
//    on the logo's purple. Asia and Oceania are there, empty: that is the truth today.
//  · The countries with communities are lit in the logo's yellow and drawn bigger than they are: their dots spread
//    out from the country's centre and grow, the smaller the country the more (Honduras ×2.4, Brazil as it is).
//  · Spain is a round lens at the top centre of the map, sitting where Europe is, many times bigger than the
//    world's scale (the Spain dot map of the same file). Arcs leave the lens for every community abroad.
//  · Every community is its photo in a yellow ring, at its real place (`config.lugar` of its page). The ones round
//    Madrid would sit on top of each other, so they step apart and keep a thin line to their real point.
//  · Hover, focus or tap: the photo grows, the rest dims, its country stays lit, and a card shows the photo big with
//    what it achieved (`impactoDe`, the page's own sentence) and the way to its page. On a phone the card goes under
//    the map instead of beside the pin.
//  · A community whose page has no place (a tour round Spain, talks in schools) is never put on the map by guess:
//    it goes in a row under it.

type Pt = { x: number; y: number };
type Comunidad = { f: FilaPortada; titulo: string; img: string | null; impacto: string; lugar: LugarPortada | null; destino: Destino | null };

/** Two drawings of one map, in the world canvas's own units (1000 wide). `bajar` moves the world down to make room
 *  for the lens above it; `pin` is a photo's diameter. The narrow one is cut to the band where communities are, so
 *  on a phone the countries and Spain come out bigger. Lens bottom stays above every community abroad. */
const DISPOSICION = {
  ancha: { x: 0, ancho: 1000, alto: 570, bajar: 165, lente: { cx: 500, cy: 192, r: 166 }, pin: 40 },
  estrecha: { x: 205, ancho: 570, alto: 580, bajar: 175, lente: { cx: 490, cy: 180, r: 172 }, pin: 50 },
} as const;
type Disposicion = (typeof DISPOSICION)[keyof typeof DISPOSICION];

const mundo = geoNaturalEarth1().scale(P.mundo.escala).translate(P.mundo.traslado);
const espana = geoConicConformal().parallels(P.espana.paralelos).rotate(P.espana.giro).scale(P.espana.escala).translate(P.espana.traslado);
const r1 = (n: number) => Math.round(n * 10) / 10;
const enEspana = (l: LugarPortada) => l.pais === 'España' && l.lon >= P.espana.caja[0][0] && l.lon <= P.espana.caja[1][0] && l.lat >= P.espana.caja[0][1] && l.lat <= P.espana.caja[1][1];

// ── The dots, read once ──
type Punto = { pais: string; x: number; y: number };
function puntosDe(t: { paso: number; filas: Array<Array<[string, number, number]>> }): Punto[] {
  const dy = (t.paso * Math.sqrt(3)) / 2;
  const out: Punto[] = [];
  t.filas.forEach((tramos, r) => {
    const des = r % 2 ? t.paso / 2 : 0;
    for (const [pais, c0, n] of tramos) for (let c = c0; c < c0 + n; c++) out.push({ pais, x: c * t.paso + des, y: r * dy });
  });
  return out;
}
const PUNTOS_MUNDO = puntosDe(P.mundo);
const PUNTOS_ESPANA = puntosDe(P.espana);
const trazo = (ps: Pt[]) => ps.map(p => `M${r1(p.x)} ${r1(p.y)}h0`).join('');

/** Spain's own dots (without France, Portugal, Morocco): the lens is centred on Spain, not on the frame. */
const ESPANA = (() => {
  const es = PUNTOS_ESPANA.filter(p => p.pais === 'ES');
  const xs = es.map(p => p.x), ys = es.map(p => p.y);
  return { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2, ancho: Math.max(...xs) - Math.min(...xs) };
})();

/** A country's ISO code from its Spanish name («Mozambique» → MZ), among the codes the dot map knows. */
let codigos: Map<string, string> | null = null;
const plano = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
function codigoDe(nombre: string): string | null {
  if (!codigos) {
    codigos = new Map();
    try {
      const dn = new Intl.DisplayNames(['es'], { type: 'region' });
      for (const p of PUNTOS_MUNDO) if (/^[A-Z]{2}$/.test(p.pais) && !codigos.has(p.pais)) codigos.set(p.pais, plano(dn.of(p.pais) || ''));
    } catch { /* a browser without Intl.DisplayNames: no country lit, the pins still go where they are */ }
  }
  const buscado = plano(nombre);
  for (const [c, n] of codigos) if (n === buscado) return c;
  return null;
}

/** How a lit country is drawn: its centre, how much bigger (the smaller, the more), its dots and its box. */
type Pais = { codigo: string; nombre: string; centro: Pt; factor: number; puntos: Pt[]; caja: { x0: number; y0: number; x1: number; y1: number } };
function paisAgrandado(codigo: string, nombre: string): Pais | null {
  const suyos = PUNTOS_MUNDO.filter(p => p.pais === codigo);
  if (!suyos.length) return null;
  const centro = { x: suyos.reduce((s, p) => s + p.x, 0) / suyos.length, y: suyos.reduce((s, p) => s + p.y, 0) / suyos.length };
  const factor = Math.min(2.4, Math.max(1, 3.2 / Math.pow(suyos.length, 0.25)));
  const puntos = suyos.map(p => ({ x: centro.x + (p.x - centro.x) * factor, y: centro.y + (p.y - centro.y) * factor }));
  const caja = { x0: Math.min(...puntos.map(p => p.x)), y0: Math.min(...puntos.map(p => p.y)), x1: Math.max(...puntos.map(p => p.x)), y1: Math.max(...puntos.map(p => p.y)) };
  return { codigo, nombre, centro, factor, puntos, caja };
}

/** Pins that would sit on top of each other step apart, each pulled back towards its real point and kept inside
 *  `dentro`. Deterministic: two communities at the very same spot open in the same direction every time. */
function separar(reales: Pt[], minimo: number, dentro: (p: Pt) => Pt): Pt[] {
  const pos = reales.map((p, i) => ({ x: p.x + Math.cos(i * 2.4) * 0.8, y: p.y + Math.sin(i * 2.4) * 0.8 }));
  for (let it = 0; it < 220; it++) {
    for (let i = 0; i < pos.length; i++) for (let j = i + 1; j < pos.length; j++) {
      const dx = pos[j].x - pos[i].x, dy = pos[j].y - pos[i].y, d = Math.hypot(dx, dy) || 0.01;
      if (d < minimo) {
        const e = (minimo - d) / 2, ux = dx / d, uy = dy / d;
        pos[i].x -= ux * e; pos[i].y -= uy * e; pos[j].x += ux * e; pos[j].y += uy * e;
      }
    }
    pos.forEach((p, i) => {
      p.x += (reales[i].x - p.x) * 0.025; p.y += (reales[i].y - p.y) * 0.025;
      const q = dentro(p); p.x = q.x; p.y = q.y;
    });
  }
  return pos;
}

function useEstrecho() {
  const consulta = '(max-width: 639px)';
  const [v, setV] = useState(() => typeof window !== 'undefined' && !!window.matchMedia?.(consulta).matches);
  useEffect(() => {
    const m = window.matchMedia?.(consulta);
    if (!m) return;
    const oir = () => setV(m.matches);
    m.addEventListener('change', oir);
    return () => m.removeEventListener('change', oir);
  }, []);
  return v;
}

export default function MapaComunidades({ grupos, portada, destino, nombreFila, oscuro = false }: {
  grupos: GrupoPortada[]; portada: DatosPortada | null | undefined;
  /** On Diseño 4's purple page (2026-12-12): light titles, and a deeper purple panel so the map still stands out. */
  oscuro?: boolean;
  destino: (f: FilaPortada) => Destino | null; nombreFila: (f: FilaPortada) => string;
}) {
  const estrecho = useEstrecho();
  const D: Disposicion = estrecho ? DISPOSICION.estrecha : DISPOSICION.ancha;
  const [activa, setActiva] = useState<string | null>(null);
  const [fija, setFija] = useState<string | null>(null);
  const viendo = activa || fija;
  // A card left open by a tap closes when you tap anywhere else.
  useEffect(() => {
    if (!fija) return;
    const fuera = (e: PointerEvent) => { if (!(e.target as Element | null)?.closest?.('[data-comunidad],[data-tarjeta-comunidad]')) setFija(null); };
    document.addEventListener('pointerdown', fuera);
    return () => document.removeEventListener('pointerdown', fuera);
  }, [fija]);

  const comunidades: Comunidad[] = useMemo(() => grupos.flatMap(g => g.filas).sort((a, b) => a.orden - b.orden).map(f => ({
    f, titulo: nombreFila(f), img: f.pagina?.imagen || null, impacto: impactoDe(f),
    lugar: (f.pagina_id && portada?.proyectos.find(p => p.pagina === f.pagina_id)?.lugar) || null, destino: destino(f),
  })), [grupos, portada, destino, nombreFila]);

  const dibujo = useMemo(() => {
    const conLugar = comunidades.filter(c => c.lugar);
    const casa = conLugar.filter(c => enEspana(c.lugar!));
    const fuera = conLugar.filter(c => !enEspana(c.lugar!));
    const { cx, cy, r } = D.lente;

    // The lit countries abroad, big ones first so a small neighbour is drawn on top.
    const paises = new Map<string, Pais>();
    for (const c of fuera) {
      const cod = codigoDe(c.lugar!.pais);
      if (cod && !paises.has(cod)) { const p = paisAgrandado(cod, c.lugar!.pais); if (p) paises.set(cod, p); }
    }
    const orden = [...paises.values()].sort((a, b) => b.puntos.length - a.puntos.length);
    const lit = new Set(paises.keys());
    const apagados = trazo(PUNTOS_MUNDO.filter(p => !lit.has(p.pais)).map(p => ({ x: p.x, y: p.y + D.bajar })));

    // Abroad: the real point, moved with its country when the country grew.
    const pinesFuera = fuera.map(c => {
      const p = mundo([c.lugar!.lon, c.lugar!.lat]) || [0, 0];
      const pais = paises.get(codigoDe(c.lugar!.pais) || '');
      const x = pais ? pais.centro.x + (p[0] - pais.centro.x) * pais.factor : p[0];
      const y = pais ? pais.centro.y + (p[1] - pais.centro.y) * pais.factor : p[1];
      return { c, pais: pais?.codigo || null, real: { x, y: y + D.bajar } };
    });
    const sitiosFuera = separar(pinesFuera.map(p => p.real), D.pin + 4, p => p);

    // Spain, in the lens: the Spain map scaled so the country fills it.
    const escala = (1.7 * r) / ESPANA.ancho;
    const enLente = (x: number, y: number): Pt => ({ x: cx + (x - ESPANA.x) * escala, y: cy + (y - ESPANA.y) * escala });
    const realesCasa = casa.map(c => { const p = espana([c.lugar!.lon, c.lugar!.lat]) || [ESPANA.x, ESPANA.y]; return enLente(p[0], p[1]); });
    const margen = r - D.pin / 2 - 6;
    const sitiosCasa = separar(realesCasa, D.pin + 4, p => {
      const dx = p.x - cx, dy = p.y - cy, d = Math.hypot(dx, dy);
      return d <= margen ? p : { x: cx + (dx / d) * margen, y: cy + (dy / d) * margen };
    });
    const peninsula = {
      fuera: trazo(PUNTOS_ESPANA.filter(p => p.pais !== 'ES').map(p => enLente(p.x, p.y))),
      dentro: trazo(PUNTOS_ESPANA.filter(p => p.pais === 'ES').map(p => enLente(p.x, p.y))),
      grosor: P.espana.paso * escala,
    };

    // Arcs from the lens edge to every community abroad, bowing outwards.
    const arcos = pinesFuera.map((p, i) => {
      const t = sitiosFuera[i], dx = t.x - cx, dy = t.y - cy, d = Math.hypot(dx, dy) || 1;
      const a = { x: cx + (dx / d) * r, y: cy + (dy / d) * r };
      const largo = Math.hypot(t.x - a.x, t.y - a.y), signo = dx < 0 ? 1 : -1;
      const n = { x: (-(t.y - a.y) / largo) * signo, y: ((t.x - a.x) / largo) * signo };
      const ctrl = { x: (a.x + t.x) / 2 + n.x * largo * 0.22, y: (a.y + t.y) / 2 + n.y * largo * 0.22 };
      return { id: p.c.f.id, d: `M${r1(a.x)} ${r1(a.y)}Q${r1(ctrl.x)} ${r1(ctrl.y)} ${r1(t.x)} ${r1(t.y)}` };
    });

    // The countries, with how many communities each.
    const cuenta = new Map<string, number>();
    for (const c of conLugar) cuenta.set(c.lugar!.pais, (cuenta.get(c.lugar!.pais) || 0) + 1);
    const resumen = [...cuenta.entries()].sort((a, b) => (a[0] === 'España' ? -1 : b[0] === 'España' ? 1 : b[1] - a[1] || a[0].localeCompare(b[0], 'es')));

    return {
      casa, sinLugar: comunidades.filter(c => !c.lugar), apagados, orden, peninsula, arcos, resumen,
      pines: [
        ...casa.map((c, i) => ({ c, sitio: sitiosCasa[i], real: realesCasa[i], pais: 'ES' })),
        ...pinesFuera.map((p, i) => ({ c: p.c, sitio: sitiosFuera[i], real: p.real, pais: p.pais })),
      ],
    };
  }, [comunidades, D]);

  if (!comunidades.length) return null;
  const { cx, cy, r } = D.lente;
  const delPin = dibujo.pines.find(p => p.c.f.id === viendo) || null;
  const paisViendo = delPin?.pais || null;
  const enX = (x: number) => ((x - D.x) / D.ancho) * 100;
  const enY = (y: number) => (y / D.alto) * 100;
  const tamPin = (D.pin / D.ancho) * 100;

  return (
    <section data-ancla="comunidades" aria-labelledby="comunidades-mapa-t" className="mt-14 scroll-mt-36 outline-none sm:mt-20 sm:scroll-mt-24"
      onKeyDown={e => { if (e.key === 'Escape') { setFija(null); setActiva(null); } }}>
      <div className="text-center">
        <h2 id="comunidades-mapa-t" className={cn('text-3xl font-black tracking-tight sm:text-4xl', oscuro ? 'text-[var(--crema)]' : 'text-[var(--morado)]')}>Comunidades beneficiadas</h2>
        <p className={cn('mx-auto mt-2 max-w-2xl text-base', oscuro ? 'text-[var(--crema)]/75' : 'text-[var(--morado)]/70')}>Personas, pueblos y comunidades que ya disfrutan de estas herramientas.</p>
      </div>

      <div className={cn('mt-7 rounded-[1.75rem] px-1 pb-5 pt-2 sm:rounded-[2.25rem] sm:px-4 sm:pb-6 sm:pt-4',
        oscuro ? 'bg-[rgb(30_22_62)] shadow-[0_0_0_1px_rgb(236_210_130/0.25)]' : 'bg-[var(--morado)] shadow-[0_24px_60px_-30px_rgb(46_34_92/0.7)]')}>
        <div className="relative" style={{ aspectRatio: `${D.ancho} / ${D.alto}` }} onMouseLeave={() => setActiva(null)} data-mapa-comunidades={estrecho ? 'estrecho' : 'ancho'}>
          <svg viewBox={`${D.x} 0 ${D.ancho} ${D.alto}`} aria-hidden className="absolute inset-0 h-full w-full overflow-visible">
            <style>{'@keyframes luz-flujo{to{stroke-dashoffset:-18}}.luz-flujo{animation:luz-flujo 1.8s linear infinite}@media (prefers-reduced-motion:reduce){.luz-flujo{animation:none}}'}</style>
            <defs><clipPath id="luz-lente"><circle cx={cx} cy={cy} r={r} /></clipPath></defs>

            {/* The world: the rest of the land, quiet */}
            <path d={dibujo.apagados} fill="none" strokeLinecap="round" strokeWidth={P.mundo.paso * 0.5} className="stroke-white/[0.17]" />

            {/* The countries with communities, bigger and lit. A purple halo keeps two neighbours apart. */}
            {dibujo.orden.map(p => {
              const d = trazo(p.puntos.map(q => ({ x: q.x, y: q.y + D.bajar })));
              const ancho = P.mundo.paso * 0.62 * Math.max(p.factor, 1.15);
              return (
                <g key={p.codigo} data-pais={p.codigo} className={cn('transition-opacity duration-300', paisViendo && paisViendo !== p.codigo ? 'opacity-40' : 'opacity-100')}>
                  <path d={d} fill="none" strokeLinecap="round" strokeWidth={ancho + 2.6} className="stroke-[var(--morado)]" />
                  <path d={d} fill="none" strokeLinecap="round" strokeWidth={ancho} className="stroke-[var(--amarillo)]" />
                </g>
              );
            })}

            {/* Country names, on wide screens (on a phone they are listed under the map): on the side away from the
                middle, where the sea is, past the country's pins; below it if there is no room. */}
            {!estrecho && dibujo.orden.map(p => {
              const suyos = dibujo.pines.filter(q => q.pais === p.codigo).map(q => q.sitio);
              const ancho = p.nombre.length * 9.6;
              const izquierda = p.centro.x < cx;
              let x = izquierda ? Math.min(p.caja.x0, ...suyos.map(s => s.x - D.pin / 2)) - 8 : Math.max(p.caja.x1, ...suyos.map(s => s.x + D.pin / 2)) + 8;
              let y = p.centro.y + D.bajar + 4, ancla: 'start' | 'end' | 'middle' = izquierda ? 'end' : 'start';
              if ((izquierda && x - ancho < D.x + 4) || (!izquierda && x + ancho > D.x + D.ancho - 4)) {
                x = Math.min(D.x + D.ancho - ancho / 2 - 4, Math.max(D.x + ancho / 2 + 4, p.centro.x));
                y = Math.max(p.caja.y1 + D.bajar, ...suyos.map(s => s.y + D.pin / 2)) + 17; ancla = 'middle';
              }
              return <text key={`n-${p.codigo}`} x={r1(x)} y={r1(y)} textAnchor={ancla}
                className={cn('fill-[var(--amarillo)] text-[12px] font-black uppercase tracking-[0.18em] transition-opacity duration-300', paisViendo && paisViendo !== p.codigo ? 'opacity-40' : 'opacity-100')}>{p.nombre}</text>;
            })}

            {/* From Spain to the rest of the world */}
            {dibujo.arcos.map(a => (
              <path key={`a-${a.id}`} d={a.d} fill="none" strokeLinecap="round" strokeWidth={1.6} strokeDasharray="2 7"
                className={cn('luz-flujo stroke-[var(--amarillo)] transition-opacity duration-300', viendo ? (viendo === a.id ? 'opacity-100' : 'opacity-20') : 'opacity-55')} />
            ))}

            {/* Spain, in the lens */}
            <circle cx={cx} cy={cy} r={r + 7} className="fill-[var(--morado)]" />
            <circle cx={cx} cy={cy} r={r} className="fill-white/[0.08]" />
            <g clipPath="url(#luz-lente)">
              <path d={dibujo.peninsula.fuera} fill="none" strokeLinecap="round" strokeWidth={dibujo.peninsula.grosor * 0.42} className="stroke-white/[0.14]" />
              <path d={dibujo.peninsula.dentro} fill="none" strokeLinecap="round" strokeWidth={dibujo.peninsula.grosor * 0.6}
                className={cn('stroke-[var(--amarillo)] transition-opacity duration-300', paisViendo && paisViendo !== 'ES' ? 'opacity-40' : 'opacity-100')} />
            </g>
            <circle cx={cx} cy={cy} r={r} fill="none" strokeWidth={2.5} className="stroke-[var(--amarillo)]" />
            <text x={cx} y={cy - r - 11} textAnchor="middle" className={cn('fill-[var(--amarillo)] font-black uppercase tracking-[0.22em]', estrecho ? 'hidden' : 'text-[13px]')}>España</text>
            {/* A pin that stepped aside keeps a thin line to its real point */}
            {dibujo.pines.map(p => Math.hypot(p.real.x - p.sitio.x, p.real.y - p.sitio.y) < D.pin * 0.45 ? null : (
              <g key={`l-${p.c.f.id}`} className={cn('transition-opacity duration-300', viendo && viendo !== p.c.f.id ? 'opacity-25' : 'opacity-90')}>
                <line x1={r1(p.real.x)} y1={r1(p.real.y)} x2={r1(p.sitio.x)} y2={r1(p.sitio.y)} strokeWidth={1.4} className="stroke-[var(--amarillo)]" />
                <circle cx={r1(p.real.x)} cy={r1(p.real.y)} r={2.6} className="fill-[var(--amarillo)]" />
              </g>
            ))}
          </svg>

          {dibujo.pines.map(p => (
            <Pin key={p.c.f.id} c={p.c} x={enX(p.sitio.x)} y={enY(p.sitio.y)} tam={tamPin} estrecho={estrecho} viendo={viendo}
              entrar={() => setActiva(p.c.f.id)} salir={() => setActiva(a => (a === p.c.f.id ? null : a))}
              fijar={() => setFija(v => (v === p.c.f.id ? null : p.c.f.id))} />
          ))}
        </div>

        {/* On a phone the card opens here, under the map */}
        {estrecho && delPin && <Tarjeta c={delPin.c} cerrar={() => { setFija(null); setActiva(null); }} className="mx-2 mt-3" horizontal />}

        {/* Where they are, in words */}
        <ul className="mt-4 flex list-none flex-wrap justify-center gap-x-4 gap-y-1.5 p-0 px-3 text-[13px] font-bold text-white/85 sm:text-sm" aria-label="Países">
          {dibujo.resumen.map(([pais, n]) => (
            <li key={pais} className="inline-flex items-center gap-1.5">
              <span aria-hidden className="h-2 w-2 rounded-full bg-[var(--amarillo)]" />{pais} <span className="font-semibold text-white/55">{n}</span>
            </li>
          ))}
        </ul>

        {/* Without a place on their page: never put on the map by guess */}
        {!!dibujo.sinLugar.length && (
          <div className="mt-5 px-3 text-center">
            <p className="text-[11px] font-black uppercase tracking-[0.2em] text-white/55">Sin un lugar fijo</p>
            <ul className="mt-2.5 flex list-none flex-wrap justify-center gap-2 p-0">
              {dibujo.sinLugar.map(c => {
                const cuerpo = (<>
                  <span className="h-8 w-8 shrink-0 overflow-hidden rounded-full bg-white/10 ring-2 ring-[var(--amarillo)]">
                    {c.img && <img src={miniatura(c.img, 96)} alt="" loading="lazy" className="h-full w-full object-cover" />}
                  </span>
                  <span className="truncate">{c.titulo}</span>
                </>);
                const clases = 'inline-flex max-w-[22rem] items-center gap-2 rounded-full bg-white/10 py-1 pl-1 pr-3.5 text-sm font-bold text-white transition hover:bg-white/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--amarillo)]';
                return <li key={c.f.id} className="min-w-0">{!c.destino ? <span className={clases}>{cuerpo}</span> : c.destino.fuera ? <a href={c.destino.href} className={clases}>{cuerpo}</a> : <Link to={c.destino.href} className={clases}>{cuerpo}</Link>}</li>;
              })}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}

// ── A community on the map: its photo where it is; hovered, focused or tapped, its card ──
function Pin({ c, x, y, tam, estrecho, viendo, entrar, salir, fijar }: {
  c: Comunidad; x: number; y: number; tam: number; estrecho: boolean; viendo: string | null;
  entrar: () => void; salir: () => void; fijar: () => void;
}) {
  const yo = viendo === c.f.id;
  const otro = !!viendo && !yo;
  const enc = c.f.pagina?.encuadre;
  const estilo: CSSProperties = { left: `${r1(x)}%`, top: `${r1(y)}%`, width: `${r1(tam)}%` };
  // The card goes to the side with more room, and up or down so it stays on the map.
  const lado = x > 50 ? 'right-full pr-3' : 'left-full pl-3';
  const alto = y < 35 ? 'top-[-0.5rem]' : y > 65 ? 'bottom-[-0.5rem]' : 'top-1/2 -translate-y-1/2';
  return (
    <div className={cn('absolute -translate-x-1/2 -translate-y-1/2', yo ? 'z-30' : 'z-10')} style={estilo} data-comunidad={c.f.id}
      onMouseEnter={estrecho ? undefined : entrar} onMouseLeave={estrecho ? undefined : salir}
      onFocus={estrecho ? undefined : entrar} onBlur={(e: FocusEvent<HTMLDivElement>) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) salir(); }}>
      <button type="button" onClick={fijar} aria-expanded={yo} aria-label={`${c.titulo}${c.lugar ? `, ${c.lugar.nombre}` : ''}`}
        className={cn('block aspect-square w-full overflow-hidden rounded-full bg-white/10 shadow-[0_6px_16px_-6px_rgb(0_0_0/0.6)] outline-none ring-[3px] ring-[var(--amarillo)] transition-[transform,opacity,filter] duration-300 focus-visible:ring-[5px] motion-reduce:transition-none',
          yo ? 'scale-[1.45]' : 'hover:scale-125', otro && 'opacity-45 saturate-[0.35]')}>
        {c.img
          ? <img src={miniatura(c.img, 200)} alt="" loading="lazy" decoding="async" draggable={false} className="h-full w-full object-cover"
              style={{ objectPosition: `${enc?.x ?? 50}% ${enc?.y ?? 40}%` }} />
          : <span className="grid h-full w-full place-items-center"><MapPin className="h-1/2 w-1/2 text-[var(--amarillo)]" aria-hidden /></span>}
      </button>
      {yo && !estrecho && (
        <div className={cn('absolute z-40 w-[17.5rem]', lado, alto)}>
          <Tarjeta c={c} />
        </div>
      )}
    </div>
  );
}

/** The community, big: its photo, its place, what it achieved and the way to its page. */
function Tarjeta({ c, cerrar, className, horizontal }: { c: Comunidad; cerrar?: () => void; className?: string; horizontal?: boolean }) {
  const enc = c.f.pagina?.encuadre;
  const lugar = c.lugar ? [c.lugar.nombre, c.lugar.pais !== 'España' ? c.lugar.pais : c.lugar.region].filter(Boolean).join(', ') : '';
  const enlace = 'mt-2 inline-flex items-center gap-1 text-[13px] font-bold text-[var(--morado)] underline-offset-2 hover:underline';
  return (
    <div role="group" aria-label={c.titulo} data-tarjeta-comunidad={c.f.id}
      className={cn('relative overflow-hidden rounded-2xl bg-white text-left shadow-2xl ring-1 ring-black/5', horizontal && 'flex', className)}>
      {c.img && (
        <img src={miniatura(c.img, horizontal ? 400 : 800)} alt="" decoding="async"
          className={cn('object-cover', horizontal ? 'w-[38%] shrink-0 self-stretch' : 'aspect-[16/10] w-full')}
          style={{ objectPosition: `${enc?.x ?? 50}% ${enc?.y ?? 40}%` }} />
      )}
      <div className={cn('min-w-0 p-3.5', horizontal && 'pr-9')}>
        <p className="text-[15px] font-black leading-tight text-[var(--morado)]">{c.titulo}</p>
        {lugar && <p className="mt-1 flex items-center gap-1 text-xs font-semibold text-[var(--morado)]/60"><MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden />{lugar}</p>}
        {c.impacto && <p className="mt-1.5 line-clamp-4 text-[13px] leading-snug text-[var(--morado)]/80">{c.impacto}</p>}
        {c.destino && (c.destino.fuera
          ? <a href={c.destino.href} className={enlace}>Ver la comunidad <ArrowRight className="h-3.5 w-3.5" aria-hidden /></a>
          : <Link to={c.destino.href} className={enlace}>Ver la comunidad <ArrowRight className="h-3.5 w-3.5" aria-hidden /></Link>)}
      </div>
      {cerrar && (
        <button type="button" onClick={cerrar} aria-label="Cerrar" className="absolute right-1.5 top-1.5 grid h-7 w-7 place-items-center rounded-full bg-[var(--morado)]/10 text-[var(--morado)] hover:bg-[var(--morado)]/20">
          <X className="h-4 w-4" aria-hidden />
        </button>
      )}
    </div>
  );
}
