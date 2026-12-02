import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Check, ChevronDown, Globe } from 'lucide-react';
import { cn } from '../../utils/cn';

// EL SELECTOR DE IDIOMA (2026-11-10, Eugenio: «arriba a la derecha del todo, para transitar del español al
// inglés»). Cada idioma es su propio dominio (`traducciones.ts`) y cada enlace lleva a la misma página en ese idioma.
//
// 2026-12-02, Eugenio: «haz que los idiomas te aparezcan en función de la IP del país, y que el listado de idiomas
// esté compactado en un botón que sea "Idioma" en el menú».
//   · One button, «Idioma» with the current one (ES), that opens the list with each language's own name.
//   · The first visit lands in the visitor's language. Not by IP: by the languages the browser says its person reads
//     (`navigator.languages`). A country is not a language (a Brazilian in Madrid, a Spaniard in London, Catalan,
//     Basque…), and a country lookup needs a geolocation database on the server that the site does not have.
//     Only once, only for people (never a robot: Google reads with an English browser and would be sent to the English
//     copy, and the Spanish pages would vanish from its index), and only if the browser does not also read the
//     current language. Choosing a language in the list always wins and is remembered by the site it leads to
//     (`?idioma=elegido` in the link: each language is another domain, so it cannot be told directly).
type Idioma = { id: string; host: string; etiqueta: string; nombre: string };
type Datos = { actual: string; idiomas: Idioma[]; rutas: Record<string, Record<string, string>> };

const ELEGIDO = 'idioma-elegido';
const ROBOT = /bot|crawl|spider|slurp|lighthouse|headless|preview|facebookexternalhit|embedly|whatsapp|telegram/i;

function datosIdioma(): Datos | undefined {
  return typeof window !== 'undefined' ? (window as any).__IDIOMA_SITIO__ : undefined;
}

/** The same page in another language: its address, translating the path's pieces the replica renames. */
function direccionEn(datos: Datos, destino: string, pathname: string): string {
  const desdeActual = Object.fromEntries(Object.entries(datos.rutas[datos.actual] || {}).map(([es, otro]) => [otro, es]));
  const tramos = pathname.split('/').filter(Boolean).map(t => desdeActual[t] || t);
  const camino = tramos.map(t => datos.rutas[destino]?.[t] || t).join('/');
  const host = datos.idiomas.find(i => i.id === destino)?.host || '';
  return `https://${host}/${camino}`;
}

/** First visit: the visitor's language, if this site has it and the browser does not read the current one. */
function useIdiomaDelVisitante(datos: Datos | undefined) {
  useEffect(() => {
    if (!datos || datos.idiomas.length < 2) return;
    try {
      const q = new URLSearchParams(window.location.search);
      if (q.has('idioma')) {
        // Arrived from a choice (or from this very redirection): remember it here and tidy the address.
        window.localStorage.setItem(ELEGIDO, '1');
        q.delete('idioma');
        const resto = q.toString();
        window.history.replaceState(window.history.state, '', window.location.pathname + (resto ? `?${resto}` : '') + window.location.hash);
        return;
      }
      if (window.localStorage.getItem(ELEGIDO)) return;
      if (navigator.webdriver || ROBOT.test(navigator.userAgent)) return;
      const lee = (navigator.languages?.length ? navigator.languages : [navigator.language]).map(l => String(l || '').slice(0, 2).toLowerCase());
      if (!lee.length || lee.includes(datos.actual)) { window.localStorage.setItem(ELEGIDO, '1'); return; }
      const destino = lee.find(l => datos.idiomas.some(i => i.id === l));
      window.localStorage.setItem(ELEGIDO, '1');
      if (!destino || destino === datos.actual) return;
      window.location.replace(`${direccionEn(datos, destino, window.location.pathname)}?idioma=auto${window.location.hash}`);
    } catch { /* sin almacenamiento o sin `navigator`: se queda donde está */ }
  }, [datos]);
}

export default function SelectorIdioma({ enMenu = false }: { enMenu?: boolean }) {
  const datos = datosIdioma();
  const { pathname } = useLocation();
  const [abierto, setAbierto] = useState(false);
  const caja = useRef<HTMLDivElement>(null);
  useIdiomaDelVisitante(enMenu ? undefined : datos);
  useEffect(() => {
    if (!abierto) return;
    const fuera = (e: PointerEvent) => { if (!caja.current?.contains(e.target as Node)) setAbierto(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setAbierto(false); };
    document.addEventListener('pointerdown', fuera); document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', fuera); document.removeEventListener('keydown', esc); };
  }, [abierto]);
  if (!datos || datos.idiomas.length < 2) return null;
  const actual = datos.idiomas.find(i => i.id === datos.actual);
  const lista = (
    <ul className={cn('m-0 list-none p-0', !enMenu && 'absolute right-0 top-full z-50 mt-2 w-48 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl')}>
      {datos.idiomas.map(i => {
        const es = i.id === datos.actual;
        return (
          <li key={i.id}>
            <a href={es ? undefined : `${direccionEn(datos, i.id, pathname)}?idioma=elegido`} hrefLang={i.id} lang={i.id}
              aria-current={es ? 'true' : undefined} onClick={() => setAbierto(false)}
              className={cn('flex min-h-10 items-center justify-between gap-3 rounded-xl px-3 text-sm font-semibold',
                es ? 'cursor-default bg-slate-100 text-slate-900' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-950')}>
              {i.nombre}
              {es && <Check className="h-4 w-4" aria-hidden />}
            </a>
          </li>
        );
      })}
    </ul>
  );
  return (
    <div ref={caja} className={cn('relative shrink-0', enMenu && 'w-full')}>
      <button type="button" onClick={() => setAbierto(v => !v)} aria-expanded={abierto} aria-haspopup="true"
        className={cn('inline-flex h-10 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700 hover:text-slate-950',
          enMenu && 'w-full justify-center')}>
        <Globe className="h-4 w-4" aria-hidden />
        Idioma
        <span className="text-xs font-bold text-slate-400">{actual?.etiqueta}</span>
        <ChevronDown className={cn('h-3.5 w-3.5 transition-transform', abierto && 'rotate-180')} aria-hidden />
      </button>
      {abierto && (enMenu ? <div className="mt-2">{lista}</div> : lista)}
    </div>
  );
}
