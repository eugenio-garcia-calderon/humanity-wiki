import { createContext, lazy, Suspense, useContext, useEffect, useRef, useState } from 'react';
import { Link, NavLink, Navigate, Route, Routes, useNavigate, useParams } from 'react-router-dom';
import { AlertTriangle, BookOpen, Building2, CalendarDays, Check, ChevronDown, CircleDollarSign, Cloud, CloudOff, FileText, Landmark, LayoutDashboard, LineChart, Loader2, LogOut, Receipt, Settings, ShieldAlert, Users, Wallet } from 'lucide-react';
import { cn } from '../../utils/cn';
import { useSesion, Cargando } from './AppPlanificador';
import { usePlan, useResultado, type EstadoGuardado } from './usePlan';
import { salir, listarPlanes, type ResumenPlan, type PlanLeido } from './api';
import type { Plan, Resultado } from './modelo';

// The tool's bar (every screen of the planner) and the open plan: its tabs, the questionnaire the first time, and
// the plan's state shared by every tab through `usePlanAbierto()`.

const Cuestionario = lazy(() => import('./Cuestionario'));
const Resumen = lazy(() => import('./pestanas/Resumen'));
const Activos = lazy(() => import('./pestanas/Activos'));
const Inversiones = lazy(() => import('./pestanas/Inversiones'));
const Gastos = lazy(() => import('./pestanas/Gastos'));
const Tareas = lazy(() => import('./pestanas/Tareas'));
const Financiacion = lazy(() => import('./pestanas/Financiacion'));
const Riesgos = lazy(() => import('./pestanas/Riesgos'));
const Equipo = lazy(() => import('./pestanas/Equipo'));
const DossierPestana = lazy(() => import('./pestanas/Dossier'));
const Ajustes = lazy(() => import('./pestanas/Ajustes'));

export type PlanAbierto = {
  id: string; plan: Plan; r: Resultado; cambiar: (c: (p: Plan) => void) => void;
  cargado: Omit<PlanLeido, 'plan' | 'version'>; soloLectura: boolean; dossier: string | null; estado: EstadoGuardado;
};
const Ctx = createContext<PlanAbierto | null>(null);
export const usePlanAbierto = () => { const c = useContext(Ctx); if (!c) throw new Error('Fuera de un plan'); return c; };

const PESTANAS = [
  { ruta: 'resumen', nombre: 'Resumen', icono: LayoutDashboard },
  { ruta: 'activos', nombre: 'Activos', icono: Building2 },
  { ruta: 'inversiones', nombre: 'Inversiones', icono: Wallet },
  { ruta: 'gastos', nombre: 'Gastos fijos', icono: Receipt },
  { ruta: 'tareas', nombre: 'Tareas', icono: CalendarDays },
  { ruta: 'financiacion', nombre: 'Financiación', icono: Landmark },
  { ruta: 'riesgos', nombre: 'Riesgos', icono: ShieldAlert },
  { ruta: 'equipo', nombre: 'Equipo', icono: Users },
  { ruta: 'dossier', nombre: 'Dossier', icono: FileText },
  { ruta: 'ajustes', nombre: 'Ajustes', icono: Settings },
];

/** The top bar of the tool: its name (home of the tool), and on the right the account. */
export function BarraHerramienta({ centro, derecha }: { centro?: React.ReactNode; derecha?: React.ReactNode }) {
  const { sesion } = useSesion();
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur print:hidden">
      <a href="#contenido" className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-white focus:px-3 focus:py-2 focus:text-sm focus:font-bold focus:shadow">Saltar al contenido</a>
      <div className="mx-auto flex h-14 max-w-7xl items-center gap-3 px-4 sm:px-6">
        <Link to="/planificador" className="flex min-w-0 items-center gap-2.5 rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-slate-900">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-slate-900 text-amber-300"><LineChart className="h-[18px] w-[18px]" aria-hidden /></span>
          <span className="min-w-0 leading-tight">
            <span className="block truncate text-sm font-extrabold text-slate-900">Planificador económico</span>
            <span className="block truncate text-[11px] text-slate-500">de proyectos · Luz & Humanidad</span>
          </span>
        </Link>
        <div className="min-w-0 flex-1">{centro}</div>
        {derecha}
        {sesion ? <MenuCuenta nombre={sesion.nombre} /> : (
          <nav className="flex items-center gap-1" aria-label="Cuenta">
            <Link to="/planificador/manual" className="hidden h-9 items-center rounded-lg px-3 text-sm font-semibold text-slate-700 hover:bg-slate-100 sm:inline-flex">Manual</Link>
            <Link to="/planificador/entrar" className="inline-flex h-9 items-center rounded-lg px-3 text-sm font-semibold text-slate-700 hover:bg-slate-100">Entrar</Link>
            <Link to="/planificador/registro" className="inline-flex h-9 items-center rounded-lg bg-slate-900 px-3 text-sm font-bold text-white hover:bg-slate-700">Crear cuenta</Link>
          </nav>
        )}
      </div>
    </header>
  );
}

