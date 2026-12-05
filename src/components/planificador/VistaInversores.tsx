import { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Check, Loader2, PenLine, Printer } from 'lucide-react';
import { Cargando } from './AppPlanificador';
import { leerDossier, type Dossier } from './api';
import { usePlan } from './usePlan';
import { calcular, planParaInversores } from './modelo';
import DossierContenido from './DossierContenido';
import { Boton } from './ui';
import type { Bloque } from '../../utils/bloques';

// /planificador/inversores/:pagina — the dossier, without the tool around it. Public when the team publishes it;
// otherwise only the team sees it. Someone of the team with edit rights gets a thin bar to write its texts in place
// (the plan is opened and saved as in the tool) and to print it. `?imprimir=1` opens the print dialog: «PDF».

export default function VistaInversores() {
  const { pagina = '' } = useParams();
  const [busqueda] = useSearchParams();
  const [d, setD] = useState<Dossier | null>(null);
  const [fallo, setFallo] = useState<string | null>(null);
  const [editando, setEditando] = useState(false);

  // Shared by link, never meant for search engines.
  useEffect(() => { const m = document.createElement('meta'); m.name = 'robots'; m.content = 'noindex, nofollow'; document.head.appendChild(m); return () => m.remove(); }, []);

  useEffect(() => {
    let vivo = true;
    void leerDossier(pagina).then(r => { if (!vivo) return; if (r.ok) setD(r.datos); else setFallo(r.estado === 404 ? 'Este dossier no existe o ya no está publicado.' : r.error); });
    return () => { vivo = false; };
  }, [pagina]);

  useEffect(() => {
    if (!d) return;
    document.title = `${d.plan.proyecto.nombre} · Dossier para inversores`;
    if (busqueda.get('imprimir') === '1') { const t = window.setTimeout(() => window.print(), 900); return () => window.clearTimeout(t); }
  }, [d, busqueda]);

  if (fallo) return (
    <main className="mx-auto grid min-h-[70vh] max-w-lg place-items-center px-4 text-center">
      <div><h1 className="text-xl font-bold text-slate-900">{fallo}</h1><p className="mt-2 text-sm text-slate-600">Si te lo han enviado, pide a quien lo hizo que te pase el enlace otra vez.</p></div>
    </main>
  );
  if (!d) return <Cargando texto="Abriendo el dossier…" />;
  if (editando && d.equipo) return <EdicionEnSitio d={d} salir={() => setEditando(false)} />;
  return <Lectura d={d} editar={() => setEditando(true)} />;
}

function Barra({ children }: { children: React.ReactNode }) {
  return (
    <div className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur print:hidden">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-3 px-4 sm:px-8">{children}</div>
    </div>
  );
}

function Lectura({ d, editar }: { d: Dossier; editar: () => void }) {
  const r = useMemo(() => calcular(d.plan), [d.plan]);
  return (
    <div className="min-h-screen bg-white">
      {d.equipo && (
        <Barra>
          <Link to={`/planificador/${d.planId}/dossier`} className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-slate-900"><ArrowLeft className="h-4 w-4" aria-hidden />Volver al plan</Link>
          <span className="hidden text-sm text-slate-500 sm:inline">{d.publicado ? 'Publicado' : 'Sin publicar: solo lo ve tu equipo'}</span>
          <span className="flex gap-2">
            <Boton tamano="pequeno" onClick={editar}><PenLine className="h-4 w-4" aria-hidden />Editar textos</Boton>
            <Boton tamano="pequeno" onClick={() => window.print()}><Printer className="h-4 w-4" aria-hidden />PDF</Boton>
          </span>
        </Barra>
      )}
      <DossierContenido plan={d.plan} r={r} paginaId={d.pagina} bloques={d.bloques as Bloque[]} actualizado={d.actualizado} />
    </div>
  );
}

/** The team writes on the dossier itself. The plan is the source: what is saved is the plan, and the page follows. */
function EdicionEnSitio({ d, salir }: { d: Dossier; salir: () => void }) {
  const p = usePlan(d.planId);
  const inv = useMemo(() => (p.plan ? planParaInversores(p.plan) : null), [p.plan]);
  const r = useMemo(() => (inv ? calcular(inv) : null), [inv]);
  if (p.error) return <main className="mx-auto max-w-lg px-4 py-16 text-center"><p className="font-semibold text-slate-900">{p.error}</p><Boton className="mt-4" onClick={salir}>Volver</Boton></main>;
  if (!inv || !r) return <Cargando texto="Abriendo el plan para editar…" />;
  const guardado = p.estado === 'guardado';
  return (
    <div className="min-h-screen bg-white">
      <Barra>
        <span className="text-sm font-semibold text-slate-800">Editando los textos del dossier</span>
        <span role="status" className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500">
          {p.estado === 'solo-lectura' ? 'Solo lectura' : guardado ? <><Check className="h-4 w-4 text-emerald-600" aria-hidden />Guardado</> : <><Loader2 className="h-4 w-4 animate-spin" aria-hidden />Guardando…</>}
        </span>
        <Boton tamano="pequeno" variante="primario" onClick={() => { void p.guardarYa(); window.location.reload(); }} disabled={!guardado}>Terminar</Boton>
      </Barra>
      {p.aviso && <p role="status" className="mx-auto mt-3 max-w-5xl rounded-xl bg-amber-50 px-4 py-2 text-sm text-amber-900 ring-1 ring-amber-200">{p.aviso}</p>}
      <p className="mx-auto mt-4 max-w-5xl px-5 text-sm text-slate-600 sm:px-8">Los campos con fondo claro se escriben aquí. Las cifras se cambian en el plan: <Link to={`/planificador/${d.planId}`} className="font-semibold text-emerald-700 underline">abrir el plan</Link>.</p>
      <DossierContenido plan={inv} r={r} previa editar={p.cargado?.puedeEditar ? { cambiar: p.cambiar } : undefined} />
    </div>
  );
}
