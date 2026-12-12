import { useLayoutEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Heart, HeartHandshake, Lightbulb, Sparkles } from 'lucide-react';
import { DibujoAmor, type SeleccionAmor } from '../components/piramides/DibujoAmor';
import { AMOR_POR_DEFECTO, ACENTOS_AMOR, FORMA_PASOS, ORDEN_FILAS, bloqueDe, limpiarAmor, type ContenidoAmor } from '../components/piramides/amor';
import { usePiramide } from '../components/piramides/usePiramide';
import { EditorPiramide, type Campo } from '../components/piramides/Editor';
import { MarcoPiramide, SERIF } from '../components/piramides/Marco';
import { SeisPreguntas } from '../components/piramides/SeisPreguntas';
import { BotonOscuro } from '../components/conciencia/botones';
import { cn } from '../utils/cn';

// ============================================================================
// LA PIRÁMIDE DEL AMOR (2026-12-12, Eugenio)
// ============================================================================
// «Crea un nuevo proyecto dentro de la rama de innovación en conciencia, con su propia URL dentro de
// luzhumanidad.com, sobre la "Pirámide del Amor"… En la base, el amor propio, dividido en tres escalones:
// cuestionamiento propio, aceptación propia y amor propio. Luego, lo mismo del prójimo… flechas por fuera,
// curvas, que te indican qué tienes que aplicar para subir.» And, the same morning: «que la pirámide del amor
// propio sea un espejo de la del amor al prójimo… que se entienda que para amar al prójimo tienes que amarte a
// ti mismo, y para amarte a ti mismo tienes que amar al prójimo… quiero poder editar el contenido desde mi
// cuenta… una escalera de colores… que se apague y se encienda el color con un botón». And: clicking the base
// opens the six questions of self-questioning (who, how, when, where, with whom, what for you are).
//
// The page of the project (`config.aplicacion` = 'piramide-amor', migration 0259, slug
// `conciencia/piramide-del-amor`), under the site bar. Its content is `config.piramide` of the page, edited
// here by whoever can edit the page (components/piramides/Editor.tsx, PUT /api/piramides/:pagina).

const TONO = {
  propio: { chip: 'bg-pink-400/15 text-pink-100 ring-pink-300/40', borde: 'border-pink-300/30', texto: 'text-pink-200' },
  projimo: { chip: 'bg-violet-400/15 text-violet-100 ring-violet-300/40', borde: 'border-violet-300/30', texto: 'text-violet-200' },
} as const;