function MenuCuenta({ nombre }: { nombre: string }) {
  const [abierto, setAbierto] = useState(false);
  const caja = useRef<HTMLDivElement>(null);
  const { recargar } = useSesion();
  const navigate = useNavigate();
  useEffect(() => {
    if (!abierto) return;
    const fuera = (e: MouseEvent) => { if (!caja.current?.contains(e.target as Node)) setAbierto(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setAbierto(false); };
    document.addEventListener('mousedown', fuera); document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', fuera); document.removeEventListener('keydown', esc); };
  }, [abierto]);
  const inicial = (nombre || '?').trim().charAt(0).toUpperCase();
  return (
    <div ref={caja} className="relative">
      <button type="button" onClick={() => setAbierto(v => !v)} aria-haspopup="menu" aria-expanded={abierto} aria-label={`Cuenta de ${nombre}`}
        className="flex h-9 items-center gap-2 rounded-full pl-1 pr-2 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-slate-900">
        <span className="grid h-7 w-7 place-items-center rounded-full bg-emerald-600 text-sm font-bold text-white">{inicial}</span>
        <ChevronDown className="h-4 w-4 text-slate-500" aria-hidden />
      </button>
      {abierto && (
        <div role="menu" className="absolute right-0 top-full z-50 mt-2 w-60 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl">
          <p className="truncate px-3 py-2 text-sm font-semibold text-slate-900">{nombre}</p>
          <Link role="menuitem" to="/planificador" onClick={() => setAbierto(false)} className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"><LayoutDashboard className="h-4 w-4" aria-hidden />Mis planes</Link>
          <Link role="menuitem" to="/planificador/manual" onClick={() => setAbierto(false)} className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"><BookOpen className="h-4 w-4" aria-hidden />Manual</Link>
          <button role="menuitem" type="button" onClick={async () => { await salir(); await recargar(); navigate('/planificador'); }} className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50"><LogOut className="h-4 w-4" aria-hidden />Cerrar sesión</button>
        </div>
      )}
    </div>
  );
}

function EstadoGuardar({ estado }: { estado: EstadoGuardado }) {
  const t = {
    guardado: { i: <Check className="h-4 w-4 text-emerald-600" aria-hidden />, x: 'Guardado' },
    pendiente: { i: <Cloud className="h-4 w-4 text-slate-400" aria-hidden />, x: 'Cambios sin guardar' },
    guardando: { i: <Loader2 className="h-4 w-4 animate-spin text-slate-500" aria-hidden />, x: 'Guardando…' },
    error: { i: <CloudOff className="h-4 w-4 text-rose-600" aria-hidden />, x: 'Sin guardar, reintentando' },
    'solo-lectura': { i: <FileText className="h-4 w-4 text-slate-400" aria-hidden />, x: 'Solo lectura' },
  }[estado];
  return <span role="status" title={t.x} className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-semibold text-slate-500">{t.i}<span className="sr-only md:not-sr-only">{t.x}</span></span>;
}

function SelectorPlan({ id, titulo }: { id: string; titulo: string }) {
  const [abierto, setAbierto] = useState(false);
  const [planes, setPlanes] = useState<ResumenPlan[] | null>(null);
  const caja = useRef<HTMLDivElement>(null);
  useEffect(() => { if (abierto && !planes) void listarPlanes().then(r => r.ok && setPlanes(r.datos)); }, [abierto, planes]);
  useEffect(() => {
    if (!abierto) return;
    const fuera = (e: MouseEvent) => { if (!caja.current?.contains(e.target as Node)) setAbierto(false); };
    document.addEventListener('mousedown', fuera); return () => document.removeEventListener('mousedown', fuera);
  }, [abierto]);
  return (
    <div ref={caja} className="relative ml-1 hidden min-w-0 sm:block">
      <button type="button" onClick={() => setAbierto(v => !v)} aria-haspopup="listbox" aria-expanded={abierto}
        className="flex max-w-full items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-semibold text-slate-800 hover:bg-slate-50">
        <span className="truncate">{titulo || 'Sin nombre'}</span><ChevronDown className="h-4 w-4 shrink-0 text-slate-500" aria-hidden />
      </button>
      {abierto && (
        <div className="absolute left-0 top-full z-50 mt-2 w-72 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl">
          {!planes ? <p className="px-3 py-2 text-sm text-slate-500">Cargando…</p> : planes.map(p => (
            <Link key={p.id} to={`/planificador/${p.id}`} onClick={() => setAbierto(false)} aria-current={p.id === id ? 'page' : undefined}
              className={cn('block truncate rounded-xl px-3 py-2 text-sm hover:bg-slate-50', p.id === id ? 'font-bold text-slate-900' : 'text-slate-700')}>{p.title || 'Sin nombre'}</Link>
          ))}
          <Link to="/planificador" onClick={() => setAbierto(false)} className="mt-1 block rounded-xl border-t border-slate-100 px-3 py-2 text-sm font-semibold text-emerald-700 hover:bg-slate-50">Todos mis planes…</Link>
        </div>
      )}
    </div>
  );
}

export default function Shell() {
  const { id = '' } = useParams();
  const p = usePlan(id);
  const r = useResultado(p.plan);

  if (p.error) return (
    <div><BarraHerramienta />
      <main className="mx-auto max-w-lg px-4 pt-16 text-center">
        <AlertTriangle className="mx-auto h-8 w-8 text-amber-500" aria-hidden />
        <h1 className="mt-3 text-xl font-bold text-slate-900">{p.error}</h1>
        <Link to="/planificador" className="mt-4 inline-flex h-10 items-center rounded-xl bg-slate-900 px-4 font-bold text-white">Ir a mis planes</Link>
      </main>
    </div>
  );
  if (!p.plan || !r || !p.cargado) return <div><BarraHerramienta /><Cargando texto="Abriendo el plan…" /></div>;

  const valor: PlanAbierto = { id, plan: p.plan, r, cambiar: p.cambiar, cargado: p.cargado, soloLectura: !p.cargado.puedeEditar, dossier: p.dossier, estado: p.estado };
  // The questionnaire, the first time (and only for whoever can edit).
  if (!p.plan.cuestionarioHecho && p.cargado.puedeEditar) return (
    <Ctx.Provider value={valor}>
      <BarraHerramienta centro={<SelectorPlan id={id} titulo={p.plan.proyecto.nombre} />} derecha={<EstadoGuardar estado={p.estado} />} />
      <Suspense fallback={<Cargando />}><Cuestionario /></Suspense>
    </Ctx.Provider>
  );

  return (
    <Ctx.Provider value={valor}>
      <BarraHerramienta centro={<SelectorPlan id={id} titulo={p.plan.proyecto.nombre} />} derecha={<EstadoGuardar estado={p.estado} />} />
      <nav aria-label="Secciones del plan" className="sticky top-14 z-30 border-b border-slate-200 bg-white print:hidden">
        <ul className="mx-auto flex max-w-7xl list-none gap-1 relative overflow-x-auto px-3 py-1.5 sm:px-5 [scrollbar-width:none]">
          {PESTANAS.map(t => (
            <li key={t.ruta} className="shrink-0">
              <NavLink to={`/planificador/${id}/${t.ruta}`}
                className={({ isActive }) => cn('flex h-9 items-center gap-2 whitespace-nowrap rounded-lg px-3 text-sm font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-slate-900',
                  isActive ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900')}>
                <t.icono className="h-4 w-4" aria-hidden />{t.nombre}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      {p.aviso && <div role="status" className="mx-auto mt-3 max-w-7xl px-4 sm:px-6"><p className="rounded-xl bg-amber-50 px-4 py-2 text-sm font-semibold text-amber-900 ring-1 ring-amber-200">{p.aviso}</p></div>}
      {valor.soloLectura && <div className="mx-auto mt-3 max-w-7xl px-4 sm:px-6"><p className="rounded-xl bg-slate-100 px-4 py-2 text-sm text-slate-700">Tienes acceso de solo lectura a este plan: puedes verlo todo, pero no cambiarlo.</p></div>}
      <main id="contenido" className="mx-auto max-w-7xl px-4 pb-28 pt-6 sm:px-6">
        <Suspense fallback={<Cargando />}>
          <Routes>
            <Route index element={<Navigate to="resumen" replace />} />
            <Route path="resumen" element={<Resumen />} />
            <Route path="activos/*" element={<Activos />} />
            <Route path="inversiones" element={<Inversiones />} />
            <Route path="gastos" element={<Gastos />} />
            <Route path="tareas" element={<Tareas />} />
            <Route path="financiacion/*" element={<Financiacion />} />
            <Route path="riesgos" element={<Riesgos />} />
            <Route path="equipo" element={<Equipo />} />
            <Route path="dossier" element={<DossierPestana />} />
            <Route path="ajustes" element={<Ajustes />} />
            <Route path="*" element={<Navigate to="resumen" replace />} />
          </Routes>
        </Suspense>
      </main>
    </Ctx.Provider>
  );
}

export const IconoDinero = CircleDollarSign;
