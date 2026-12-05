import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, BookOpen, Building2, CalendarDays, FileSignature, LineChart, Plus, Share2, Users, Wallet } from 'lucide-react';
import { useSesion, Cargando } from './AppPlanificador';
import { crearPlan, listarPlanes, type ResumenPlan } from './api';
import { miniatura } from '../../utils/miniatura';
import VisualPlanificador from './VisualPlanificador';
import { BarraHerramienta } from './Shell';
import { Boton, Vacio } from './ui';

// /planificador: the landing for someone who arrives, «Mis planes» for someone logged in. The first time a logged-in
// person has no plan at all (theirs or shared), one is created and the questionnaire opens: «automáticamente se crea
// un proyecto cuando se crea una cuenta».

export default function Inicio() {
  const { sesion, cargando } = useSesion();
  if (cargando) return <Cargando />;
  return sesion ? <MisPlanes /> : <Portada />;
}

const FUNCIONES = [
  { icono: Building2, titulo: 'Activos e inversiones', texto: 'Cada tierra, edificio o actividad con sus partidas: importe, con quién, si el presupuesto está pedido o cerrado y cuándo.' },
  { icono: LineChart, titulo: 'Ingresos que se calculan', texto: 'Plazas × precio × ocupación con temporadas, unidades vendidas o cuotas fijas, con su crecimiento año a año.' },
  { icono: Wallet, titulo: 'Resumen financiero', texto: 'Inversión, ingresos, gastos fijos y variables, beneficio, caja, TIR, VAN y plazo de recuperación.' },
  { icono: CalendarDays, titulo: 'Tareas, calendario y riesgos', texto: 'Objetivos y tareas con responsable, colaboradores, fechas y su partida; y los riesgos, con su solución y su impacto.' },
  { icono: FileSignature, titulo: 'Financiación y firma', texto: 'Tus deudas y vencimientos, y rondas con contrato, garantías y firma online de cada inversor.' },
  { icono: Share2, titulo: 'Para tu equipo e inversores', texto: 'Comparte el plan con tu equipo por correo y el dossier con tus inversores, en web o en PDF.' },
];

