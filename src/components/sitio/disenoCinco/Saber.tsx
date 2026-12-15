import { Fragment, useEffect, useId, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, ChevronDown, ChevronRight, Lightbulb, ListTree, MapPin, Scale, Signpost } from 'lucide-react';
import { ESCALAS, NOMBRE_AREA, ORDEN_AREAS, type IdArea, type IdEscala } from './escalas';
import { NIVELES, cargar, nivelesDe, piezas, publicados, type Bloque, type Documento, type Nivel, type Pieza, type Seccion } from './saber';
import { EmblemaArea } from '../disenoTres/emblemas';

// ============================================================================
// DISEÑO 5: THE KNOWLEDGE OF AN AREA AT A SCALE (2026-12-15, Eugenio)
// ============================================================================
// Two pieces: «Aprendizajes», a call at the top of the area's panel that opens the three levels, and the reader, a whole page
// that takes the map's place while it is open (the map stays mounted and hidden, so coming back is instant). The
// reader is the page's URL too (`?escala=aldea&area=energia&nivel=esencial`), so a level can be shared and the
// browser's back button closes it.

const TINTAS_ORO = { '--morado': 'rgb(236 210 130)', '--amarillo': 'rgb(236 210 130 / 0.28)', '--verde': 'rgb(236 210 130 / 0.8)' } as CSSProperties;
export const tituloSaber = (escala: IdEscala, area: IdArea) => `${NOMBRE_AREA[area]} en ${ESCALAS.find(e => e.id === escala)!.de.replace(/^una? /, m => (m === 'una ' ? 'la ' : 'el '))}`;

/** One, two or three dots: how deep a level goes, at a glance. */
function Puntos({ n, claro }: { n: number; claro?: boolean }) {
  return (
    <span aria-hidden className="flex shrink-0 gap-[3px]">
      {[1, 2, 3].map(k => <span key={k} className={`h-2 w-2 rounded-full ${k <= n ? (claro ? 'bg-[rgb(236_210_130)]' : 'bg-[var(--morado)]') : (claro ? 'bg-white/20' : 'bg-slate-300')}`} />)}
    </span>
  );
}

/** The three documents of an area, fetched together when its panel opens (each is a few dozen kB). */
export function useDocumentos(escala: IdEscala, area: IdArea | null) {
  const [docs, setDocs] = useState<Partial<Record<Nivel, Documento>>>({});
  const [fallo, setFallo] = useState(false);
  useEffect(() => {
    setDocs({}); setFallo(false);
    if (!area) return;
    let vivo = true;
    for (const n of nivelesDe(escala, area)) {
      cargar(escala, area, n)?.then(d => { if (vivo) setDocs(x => ({ ...x, [n]: d })); }).catch(() => { if (vivo) setFallo(true); });
    }
    return () => { vivo = false; };
  }, [escala, area]);
  return { docs, fallo };
}

