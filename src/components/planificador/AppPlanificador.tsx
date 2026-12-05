import { createContext, lazy, Suspense, useCallback, useContext, useEffect, useState } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { miSesion, type Sesion } from './api';
import BotonOpinion from '../sitio/BotonOpinion';

// ============================================================================
// PLANIFICADOR ECONÓMICO DE PROYECTOS — LA APLICACIÓN (2026-12-05, Eugenio)
// ============================================================================
// luzhumanidad.com/planificador/…, mounted by AplicacionDeDominio when the site's root says `sitio.planificador`.
//   /planificador                     landing (no session) or «Mis planes»
//   /planificador/entrar | registro   the account, on this same domain (auth.ts: open accounts, migration 0257)
//   /planificador/manual              the manual
//   /planificador/inversores/:pagina  the dossier for investors: no tool menu, printable to PDF, editable by the team
//   /planificador/inversores/:pagina/prestamo  the loan form, reached from the dossier's «Hacer un préstamo»
//   /planificador/:id/:pestana?       a plan: questionnaire the first time, then its tabs
// The «¿Qué mejorarías?» button sits bottom right on every screen (`BotonOpinion`, sent to the Hormiguero).

const Inicio = lazy(() => import('./Inicio'));
const Cuenta = lazy(() => import('./Cuenta'));
const Manual = lazy(() => import('./Manual'));
const VistaInversores = lazy(() => import('./VistaInversores'));
const PaginaPrestamo = lazy(() => import('./VistaInversores').then(m => ({ default: m.PaginaPrestamo })));
const Shell = lazy(() => import('./Shell'));

type ContextoSesion = { sesion: Sesion; cargando: boolean; recargar: () => Promise<void> };
const Contexto = createContext<ContextoSesion>({ sesion: null, cargando: true, recargar: async () => {} });
export const useSesion = () => useContext(Contexto);

export const Cargando = ({ texto = 'Cargando…' }: { texto?: string }) => (
  <div className="grid min-h-[50vh] place-items-center text-slate-500"><span className="inline-flex items-center gap-2 text-sm"><Loader2 className="h-5 w-5 animate-spin" aria-hidden />{texto}</span></div>
);

/** Pages that need a session send you to log in and bring you back. */
export function ConSesion({ children }: { children: React.ReactNode }) {
  const { sesion, cargando } = useSesion();
  const { pathname, search } = useLocation();
  if (cargando) return <Cargando />;
  if (!sesion) return <Navigate to={`/planificador/entrar?volver=${encodeURIComponent(pathname + search)}`} replace />;
  return <>{children}</>;
}

export default function AppPlanificador() {
  const [sesion, setSesion] = useState<Sesion>(null);
  const [cargando, setCargando] = useState(true);
  const recargar = useCallback(async () => { setSesion(await miSesion()); setCargando(false); }, []);
  useEffect(() => { void recargar(); }, [recargar]);
  // The tab says which tool this is (the site's own title is the Lab's). The dossier puts the project's name instead.
  useEffect(() => { document.documentElement.lang = 'es'; document.title = 'Planificador económico de proyectos · Luz & Humanidad'; }, []);
  const { pathname } = useLocation();
  const esDossier = pathname.includes('/planificador/inversores/');

  return (
    <Contexto.Provider value={{ sesion, cargando, recargar }}>
      <div className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        <Suspense fallback={<Cargando />}>
          <Routes>
            <Route index element={<Inicio />} />
            <Route path="entrar" element={<Cuenta modo="entrar" />} />
            <Route path="registro" element={<Cuenta modo="registro" />} />
            <Route path="manual" element={<Manual />} />
            <Route path="inversores/:pagina" element={<VistaInversores />} />
            <Route path="inversores/:pagina/prestamo" element={<PaginaPrestamo />} />
            <Route path=":id/*" element={<ConSesion><Shell /></ConSesion>} />
          </Routes>
        </Suspense>
        {/* Feedback bottom right (Eugenio: «un botón abajo a la derecha de feedback para mejorar la herramienta»).
            Not on the investors' dossier: it is the project's page, not the tool's. */}
        {!esDossier && <div className="print:hidden"><BotonOpinion lado="derecha" contexto="Planificador económico de proyectos" /></div>}
      </div>
    </Contexto.Provider>
  );
}
