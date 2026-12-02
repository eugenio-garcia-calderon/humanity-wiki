import { useState, type FormEvent } from 'react';
import { Loader2, LockKeyhole } from 'lucide-react';
import CabeceraSitio from '../CabeceraSitio';
import { useSitio } from '../ContextoSitio';
import { marcarSesionSitio } from './edicionSitio';

// ============================================================================
// ENTRAR A EDITAR, EN LA PROPIA WEB (2026-12-02, Eugenio: «que sea en el mismo dominio»)
// ============================================================================
// `dominio/entrar?volver=/ruta`. The site's own bar and type, a card with e-mail and password, and back to where the
// hidden dot was pressed, now with editing on (edicionSitio.tsx). Only accounts that can edit this site get in: the
// server refuses the rest (auth.ts, `dominioPropioDe`). No Google button: Google only lets its sign-in run on the
// addresses it was told about, and this domain is not one of them. No sign-up either: this is a door for the team.

/** Only a path of this same site: `//otro.com` or a full address would make the login a redirector. */
export function volverSeguro(v: string | null): string {
  return v && /^\/(?![\/\\])/.test(v) ? v : '/';
}

export default function EntrarSitio() {
  const sitio = useSitio();
  const raizId = sitio?.raizId || '';
  const volver = volverSeguro(new URLSearchParams(window.location.search).get('volver'));
  const [email, setEmail] = useState('');
  const [clave, setClave] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const entrar = async (e: FormEvent) => {
    e.preventDefault();
    setEnviando(true); setError(null);
    const r = await fetch('/api/auth/login', {
      method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email.trim(), password: clave }),
    }).catch(() => null);
    if (r?.ok) {
      marcarSesionSitio(true);
      try { sessionStorage.removeItem('sitio-ver-como-visitante'); } catch { /* */ }
      window.location.assign(volver);
      return;
    }
    const j = await r?.json().catch(() => null);
    setError(j?.error || (r ? 'No se ha podido entrar.' : 'Sin conexión. Inténtalo otra vez.'));
    setEnviando(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 px-4 pt-[18px] sm:px-6 sm:pt-5">
      {raizId && <CabeceraSitio raizId={raizId} simple />}
      <main className="mx-auto mt-10 max-w-sm sm:mt-16">
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <span className="grid h-11 w-11 place-items-center rounded-2xl bg-slate-900 text-white"><LockKeyhole className="h-5 w-5" /></span>
          <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-slate-900">Entrar a editar</h1>
          <p className="mt-1 text-sm text-slate-600">Para el equipo de esta web. Verás las páginas tal como se publican, y podrás cambiar sus textos donde están.</p>
          <form onSubmit={entrar} className="mt-5 grid gap-3">
            <label className="grid gap-1 text-sm font-semibold text-slate-700">
              Correo
              <input type="email" required autoComplete="username" value={email} onChange={e => setEmail(e.target.value)}
                className="h-11 rounded-xl border border-slate-300 px-3 text-base font-normal text-slate-900 outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10" />
            </label>
            <label className="grid gap-1 text-sm font-semibold text-slate-700">
              Contraseña
              <input type="password" required autoComplete="current-password" value={clave} onChange={e => setClave(e.target.value)}
                className="h-11 rounded-xl border border-slate-300 px-3 text-base font-normal text-slate-900 outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10" />
            </label>
            {error && <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 text-sm font-semibold text-rose-700">{error}</p>}
            <button type="submit" disabled={enviando}
              className="mt-1 inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 font-bold text-white transition-colors hover:bg-slate-700 disabled:opacity-60">
              {enviando && <Loader2 className="h-4 w-4 animate-spin" />}Entrar
            </button>
          </form>
          <p className="mt-4 text-xs text-slate-500">
            ¿Entras siempre con Google, o la has olvidado? Pide una en <a href="https://humanity.wiki/login" className="font-semibold text-slate-700 underline underline-offset-2">humanity.wiki</a> con «He olvidado mi contraseña» y vuelve aquí.
          </p>
        </div>
      </main>
    </div>
  );
}