// ── In the panel ──
export function BloqueAprender({ escala, area, docs, abrir, abrirOtro, abierto = false }: {
  escala: IdEscala; area: IdArea; docs: Partial<Record<Nivel, Documento>>; abrir: (n: Nivel) => void;
  /** Open from the start: chosen in an area's diagram, the levels are what was asked for. */
  abierto?: boolean;
  /** Opens another scale and area's Esencial: Educación lists everything the network already has. */
  abrirOtro: (e: IdEscala, a: IdArea) => void;
}) {
  const niveles = nivelesDe(escala, area);
  const titulo = tituloSaber(escala, area);
  // Educación is where the Red de Conocimiento Ordenado lives: its panel shows what the network already holds.
  if (area === 'educacion' && !niveles.length) {
    const hay = publicados({ escalas: ESCALAS.map(e => e.id), areas: ORDEN_AREAS });
    return (
      <section aria-labelledby="red-t" className="mt-5 overflow-hidden rounded-3xl bg-[var(--noche)] text-white shadow-[0_10px_30px_-12px_rgb(30_22_62/0.6)]">
        <div className="px-4 pb-3 pt-4 sm:px-5">
          <p className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-[0.16em] text-[rgb(236_210_130)]"><BookOpen className="h-4 w-4" />Red de Conocimiento Ordenado</p>
          <h4 id="red-t" className="mt-1 text-lg font-black leading-snug">Lo que hay que saber de cada área, a cada escala, en tres niveles</h4>
          <p className="mt-1 text-[13px] leading-snug text-white/80">Lo esencial, lo profundo y la maestría. Ya se puede leer:</p>
        </div>
        <ul className="grid gap-px bg-white/10">
          {hay.map(({ escala: e, area: a }) => (
            <li key={`${e}/${a}`}>
              <button type="button" onClick={() => abrirOtro(e, a)}
                className="group flex min-h-[56px] w-full items-center gap-3 bg-[var(--noche)] px-4 py-3 text-left transition-colors hover:bg-[rgb(60_46_118)] sm:px-5">
                <span className="luz-oro h-9 w-9 shrink-0 rounded-full p-0.5 shadow-[0_0_0_1.5px_rgb(236_210_130/0.75)]" style={TINTAS_ORO}><EmblemaArea area={a} /></span>
                <span className="min-w-0 flex-1 text-[16px] font-black">{tituloSaber(e, a)}</span>
                <ChevronRight className="h-5 w-5 shrink-0 text-white/60 transition-transform group-hover:translate-x-0.5 group-hover:text-white" />
              </button>
            </li>
          ))}
        </ul>
      </section>
    );
  }
  if (!niveles.length) {
    return (
      <div className="mt-5 flex items-start gap-3 rounded-3xl border border-dashed border-slate-300 bg-slate-50/70 p-4">
        <BookOpen className="mt-0.5 h-5 w-5 shrink-0 text-slate-400" />
        <p className="text-[14px] leading-snug text-slate-600">
          <span className="font-black text-slate-700">Aprendizajes · en preparación.</span> Estamos escribiendo lo esencial, lo profundo y la maestría de {titulo.charAt(0).toLowerCase() + titulo.slice(1)}.
        </p>
      </div>
    );
  }
  // 2026-12-15 (11:39), Eugenio: «llamarlo aprendizajes… que sea un botón colapsado, que no indique los niveles de
  // aprendizaje, sino que sea como un llamado… y ahí te dice los niveles». Closed, one call; open, the three levels.
  return (
    <Desplegable inicial={abierto} icono={<BookOpen className="h-5 w-5" />} titulo="Aprendizajes" texto={`Lo que hay que saber de ${titulo.charAt(0).toLowerCase() + titulo.slice(1)} para decidir bien`}>
      <ul className="grid gap-px bg-white/10">
        {NIVELES.map(n => {
          const d = docs[n.id];
          if (!niveles.includes(n.id)) return (
            <li key={n.id} data-nivel={n.id} className="flex min-h-[56px] items-center gap-3 bg-[var(--noche)] px-4 py-3 sm:px-5">
              <Puntos n={n.puntos} claro />
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline gap-2"><span className="text-[16px] font-black text-white/75">{n.nombre}</span><span className="text-[13px] font-semibold text-white/60">en preparación</span></span>
                <span className="mt-0.5 block text-[13px] leading-snug text-white/60">{n.para}</span>
              </span>
            </li>
          );
          return (
            <li key={n.id}>
              <button type="button" onClick={() => abrir(n.id)} data-nivel={n.id}
                className="group flex min-h-[64px] w-full items-center gap-3 bg-[var(--noche)] px-4 py-3 text-left transition-colors hover:bg-[rgb(60_46_118)] focus-visible:bg-[rgb(60_46_118)] focus-visible:outline-none sm:px-5">
                <Puntos n={n.puntos} claro />
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline gap-2">
                    <span className="text-[16px] font-black">{n.nombre}</span>
                    <span className="text-[13px] font-semibold text-white/70">{d ? `${d.minutos} min de lectura` : ' '}</span>
                  </span>
                  <span className="mt-0.5 block text-[13px] leading-snug text-white/80">{n.para}</span>
                </span>
                <ChevronRight className="h-5 w-5 shrink-0 text-white/60 transition-transform group-hover:translate-x-0.5 group-hover:text-white" />
              </button>
            </li>
          );
        })}
      </ul>
    </Desplegable>
  );
}

