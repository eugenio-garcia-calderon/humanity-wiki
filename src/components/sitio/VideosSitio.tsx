import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { ChevronDown, Play, X, ArrowUpRight } from 'lucide-react';
import { cn } from '../../utils/cn';

// ============================================================================
// LOS VÍDEOS DE LOS PROYECTOS (2026-12-12, Eugenio, luzhumanidad.com)
// ============================================================================
// «En la parte de los medios y redes sociales añade ahí un formato como YouTube, que cuando haces hover en un medio se
// pone el vídeo… nada más hacer hover… y prioriza noticias y vídeos de proyectos… más que medios de comunicación…
// que sea como una agregación de todos los vídeos que tenemos, de cada uno de los proyectos, ordenados por el más
// reciente al más antiguo.»
//
// The list comes from the server (`videos` of `/api/sitio/noticias/:raiz`, built in `seoEscaparate.ts`): every YouTube
// block of every project page and every news link that is a YouTube video, newest first. A video added to a project
// page appears here with nothing else to touch.
//  · A grid like YouTube's: the picture, the length, the title, its projects and its date.
//  · With a mouse, resting on a picture plays the video there, muted, after a breath (so sweeping across the grid does
//    not start ten players). One at a time.
//  · A click (or a tap on a phone) opens it big, with sound.
//  · The picture stays on top until the video is really playing, so YouTube's own title bar and spinner are not what
//    shows first (seen in production the same day).
// Players are youtube-nocookie.com, as everywhere else on the site; the pictures come from i.ytimg.com, as the news
// section already did.

export type VideoSitio = {
  id: string; titulo: string; fecha: string | null; ano: string | null; miniatura: string; duracion: string | null;
  canal: string | null; proyectos: Array<{ titulo: string; url: string }>;
};

const POR_VEZ = 9;
// 2026-12-12 (17:59), Eugenio: «los vídeos tardan mucho cuando haces hover… 5 segundos, 6. Haz que sea instantáneo, como en
// YouTube». Three things: almost no wait before the player is created (60 ms, enough not to start one when the pointer
// only crosses a card); the player's code is warmed up once, with a hidden player, as the section comes near; and the
// picture gives way the moment the video is really playing (the player says so through its messages), not after a
// fixed delay. A first hover still costs the player's start-up (about a second on a good connection); YouTube's own
// site plays prepared preview clips, which an embedded player cannot.
const ESPERA_MS = 60;
const YT = 'https://www.youtube-nocookie.com';

