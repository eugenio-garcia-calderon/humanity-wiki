import { useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, Sparkles, ImagePlus, Loader2, Send, Clock, CheckCircle2, AlertTriangle, ExternalLink, RefreshCw, Trash2 } from 'lucide-react';
import { cn } from '../../utils/cn';
import { subirArchivo } from '../../utils/subir';
import { miniatura } from '../../utils/miniatura';
import {
  llamar, ICONO, COLOR, ORDEN_REDES, ETIQUETA_ESTADO, aLocal, fechaLarga,
  type Estado, type Publicacion, type Red, type Version,
} from './api';

// ============================================================================
// ONE POST: THE IDEA, THE PICTURE, ONE TEXT PER NETWORK, AND THE APPROVAL
// ============================================================================
// Eugenio: «que se prepare el contenido y se adapte a cada una de ellas. Y que simplemente le dé a aprobar publicación y
// se vayan publicando». Nothing leaves while it is a draft. «Aprobar» asks once more, naming the networks and the
// moment, because once out it is public.

const img = (u: string | null) => (u && u.startsWith('/uploads/') ? miniatura(u, 800) : u);

export default function Editor({ estado, inicial, fechaInicial, onCerrar, onCambio }: {
  estado: Estado; inicial: Publicacion | null; fechaInicial?: string | null;
  onCerrar: () => void; onCambio: (p: Publicacion | null) => void;
}) {
  const [pub, setPub] = useState<Publicacion | null>(inicial);
  const soloLectura = !!pub && pub.estado !== 'borrador';
  const [idea, setIdea] = useState(inicial?.idea || '');
  const [imagen, setImagen] = useState<string | null>(inicial?.imagen || null);
  const [programada, setProgramada] = useState(aLocal(inicial?.programada_at || fechaInicial || null));
  const conectadas = useMemo(() => new Set(estado.cuentas.filter(c => c.con_llave).map(c => c.red)), [estado.cuentas]);
  const [elegidas, setElegidas] = useState<Set<Red>>(() => new Set(
    inicial?.versiones.filter(v => v.activa).map(v => v.red) || (['instagram', 'facebook'] as Red[]),
  ));
  const [textos, setTextos] = useState<Record<string, string>>(() => Object.fromEntries((inicial?.versiones || []).map(v => [v.red, v.texto])));
  const [ocupado, setOcupado] = useState<'' | 'ia' | 'imagen' | 'guardar' | 'aprobar'>('');
  const [error, setError] = useState('');
  const [consejo, setConsejo] = useState('');
  const [confirmar, setConfirmar] = useState(false);
  const archivo = useRef<HTMLInputElement>(null);

  const redes = ORDEN_REDES.filter(r => elegidas.has(r));
  const versiones = (): Version[] => ORDEN_REDES.filter(r => elegidas.has(r) || textos[r]).map(r => ({ red: r, texto: textos[r] || '', activa: elegidas.has(r) }));
  const programadaISO = programada ? new Date(programada).toISOString() : null;
  const enElFuturo = !!programadaISO && new Date(programadaISO).getTime() > Date.now() + 30_000;

  const guardar = async (): Promise<Publicacion | null> => {
    setError(''); setOcupado('guardar');
    try {
      const cuerpo = { idea, imagen, programada_at: programadaISO, versiones: versiones() };
      const r = pub
        ? await llamar<{ publicacion: Publicacion }>(`/publicaciones/${pub.id}`, { metodo: 'PATCH', cuerpo })
        : await llamar<{ publicacion: Publicacion }>('/publicaciones', { metodo: 'POST', cuerpo });
      setPub(r.publicacion); onCambio(r.publicacion);
      return r.publicacion;
    } catch (e: any) { setError(e.message); return null; } finally { setOcupado(''); }
  };

  const aprobar = async () => {
    const guardada = await guardar();
    if (!guardada) return;
    setOcupado('aprobar'); setConfirmar(false);
    try {
      const r = await llamar<{ publicacion: Publicacion }>(`/publicaciones/${guardada.id}/aprobar`, { metodo: 'POST' });
      setPub(r.publicacion); onCambio(r.publicacion);
    } catch (e: any) { setError(e.message); } finally { setOcupado(''); }
  };

  const proponer = async () => {
    setError(''); setConsejo(''); setOcupado('ia');
    try {
      const r = await llamar<{ versiones: Version[]; consejo: string }>('/ia/proponer', { metodo: 'POST', cuerpo: { idea, redes, conImagen: !!imagen } });
      setTextos(t => ({ ...t, ...Object.fromEntries(r.versiones.map(v => [v.red, v.texto])) }));
      setConsejo(r.consejo || '');
    } catch (e: any) { setError(e.message); } finally { setOcupado(''); }
  };

  const subir = async (f: File) => {
    setError(''); setOcupado('imagen');
    try {
      const r = await subirArchivo(f);
      if (r.error || !r.url) throw new Error(r.error || 'No se ha podido subir la imagen.');
      setImagen(r.url);
    } catch (e: any) { setError(e.message); } finally { setOcupado(''); }
  };

  const accion = async (ruta: string, metodo = 'POST') => {
    if (!pub) return;
    setError(''); setOcupado('guardar');
    try {
      const r = await llamar<{ publicacion?: Publicacion }>(ruta, { metodo });
      if (r.publicacion) { setPub(r.publicacion); onCambio(r.publicacion); }
      else { onCambio(null); onCerrar(); }
    } catch (e: any) { setError(e.message); } finally { setOcupado(''); }
  };

  const faltaImagen = redes.some(r => estado.redes[r]?.necesitaImagen) && !imagen;
  const pasados = redes.filter(r => (textos[r] || '').length > (estado.redes[r]?.limite || 5000));
  const vacios = redes.filter(r => !(textos[r] || '').trim() && !(r === 'facebook' && imagen));
  const sinCuenta = redes.filter(r => !conectadas.has(r));
  const bloqueo = !redes.length ? 'Elige al menos una red.'
    : faltaImagen ? 'Instagram necesita una imagen.'
    : vacios.length ? `Falta el texto de ${vacios.map(r => estado.redes[r].nombre).join(', ')}.`
    : pasados.length ? `El texto de ${pasados.map(r => estado.redes[r].nombre).join(', ')} es demasiado largo.` : '';

  return createPortal(
    <div className="fixed inset-0 z-[80] flex items-stretch justify-center bg-slate-900/50 p-0 backdrop-blur-sm sm:items-center sm:p-6" onMouseDown={e => { if (e.target === e.currentTarget) onCerrar(); }}>
      <div role="dialog" aria-modal="true" aria-labelledby="titulo-editor" className="flex max-h-full w-full max-w-5xl flex-col overflow-hidden bg-white shadow-2xl sm:rounded-3xl">
        <header className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div className="flex items-center gap-3">
            <h2 id="titulo-editor" className="text-lg font-black text-slate-900">{pub ? 'Publicación' : 'Nueva publicación'}</h2>
            {pub && <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-bold', ETIQUETA_ESTADO[pub.estado].clase)}>{ETIQUETA_ESTADO[pub.estado].texto}</span>}
          </div>
          <button type="button" onClick={onCerrar} aria-label="Cerrar" className="grid h-9 w-9 place-items-center rounded-full text-slate-500 hover:bg-slate-100"><X className="h-5 w-5" /></button>
        </header>

        <div className="grid flex-1 gap-0 overflow-y-auto lg:grid-cols-[340px_1fr]">
          {/* Left: the idea, the picture, the networks, the moment */}
          <div className="space-y-5 border-slate-100 p-5 lg:border-r">
            <label className="block">
              <span className="text-xs font-black uppercase tracking-wider text-slate-500">La idea</span>
              <textarea value={idea} onChange={e => setIdea(e.target.value)} disabled={soloLectura} rows={5}
                placeholder="Qué queremos contar: el proyecto, el dato, la historia, a quién va dirigido…"
                className="mt-1.5 w-full resize-y rounded-xl border border-slate-200 p-3 text-sm text-slate-800 outline-none focus:border-slate-400 disabled:bg-slate-50" />
            </label>

            <div>
              <span className="text-xs font-black uppercase tracking-wider text-slate-500">Imagen</span>
              {imagen ? (
                <div className="relative mt-1.5 overflow-hidden rounded-xl bg-slate-100">
                  <img src={img(imagen) || ''} alt="" className="max-h-64 w-full object-cover" />
                  {!soloLectura && <button type="button" onClick={() => setImagen(null)} className="absolute right-2 top-2 rounded-full bg-black/60 px-2.5 py-1 text-xs font-bold text-white hover:bg-black/80">Quitar</button>}
                </div>
              ) : (
                <button type="button" disabled={soloLectura || ocupado === 'imagen'} onClick={() => archivo.current?.click()}
                  className="mt-1.5 flex h-32 w-full flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-slate-200 text-sm font-bold text-slate-500 hover:border-slate-400 hover:text-slate-700 disabled:opacity-50">
                  {ocupado === 'imagen' ? <Loader2 className="h-6 w-6 animate-spin" /> : <ImagePlus className="h-6 w-6" />}
                  {ocupado === 'imagen' ? 'Subiendo…' : 'Subir una imagen'}
                </button>
              )}
              <input ref={archivo} type="file" accept="image/*" className="hidden" onChange={e => { const f = e.target.files?.[0]; if (f) subir(f); e.target.value = ''; }} />
            </div>

            <div>
              <span className="text-xs font-black uppercase tracking-wider text-slate-500">Dónde</span>
              <div className="mt-1.5 flex flex-wrap gap-2">
                {ORDEN_REDES.map(r => {
                  const Icono = ICONO[r]; const activa = elegidas.has(r);
                  return (
                    <button key={r} type="button" disabled={soloLectura} aria-pressed={activa}
                      onClick={() => setElegidas(s => { const n = new Set(s); n.has(r) ? n.delete(r) : n.add(r); return n; })}
                      className={cn('inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-bold ring-1 transition',
                        activa ? cn(COLOR[r].fondo, 'text-white ring-transparent') : 'bg-white text-slate-600 ring-slate-200 hover:ring-slate-400')}>
                      <Icono className="h-4 w-4" /> {estado.redes[r].nombre}
                    </button>
                  );
                })}
              </div>
              {sinCuenta.length > 0 && !soloLectura && (
                <p className="mt-2 text-xs text-amber-700">Sin cuenta conectada: {sinCuenta.map(r => estado.redes[r].nombre).join(', ')}. Se guarda su texto, pero no se publicará ahí hasta conectarla.</p>
              )}
            </div>

            <label className="block">
              <span className="text-xs font-black uppercase tracking-wider text-slate-500">Cuándo</span>
              <input type="datetime-local" value={programada} onChange={e => setProgramada(e.target.value)} disabled={soloLectura}
                className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-800 outline-none focus:border-slate-400 disabled:bg-slate-50" />
              <span className="mt-1 block text-xs text-slate-500">{programada ? (enElFuturo ? `Saldrá el ${fechaLarga(programadaISO)} si la apruebas.` : 'Esa hora ya ha pasado: saldría al aprobarla.') : 'Sin fecha: sale en el momento de aprobarla.'}</span>
            </label>

            {!soloLectura && (
              <button type="button" onClick={proponer} disabled={!idea.trim() || !redes.length || !!ocupado || !estado.ia}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-violet-700 px-4 py-3 text-sm font-black text-white hover:bg-violet-800 disabled:opacity-40">
                {ocupado === 'ia' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                {ocupado === 'ia' ? 'Escribiendo un texto para cada red…' : 'Proponer los textos con IA'}
              </button>
            )}
            {!estado.ia && !soloLectura && <p className="text-xs text-slate-500">La IA no está configurada en el servidor: escribe los textos a mano.</p>}
            {consejo && <p className="rounded-xl bg-violet-50 p-3 text-xs text-violet-900"><b>Consejo:</b> {consejo}</p>}
          </div>

          {/* Right: one text per network, with its preview and, once out, how it went */}
          <div className="space-y-4 bg-slate-50/60 p-5">
            {redes.length === 0 && <p className="py-10 text-center text-sm text-slate-500">Elige al menos una red a la izquierda.</p>}
            {redes.map(r => {
              const Icono = ICONO[r]; const info = estado.redes[r];
              const v = pub?.versiones.find(x => x.red === r);
              const largo = (textos[r] || '').length;
              return (
                <section key={r} className={cn('rounded-2xl bg-white p-4 ring-1', COLOR[r].anillo)}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className={cn('inline-flex items-center gap-2 text-sm font-black', COLOR[r].texto)}><Icono className="h-4 w-4" /> {info.nombre}</h3>
                    <span className={cn('text-xs font-bold tabular-nums', largo > info.limite ? 'text-red-600' : 'text-slate-400')}>{largo.toLocaleString('es-ES')} / {info.limite.toLocaleString('es-ES')}</span>
                  </div>
                  <textarea value={textos[r] || ''} onChange={e => setTextos(t => ({ ...t, [r]: e.target.value }))} disabled={soloLectura}
                    rows={r === 'x' ? 3 : 7} placeholder={info.estilo}
                    className="mt-2 w-full resize-y rounded-xl border border-slate-200 p-3 text-sm leading-relaxed text-slate-800 outline-none focus:border-slate-400 disabled:bg-white" />
                  {v?.estado && pub?.estado !== 'borrador' && <EstadoVersion v={v} reintentar={() => accion(`/versiones/${v.id}/reintentar`)} />}
                </section>
              );
            })}
            {consejo === '' && !soloLectura && redes.length > 0 && (
              <p className="text-xs text-slate-500">Cada red tiene su estilo: lo verás escrito dentro de su recuadro mientras esté vacío. La IA lo tiene en cuenta, y también los aprendizajes que vayáis apuntando.</p>
            )}
          </div>
        </div>

        <footer className="flex flex-col gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-h-[1.25rem] text-sm">
            {error && <span className="inline-flex items-center gap-1.5 font-bold text-red-700"><AlertTriangle className="h-4 w-4" /> {error}</span>}
            {!error && !soloLectura && bloqueo && <span className="text-slate-500">{bloqueo}</span>}
          </div>
          <div className="flex flex-wrap items-center justify-end gap-2">
            {pub && pub.estado !== 'aprobada' && (
              <button type="button" onClick={() => accion(`/publicaciones/${pub.id}`, 'DELETE')} disabled={!!ocupado}
                className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2.5 text-sm font-bold text-slate-500 hover:bg-slate-100 hover:text-slate-800"><Trash2 className="h-4 w-4" /> Archivar</button>
            )}
            {pub?.estado === 'aprobada' && (
              <button type="button" onClick={() => accion(`/publicaciones/${pub.id}/retirar`)} disabled={!!ocupado}
                className="rounded-xl px-4 py-2.5 text-sm font-bold text-slate-700 ring-1 ring-slate-200 hover:ring-slate-400">Retirar la aprobación</button>
            )}
            {!soloLectura && <>
              <button type="button" onClick={guardar} disabled={!!ocupado}
                className="rounded-xl px-4 py-2.5 text-sm font-bold text-slate-700 ring-1 ring-slate-200 hover:ring-slate-400 disabled:opacity-50">
                {ocupado === 'guardar' ? 'Guardando…' : 'Guardar borrador'}
              </button>
              {!confirmar ? (
                <button type="button" onClick={() => setConfirmar(true)} disabled={!!ocupado || !!bloqueo}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-black text-white hover:bg-emerald-700 disabled:opacity-40">
                  {enElFuturo ? <Clock className="h-4 w-4" /> : <Send className="h-4 w-4" />} {enElFuturo ? 'Aprobar y programar' : 'Aprobar y publicar'}
                </button>
              ) : (
                <span className="flex flex-wrap items-center gap-2 rounded-xl bg-emerald-50 p-1.5 pl-3 ring-1 ring-emerald-200">
                  <span className="text-sm font-bold text-emerald-900">
                    {enElFuturo ? `Saldrá el ${fechaLarga(programadaISO)}` : 'Se publica ahora'} en {redes.filter(r => conectadas.has(r)).map(r => estado.redes[r].nombre).join(', ') || 'ninguna red conectada'}.
                  </span>
                  <button type="button" onClick={() => setConfirmar(false)} className="rounded-lg px-3 py-1.5 text-sm font-bold text-slate-600 hover:bg-white">No</button>
                  <button type="button" onClick={aprobar} disabled={!!ocupado} className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-sm font-black text-white hover:bg-emerald-700">
                    {ocupado === 'aprobar' && <Loader2 className="h-4 w-4 animate-spin" />} Sí, aprobar
                  </button>
                </span>
              )}
            </>}
          </div>
        </footer>
      </div>
    </div>,
    document.body,
  );
}

function EstadoVersion({ v, reintentar }: { v: Version; reintentar: () => void }) {
  const m = v.metricas || {};
  if (v.estado === 'publicada') return (
    <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-900">
      <span className="inline-flex items-center gap-1"><CheckCircle2 className="h-4 w-4" /> Publicada {fechaLarga(v.publicada_at || null)}</span>
      {(m.me_gusta ?? null) !== null && <span>{m.me_gusta} me gusta · {m.comentarios ?? 0} comentarios · {m.compartidos ?? 0} compartidos{m.alcance ? ` · ${m.alcance} alcance` : ''}</span>}
      {v.enlace && <a href={v.enlace} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 underline">Ver <ExternalLink className="h-3.5 w-3.5" /></a>}
    </div>
  );
  if (v.estado === 'error' || v.estado === 'sin_cuenta') return (
    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-red-50 px-3 py-2 text-xs font-bold text-red-800">
      <span className="inline-flex items-center gap-1"><AlertTriangle className="h-4 w-4" /> {v.estado === 'sin_cuenta' ? 'No se ha publicado: no hay cuenta conectada.' : v.error}</span>
      <button type="button" onClick={reintentar} className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-red-800 ring-1 ring-red-200 hover:ring-red-400"><RefreshCw className="h-3.5 w-3.5" /> Reintentar</button>
    </div>
  );
  if (v.estado === 'pendiente' || v.estado === 'publicando') return (
    <div className="mt-2 inline-flex items-center gap-1.5 rounded-xl bg-amber-50 px-3 py-2 text-xs font-bold text-amber-900"><Clock className="h-4 w-4" /> {v.estado === 'publicando' ? 'Publicando…' : 'Esperando su hora'}</div>
  );
  return null;
}