/** A call in night purple that opens in place: the pattern of the area's menu. */
export function Desplegable({ icono, titulo, texto, children, inicial = false }: { icono: ReactNode; titulo: string; texto: string; children: ReactNode; inicial?: boolean }) {
  const [abierto, setAbierto] = useState(inicial);
  const id = useId();
  return (
    <section className="mt-4 overflow-hidden rounded-2xl bg-[var(--noche)] text-white shadow-[0_10px_30px_-12px_rgb(30_22_62/0.6)]">
      <button type="button" onClick={() => setAbierto(a => !a)} aria-expanded={abierto} aria-controls={id} data-desplegable={titulo}
        className="group flex min-h-[52px] w-full items-center gap-3 px-3.5 py-2.5 text-left transition-colors hover:bg-[rgb(60_46_118)] sm:px-4">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[rgb(252_228_56)] text-[rgb(30_24_60)] [&>svg]:h-4 [&>svg]:w-4">{icono}</span>
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] font-black leading-tight">{titulo}</span>
          <span className="mt-0.5 block text-[12px] leading-snug text-white/80">{texto}</span>
        </span>
        <ChevronDown className={`h-5 w-5 shrink-0 text-white/70 transition-transform ${abierto ? 'rotate-180' : ''}`} />
      </button>
      <div id={id} hidden={!abierto} className="border-t border-white/10">{children}</div>
    </section>
  );
}

// ── Inline text ──
function Texto({ s, fuentes }: { s: string; fuentes: Set<number> }) {
  const p = useMemo(() => piezas(s), [s]);
  return <>{p.map((x, i) => <TrozoTexto key={i} p={x} fuentes={fuentes} />)}</>;
}
function TrozoTexto({ p, fuentes }: { p: Pieza; fuentes: Set<number> }): ReactNode {
  switch (p.t) {
    case 'txt': return p.v;
    case 'b': return <strong className="font-bold text-slate-900">{p.hijos.map((x, i) => <TrozoTexto key={i} p={x} fuentes={fuentes} />)}</strong>;
    case 'i': return <em>{p.hijos.map((x, i) => <TrozoTexto key={i} p={x} fuentes={fuentes} />)}</em>;
    case 'a': return <a href={p.href} target="_blank" rel="noopener noreferrer" className="font-semibold text-[var(--morado)] underline decoration-[rgb(91_70_170/0.35)] underline-offset-2 hover:decoration-[var(--morado)]">{p.hijos.map((x, i) => <TrozoTexto key={i} p={x} fuentes={fuentes} />)}</a>;
    case 'cita': return (
      <sup className="ml-0.5 whitespace-nowrap text-[0.72em] font-bold">
        {p.ns.map((n, i) => (
          <Fragment key={n}>
            {i > 0 && ','}
            {fuentes.has(n)
              ? <a href={`#fuente-${n}`} onClick={e => { e.preventDefault(); irA(`fuente-${n}`); }} aria-label={`Fuente ${n}`} className="text-[var(--morado)] no-underline hover:underline">[{n}]</a>
              : <span className="text-slate-400">[{n}]</span>}
          </Fragment>
        ))}
      </sup>
    );
  }
}
function irA(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  if (id.startsWith('fuente-')) { el.classList.add('bg-amber-100'); window.setTimeout(() => el.classList.remove('bg-amber-100'), 1600); }
}

