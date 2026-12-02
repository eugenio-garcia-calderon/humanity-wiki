import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { Eye, LogOut, PenLine } from 'lucide-react';
import { cn } from '../../../utils/cn';

// ============================================================================
// EDITAR LA WEB EN SU PROPIO DOMINIO (2026-12-02, Eugenio)
// ============================================================================
// «Cuando pincho en ese botón oculto me lleva a una web de Humanity Wiki que no es lo que yo busco. Yo busco que sea
// en el mismo dominio, que se abra una especie de editor donde la estética sea la misma y lo que yo vea editando sea
// exactamente igual a lo que se ve luego de forma pública.»
//
// So there is no second screen to edit in. Whoever can edit the site logs in on the site itself (`/entrar`, see
// EntrarSitio and the server's `dominioPropioDe` in auth.ts) and then sees the very same pages, the same components,
// with the texts that can change answering to a click. A bar at the bottom says so, lets them look at it as a
// visitor would, and logs out.
//
// WHO IS ASKED: only browsers that logged in here (`sitio-sesion` in localStorage, set by /entrar). The session
// cookie is HttpOnly, so the page cannot see it; without that mark every visitor of the site would pay one more
// request per page to learn they are nobody. A mark left behind after the session expires costs one request and
// is then removed.

const MARCA = 'sitio-sesion';
const VISITANTE = 'sitio-ver-como-visitante';

export function marcarSesionSitio(activa: boolean) {
  try { if (activa) localStorage.setItem(MARCA, '1'); else localStorage.removeItem(MARCA); } catch { /* sin almacenamiento */ }
}
const haySesionMarcada = () => { try { return localStorage.getItem(MARCA) === '1'; } catch { return false; } };

type Edicion = {
  /** Editing is on: the session can edit this site and is not looking at it as a visitor. */
  edita: boolean;
  /** The session can edit this site (whether or not it is looking as a visitor right now). */
  puede: boolean;
  nombre: string | null;
  verComoVisitante: boolean;
  setVerComoVisitante: (v: boolean) => void;
  /** A save failed: the bar says so. */
  avisar: (texto: string) => void;
};
const Contexto = createContext<Edicion>({ edita: false, puede: false, nombre: null, verComoVisitante: false, setVerComoVisitante: () => {}, avisar: () => {} });
export const useEdicionSitio = () => useContext(Contexto);

export function ProveedorEdicionSitio({ raizId, children }: { raizId: string | null; children: ReactNode }) {
  const [puede, setPuede] = useState(false);
  const [nombre, setNombre] = useState<string | null>(null);
  const [verComoVisitante, setVer] = useState(() => { try { return sessionStorage.getItem(VISITANTE) === '1'; } catch { return false; } });
  const [aviso, setAviso] = useState<string | null>(null);

  useEffect(() => {
    if (!raizId || !haySesionMarcada()) return;
    let vivo = true;
    (async () => {
      const me = await fetch('/api/auth/me', { credentials: 'include' }).then(r => (r.ok ? r.json() : null)).catch(() => null);
      if (!vivo) return;
      if (!me?.user) { marcarSesionSitio(false); return; }
      const w = await fetch(`/api/windows/${encodeURIComponent(raizId)}`, { credentials: 'include' }).then(r => (r.ok ? r.json() : null)).catch(() => null);
      if (!vivo) return;
      setNombre(me.user.displayName || me.user.name || me.user.email || null);
      setPuede(!!w?.puedo_editar);
    })();
    return () => { vivo = false; };
  }, [raizId]);

  const setVerComoVisitante = (v: boolean) => {
    setVer(v);
    try { if (v) sessionStorage.setItem(VISITANTE, '1'); else sessionStorage.removeItem(VISITANTE); } catch { /* */ }
  };
  const avisar = useCallback((t: string) => setAviso(t), []);
  useEffect(() => { if (!aviso) return; const t = setTimeout(() => setAviso(null), 6000); return () => clearTimeout(t); }, [aviso]);

  const valor: Edicion = { edita: puede && !verComoVisitante, puede, nombre, verComoVisitante, setVerComoVisitante, avisar };
  return (
    <Contexto.Provider value={valor}>
      {children}
      {puede && <BarraEdicion valor={valor} aviso={aviso} />}
    </Contexto.Provider>
  );
}