/** «PT4M13S» → «4:13»; «PT1H2M5S» → «1:02:05». */
export function duracionCorta(iso: string | null): string | null {
  const m = iso ? /^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+(?:\.\d+)?)S)?$/.exec(iso) : null;
  if (!m) return null;
  const h = Number(m[1] || 0) * 24 + Number(m[2] || 0), mi = Number(m[3] || 0), se = Math.round(Number(m[4] || 0));
  if (!h && !mi && !se) return null;
  const dos = (n: number) => String(n).padStart(2, '0');
  return h ? `${h}:${dos(mi)}:${dos(se)}` : `${mi}:${dos(se)}`;
}
const fechaCorta = (v: VideoSitio) => {
  if (v.fecha) { const d = new Date(v.fecha); if (!Number.isNaN(d.getTime())) return d.toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' }); }
  return v.ano || '';
};
const origen = () => (typeof window !== 'undefined' ? encodeURIComponent(window.location.origin) : '');
const reproductor = (id: string, vista: boolean) => vista
  ? `${YT}/embed/${id}?autoplay=1&mute=1&controls=0&playsinline=1&loop=1&playlist=${id}&rel=0&modestbranding=1&iv_load_policy=3&disablekb=1&fs=0&cc_load_policy=0&enablejsapi=1&origin=${origen()}`
  : `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&playsinline=1&rel=0&modestbranding=1`;

export default function VideosSitio({ videos, oscuro = false }: { videos: VideoSitio[]; oscuro?: boolean }) {
  const [proyecto, setProyecto] = useState('');
  const [cuantos, setCuantos] = useState(POR_VEZ);
  const [vista, setVista] = useState<string | null>(null);
  const [abierto, setAbierto] = useState<VideoSitio | null>(null);
  // The warm-up: one hidden, paused player as the section comes near, so the first hover finds the player's code ready.
  const seccion = useRef<HTMLElement>(null);
  const [calentar, setCalentar] = useState(false);
  useEffect(() => {
    const el = seccion.current;
    if (!el || calentar || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { setCalentar(true); io.disconnect(); } }, { rootMargin: '600px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, [calentar]);

  const proyectos = useMemo(() => {
    const n = new Map<string, { titulo: string; url: string; n: number }>();
    for (const v of videos) for (const p of v.proyectos) n.set(p.url, { ...p, n: (n.get(p.url)?.n || 0) + 1 });
    return [...n.values()].sort((a, b) => b.n - a.n || a.titulo.localeCompare(b.titulo, 'es'));
  }, [videos]);
  if (!videos.length) return null;
  const filtrados = proyecto ? videos.filter(v => v.proyectos.some(p => p.url === proyecto)) : videos;
  const t = oscuro
    ? { kicker: 'text-[rgb(252_228_56)]', h2: 'text-[rgb(255_251_234)]', sub: 'text-[rgb(255_251_234/0.7)]', titulo: 'text-[rgb(255_251_234)]', meta: 'text-[rgb(255_251_234/0.65)]', chip: 'bg-white/10 text-[rgb(255_251_234)] hover:bg-white/20', select: 'border-white/25 bg-white/10 text-[rgb(255_251_234)]', boton: 'bg-[rgb(252_228_56)] text-[rgb(46_34_92)] hover:bg-white' }
    : { kicker: 'text-amber-600', h2: 'text-slate-900', sub: 'text-slate-500', titulo: 'text-slate-900', meta: 'text-slate-500', chip: 'bg-slate-100 text-slate-600 hover:bg-slate-900 hover:text-white', select: 'border-slate-200 bg-white text-slate-600', boton: 'bg-slate-900 text-white hover:bg-slate-700' };

  return (
    <section ref={seccion} data-ancla="videos" aria-labelledby="titulo-videos" className="mt-20 scroll-mt-36 outline-none sm:scroll-mt-24">
      {calentar && videos[0] && (
        <iframe src={`${YT}/embed/${videos[0].id}?autoplay=0&mute=1&controls=0&playsinline=1`} title="" aria-hidden tabIndex={-1}
          className="pointer-events-none fixed -left-[9999px] top-0 h-[90px] w-[160px] opacity-0" referrerPolicy="strict-origin-when-cross-origin" loading="eager" />
      )}
      <div className="text-center">
        <p className={cn('inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-[0.2em]', t.kicker)}><Play className="h-3.5 w-3.5 fill-current" aria-hidden /> Vídeos</p>
        <h2 id="titulo-videos" className={cn('mx-auto mt-2 max-w-2xl text-3xl font-black tracking-tight sm:text-4xl', t.h2)}>Los vídeos de nuestros proyectos</h2>
        <p className={cn('mt-3 text-sm font-semibold', t.sub)}>
          {videos.length} {videos.length === 1 ? 'vídeo' : 'vídeos'} de {proyectos.length} {proyectos.length === 1 ? 'proyecto' : 'proyectos'} · del más reciente al más antiguo · pasa el ratón por encima para verlo
        </p>
      </div>

      {proyectos.length > 1 && (
        <div className="mt-6 flex justify-center">
          <label className="relative">
            <span className="sr-only">Proyecto</span>
            <select value={proyecto} onChange={e => { setProyecto(e.target.value); setCuantos(POR_VEZ); }}
              className={cn('h-9 appearance-none rounded-full border pl-4 pr-9 text-sm font-bold focus:outline-none', t.select)}>
              <option value="">Todos los proyectos</option>
              {proyectos.map(p => <option key={p.url} value={p.url}>{p.titulo} ({p.n})</option>)}
            </select>
            <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 opacity-60" />
          </label>
        </div>
      )}

      <ul className="mt-8 grid list-none grid-cols-1 gap-x-5 gap-y-8 p-0 sm:grid-cols-2 lg:grid-cols-3" onPointerLeave={() => setVista(null)}>
        {filtrados.slice(0, cuantos).map(v => (
          <Tarjeta key={v.id} v={v} t={t} viendo={vista === v.id} ver={() => setVista(v.id)} dejar={() => setVista(x => (x === v.id ? null : x))} abrir={() => { setVista(null); setAbierto(v); }} />
        ))}
      </ul>

      {filtrados.length > cuantos && (
        <div className="mt-8 text-center">
          <button type="button" onClick={() => setCuantos(c => c + POR_VEZ)} className={cn('inline-flex h-11 items-center gap-2 rounded-full px-6 text-sm font-bold', t.boton)}>
            Ver más vídeos <span className="opacity-60">({filtrados.length - cuantos})</span>
          </button>
        </div>
      )}

      {abierto && <Reproductor v={abierto} cerrar={() => setAbierto(null)} />}
    </section>
  );
}

function Tarjeta({ v, t, viendo, ver, dejar, abrir }: {
  v: VideoSitio; t: Record<string, string>; viendo: boolean; ver: () => void; dejar: () => void; abrir: () => void;
}) {
  const espera = useRef(0);
  const marco = useRef<HTMLIFrameElement>(null);
  const [cargado, setCargado] = useState(false);
  useEffect(() => { if (!viendo) setCargado(false); }, [viendo]);
  useEffect(() => () => window.clearTimeout(espera.current), []);
  // The picture gives way when the player says the video is playing; if it never says, after 2.5 s.
  useEffect(() => {
    if (!viendo) return;
    const oir = (e: MessageEvent) => {
      if (e.origin !== YT || e.source !== marco.current?.contentWindow) return;
      let d: any; try { d = typeof e.data === 'string' ? JSON.parse(e.data) : e.data; } catch { return; }
      const info = d?.info;
      if ((d?.event === 'onStateChange' && info === 1) || (d?.event === 'infoDelivery' && (info?.playerState === 1 || (typeof info?.currentTime === 'number' && info.currentTime > 0)))) setCargado(true);
    };
    window.addEventListener('message', oir);
    const t = window.setTimeout(() => setCargado(true), 2500);
    return () => { window.removeEventListener('message', oir); window.clearTimeout(t); };
  }, [viendo]);
  // The player only starts talking once something says it is listening, and it may not be ready at its `load`
  // event, so this says it three times (YouTube's own script does the same until the player answers).
  const escuchar = () => {
    for (const ms of [0, 250, 700]) window.setTimeout(() => {
      const w = marco.current?.contentWindow;
      if (!w) return;
      w.postMessage(JSON.stringify({ event: 'listening', id: v.id, channel: 'widget' }), YT);
      w.postMessage(JSON.stringify({ event: 'command', func: 'addEventListener', args: ['onStateChange'], id: v.id, channel: 'widget' }), YT);
    }, ms);
  };
  const dur = duracionCorta(v.duracion);
  const fecha = fechaCorta(v);
  return (
    <li className="min-w-0" data-video={v.id}>
      <article className="group">
        <button type="button" onClick={abrir} aria-label={`Ver el vídeo: ${v.titulo}`}
          onPointerEnter={e => { if (e.pointerType !== 'mouse') return; window.clearTimeout(espera.current); espera.current = window.setTimeout(ver, ESPERA_MS); }}
          onPointerLeave={() => { window.clearTimeout(espera.current); dejar(); }}
          className="relative block aspect-video w-full overflow-hidden rounded-2xl bg-black text-left shadow-md outline-none ring-offset-2 transition-transform duration-300 hover:scale-[1.02] focus-visible:ring-4 focus-visible:ring-[rgb(252_228_56)]">
          <img src={v.miniatura} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" draggable={false}
            className={cn('absolute inset-0 h-full w-full object-cover transition-opacity duration-500', viendo && cargado && 'opacity-0')} />
          {/* The player is drawn at 160 % and shrunk back (to 102 %). Below about 400 px wide YouTube switches to its
              small layout, which lays its title, a pause button and its logo over the video even with controls=0
              (seen in production on 2026-12-12); at this size it uses the normal one, which keeps them hidden. */}
          {viendo && (
            <iframe ref={marco} src={reproductor(v.id, true)} title={v.titulo} tabIndex={-1} aria-hidden onLoad={escuchar}
              className={cn('pointer-events-none absolute left-0 top-0 h-[160%] w-[160%] origin-top-left scale-[0.6375] transition-opacity duration-500', cargado ? 'opacity-100' : 'opacity-0')}
              referrerPolicy="strict-origin-when-cross-origin" allow="autoplay; encrypted-media; picture-in-picture" />
          )}
          <span aria-hidden className={cn('absolute left-1/2 top-1/2 grid h-14 w-14 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-black/55 text-white backdrop-blur-sm transition-opacity duration-300', viendo ? 'opacity-0' : 'opacity-100')}>
            <Play className="ml-0.5 h-6 w-6 fill-current" />
          </span>
          {dur && <span className="absolute bottom-2 right-2 rounded-md bg-black/80 px-1.5 py-0.5 text-xs font-bold tabular-nums text-white">{dur}</span>}
          {viendo && <span className="absolute left-2 top-2 rounded-md bg-black/70 px-1.5 py-0.5 text-[11px] font-bold text-white">Vista previa sin sonido · pulsa para verlo</span>}
          {/* While the player starts: a thin bar running along the bottom, so the hover answers at once */}
          {viendo && !cargado && <span aria-hidden className="absolute inset-x-0 bottom-0 h-1 animate-pulse bg-[rgb(252_228_56)]" />}
        </button>
        <div className="mt-3 flex flex-col gap-1.5">
          <h3 className={cn('line-clamp-2 text-[15px] font-black leading-snug', t.titulo)}>
            <button type="button" onClick={abrir} className="text-left hover:underline">{v.titulo}</button>
          </h3>
          <div className="flex flex-wrap items-center gap-1.5">
            {v.proyectos.slice(0, 2).map(p => (
              <Link key={p.url} to={p.url} data-interno="" className={cn('rounded-full px-2.5 py-1 text-[11px] font-bold', t.chip)}>{p.titulo}</Link>
            ))}
            {fecha && <span className={cn('text-xs font-semibold', t.meta)}>{fecha}</span>}
          </div>
        </div>
      </article>
    </li>
  );
}

/** The video big, with sound, over the page. Escape, the cross or the dark around it closes it. */
function Reproductor({ v, cerrar }: { v: VideoSitio; cerrar: () => void }) {
  const boton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') cerrar(); };
    window.addEventListener('keydown', esc);
    const antes = document.activeElement as HTMLElement | null;
    boton.current?.focus();
    const scroll = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', esc); document.body.style.overflow = scroll; antes?.focus?.(); };
  }, []);
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={v.titulo} className="fixed inset-0 z-[80] flex items-center justify-center bg-black/85 p-3 sm:p-8" onClick={cerrar}>
      <div className="w-full max-w-5xl" onClick={e => e.stopPropagation()}>
        <div className="mb-3 flex items-start justify-between gap-3">
          <p className="min-w-0 text-base font-black leading-snug text-white sm:text-lg">{v.titulo}</p>
          <button ref={boton} type="button" onClick={cerrar} aria-label="Cerrar el vídeo" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white/15 text-white hover:bg-white/25">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="aspect-video overflow-hidden rounded-2xl bg-black">
          <iframe src={reproductor(v.id, false)} title={v.titulo} className="h-full w-full" referrerPolicy="strict-origin-when-cross-origin"
            allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture" allowFullScreen />
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {v.proyectos.map(p => (
            <Link key={p.url} to={p.url} data-interno="" onClick={cerrar} className="rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-white hover:bg-white/25">{p.titulo}</Link>
          ))}
          <a href={`https://www.youtube.com/watch?v=${v.id}`} target="_blank" rel="noopener noreferrer" className="ml-auto inline-flex items-center gap-1 text-xs font-bold text-white/80 hover:text-white">
            Ver en YouTube <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </div>,
    document.body,
  );
}
