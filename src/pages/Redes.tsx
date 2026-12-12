import { useCallback, useEffect, useMemo, useState } from 'react';
import { NavLink, Route, Routes, Link } from 'react-router-dom';
import { Inbox, CalendarDays, BarChart3, Users, Lightbulb, Plug, Plus, Loader2 } from 'lucide-react';
import { cn } from '../utils/cn';
import { useAuth, ROLE } from '../contexts/AuthContext';
import { llamar, type Estado, type Publicacion } from '../components/redes/api';
import Editor from '../components/redes/Editor';
import { Bandeja, Calendario, Aprendizajes } from '../components/redes/Vistas';
import { Estadisticas, Comunidad } from '../components/redes/Numeros';
import { Cuentas } from '../components/redes/Cuentas';

// ============================================================================
// humanity.wiki/redes — THE SOCIAL NETWORKS OF LUZ & HUMANIDAD (2026-12-12)
// ============================================================================
// Eugenio: «gestionar todas las redes sociales de Luz y Humanidad… dándole a la aprobación… se publiquen… track…
// calendario… se vayan agregando la experiencia de lo que funciona y lo que no». Its own page, outside the platform's
// frame (like /aeromovil), for the administration only. Server: `src/server/redes.ts`.

const PESTANAS = [
  { a: '', texto: 'Bandeja', Icono: Inbox },
  { a: 'calendario', texto: 'Calendario', Icono: CalendarDays },
  { a: 'estadisticas', texto: 'Números', Icono: BarChart3 },
  { a: 'comunidad', texto: 'Comunidad', Icono: Users },
  { a: 'aprendizajes', texto: 'Aprendizajes', Icono: Lightbulb },
  { a: 'cuentas', texto: 'Cuentas', Icono: Plug },
];

export default function Redes() {
  const { user, loading } = useAuth();
  useEffect(() => { document.title = 'Redes · Luz & Humanidad'; }, []);
  if (loading) return <div className="grid min-h-screen place-items-center"><Loader2 className="h-6 w-6 animate-spin text-slate-400" /></div>;
  if (!user) return (
    <div className="grid min-h-screen place-items-center bg-slate-50 p-6 text-center">
      <div><p className="text-lg font-black text-slate-900">Redes de Luz & Humanidad</p><p className="mt-2 text-sm text-slate-600">Entra con tu cuenta para gestionarlas.</p>
        <Link to="/login?volver=/redes" className="mt-4 inline-block rounded-xl bg-slate-900 px-5 py-3 text-sm font-black text-white">Entrar</Link></div>
    </div>
  );
  if ((user.roleLevel ?? 0) < ROLE.ADMIN) return <div className="grid min-h-screen place-items-center bg-slate-50 p-6 text-center text-sm text-slate-600">Las redes de la asociación son solo para la administración.</div>;
  return <AppRedes />;
}

export function AppRedes() {
  const [estado, setEstado] = useState<Estado | null>(null);
  const [publicaciones, setPublicaciones] = useState<Publicacion[]>([]);
  const [error, setError] = useState('');
  const [editor, setEditor] = useState<{ p: Publicacion | null; fecha?: string } | null>(null);

  const recargar = useCallback(() => {
    llamar<Estado>('/estado').then(setEstado).catch(e => setError(e.message));
    llamar<{ publicaciones: Publicacion[] }>('/publicaciones').then(r => setPublicaciones(r.publicaciones)).catch(e => setError(e.message));
  }, []);
  useEffect(() => { recargar(); }, [recargar]);
  // Approved posts go out on their own: while one is waiting, the list refreshes every minute.
  useEffect(() => {
    if (!publicaciones.some(p => p.estado === 'aprobada')) return;
    const t = window.setInterval(recargar, 60_000);
    return () => window.clearInterval(t);
  }, [publicaciones, recargar]);

  const cambio = (p: Publicacion | null) => {
    if (!p) { recargar(); return; }
    setPublicaciones(l => [p, ...l.filter(x => x.id !== p.id)]);
  };
  const hayCuentas = useMemo(() => !!estado?.cuentas.some(c => c.con_llave), [estado]);

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
          <Link to="/redes" className="mr-auto text-lg font-black tracking-tight text-slate-900 md:mr-0">Redes <span className="text-violet-700">Luz & Humanidad</span></Link>
          <nav aria-label="Secciones" className="order-last -mx-1 flex w-full gap-1 overflow-x-auto md:order-none md:w-auto md:flex-1">
            {PESTANAS.map(({ a, texto, Icono }) => (
              <NavLink key={a} to={a ? `/redes/${a}` : '/redes'} end={!a}
                className={({ isActive }) => cn('inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-bold transition', isActive ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100')}>
                <Icono className="h-4 w-4" /> {texto}
              </NavLink>
            ))}
          </nav>
          <button type="button" onClick={() => setEditor({ p: null })} disabled={!estado}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-black text-white hover:bg-emerald-700 disabled:opacity-40"><Plus className="h-4 w-4" /> Nueva</button>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">
        {error && <p className="mb-4 rounded-xl bg-red-50 p-3 text-sm font-bold text-red-800">{error}</p>}
        {estado && !hayCuentas && (
          <p className="mb-4 rounded-2xl bg-amber-50 p-3 text-sm text-amber-900 ring-1 ring-amber-200">
            Todavía no hay ninguna red conectada. Puedes ir preparando publicaciones y el calendario; para que salgan, conecta Facebook e Instagram en <Link to="/redes/cuentas" className="font-bold underline">Cuentas</Link>.
          </p>
        )}
        {!estado ? <div className="grid place-items-center py-20"><Loader2 className="h-6 w-6 animate-spin text-slate-400" /></div> : (
          <Routes>
            <Route index element={<Bandeja publicaciones={publicaciones} abrir={p => setEditor({ p })} nueva={() => setEditor({ p: null })} />} />
            <Route path="calendario" element={<Calendario publicaciones={publicaciones} abrir={p => setEditor({ p })} nuevaEn={fecha => setEditor({ p: null, fecha })} />} />
            <Route path="estadisticas" element={<Estadisticas hayCuentas={hayCuentas} />} />
            <Route path="comunidad" element={<Comunidad hayCuentas={hayCuentas} />} />
            <Route path="aprendizajes" element={<Aprendizajes estado={estado} />} />
            <Route path="cuentas" element={<Cuentas estado={estado} recargar={recargar} />} />
          </Routes>
        )}
      </main>
      {editor && estado && <Editor estado={estado} inicial={editor.p} fechaInicial={editor.fecha} onCerrar={() => setEditor(null)} onCambio={cambio} />}
    </div>
  );
}