function Portada() {
  return (
    <div>
      <BarraHerramienta />
      <main id="contenido" className="mx-auto max-w-6xl px-4 pb-24 pt-10 sm:px-6 sm:pt-16">
        <section className="grid items-center gap-10 lg:grid-cols-[1.05fr_1fr]">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.16em] text-emerald-700">Una herramienta de Luz & Humanidad · gratis</p>
            <h1 className="mt-3 text-4xl font-extrabold leading-[1.08] tracking-tight text-slate-900 sm:text-5xl">Planificador económico de proyectos</h1>
            <p className="mt-4 max-w-xl text-lg leading-relaxed text-slate-600">
              El plan financiero de tu proyecto, de la primera inversión a la firma de tus inversores. Ordena tus activos, sus inversiones, ingresos y gastos, y mira el resultado año a año.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link to="/planificador/registro" className="inline-flex h-12 items-center gap-2 rounded-xl bg-slate-900 px-6 font-bold text-white hover:bg-slate-700">Crear mi cuenta gratis <ArrowRight className="h-5 w-5" aria-hidden /></Link>
              <Link to="/planificador/entrar" className="inline-flex h-12 items-center rounded-xl border border-slate-300 bg-white px-6 font-bold text-slate-800 hover:bg-slate-50">Ya tengo cuenta</Link>
            </div>
            <p className="mt-3 text-sm text-slate-500">Con tu correo. Sirve también para entrar en humanity.wiki.</p>
          </div>
          <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl"><VisualPlanificador /></div>
        </section>

        <section aria-labelledby="que-hace" className="mt-20">
          <h2 id="que-hace" className="text-2xl font-extrabold tracking-tight text-slate-900">Qué puedes hacer</h2>
          <ul className="mt-6 grid list-none gap-4 p-0 sm:grid-cols-2 lg:grid-cols-3">
            {FUNCIONES.map(f => (
              <li key={f.titulo} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <f.icono className="h-6 w-6 text-emerald-700" aria-hidden />
                <h3 className="mt-3 font-bold text-slate-900">{f.titulo}</h3>
                <p className="mt-1 text-sm leading-relaxed text-slate-600">{f.texto}</p>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="como" className="mt-20 grid grid-cols-1 gap-6 rounded-3xl bg-slate-900 p-8 text-white sm:p-10 lg:grid-cols-3">
          <h2 id="como" className="sr-only">Cómo funciona</h2>
          {[
            ['1', 'Crea tu cuenta', 'Un cuestionario corto te pide el nombre, la descripción, la portada y los activos de tu proyecto.'],
            ['2', 'Detalla y ajusta', 'Partidas, ingresos con sus lógicas, gastos, deudas y tareas. Las cifras se recalculan solas.'],
            ['3', 'Comparte y financia', 'Invita a tu equipo y envía el dossier a tus inversores, con su contrato y firma online.'],
          ].map(([n, t, x]) => (
            <div key={n}>
              <span className="grid h-9 w-9 place-items-center rounded-full bg-amber-300 font-black text-slate-900">{n}</span>
              <h3 className="mt-3 text-lg font-bold">{t}</h3>
              <p className="mt-1 text-sm leading-relaxed text-slate-300">{x}</p>
            </div>
          ))}
        </section>

        <section className="mt-16 grid grid-cols-1 gap-4 rounded-2xl border border-slate-200 bg-white p-6 sm:grid-cols-[1fr_auto] sm:items-center">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Gratis, de momento, para cualquier proyecto</h2>
            <p className="mt-1 text-sm leading-relaxed text-slate-600">
              Las cifras son las que escribe cada proyecto: el planificador hace las cuentas, pero no revisa ni garantiza ningún proyecto, y no recibe ni mueve dinero. El contrato de préstamo es una base: debe revisarlo un abogado antes de usarlo con inversores reales.
            </p>
          </div>
          <Link to="/planificador/manual" className="inline-flex h-11 items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 font-bold text-slate-800 hover:bg-slate-50"><BookOpen className="h-5 w-5" aria-hidden />Leer el manual</Link>
        </section>
      </main>
    </div>
  );
}

function MisPlanes() {
  const navigate = useNavigate();
  const [planes, setPlanes] = useState<ResumenPlan[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [creando, setCreando] = useState(false);
  const creadoSolo = useRef(false);

  const nuevo = async () => {
    setCreando(true);
    const r = await crearPlan();
    setCreando(false);
    if (r.ok) navigate(`/planificador/${r.datos.id}`); else setError(r.error);
  };
  useEffect(() => {
    (async () => {
      const r = await listarPlanes();
      if (!r.ok) { setError(r.error); return; }
      // First visit with no plan at all: one is created and its questionnaire opens.
      if (!r.datos.length && !creadoSolo.current) { creadoSolo.current = true; await nuevo(); return; }
      setPlanes(r.datos);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div>
      <BarraHerramienta />
      <main id="contenido" className="mx-auto max-w-6xl px-4 pb-24 pt-8 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Mis planes</h1>
            <p className="mt-1 text-slate-600">Los tuyos y los que tu equipo ha compartido contigo.</p>
          </div>
          <Boton variante="primario" onClick={nuevo} cargando={creando}><Plus className="h-4 w-4" aria-hidden />Nuevo plan</Boton>
        </div>
        {error && <p role="alert" className="mt-6 rounded-xl bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-800">{error}</p>}
        {!planes && !error && <Cargando texto="Preparando tus planes…" />}
        {planes && !planes.length && <div className="mt-8"><Vacio titulo="Todavía no tienes planes" accion={<Boton variante="primario" onClick={nuevo}>Crear el primero</Boton>} /></div>}
        {planes && planes.length > 0 && (
          <ul className="mt-8 grid list-none gap-4 p-0 sm:grid-cols-2 lg:grid-cols-3">
            {planes.map(p => (
              <li key={p.id}>
                <Link to={`/planificador/${p.id}`} className="group block h-full overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900">
                  <div className="h-32 bg-slate-100">{p.portada ? <img src={miniatura(p.portada, 600)} alt="" className="h-full w-full object-cover" /> : <div className="grid h-full place-items-center text-slate-300"><LineChart className="h-10 w-10" aria-hidden /></div>}</div>
                  <div className="p-4">
                    <p className="font-bold text-slate-900 group-hover:underline">{p.title || 'Sin nombre'}</p>
                    {p.descripcion && <p className="mt-1 line-clamp-2 text-sm text-slate-600">{p.descripcion}</p>}
                    <p className="mt-3 flex items-center gap-1.5 text-xs text-slate-500">
                      {p.mio ? 'Tuyo' : <><Users className="h-3.5 w-3.5" aria-hidden />Compartido contigo · {p.rol === 'ver' ? 'solo lectura' : 'puedes editar'}</>}
                      <span aria-hidden>·</span> {new Date(p.updated_at).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  );
}