const ESCALON: Campo[] = [
  { tipo: 'texto', k: 'nombre', etiqueta: 'Nombre' },
  { tipo: 'texto', k: 'lema', etiqueta: 'Frase corta (bajo el nombre)' },
  { tipo: 'parrafo', k: 'texto', etiqueta: 'Explicación' },
  { tipo: 'lineas', k: 'frases', etiqueta: 'Lo que uno se dice' },
  { tipo: 'parrafo', k: 'consejo', etiqueta: 'Consejo (déjalo vacío si no hay)' },
];
/** Every text of the page, for the editor. */
const ESQUEMA: Campo[] = [
  { tipo: 'texto', k: 'titulo', etiqueta: 'Título' },
  { tipo: 'texto', k: 'subtitulo', etiqueta: 'Línea bajo el título' },
  { tipo: 'parrafo', k: 'intro', etiqueta: 'Introducción' },
  {
    tipo: 'objeto', k: 'bloques', etiqueta: 'Las dos mitades', campos: [
      { tipo: 'objeto', k: 'propio', etiqueta: 'Abajo: amor propio', campos: [{ tipo: 'texto', k: 'nombre', etiqueta: 'Nombre' }, { tipo: 'texto', k: 'texto', etiqueta: 'Descripción' }] },
      { tipo: 'objeto', k: 'projimo', etiqueta: 'Arriba: amor al prójimo', campos: [{ tipo: 'texto', k: 'nombre', etiqueta: 'Nombre' }, { tipo: 'texto', k: 'texto', etiqueta: 'Descripción' }] },
    ],
  },
  { tipo: 'fijos', k: 'escalones', etiqueta: 'Los seis escalones', titulo: (v, i) => `${i + 1}. ${v?.nombre || ''}`, campos: ESCALON },
  {
    tipo: 'fijos', k: 'pasos', etiqueta: 'Las flechas (qué hace falta para subir)',
    titulo: (_v, i) => `${AMOR_POR_DEFECTO.escalones[FORMA_PASOS[i].desde].nombre} → ${AMOR_POR_DEFECTO.escalones[FORMA_PASOS[i].hasta].nombre}`,
    campos: [{ tipo: 'lineas', k: 'ingredientes', etiqueta: 'Ingredientes' }, { tipo: 'parrafo', k: 'texto', etiqueta: 'Explicación' }],
  },
  {
    tipo: 'objeto', k: 'centro', etiqueta: 'El centro (los dos amores)', campos: [
      { tipo: 'texto', k: 'subir', etiqueta: 'Flecha de la izquierda (de amor propio a amor al prójimo)' },
      { tipo: 'texto', k: 'bajar', etiqueta: 'Flecha de la derecha (de amor al prójimo a amor propio)' },
      { tipo: 'parrafo', k: 'texto', etiqueta: 'Explicación' },
    ],
  },
  {
    tipo: 'objeto', k: 'seis', etiqueta: 'Las seis preguntas del cuestionamiento propio', campos: [
      { tipo: 'texto', k: 'titulo', etiqueta: 'Título' },
      { tipo: 'parrafo', k: 'intro', etiqueta: 'Introducción' },
      {
        tipo: 'fijos', k: 'preguntas', etiqueta: 'Las seis', titulo: (v) => `${v?.numero || ''} ${v?.titulo || ''}`, campos: [
          { tipo: 'texto', k: 'numero', etiqueta: 'Número' },
          { tipo: 'texto', k: 'titulo', etiqueta: 'Ser consciente de…' },
          { tipo: 'parrafo', k: 'lema', etiqueta: 'Tu frase' },
          { tipo: 'parrafo', k: 'texto', etiqueta: 'Explicación' },
          { tipo: 'texto', k: 'listaTitulo', etiqueta: 'Título de la lista' },
          { tipo: 'lista', k: 'lista', etiqueta: 'Lista', titulo: (v) => v?.nombre || '(sin nombre)', nuevo: () => ({ nombre: '', texto: '' }),
            campos: [{ tipo: 'texto', k: 'nombre', etiqueta: 'Nombre' }, { tipo: 'parrafo', k: 'texto', etiqueta: 'Texto' }] },
          { tipo: 'lista', k: 'preguntas', etiqueta: 'Preguntas y respuestas', titulo: (v) => v?.pregunta || '(sin pregunta)', nuevo: () => ({ pregunta: '', respuesta: '' }),
            campos: [{ tipo: 'texto', k: 'pregunta', etiqueta: 'Pregunta' }, { tipo: 'parrafo', k: 'respuesta', etiqueta: 'Respuesta' }] },
        ],
      },
    ],
  },
];

