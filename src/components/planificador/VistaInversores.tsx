import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Check, Loader2, PenLine, Printer } from 'lucide-react';
import { Cargando } from './AppPlanificador';
import { leerDossier, type Dossier } from './api';
import { usePlan } from './usePlan';
import { calcular, planParaInversores } from './modelo';
import DossierContenido from './DossierContenido';
import { Boton } from './ui';
import { ResumenRonda } from './OfertaRonda';
import { euros } from './modelo';

const LecturaPrestamo = lazy(() => import('../bloquesDatos/prestamo/Lectura'));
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

function Barra({ children, fija = true }: { children: React.ReactNode; fija?: boolean }) {
  return (
    <div className={`${fija ? 'sticky top-0 z-40' : 'relative'} border-b border-slate-200 bg-slate-50 print:hidden`}>
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-3 px-4 sm:px-8">{children}</div>
    </div>
  );
}

function Lectura({ d, editar }: { d: Dossier; editar: () => void }) {
  const r = useMemo(() => calcular(d.plan), [d.plan]);
  return (
    <div className="min-h-screen bg-white">
      {d.equipo && (
        // Not sticky: the dossier's own menu, with «Hacer un préstamo», is the one that stays on top.
        <Barra fija={false}>
          <Link to={`/planificador/${d.planId}/dossier`} className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-slate-900"><ArrowLeft className="h-4 w-4" aria-hidden />Volver al plan</Link>
          <span className="hidden text-sm text-slate-500 sm:inline">{d.publicado ? 'Publicado' : 'Sin publicar: solo lo ve tu equipo'}</span>
          <span className="flex gap-2">
            <Boton tamano="pequeno" onClick={editar}><PenLine className="h-4 w-4" aria-hidden />Editar textos</Boton>
            <Boton tamano="pequeno" onClick={() => window.print()}><Printer className="h-4 w-4" aria-hidden />PDF</Boton>
          </span>
        </Barra>
      )}
      <DossierContenido plan={d.plan} r={r} paginaId={d.pagina} actualizado={d.actualizado} />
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

// ── /planificador/inversores/:pagina/prestamo ────────────────────────────────
// Eugenio, 2026-12-05: «el formulario para registrar una inversión por parte de un prestamista, al que se llega desde
// el botón "Hacer un préstamo" del dossier; que recoja la información del inversor y le dé las instrucciones para
// hacer el ingreso en la cuenta bancaria y adjuntar el justificante». The form is the platform's loan block (Lectura,
// prestamo/contrato.ts), opened directly: data, contract and signature, transfer and receipt. What the round offers is
// summarised above it with the same component as the dossier.

export function PaginaPrestamo() {
  const { pagina = '' } = useParams();
  const [busqueda, setBusqueda] = useSearchParams();
  const [d, setD] = useState<Dossier | null>(null);
  const [fallo, setFallo] = useState<string | null>(null);
  useEffect(() => { const m = document.createElement('meta'); m.name = 'robots'; m.content = 'noindex, nofollow'; document.head.appendChild(m); return () => m.remove(); }, []);
  useEffect(() => {
    let vivo = true;
    void leerDossier(pagina).then(r => { if (!vivo) return; if (r.ok) setD(r.datos); else setFallo(r.estado === 404 ? 'Este dossier no existe o ya no está publicado.' : r.error); });
    return () => { vivo = false; };
  }, [pagina]);
  useEffect(() => { if (d) document.title = `Hacer un préstamo · ${d.plan.proyecto.nombre}`; }, [d]);

  if (fallo) return <main className="mx-auto grid min-h-[70vh] max-w-lg place-items-center px-4 text-center"><h1 className="text-xl font-bold text-slate-900">{fallo}</h1></main>;
  if (!d) return <Cargando texto="Abriendo el formulario…" />;
  const abiertas = d.plan.rondas.filter(x => x.estado === 'abierta');
  const elegida = abiertas.find(x => x.bloqueId === busqueda.get('ronda')) ?? abiertas[0];
  const bloque = elegida ? (d.bloques as Bloque[]).find(b => b.id === elegida.bloqueId) : undefined;
  const entidad = d.plan.proyecto.entidad.nombre;

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-3xl items-center justify-between gap-3 px-4 sm:px-6">
          <Link to={`/planificador/inversores/${pagina}`} className="inline-flex min-w-0 items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-slate-900"><ArrowLeft className="h-4 w-4 shrink-0" aria-hidden /><span className="truncate">Volver al dossier de {d.plan.proyecto.nombre}</span></Link>
        </div>
      </header>
      <main id="contenido" className="mx-auto grid max-w-3xl grid-cols-1 gap-6 px-4 pb-24 pt-8 sm:px-6">
        <div>
          <p className="text-sm font-bold uppercase tracking-[0.14em] text-amber-700">Hacer un préstamo</p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900">Presta a {d.plan.proyecto.nombre}</h1>
          {d.plan.dossier.titular && <p className="mt-2 text-lg text-slate-600">{d.plan.dossier.titular}</p>}
        </div>

        {!elegida || !bloque ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center">
            <p className="font-semibold text-slate-900">Ahora mismo no hay ninguna ronda abierta.</p>
            <p className="mt-1 text-sm text-slate-600">Puedes leer el proyecto en su dossier y escribir a {d.plan.dossier.contacto || d.plan.proyecto.entidad.correo || 'la entidad'}.</p>
          </div>
        ) : <>
          {abiertas.length > 1 && (
            <div role="radiogroup" aria-label="Ronda" className="flex flex-wrap gap-2">
              {abiertas.map(x => (
                <button key={x.id} type="button" role="radio" aria-checked={x.id === elegida.id} onClick={() => setBusqueda({ ronda: x.bloqueId }, { replace: true })}
                  className={`rounded-xl px-4 py-2 text-sm font-semibold ring-1 ${x.id === elegida.id ? 'bg-slate-900 text-white ring-slate-900' : 'bg-white text-slate-700 ring-slate-200 hover:bg-slate-50'}`}>{x.nombre}</button>
              ))}
            </div>
          )}
          <section aria-label="Lo que ofrece la ronda" className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <h2 className="mb-4 text-lg font-bold text-slate-900">{elegida.nombre}</h2>
            <ResumenRonda x={elegida} entidad={entidad} />
          </section>
          <ol aria-label="Cómo se hace" className="grid list-none grid-cols-1 gap-3 p-0 sm:grid-cols-3">
            {[
              ['Tus datos', 'Nombre, DNI, domicilio, correo y teléfono; cuánto prestas (desde ' + euros(elegida.importeMin) + '), el interés que eliges y tu IBAN para devolvértelo.'],
              ['Contrato y firma', 'Lees el contrato con tus datos y lo firmas con el dedo o el ratón.'],
              ['Transferencia y justificante', `Transfieres a la cuenta de ${elegida.titularCuenta || entidad} con el concepto que te indicamos y adjuntas el justificante del banco.`],
            ].map(([t, x], i) => (
              <li key={t} className="rounded-2xl bg-white p-4 ring-1 ring-slate-200">
                <span className="grid h-8 w-8 place-items-center rounded-full bg-slate-900 text-sm font-black text-white">{i + 1}</span>
                <p className="mt-2 font-bold text-slate-900">{t}</p>
                <p className="mt-1 text-sm leading-relaxed text-slate-600">{x}</p>
              </li>
            ))}
          </ol>
          <p className="text-sm text-slate-600">Recibes una copia del contrato firmado en PDF, y {entidad || 'la entidad'} también. El dinero va directamente de tu cuenta a la suya: esta herramienta no lo recibe ni lo guarda.</p>
          <Suspense fallback={<p className="text-sm text-slate-500">Cargando el formulario…</p>}>
            <LecturaPrestamo key={bloque.id} bloque={bloque} datos={(bloque as any).datos ?? {}} paginaId={d.pagina} desplegado />
          </Suspense>
        </>}
      </main>
    </div>
  );
}
