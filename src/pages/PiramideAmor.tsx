import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowDown, ArrowUp, BookOpen, ChevronDown, ChevronLeft, ChevronRight, Heart, HeartHandshake, Lightbulb, Sparkles } from 'lucide-react';
import { DibujoAmor, type SeleccionAmor } from '../components/piramides/DibujoAmor';
import { AMOR_POR_DEFECTO, ACENTOS_AMOR, ACENTO_DE, AMOR_PROJIMO, AMOR_PROPIO, ENTENDIMIENTO_PROPIO, FORMA_PASOS, ORDEN_FILAS, bloqueDe, limpiarAmor,
  type ContenidoAmor, type TipoPaso } from '../components/piramides/amor';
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
// opens the six questions (who, how, when, where, with whom, what for you are).
// 22:15, the same day: «nos está faltando… una sección entre amor y aceptación, que es el entendimiento del otro y
// el entendimiento propio… cambia cuestionamiento por crítica… donde pone otro, pon prójimo». Four steps a half
// (crítica, aceptación, entendimiento, amor); the six questions now open from «Entendimiento propio».
//
// The page of the project (`config.aplicacion` = 'piramide-amor', migration 0259, slug
// `conciencia/piramide-del-amor`), under the site bar. Its content is `config.piramide` of the page, edited
// here by whoever can edit the page (components/piramides/Editor.tsx, PUT /api/piramides/:pagina).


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
  { tipo: 'parrafo', k: 'intro', etiqueta: 'Párrafo de arriba (vacío = sin párrafo)' },
  {
    tipo: 'objeto', k: 'bloques', etiqueta: 'Las dos mitades', campos: [
      { tipo: 'objeto', k: 'propio', etiqueta: 'Abajo: amor propio', campos: [{ tipo: 'texto', k: 'nombre', etiqueta: 'Nombre' }, { tipo: 'texto', k: 'texto', etiqueta: 'Descripción' }] },
      { tipo: 'objeto', k: 'projimo', etiqueta: 'Arriba: amor al prójimo', campos: [{ tipo: 'texto', k: 'nombre', etiqueta: 'Nombre' }, { tipo: 'texto', k: 'texto', etiqueta: 'Descripción' }] },
    ],
  },
  { tipo: 'fijos', k: 'escalones', etiqueta: 'Los ocho escalones', titulo: (v, i) => `${i + 1}. ${v?.nombre || ''}`, campos: ESCALON },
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
    tipo: 'objeto', k: 'seis', etiqueta: 'Las seis preguntas (en «Entendimiento propio»)', campos: [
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
      <main className="mx-auto max-w-[1600px] px-2 py-4 sm:px-4">
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start xl:gap-6">
          <div ref={caja} className="rounded-3xl border border-white/10 bg-slate-900/40 p-1 sm:p-3">
            <DibujoAmor contenido={c} seleccion={sel} onSeleccion={elegir} compacta={compacta} color={p.color} />
            <p className="pb-1 text-center text-xs text-slate-400">Pincha un escalón, una flecha o el corazón.</p>
          </div>
          <Detalle c={c} sel={sel} onSeleccion={setSel} verSeis={() => verSeis(0)} color={p.color} />
        </div>

        <SeisPreguntas seis={c.seis} abierta={seisAbierta} onAbrir={setSeisAbierta} colores={coloresSeis} />
      </main>

      {p.borrador && (
        <EditorPiramide<ContenidoAmor> borrador={p.borrador} setBorrador={p.setBorrador} esquema={ESQUEMA} porDefecto={AMOR_POR_DEFECTO}
          nombresEscalones={p.borrador.escalones.map(e => e.nombre)} ordenFilas={ORDEN_FILAS} acentos={ACENTOS_AMOR}
          guardar={p.guardar} descartar={p.descartar} estado={p.estado} error={p.error} />
      )}
    </MarcoPiramide>
  );
}

type Tono = 'teal' | 'oro' | 'rosa' | 'luz' | 'lila';
const TONO_CLASE: Record<Tono, string> = { teal: 'bg-teal-300/10 text-teal-100 ring-teal-300/40', oro: 'bg-amber-300/10 text-amber-100 ring-amber-300/40',
  rosa: 'bg-rose-300/10 text-rose-100 ring-rose-300/40', luz: 'bg-white/10 text-white ring-white/25', lila: 'bg-indigo-300/10 text-indigo-100 ring-indigo-300/40' };
/** Each kind of climb, its tone and its icon (the same as in the drawing). */
const TONO: Record<TipoPaso, Tono> = { compasion: 'teal', entender: 'lila', admirar: 'oro' };
const ICONO: Record<TipoPaso, typeof Heart> = { compasion: HeartHandshake, entender: BookOpen, admirar: Sparkles };

/** A clickable pill: what it takes to climb, the centre, the six questions. */
function Pastilla({ onClick, tono, children }: { onClick(): void; tono: Tono; children: ReactNode }) {
  const t = TONO_CLASE[tono];
  return <BotonOscuro onClick={onClick} className={cn('h-auto w-full justify-between whitespace-normal rounded-xl px-3 py-2 text-left text-[13px] ring-1', t)}>{children}</BotonOscuro>;
}