export default function PiramideAmor({ inicio = 'https://luzhumanidad.com', pagina }: { inicio?: string; pagina?: { id: string; config?: any } | null }) {
  const p = usePiramide<ContenidoAmor>(pagina, limpiarAmor);
  const c = p.contenido;
  const [sel, setSel] = useState<SeleccionAmor>({ tipo: 'escalon', i: 0 });
  const [seisAbierta, setSeisAbierta] = useState<number | null>(null);
  const caja = useRef<HTMLDivElement>(null);
  const [compacta, setCompacta] = useState(false);

  useLayoutEffect(() => {
    const el = caja.current;
    if (!el) return;
    const medir = () => setCompacta(el.clientWidth < 720);
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const elegir = (s: SeleccionAmor) => {
    setSel(s);
    if (compacta) window.setTimeout(() => document.getElementById('detalle-piramide')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 30);
  };
  const verSeis = (i: number | null = 0) => {
    setSeisAbierta(i);
    window.setTimeout(() => document.getElementById('seis-preguntas')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 30);
  };
  const enlaceTeoria = `${inicio === '/' ? '' : inicio}/conciencia-del-ser-humano/teoria-sintergica`;
  const enlaceEscalera = `${inicio === '/' ? '' : inicio}/conciencia/escalera-de-la-consciencia`;
  const coloresSeis = p.color ? c.colores.escalones.map(t => t.arriba).slice(0, 6) : null;

  return (
    <MarcoPiramide titulo={c.titulo} subtitulo={c.subtitulo} intro={c.intro} color={p.color} cambiarColor={p.cambiarColor}
      puedeEditar={p.puedeEditar} editando={p.editando} editar={p.editar}
      aviso={p.estado === 'guardado' ? 'Guardado. Ya lo ve todo el mundo.' : undefined}
      pie={<>
        {c.titulo} es un proyecto del área de conciencia de Luz &amp; Humanidad. En la misma área:{' '}
        <a href={enlaceEscalera} className="text-amber-200 hover:underline">la escalera de la consciencia</a> y{' '}
        <a href={enlaceTeoria} className="text-amber-200 hover:underline">la teoría sintérgica de Jacobo Grinberg</a>.
      </>}>
      <main className="mx-auto max-w-[1500px] px-3 py-6 sm:px-4">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
          <div ref={caja} className="rounded-3xl border border-white/10 bg-slate-900/40 p-2 sm:p-4">
            <DibujoAmor contenido={c} seleccion={sel} onSeleccion={elegir} compacta={compacta} color={p.color} />
            <p className="mx-auto max-w-2xl pb-2 text-center text-sm italic leading-snug text-rose-100/90">{c.centro.texto}</p>
            <p className="pb-1 text-center text-xs text-slate-400">Pincha un escalón, una flecha o el corazón para leerlo.</p>
          </div>
          <Detalle c={c} sel={sel} onSeleccion={setSel} verSeis={() => verSeis(0)} />
        </div>

        <SeisPreguntas seis={c.seis} abierta={seisAbierta} onAbrir={setSeisAbierta} colores={coloresSeis} />

        {/* The whole pyramid, in words */}
        <section aria-labelledby="camino" className="mx-auto mt-14 max-w-3xl">
          <h2 id="camino" className="text-center text-2xl text-white sm:text-3xl" style={SERIF}>Los dos caminos que se encuentran</h2>
          <p className="mt-2 text-center text-sm text-slate-400">Desde fuera hacia el centro: hacia uno mismo y hacia el otro.</p>
          {(['propio', 'projimo'] as const).map(b => {
            const idx = b === 'propio' ? [0, 1, 2] : [3, 4, 5];
            const t = TONO[b];
            return (
              <div key={b} className="mt-8">
                <h3 className={cn('mb-3 text-sm font-semibold uppercase tracking-widest', t.texto)}>
                  {c.bloques[b].nombre} · <span className="normal-case tracking-normal text-slate-400">{c.bloques[b].texto}</span>
                </h3>
                <ol className="space-y-3">
                  {idx.map(i => {
                    const e = c.escalones[i];
                    const k = FORMA_PASOS.findIndex(fp => fp.desde === i);
                    return (
                      <li key={i}>
                        <div className={cn('rounded-2xl border bg-white/[0.04] p-4', t.borde)}>
                          <h4 className="text-lg font-semibold text-white">{e.nombre}</h4>
                          <p className={cn('text-sm italic', t.texto)}>{e.lema}</p>
                          <p className="mt-2 text-[15px] leading-relaxed text-slate-300">{e.texto}</p>
                          {e.consejo && <Consejo texto={e.consejo} />}
                          {i === 0 && (
                            <BotonOscuro onClick={() => verSeis(0)} className="mt-2 text-xs text-amber-100">Las seis preguntas ↓</BotonOscuro>
                          )}
                        </div>
                        {k >= 0 && (
                          <div className={cn('ml-6 flex items-center gap-2 border-l-2 border-dashed py-3 pl-4 text-sm',
                            FORMA_PASOS[k].lado === 'izq' ? 'border-teal-300/50 text-teal-100' : 'border-amber-300/50 text-amber-100')}>
                            <ArrowDown className="h-4 w-4 shrink-0" aria-hidden />
                            <span>Para pasar al siguiente: <b>{c.pasos[k].ingredientes.join(' · ')}</b></span>
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ol>
              </div>
            );
          })}
          <div className="mt-8 flex items-start gap-3 rounded-2xl border border-rose-200/30 bg-rose-300/10 p-4 text-[15px] leading-relaxed text-rose-50">
            <Heart className="mt-0.5 h-5 w-5 shrink-0 text-rose-200" aria-hidden /> {c.centro.texto}
          </div>
        </section>
      </main>

      {p.borrador && (
        <EditorPiramide<ContenidoAmor> borrador={p.borrador} setBorrador={p.setBorrador} esquema={ESQUEMA} porDefecto={AMOR_POR_DEFECTO}
          nombresEscalones={p.borrador.escalones.map(e => e.nombre)} ordenFilas={ORDEN_FILAS} acentos={ACENTOS_AMOR}
          guardar={p.guardar} descartar={p.descartar} estado={p.estado} error={p.error} />
      )}
    </MarcoPiramide>
  );
}

function Consejo({ texto }: { texto: string }) {
  return (
    <p className="mt-3 flex gap-2 rounded-xl border border-amber-300/30 bg-amber-300/10 p-3 text-sm leading-relaxed text-amber-50">
      <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-amber-200" aria-hidden /> {texto}
    </p>
  );
}

/** What the selected step, arrow or the centre means, with buttons to move around the pyramid. */
function Detalle({ c, sel, onSeleccion, verSeis }: { c: ContenidoAmor; sel: SeleccionAmor; onSeleccion(s: SeleccionAmor): void; verSeis(): void }) {
  const base = 'scroll-mt-4 rounded-3xl border bg-slate-900/70 p-5 lg:sticky lg:top-20';
  if (sel.tipo === 'centro') {
    return (
      <aside id="detalle-piramide" aria-live="polite" className={cn(base, 'border-rose-200/40')}>
        <p className="text-xs uppercase tracking-widest text-slate-400">El centro</p>
        <h2 className="mt-1 text-2xl text-white" style={SERIF}>{c.escalones[2].nombre} ⇄ {c.escalones[5].nombre}</h2>
        <div className="mt-4 space-y-2 text-sm">
          <p className="flex items-center gap-2 text-rose-100"><ArrowUp className="h-4 w-4" aria-hidden /> {c.centro.subir}</p>
          <p className="flex items-center gap-2 text-rose-100"><ArrowDown className="h-4 w-4" aria-hidden /> {c.centro.bajar}</p>
        </div>
        <p className="mt-4 text-[15px] leading-relaxed text-slate-200">{c.centro.texto}</p>
        <div className="mt-5 flex flex-wrap justify-between gap-2">
          <BotonOscuro onClick={() => onSeleccion({ tipo: 'escalon', i: 2 })} className="text-xs">{c.escalones[2].nombre}</BotonOscuro>
          <BotonOscuro onClick={() => onSeleccion({ tipo: 'escalon', i: 5 })} className="text-xs">{c.escalones[5].nombre}</BotonOscuro>
        </div>
      </aside>
    );
  }
  if (sel.tipo === 'paso') {
    const forma = FORMA_PASOS[sel.i], datos = c.pasos[sel.i];
    const de = c.escalones[forma.desde], a = c.escalones[forma.hasta];
    const izq = forma.lado === 'izq';
    const Icono = izq ? HeartHandshake : Sparkles;
    return (
      <aside id="detalle-piramide" aria-live="polite" className={cn(base, izq ? 'border-teal-300/40' : 'border-amber-300/40')}>
        <p className="text-xs uppercase tracking-widest text-slate-400">Para pasar de escalón</p>
        <h2 className="mt-1 text-lg font-semibold text-white">{de.nombre} → {a.nombre}</h2>
        <div className="mt-4 flex flex-wrap gap-2">
          {datos.ingredientes.filter(g => g.trim()).map(g => (
            <span key={g} className={cn('inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold ring-1',
              izq ? 'bg-teal-300/10 text-teal-100 ring-teal-300/40' : 'bg-amber-300/10 text-amber-100 ring-amber-300/40')}>
              <Icono className="h-4 w-4" aria-hidden /> {g}
            </span>
          ))}
        </div>
        <p className="mt-4 text-[15px] leading-relaxed text-slate-200">{datos.texto}</p>
        <div className="mt-5 flex flex-wrap justify-between gap-2">
          <BotonOscuro onClick={() => onSeleccion({ tipo: 'escalon', i: forma.desde })} className="text-xs"><ChevronLeft className="h-4 w-4" /> {de.nombre}</BotonOscuro>
          <BotonOscuro onClick={() => onSeleccion({ tipo: 'escalon', i: forma.hasta })} className="text-xs">{a.nombre} <ChevronRight className="h-4 w-4" /></BotonOscuro>
        </div>
      </aside>
    );
  }
  const i = sel.i, e = c.escalones[i], b = bloqueDe(i), t = TONO[b];
  const siguiente = FORMA_PASOS.findIndex(fp => fp.desde === i);
  const anterior = FORMA_PASOS.findIndex(fp => fp.hasta === i);
  return (
    <aside id="detalle-piramide" aria-live="polite" className={cn(base, t.borde)}>
      <span className={cn('inline-block rounded-full px-2.5 py-0.5 text-xs ring-1', t.chip)}>{c.bloques[b].nombre}</span>
      <h2 className="mt-2 text-2xl text-white" style={SERIF}>{e.nombre}</h2>
      <p className={cn('italic', t.texto)}>{e.lema}</p>
      <p className="mt-3 text-[15px] leading-relaxed text-slate-200">{e.texto}</p>
      {e.frases.some(fr => fr.trim()) && (
        <>
          <h3 className="mt-4 text-xs uppercase tracking-widest text-slate-400">Lo que uno se dice</h3>
          <ul className="mt-2 space-y-1.5">
            {e.frases.filter(fr => fr.trim()).map(fr => <li key={fr} className="rounded-xl bg-white/5 px-3 py-2 text-sm italic text-slate-100">«{fr}»</li>)}
          </ul>
        </>
      )}
      {e.consejo && <Consejo texto={e.consejo} />}
      <div className="mt-5 space-y-2">
        {i === 0 && (
          <BotonOscuro onClick={verSeis} className="w-full justify-between bg-amber-200/10 text-xs text-amber-100 ring-1 ring-amber-200/40">
            <span>Las seis preguntas: quién, cómo, cuándo, dónde, con quién y para qué eres</span>
            <ChevronRight className="h-4 w-4 shrink-0" />
          </BotonOscuro>
        )}
        {siguiente >= 0 && (
          <BotonOscuro onClick={() => onSeleccion({ tipo: 'paso', i: siguiente })}
            className={cn('w-full justify-between text-xs', FORMA_PASOS[siguiente].lado === 'izq' ? 'text-teal-100' : 'text-amber-100')}>
            <span>Para pasar al siguiente: {c.pasos[siguiente].ingredientes.join(', ').toLowerCase()}</span>
            <ChevronRight className="h-4 w-4 shrink-0" />
          </BotonOscuro>
        )}
        {(i === 2 || i === 5) && (
          <BotonOscuro onClick={() => onSeleccion({ tipo: 'centro' })} className="w-full justify-between text-xs text-rose-100">
            <span>El centro: los dos amores se necesitan</span>
            <Heart className="h-4 w-4 shrink-0" />
          </BotonOscuro>
        )}
        {anterior >= 0 && (
          <BotonOscuro onClick={() => onSeleccion({ tipo: 'paso', i: anterior })} className="w-full justify-start text-xs text-slate-300">
            <ChevronLeft className="h-4 w-4" /> Cómo se llega aquí
          </BotonOscuro>
        )}
      </div>
    </aside>
  );
}
