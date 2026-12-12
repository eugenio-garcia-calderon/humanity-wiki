import { useLayoutEffect, useRef, useState } from 'react';
import { ArrowUp } from 'lucide-react';
import { DibujoEscalera, EscaleraTarjetas } from '../components/piramides/DibujoEscalera';
import { ACENTOS_CONSCIENCIA, CONSCIENCIA_POR_DEFECTO, limpiarConsciencia, type ContenidoConsciencia } from '../components/piramides/consciencia';
import { usePiramide } from '../components/piramides/usePiramide';
import { EditorPiramide, type Campo } from '../components/piramides/Editor';
import { MarcoPiramide, SERIF } from '../components/piramides/Marco';

// ============================================================================
// LA ESCALERA DE LA CONSCIENCIA (2026-12-12, Eugenio)
// ============================================================================
// «Crea un proyecto que sea la escalera de la consciencia, que ponga esta misma pirámide de la consciencia que te
// adjunto, también en Luz y Humanidad, dentro de innovación de la consciencia… editar el contenido desde mi cuenta…
// escalera de colores… que se apague y se encienda el color con un botón.» His diagram (2022–2025), transcribed in
// components/piramides/consciencia.ts.
//
// The page of the project (`config.aplicacion` = 'escalera-consciencia', migration 0259, slug
// `conciencia/escalera-de-la-consciencia`), under the site bar. Content: `config.piramide` of the page.

const ESQUEMA: Campo[] = [
  { tipo: 'texto', k: 'titulo', etiqueta: 'Título' },
  { tipo: 'texto', k: 'subtitulo', etiqueta: 'Línea bajo el título' },
  { tipo: 'parrafo', k: 'intro', etiqueta: 'Introducción' },
  {
    tipo: 'fijos', k: 'escalones', etiqueta: 'Los quince escalones (de abajo arriba)', titulo: (v, i) => `${i + 1}. ${v?.nombre || ''}`,
    campos: [
      { tipo: 'texto', k: 'pregunta', etiqueta: 'Pregunta de encima (vacía si no hay)' },
      { tipo: 'texto', k: 'izquierda', etiqueta: 'A la izquierda' },
      { tipo: 'texto', k: 'nombre', etiqueta: 'Nombre (centro)' },
      { tipo: 'texto', k: 'derecha', etiqueta: 'A la derecha' },
    ],
  },
  { tipo: 'textos', k: 'flechas', etiqueta: 'Las flechas (la virtud que sube cada escalón)',
    titulo: i => `${CONSCIENCIA_POR_DEFECTO.escalones[i].nombre} → ${CONSCIENCIA_POR_DEFECTO.escalones[i + 1].nombre}` },
  {
    tipo: 'lista', k: 'grupos', etiqueta: 'Etapas de la derecha', titulo: v => v?.nombre || '(sin nombre)',
    nuevo: () => ({ nombre: '', subtitulo: '', desde: 1, hasta: 1 }),
    campos: [
      { tipo: 'texto', k: 'nombre', etiqueta: 'Nombre' },
      { tipo: 'texto', k: 'subtitulo', etiqueta: 'Subtítulo' },
      { tipo: 'numero', k: 'desde', etiqueta: 'Desde el escalón', ayuda: '1 = el de abajo' },
      { tipo: 'numero', k: 'hasta', etiqueta: 'Hasta el escalón', ayuda: '15 = el de arriba' },
    ],
  },
  { tipo: 'lineas', k: 'base', etiqueta: 'La base (debajo de la escalera)' },
  { tipo: 'texto', k: 'firma', etiqueta: 'Firma' },
];

const ORDEN = Array.from({ length: 15 }, (_, i) => i);

export default function EscaleraConsciencia({ inicio = 'https://luzhumanidad.com', pagina }: { inicio?: string; pagina?: { id: string; config?: any } | null }) {
  const p = usePiramide<ContenidoConsciencia>(pagina, limpiarConsciencia);
  const c = p.contenido;
  const [sel, setSel] = useState<number | null>(null);
  const caja = useRef<HTMLDivElement>(null);
  const [estrecha, setEstrecha] = useState(false);
  useLayoutEffect(() => {
    const el = caja.current;
    if (!el) return;
    const medir = () => setEstrecha(el.clientWidth < 760);
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const raiz = inicio === '/' ? '' : inicio;
  const e = sel !== null ? c.escalones[sel] : null;
  const grupo = sel !== null ? c.grupos.find(g => sel + 1 >= g.desde && sel + 1 <= g.hasta) : null;

  return (
    <MarcoPiramide titulo={c.titulo} subtitulo={c.subtitulo} intro={c.intro} color={p.color} cambiarColor={p.cambiarColor}
      puedeEditar={p.puedeEditar} editando={p.editando} editar={p.editar}
      aviso={p.estado === 'guardado' ? 'Guardado. Ya lo ve todo el mundo.' : undefined}
      pie={<>
        {c.titulo} es un proyecto del área de conciencia de Luz &amp; Humanidad. En la misma área:{' '}
        <a href={`${raiz}/conciencia/piramide-del-amor`} className="text-amber-200 hover:underline">la pirámide del amor</a> y{' '}
        <a href={`${raiz}/conciencia-del-ser-humano/teoria-sintergica`} className="text-amber-200 hover:underline">la teoría sintérgica de Jacobo Grinberg</a>.
      </>}>
      <main className="mx-auto max-w-[1300px] px-3 py-6 sm:px-4">
        <div ref={caja} className="rounded-3xl border border-white/10 bg-slate-900/40 p-3 sm:p-6">
          {estrecha
            ? <EscaleraTarjetas contenido={c} color={p.color} />
            : <DibujoEscalera contenido={c} color={p.color} seleccion={sel} onSeleccion={setSel} />}
          {!estrecha && (
            <p className="flex items-center justify-center gap-1 pt-2 text-center text-xs text-slate-400">
              <ArrowUp className="h-3.5 w-3.5" aria-hidden /> Se sube de abajo arriba. Pincha un escalón para verlo aparte.
            </p>
          )}
        </div>
        {e && sel !== null && (
          <div className="fixed bottom-4 left-1/2 z-40 w-[min(92vw,520px)] -translate-x-1/2 rounded-2xl border border-white/15 bg-slate-950/95 p-4 text-center shadow-2xl backdrop-blur"
            role="status">
            {e.pregunta && <p className="text-sm italic text-slate-300">{e.pregunta}</p>}
            <p className="mt-1 text-2xl text-white" style={SERIF}>{e.nombre}</p>
            <p className="text-sm text-slate-300">{e.izquierda} · {e.derecha}</p>
            <p className="mt-2 text-xs text-slate-400">
              Escalón {sel + 1} de 15{grupo ? ` · ${grupo.nombre}` : ''}
              {sel > 0 && ` · se llega con ${c.flechas[sel - 1].toLowerCase()}`}
              {sel < 14 && ` · se sube con ${c.flechas[sel].toLowerCase()}`}
            </p>
          </div>
        )}
      </main>

      {p.borrador && (
        <EditorPiramide<ContenidoConsciencia> borrador={p.borrador} setBorrador={p.setBorrador} esquema={ESQUEMA} porDefecto={CONSCIENCIA_POR_DEFECTO}
          nombresEscalones={p.borrador.escalones.map(x => x.nombre)} ordenFilas={ORDEN} acentos={ACENTOS_CONSCIENCIA}
          guardar={p.guardar} descartar={p.descartar} estado={p.estado} error={p.error} />
      )}
    </MarcoPiramide>
  );
}