function Bloques({ bloques, fuentes, tono }: { bloques: Bloque[]; fuentes: Set<number>; tono: 'normal' | 'decidir' }) {
  return (
    <>
      {bloques.map((b, i) => {
        switch (b.t) {
          case 'p': return <p key={i} className="mt-4 first:mt-0"><Texto s={b.texto} fuentes={fuentes} /></p>;
          case 'h3': return <h4 key={i} className="mt-7 text-[19px] font-black leading-snug text-slate-900 first:mt-0"><Texto s={b.texto} fuentes={fuentes} /></h4>;
          case 'idea': return (
            <aside key={i} className="my-6 rounded-2xl border-l-4 border-[var(--morado)] bg-[rgb(246_243_252)] px-5 py-4">
              <p className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-[var(--morado)]"><Lightbulb className="h-4 w-4" />Idea clave</p>
              <p className="mt-1 text-[18px] font-semibold leading-snug text-slate-900"><Texto s={b.texto} fuentes={fuentes} /></p>
            </aside>
          );
          case 'ul':
          case 'ol': {
            const Lista = b.t === 'ol' ? 'ol' : 'ul';
            return (
              <Lista key={i} start={b.t === 'ol' ? b.desde : undefined} className={`mt-4 space-y-2.5 first:mt-0 ${b.t === 'ol' ? 'list-decimal pl-6 marker:font-black marker:text-[var(--morado)]' : ''}`}>
                {b.items.map((it, k) => (
                  <li key={k} className={b.t === 'ul' ? `relative pl-6 ${tono === 'decidir' ? 'rounded-2xl bg-white p-4 pl-11 shadow-sm ring-1 ring-[rgb(91_70_170/0.12)]' : ''}` : 'pl-1'}>
                    {b.t === 'ul' && (tono === 'decidir'
                      ? <Signpost aria-hidden className="absolute left-4 top-[18px] h-[18px] w-[18px] text-[var(--morado)]" />
                      : <span aria-hidden className="absolute left-1.5 top-[0.62em] h-2 w-2 rounded-full bg-[rgb(201_168_64)]" />)}
                    <Texto s={it} fuentes={fuentes} />
                  </li>
                ))}
              </Lista>
            );
          }
          case 'tabla': return (
            <div key={i} className="my-6 overflow-x-auto rounded-2xl border border-slate-200">
              <table className="w-full min-w-[480px] border-collapse text-left text-[15px] leading-snug">
                <thead className="bg-[rgb(250_246_236)]">
                  <tr>{b.cabecera.map((c, k) => <th key={k} scope="col" className="border-b border-slate-200 px-3.5 py-2.5 font-black text-slate-900"><Texto s={c} fuentes={fuentes} /></th>)}</tr>
                </thead>
                <tbody>
                  {b.filas.map((f, k) => (
                    <tr key={k} className="even:bg-slate-50/70">
                      {f.map((c, j) => j === 0
                        ? <th key={j} scope="row" className="border-t border-slate-100 px-3.5 py-2.5 align-top font-bold text-slate-900"><Texto s={c} fuentes={fuentes} /></th>
                        : <td key={j} className="border-t border-slate-100 px-3.5 py-2.5 align-top text-slate-700"><Texto s={c} fuentes={fuentes} /></td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }
      })}
    </>
  );
}

function SeccionLector({ s, n, fuentes }: { s: Seccion; n: number; fuentes: Set<number> }) {
  const caja = s.tipo === 'ejemplo'
    ? { borde: 'rounded-[28px] border border-[rgb(236_210_130)] bg-[rgb(250_246_234)] p-5 sm:p-8', etiqueta: <><MapPin className="h-4 w-4" />Un caso real</> }
    : s.tipo === 'espana'
      ? { borde: 'rounded-[28px] border border-slate-200 bg-slate-50 p-5 sm:p-8', etiqueta: <><Scale className="h-4 w-4" />Lo particular de España</> }
      : s.tipo === 'decidir'
        ? { borde: 'rounded-[28px] bg-[rgb(242_238_250)] p-5 sm:p-8', etiqueta: <><Signpost className="h-4 w-4" />Las decisiones</> }
        : null;
  return (
    <section id={s.id} aria-labelledby={`${s.id}-t`} className={`scroll-mt-24 ${caja ? `mt-12 ${caja.borde}` : 'mt-12'}`}>
      {caja && <p className="mb-1 flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-[var(--morado)]">{caja.etiqueta}</p>}
      <h3 id={`${s.id}-t`} className="flex items-baseline gap-3 text-[26px] font-black leading-tight tracking-tight text-slate-900 sm:text-[30px]">
        {!caja && <span aria-hidden className="text-[15px] font-black tabular-nums text-[rgb(201_168_64)]">{String(n).padStart(2, '0')}</span>}
        <span>{s.titulo}</span>
      </h3>
      <div className="mt-4"><Bloques bloques={s.bloques} fuentes={fuentes} tono={s.tipo === 'decidir' ? 'decidir' : 'normal'} /></div>
    </section>
  );
}

// ── The reader ──
export function Lector({ escala, area, nivel, docs, fallo, cambiar, cerrar, participa, estilo }: {
  escala: IdEscala; area: IdArea; nivel: Nivel; docs: Partial<Record<Nivel, Documento>>; fallo: boolean;
  cambiar: (n: Nivel) => void; cerrar: () => void; participa: string | null; estilo?: CSSProperties;
}) {
  const doc = docs[nivel];
  const disponibles = NIVELES.filter(n => nivelesDe(escala, area).includes(n.id));
  const i = disponibles.findIndex(n => n.id === nivel);
  const siguiente = disponibles[i + 1] || null;
  const def = ESCALAS.find(e => e.id === escala)!;
  const titulo = doc?.titulo || tituloSaber(escala, area);
  const raiz = useRef<HTMLDivElement>(null);
  const fuentes = useMemo(() => new Set((doc?.fuentes || []).map(f => f.n)), [doc]);
  const generales = doc?.secciones.filter(s => s.titulo && s.tipo === 'normal') || [];
  const indice = doc?.secciones.filter(s => s.titulo) || [];
  const [activa, setActiva] = useState<string | null>(null);

  // The page opens at its top, and again whenever the level changes.
  useEffect(() => { raiz.current?.scrollIntoView({ block: 'start' }); }, [nivel]);
  // The tab's title names the text while it is open, and gives the page its own title back when it closes.
  const tituloPagina = useRef(typeof document !== 'undefined' ? document.title : '');
  useEffect(() => { document.title = `${titulo} · ${NIVELES.find(n => n.id === nivel)!.nombre}`; }, [titulo, nivel]);
  useEffect(() => { const antes = tituloPagina.current; return () => { document.title = antes; }; }, []);
  // The section being read, lit in the index.
  useEffect(() => {
    if (!doc) return;
    const els = indice.map(s => document.getElementById(s.id)).filter(Boolean) as HTMLElement[];
    const o = new IntersectionObserver(es => {
      const vis = es.filter(e => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
      if (vis[0]) setActiva(vis[0].target.id);
    }, { rootMargin: '-90px 0px -60% 0px' });
    els.forEach(e => o.observe(e));
    return () => o.disconnect();
  }, [doc]); // eslint-disable-line react-hooks/exhaustive-deps

  const Niveles = ({ claro }: { claro?: boolean }) => (
    <div role="tablist" aria-label="Nivel" className={`grid grid-cols-3 gap-1 rounded-2xl p-1 ${claro ? 'bg-white/10' : 'bg-slate-100'}`}>
      {NIVELES.map(n => {
        const act = n.id === nivel, hay = disponibles.some(x => x.id === n.id);
        if (!hay) return (
          <span key={n.id} role="tab" aria-selected={false} aria-disabled="true" data-nivel={n.id}
            className={`flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-xl px-2 py-1.5 text-center ${claro ? 'text-white/60' : 'text-slate-500'}`}>
            <span className="text-[14px] font-black leading-none sm:text-[15px]">{n.nombre}</span>
            <span className="text-[11px] font-semibold leading-none">en preparación</span>
          </span>
        );
        return (
          <button key={n.id} type="button" role="tab" aria-selected={act} onClick={() => cambiar(n.id)} data-nivel={n.id}
            className={`flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-xl px-2 py-1.5 text-center transition-colors ${act
              ? (claro ? 'bg-[rgb(252_228_56)] text-[rgb(30_24_60)]' : 'bg-[var(--morado)] text-white')
              : (claro ? 'text-white hover:bg-white/10' : 'text-slate-700 hover:bg-white')}`}>
            <span className="text-[14px] font-black leading-none sm:text-[15px]">{n.nombre}</span>
            <span className={`text-[11px] font-semibold leading-none ${act ? 'opacity-80' : 'opacity-70'}`}>{docs[n.id] ? `${docs[n.id]!.minutos} min` : ' '}</span>
          </button>
        );
      })}
    </div>
  );

  return (
    <div ref={raiz} data-saber={`${escala}/${area}/${nivel}`} style={estilo} className="ml-[calc(50%-50vw)] w-screen scroll-mt-[72px] bg-white">
      {/* The title, on the night purple of the map's panel */}
      <header className="relative overflow-hidden bg-[var(--noche)] text-white">
        <div aria-hidden className="pointer-events-none absolute inset-0" style={{ background: 'radial-gradient(ellipse at 85% 10%, rgb(82 64 150 / 0.9) 0%, rgb(46 34 92 / 0) 60%)' }} />
        <div className="relative mx-auto max-w-6xl px-5 pb-7 pt-5 sm:px-8 sm:pb-9">
          <button type="button" onClick={cerrar} className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-white/10 px-4 text-[14px] font-black transition-colors hover:bg-white/20">
            <ArrowLeft className="h-4 w-4" />Volver al mapa
          </button>
          <div className="mt-6 flex items-start gap-4 sm:gap-5">
            <span className="luz-oro hidden h-16 w-16 shrink-0 rounded-full p-1.5 shadow-[0_0_0_1.5px_rgb(236_210_130/0.75)] sm:block" style={TINTAS_ORO}><EmblemaArea area={area} /></span>
            <div className="min-w-0">
              <p className="text-[11px] font-black uppercase tracking-[0.16em] text-[rgb(236_210_130)]">Aprendizajes · {def.nombre} · {def.personas}</p>
              <h2 className="mt-1 text-[32px] font-black leading-[1.05] tracking-tight sm:text-[44px]">{titulo}</h2>
              {doc?.resumen && <p className="mt-3 max-w-3xl text-[17px] leading-snug text-[rgb(226_220_240)] sm:text-[19px]">{doc.resumen}</p>}
            </div>
          </div>
          <div className="mt-6 max-w-xl"><Niveles claro /></div>
          <p className="mt-2 max-w-xl text-[13px] leading-snug text-white/75">{NIVELES.find(n => n.id === nivel)!.para}</p>
        </div>
      </header>

      <div className="mx-auto grid max-w-6xl gap-x-12 px-5 pb-20 pt-8 sm:px-8 lg:grid-cols-[220px_minmax(0,1fr)]">
        {/* The index, beside the text on wide screens */}
        <nav aria-label="En esta página" className="hidden lg:block">
          <div className="sticky top-[92px] max-h-[calc(100vh-110px)] overflow-y-auto pb-6">
            <p className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-slate-500"><ListTree className="h-4 w-4" />En esta página</p>
            <ol className="mt-3 space-y-0.5 border-l border-slate-200">
              {indice.map(s => (
                <li key={s.id}>
                  <button type="button" onClick={() => irA(s.id)} aria-current={activa === s.id ? 'location' : undefined}
                    className={`-ml-px block w-full border-l-2 py-1.5 pl-3 text-left text-[13.5px] leading-snug transition-colors ${activa === s.id ? 'border-[var(--morado)] font-black text-[var(--morado)]' : 'border-transparent font-semibold text-slate-600 hover:text-slate-900'}`}>
                    {s.titulo}
                  </button>
                </li>
              ))}
              {doc && doc.fuentes.length > 0 && (
                <li><button type="button" onClick={() => irA('s-fuentes')} className="-ml-px block w-full border-l-2 border-transparent py-1.5 pl-3 text-left text-[13.5px] font-semibold text-slate-600 hover:text-slate-900">Fuentes ({doc.fuentes.length})</button></li>
              )}
            </ol>
          </div>
        </nav>

        <article className="min-w-0 max-w-[720px] text-[17.5px] leading-[1.7] text-slate-700">
          {!doc && !fallo && <div className="space-y-3 py-6" aria-busy="true">{[92, 100, 84, 96, 70].map((w, k) => <div key={k} className="h-4 animate-pulse rounded bg-slate-100" style={{ width: `${w}%` }} />)}</div>}
          {!doc && fallo && <p className="rounded-2xl bg-amber-50 p-5 text-[15px] text-amber-900">No se ha podido cargar este texto. Vuelve a intentarlo en un momento.</p>}
          {doc && (
            <>
              {/* The index, folded, on phones */}
              <details className="mb-2 rounded-2xl border border-slate-200 lg:hidden">
                <summary className="flex min-h-[48px] cursor-pointer items-center gap-2 px-4 text-[14px] font-black text-slate-800"><ListTree className="h-4 w-4 text-[var(--morado)]" />En esta página · {indice.length} partes</summary>
                <ol className="border-t border-slate-100 px-2 py-2">
                  {indice.map(s => (
                    <li key={s.id}><button type="button" onClick={() => irA(s.id)} className="block min-h-[40px] w-full rounded-lg px-2 text-left text-[15px] font-semibold text-slate-700 hover:bg-slate-50">{s.titulo}</button></li>
                  ))}
                </ol>
              </details>
              {doc.secciones.filter(s => !s.titulo && s.bloques.length).map(s => <div key={s.id} className="mt-6"><Bloques bloques={s.bloques} fuentes={fuentes} tono="normal" /></div>)}
              {doc.secciones.filter(s => s.titulo).map(s => <SeccionLector key={s.id} s={s} n={generales.indexOf(s) + 1} fuentes={fuentes} />)}

              {doc.fuentes.length > 0 && (
                <section id="s-fuentes" aria-labelledby="s-fuentes-t" className="mt-14 scroll-mt-24 border-t border-slate-200 pt-8">
                  <h3 id="s-fuentes-t" className="text-[22px] font-black text-slate-900">Fuentes</h3>
                  <p className="mt-1 text-[14px] leading-snug text-slate-500">Cada número entre corchetes del texto lleva aquí. Lo hemos comprobado contra la fuente; si ves un error, dínoslo.</p>
                  <ol className="mt-4 space-y-2 text-[14.5px] leading-snug text-slate-600">
                    {doc.fuentes.map(f => (
                      <li key={f.n} id={`fuente-${f.n}`} className="flex scroll-mt-24 gap-3 rounded-lg px-2 py-1 transition-colors duration-700">
                        <span className="w-7 shrink-0 text-right font-black tabular-nums text-slate-400">{f.n}</span>
                        <span className="min-w-0 [overflow-wrap:anywhere]"><Texto s={f.texto} fuentes={fuentes} /></span>
                      </li>
                    ))}
                  </ol>
                </section>
              )}

              {/* What comes next */}
              <div className="mt-12 grid gap-3 sm:grid-cols-2">
                {siguiente ? (
                  <button type="button" onClick={() => cambiar(siguiente.id)}
                    className="group flex min-h-[88px] items-center gap-4 rounded-3xl bg-[var(--noche)] p-5 text-left text-white transition-colors hover:bg-[rgb(60_46_118)] sm:col-span-2">
                    <Puntos n={siguiente.puntos} claro />
                    <span className="min-w-0 flex-1">
                      <span className="block text-[12px] font-black uppercase tracking-wider text-[rgb(236_210_130)]">Siguiente nivel</span>
                      <span className="block text-[20px] font-black">{siguiente.nombre}{docs[siguiente.id] ? <span className="ml-2 text-[14px] font-semibold text-white/70">{docs[siguiente.id]!.minutos} min</span> : null}</span>
                      <span className="block text-[14px] leading-snug text-white/80">{siguiente.para}</span>
                    </span>
                    <ArrowRight className="h-6 w-6 shrink-0 transition-transform group-hover:translate-x-1" />
                  </button>
                ) : null}
                <button type="button" onClick={cerrar} className="flex min-h-[56px] items-center justify-center gap-2 rounded-2xl border-[1.5px] border-[var(--morado)] px-5 text-[15px] font-black text-[var(--morado)] transition-colors hover:bg-[rgb(250_246_236)]">
                  <ArrowLeft className="h-4 w-4" />Volver al mapa y a las soluciones
                </button>
                {participa && (
                  <a href={participa} className="flex min-h-[56px] items-center justify-center rounded-2xl bg-[rgb(250_246_236)] px-5 text-center text-[15px] font-black text-slate-800 transition-colors hover:bg-[rgb(244_236_214)]">
                    ¿Sabes de esto? Ayúdanos a mejorarlo
                  </a>
                )}
              </div>
            </>
          )}
        </article>
      </div>
    </div>
  );
}