/** The card on the right: short, with a band of the step's colour, and what comes next. */
function Detalle({ c, sel, onSeleccion, verSeis, color }: { c: ContenidoAmor; sel: SeleccionAmor; onSeleccion(s: SeleccionAmor): void; verSeis(): void; color: boolean }) {
  const caja = 'scroll-mt-4 overflow-hidden rounded-3xl border border-white/10 bg-slate-900/80 lg:sticky lg:top-20';
  const Banda = ({ fondo, encima, titulo, lema }: { fondo: string; encima: string; titulo: string; lema?: string }) => (
    <div className="px-5 pb-4 pt-4" style={{ backgroundImage: fondo }}>
      <p className="text-[11px] uppercase tracking-widest text-white/80">{encima}</p>
      <h2 className="mt-1 text-[22px] leading-tight text-white" style={SERIF}>{titulo}</h2>
      {lema && <p className="mt-0.5 text-sm italic text-white/90">{lema}</p>}
    </div>
  );
  const acento = (k: number) => c.colores.acentos[k];
  const degradado = (a: string, b: string) => color ? `linear-gradient(135deg, ${a}, ${b})` : 'linear-gradient(135deg, rgba(148,163,184,.25), rgba(148,163,184,.08))';

  if (sel.tipo === 'centro') {
    return (
      <aside id="detalle-piramide" aria-live="polite" className={caja}>
        <Banda fondo={degradado(c.colores.escalones[AMOR_PROPIO].arriba, c.colores.escalones[AMOR_PROJIMO].abajo)} encima="El centro"
          titulo={`${c.escalones[AMOR_PROPIO].nombre} ⇄ ${c.escalones[AMOR_PROJIMO].nombre}`} />
        <div className="space-y-2 p-5 text-sm">
          <p className="flex items-start gap-2 text-rose-100"><ArrowUp className="mt-0.5 h-4 w-4 shrink-0" aria-hidden /> {c.centro.subir}</p>
          <p className="flex items-start gap-2 text-rose-100"><ArrowDown className="mt-0.5 h-4 w-4 shrink-0" aria-hidden /> {c.centro.bajar}</p>
          <p className="pt-2 text-[14px] leading-relaxed text-slate-300">{c.centro.texto}</p>
        </div>
      </aside>
    );
  }
  if (sel.tipo === 'paso') {
    const forma = FORMA_PASOS[sel.i], datos = c.pasos[sel.i];
    const de = c.escalones[forma.desde], a = c.escalones[forma.hasta];
    const Icono = ICONO[forma.tipo];
    const ac = acento(ACENTO_DE[forma.tipo]);
    return (
      <aside id="detalle-piramide" aria-live="polite" className={caja}>
        <Banda fondo={degradado(ac, 'transparent')} encima="Para pasar de escalón" titulo={`${de.nombre} → ${a.nombre}`} />
        <div className="p-5">
          <div className="flex flex-wrap gap-2">
            {datos.ingredientes.filter(g => g.trim()).map(g => (
              <span key={g} className={cn('inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold ring-1', TONO_CLASE[TONO[forma.tipo]])}>
                <Icono className="h-4 w-4" aria-hidden /> {g}
              </span>
            ))}
          </div>
          <p className="mt-4 text-[14px] leading-relaxed text-slate-300">{datos.texto}</p>
          <div className="mt-4 flex justify-between gap-2 text-xs">
            <BotonOscuro onClick={() => onSeleccion({ tipo: 'escalon', i: forma.desde })} className="text-xs"><ChevronLeft className="h-4 w-4" /> {de.nombre}</BotonOscuro>
            <BotonOscuro onClick={() => onSeleccion({ tipo: 'escalon', i: forma.hasta })} className="text-xs">{a.nombre} <ChevronRight className="h-4 w-4" /></BotonOscuro>
          </div>
        </div>
      </aside>
    );
  }
  const i = sel.i, e = c.escalones[i], b = bloqueDe(i);
  const tinte = c.colores.escalones[i];
  const siguiente = FORMA_PASOS.findIndex(fp => fp.desde === i);
  const frases = e.frases.filter(fr => fr.trim());
  return (
    <aside id="detalle-piramide" aria-live="polite" className={caja}>
      <Banda fondo={degradado(tinte.arriba, tinte.abajo)} encima={c.bloques[b].nombre} titulo={e.nombre} lema={e.lema} />
      <div className="space-y-3 p-5">
        <p className="text-[14px] leading-relaxed text-slate-300">{e.texto}</p>
        {frases.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {frases.map(fr => <span key={fr} className="rounded-full bg-white/[0.06] px-2.5 py-1 text-[12.5px] italic text-slate-200">«{fr}»</span>)}
          </div>
        )}
        {e.consejo && (
          <p className="flex gap-2 rounded-xl bg-amber-300/10 p-2.5 text-[13px] leading-snug text-amber-50">
            <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-amber-200" aria-hidden /> {e.consejo}
          </p>
        )}
        <div className="space-y-2 pt-1">
          {i === ENTENDIMIENTO_PROPIO && (
            <Pastilla onClick={verSeis} tono="luz"><span>Las seis preguntas: quién, cómo, cuándo, dónde, con quién y para qué eres</span><ChevronDown className="h-4 w-4 shrink-0" /></Pastilla>
          )}
          {siguiente >= 0 && (
            <Pastilla onClick={() => onSeleccion({ tipo: 'paso', i: siguiente })} tono={TONO[FORMA_PASOS[siguiente].tipo]}>
              <span className="inline-flex items-center gap-1.5"><ArrowUp className="h-4 w-4 shrink-0" /> {c.pasos[siguiente].ingredientes.join(' · ')}</span>
              <ChevronRight className="h-4 w-4 shrink-0" />
            </Pastilla>
          )}
          {(i === AMOR_PROPIO || i === AMOR_PROJIMO) && (
            <Pastilla onClick={() => onSeleccion({ tipo: 'centro' })} tono="rosa"><span>Los dos amores se necesitan</span><Heart className="h-4 w-4 shrink-0" /></Pastilla>
          )}
        </div>
      </div>
    </aside>
  );
}