function BarraEdicion({ valor, aviso }: { valor: Edicion; aviso: string | null }) {
  const salir = async () => {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' }).catch(() => null);
    marcarSesionSitio(false);
    try { sessionStorage.removeItem(VISITANTE); } catch { /* */ }
    window.location.reload();
  };
  return (
    <div data-barra-edicion className="pointer-events-none fixed inset-x-0 bottom-3 z-[60] flex justify-center px-3">
      <div role="region" aria-label="Edición de la web" className="pointer-events-auto flex max-w-full items-center gap-1.5 rounded-full border border-slate-200 bg-white/95 py-1.5 pl-3 pr-1.5 text-sm shadow-xl backdrop-blur">
        {aviso
          ? <span role="alert" className="px-1 font-semibold text-rose-700">{aviso}</span>
          : valor.edita
            ? <span className="inline-flex min-w-0 items-center gap-1.5 font-semibold text-slate-800"><PenLine className="h-4 w-4 shrink-0 text-emerald-600" /><span className="truncate">Editando: toca un texto para cambiarlo</span></span>
            : <span className="inline-flex min-w-0 items-center gap-1.5 font-semibold text-slate-600"><Eye className="h-4 w-4 shrink-0" /><span className="truncate">Así la ve un visitante</span></span>}
        <button type="button" onClick={() => valor.setVerComoVisitante(!valor.verComoVisitante)}
          className={cn('h-8 shrink-0 rounded-full px-3 font-bold transition-colors', valor.verComoVisitante ? 'bg-slate-900 text-white hover:bg-slate-700' : 'bg-slate-100 text-slate-700 hover:bg-slate-200')}>
          {valor.verComoVisitante ? 'Editar' : 'Ver como visitante'}
        </button>
        <button type="button" onClick={salir} aria-label="Cerrar sesión" title={valor.nombre ? `Cerrar la sesión de ${valor.nombre}` : 'Cerrar sesión'}
          className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-slate-900">
          <LogOut className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

// ── Saving a page's settings from the site ──
/** Reads the page, changes its config with `mutar` and writes it back, refusing to overwrite a save made in between
 *  (`version_base`): on that conflict it reads again and applies the same change once more. The config is replaced
 *  whole by the server, so it must be the full current one, never a remembered copy. */
export async function cambiarConfigPagina(id: string, mutar: (config: any) => any | null): Promise<boolean> {
  for (let intento = 0; intento < 3; intento++) {
    const w = await fetch(`/api/windows/${encodeURIComponent(id)}`, { credentials: 'include' }).then(r => (r.ok ? r.json() : null)).catch(() => null);
    if (!w?.puedo_editar) return false;
    const config = mutar(structuredClone(w.config || {}));
    if (config === null) return false; // nothing to change (e.g. the block is not in this page)
    const r = await fetch(`/api/windows/${encodeURIComponent(id)}`, {
      method: 'PUT', credentials: 'include', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ config, version_base: w.version }),
    }).catch(() => null);
    if (r?.ok) return true;
    if (r?.status !== 409) return false;
  }
  return false;
}

export async function cambiarTituloPagina(id: string, titulo: string): Promise<boolean> {
  const r = await fetch(`/api/windows/${encodeURIComponent(id)}`, {
    method: 'PUT', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title: titulo }),
  }).catch(() => null);
  return !!r?.ok;
}

/** Changes the text of one block, wherever it is in the tree of blocks (children live in `bloques`). */
export function cambiarTextoDeBloque(bloques: any[], id: string, texto: string): boolean {
  for (const b of bloques || []) {
    if (!b || typeof b !== 'object') continue;
    if (b.id === id) { b.texto = texto; return true; }
    if (Array.isArray(b.bloques) && cambiarTextoDeBloque(b.bloques, id, texto)) return true;
  }
  return false;
}
