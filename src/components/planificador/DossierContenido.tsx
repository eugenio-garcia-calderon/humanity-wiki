import type { ReactNode } from 'react';
import { Building2, MapPin, ShieldAlert } from 'lucide-react';
import { cn } from '../../utils/cn';
import { miniatura } from '../../utils/miniatura';
import { GraficoCaja, GraficoResultados } from './Graficos';
import { TablaActivos, TablaCaja, TablaResultados } from './Tablas';
import { EntradaTexto } from './ui';
import { cuantos, ESTADOS_RIESGO, euros, eurosCorto, nivelRiesgo, NIVELES, NIVELES_F, nombreMes, pct, plazoTexto, puntuacionRiesgo, sumarMeses, TIPOS_ACTIVO, type Plan, type Resultado } from './modelo';
import { RIESGOS_DIRECTO } from '../bloquesDatos/prestamo/contrato';
import { BotonPrestar, ResumenRonda, interesesOfrecidos } from './OfertaRonda';


// The investor dossier: the project as an investor reads it, on the web and on paper. The same component draws the
// public page (/planificador/inversores/:pagina), the preview in the «Dossier» tab and the PDF (the browser's print
// of the public page). It receives the plan already filtered (`planParaInversores`): no tasks, people, suppliers,
// notes, creditors, internal risks or draft rounds ever reach it. With `editar`, the team writes the texts in place.

export type EdicionDossier = { cambiar: (c: (p: Plan) => void) => void };

function Seccion({ id, titulo, children, className }: { id?: string; titulo: string; children: ReactNode; className?: string }) {
  return (
    <section id={id} aria-labelledby={id ? `${id}-t` : undefined} className={cn('break-inside-avoid-page py-10 print:py-6', className)}>
      <h2 id={id ? `${id}-t` : undefined} className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl print:text-xl">{titulo}</h2>
      <div className="mt-5">{children}</div>
    </section>
  );
}

/** A text of the dossier: read as paragraphs, or a field when the team edits. */
function Texto({ valor, editar, onCambio, placeholder, filas = 4, max = 8000 }: { valor: string; editar?: EdicionDossier; onCambio: (v: string) => void; placeholder: string; filas?: number; max?: number }) {
  if (editar) return <EntradaTexto aria-label={placeholder} multilinea filas={filas} valor={valor} onCambio={onCambio} placeholder={placeholder} maxLength={max} className="bg-amber-50/40" />;
  if (!valor.trim()) return null;
  return <div className="grid grid-cols-1 gap-3 text-[17px] leading-relaxed text-slate-700 print:text-[12pt]">{valor.split(/\n{2,}/).map((t, i) => <p key={i} className="whitespace-pre-line">{t}</p>)}</div>;
}

function Dato({ etiqueta, valor, nota }: { etiqueta: string; valor: string; nota?: string }) {
  return (
    <div className="min-w-0 border-l-2 border-slate-200 pl-4">
      <p className="text-[13px] font-semibold text-slate-500">{etiqueta}</p>
      <p className="mt-0.5 break-words text-xl font-extrabold tabular-nums tracking-tight text-slate-900 sm:text-2xl print:text-lg">{valor}</p>
      {nota && <p className="text-xs text-slate-500">{nota}</p>}
    </div>
  );
}

export default function DossierContenido({ plan, r, paginaId, editar, previa, actualizado }: {
  plan: Plan; r: Resultado; paginaId?: string; editar?: EdicionDossier;
  /** In the tab's preview: the «Hacer un préstamo» buttons are drawn but lead nowhere (they need the published page). */
  previa?: boolean; actualizado?: string;
}) {
  const p = plan.proyecto, d = plan.dossier;
  const set = (f: (x: Plan) => void) => editar?.cambiar(f);
  const rondas = plan.rondas.filter(x => x.estado !== 'borrador');
  const abiertas = rondas.filter(x => x.estado === 'abierta');
  const buscando = abiertas.reduce((t, x) => t + x.importe, 0);
  // «Hacer un préstamo» (Eugenio, 2026-12-05): the call to action of the dossier, in its top bar, in each round and at
  // the bottom. It leads to the loan page (VistaInversores → PaginaPrestamo), where the platform's signing form lives.
  const enlace = (bloqueId?: string) => (paginaId && !previa && !editar ? `/planificador/inversores/${paginaId}/prestamo${bloqueId && abiertas.length > 1 ? `?ronda=${encodeURIComponent(bloqueId)}` : ''}` : null);
  const direccion = paginaId ? `${typeof window !== 'undefined' ? window.location.origin : ''}/planificador/inversores/${paginaId}/prestamo` : '';
  // Only risks marked for the dossier ever arrive here (`planParaInversores`); the filter is repeated so a plan passed
  // unfiltered by mistake still shows nothing internal. The most serious first; solved ones last.
  const riesgos = plan.riesgos.filter(x => x.enDossier)
    .map((x, i) => ({ x, i }))
    .sort((a, b) => (a.x.estado === 'resuelto' ? 1 : 0) - (b.x.estado === 'resuelto' ? 1 : 0) || puntuacionRiesgo(b.x) - puntuacionRiesgo(a.x) || a.i - b.i)
    .map(y => y.x);

  return (
    <article className="bg-white text-slate-900">
      {/* The dossier's own menu: the project, its sections and the call to action. Not printed. */}
      <nav aria-label="Dossier" className={cn('z-30 border-b border-slate-200 bg-white/95 backdrop-blur print:hidden', !previa && !editar && 'sticky top-0')}>
        <div className="mx-auto flex h-14 max-w-5xl items-center gap-4 px-5 sm:px-8">
          <a href="#proyecto" className="min-w-0 truncate text-sm font-extrabold text-slate-900">{p.nombre}</a>
          <ul className="ml-auto hidden list-none items-center gap-1 p-0 text-sm font-semibold text-slate-600 md:flex">
            {[['activos', plan.activos.length || plan.inversiones.length ? 'Activos' : ''], ['cifras', 'Cifras'], ['riesgos', riesgos.length || d.riesgos.trim() ? 'Riesgos' : ''], ['invertir', rondas.length ? 'Invertir' : '']].filter(([, t]) => t).map(([k, t]) => (
              <li key={k}><a href={`#${k}`} className="rounded-lg px-2.5 py-1.5 hover:bg-slate-100 hover:text-slate-900">{t}</a></li>
            ))}
          </ul>
          {/* Always, not only with an open round (2026-12-05, Eugenio: «no veo el botón de "hacer préstamo" en el link web
              del dossier» — his round was not open yet). Without one, the loan page says so and how to get in touch. */}
          <BotonPrestar href={enlace()} className="ml-auto shrink-0 md:ml-2" />
        </div>
      </nav>
      {/* Cover */}
      <header className={cn('relative isolate overflow-hidden', p.portada ? 'min-h-[26rem] print:min-h-[16rem]' : 'bg-slate-900')}>
        {p.portada && <>
          <img src={miniatura(p.portada, 1600)} alt="" className="absolute inset-0 -z-10 h-full w-full object-cover" />
          <div className="absolute inset-0 -z-10 bg-gradient-to-t from-slate-950/85 via-slate-950/45 to-slate-950/10" aria-hidden />
        </>}
        <div className="mx-auto flex h-full min-h-[inherit] max-w-5xl flex-col justify-end px-5 pb-10 pt-24 sm:px-8 print:pt-10">
          <p className="text-sm font-bold uppercase tracking-[0.18em] text-amber-300">Dossier para inversores</p>
          {editar
            ? <EntradaTexto aria-label="Nombre del proyecto" valor={p.nombre} onCambio={v => set(x => { x.proyecto.nombre = v; })} maxLength={120} className="mt-2 h-auto bg-white/95 py-2 text-3xl font-extrabold" />
            : <h1 className="mt-2 max-w-4xl text-4xl font-extrabold leading-[1.05] tracking-tight text-white sm:text-6xl print:text-4xl">{p.nombre}</h1>}
          <div className="mt-4 max-w-3xl">
            {editar
              ? <EntradaTexto aria-label="Titular: el proyecto en una frase" valor={d.titular} onCambio={v => set(x => { x.dossier.titular = v; })} placeholder="El proyecto en una frase" maxLength={300} className="bg-white/95" />
              : <p className="text-lg leading-relaxed text-slate-100 sm:text-xl">{d.titular || p.descripcion}</p>}
          </div>
          {p.ubicacion && <p className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-200"><MapPin className="h-4 w-4" aria-hidden />{p.ubicacion}</p>}
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-5 sm:px-8">
        <section aria-label="Cifras clave" className="grid grid-cols-2 gap-6 border-b border-slate-200 py-10 md:grid-cols-3 print:grid-cols-3 print:py-6">
          <Dato etiqueta="Inversión total" valor={eurosCorto(r.inversionTotal)} />
          <Dato etiqueta="Valor de los activos hoy" valor={eurosCorto(r.valorActivos)} />
          <Dato etiqueta={`Beneficio neto en ${r.anos.length} años`} valor={eurosCorto(r.beneficioAcumulado)} />
          <Dato etiqueta="TIR del proyecto" valor={pct(r.tir)} nota="Antes de financiación" />
          <Dato etiqueta="Recupera la inversión en" valor={r.inversionTotal ? plazoTexto(r.recuperacion) : "—"} />
          {buscando > 0 ? <Dato etiqueta="Financiación que busca" valor={eurosCorto(buscando)} nota={cuantos(rondas.filter(x => x.estado === 'abierta').length, 'ronda abierta', 'rondas abiertas')} />
            : <Dato etiqueta={`Ingresos del año ${r.anos.length}`} valor={eurosCorto(r.anos.at(-1)?.ingresos ?? 0)} />}
        </section>

        {(editar || d.presentacion.trim() || p.descripcion.trim()) && (
          <Seccion id="proyecto" titulo="El proyecto">
            {editar ? <Texto editar={editar} valor={d.presentacion} onCambio={v => set(x => { x.dossier.presentacion = v; })} placeholder="Presenta el proyecto: qué es, por qué ahora, qué necesita y qué ofrece. Deja una línea en blanco entre párrafos." filas={8} />
              : <Texto valor={d.presentacion || p.descripcion} onCambio={() => {}} placeholder="" />}
          </Seccion>
        )}

        {(plan.activos.length > 0 || plan.inversiones.length > 0) && (
          <Seccion id="activos" titulo={plan.activos.length ? 'Los activos' : 'La inversión'}>
            <div className="grid grid-cols-1 gap-6">
              {plan.activos.map(a => {
                const ra = r.activos.find(x => x.id === a.id);
                return (
                  <article key={a.id} className="grid overflow-hidden rounded-2xl border border-slate-200 md:grid-cols-[18rem_1fr] print:grid-cols-[12rem_1fr] print:break-inside-avoid">
                    <div className="h-48 bg-slate-100 md:h-full">
                      {a.imagen ? <img src={miniatura(a.imagen, 800)} alt="" className="h-full w-full object-cover" /> : <div className="grid h-full place-items-center text-slate-300"><Building2 className="h-10 w-10" aria-hidden /></div>}
                    </div>
                    <div className="p-5">
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-500">{TIPOS_ACTIVO[a.tipo].nombre}{a.ubicacion ? ` · ${a.ubicacion}` : ''}</p>
                      <h3 className="mt-1 text-xl font-bold text-slate-900">{a.nombre}</h3>
                      {editar
                        ? <div className="mt-2"><EntradaTexto aria-label={`Descripción de ${a.nombre}`} multilinea filas={3} valor={a.descripcion} onCambio={v => set(x => { const y = x.activos.find(z => z.id === a.id); if (y) y.descripcion = v; })} placeholder="Describe el activo" maxLength={4000} className="bg-amber-50/40" /></div>
                        : a.descripcion && <p className="mt-2 whitespace-pre-line leading-relaxed text-slate-700">{a.descripcion}</p>}
                      <dl className="mt-4 grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
                        <div><dt className="text-slate-500">Inversión</dt><dd className="font-bold tabular-nums">{euros(ra?.inversion ?? 0)}</dd></div>
                        <div><dt className="text-slate-500">Valor hoy</dt><dd className="font-bold tabular-nums">{euros(a.valoracion)}</dd></div>
                        <div><dt className="text-slate-500">Ingresos año {Math.min(3, r.anos.length)}</dt><dd className="font-bold tabular-nums">{euros(ra?.anos[Math.min(2, r.anos.length - 1)]?.ingresos ?? 0)}</dd></div>
                        <div><dt className="text-slate-500">Rentabilidad media</dt><dd className="font-bold tabular-nums">{pct(ra?.rentabilidad ?? null)}</dd></div>
                      </dl>
                      {d.partidas && a.partidas.length > 0 && (
                        <div className="mt-4">
                          <p className="text-sm font-semibold text-slate-700">Partidas de la inversión</p>
                          <ul className="mt-1 grid list-none gap-1 p-0 text-sm">
                            {a.partidas.map(q => <li key={q.id} className="flex justify-between gap-4 border-b border-slate-100 py-1"><span className="text-slate-700">{q.concepto || 'Partida'} <span className="text-slate-400">· {nombreMes(q.mes)}</span></span><span className="tabular-nums text-slate-900">{euros(q.importe)}</span></li>)}
                          </ul>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
              {plan.inversiones.length > 0 && (
                // The project's own investments, tied to no asset (`plan.inversiones`): with «partidas» off, only the total.
                <article className="rounded-2xl border border-slate-200 p-5 print:break-inside-avoid">
                  <div className="flex flex-wrap items-baseline justify-between gap-3">
                    <h3 className="text-xl font-bold text-slate-900">{plan.activos.length ? 'Otras inversiones del proyecto' : 'Inversiones del proyecto'}</h3>
                    <p className="text-lg font-bold tabular-nums text-slate-900">{euros(plan.inversiones.reduce((t, q) => t + q.importe, 0))}</p>
                  </div>
                  <p className="mt-1 text-sm text-slate-500">Las que no son de ningún activo: estudios, licencias, la marca…</p>
                  {d.partidas && (
                    <ul className="mt-3 grid list-none gap-1 p-0 text-sm">
                      {plan.inversiones.map(q => <li key={q.id} className="flex justify-between gap-4 border-b border-slate-100 py-1"><span className="text-slate-700">{q.concepto || 'Partida'} <span className="text-slate-400">· {nombreMes(q.mes)}</span></span><span className="tabular-nums text-slate-900">{euros(q.importe)}</span></li>)}
                    </ul>
                  )}
                </article>
              )}
            </div>
          </Seccion>
        )}

        <Seccion id="cifras" titulo="Las cifras">
          <p className="max-w-3xl text-slate-600">Proyección a {p.anos} años desde {nombreMes(p.inicio, true)}, calculada mes a mes. Gastos = los de cada activo más los fijos del proyecto; beneficio después de amortizaciones, intereses e impuestos ({pct(p.impuesto)}).</p>
          <div className="mt-6 grid grid-cols-1 gap-10 lg:grid-cols-2 print:grid-cols-2">
            <div><p className="mb-2 font-semibold text-slate-800">Ingresos, gastos y beneficio neto por año</p><GraficoResultados anos={r.anos} alto={280} /></div>
            <div><p className="mb-2 font-semibold text-slate-800">Caja al final de cada año</p><GraficoCaja anos={r.anos} cajaInicial={p.cajaInicial} alto={280} /></div>
          </div>
          <div className="mt-8 grid grid-cols-1 gap-6 print:text-[9pt]"><TablaResultados anos={r.anos} /><TablaCaja anos={r.anos} /><TablaActivos r={r} /></div>
        </Seccion>

        {plan.deudas.length > 0 && (
          <Seccion id="deuda" titulo="Deuda del proyecto">
            <div className="relative overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full border-collapse text-sm">
                <caption className="sr-only">Deudas y préstamos del proyecto</caption>
                <thead><tr className="bg-slate-50 text-left text-slate-600"><th scope="col" className="px-3 py-2 font-semibold">Concepto</th><th scope="col" className="px-3 py-2 text-right font-semibold">Importe</th><th scope="col" className="px-3 py-2 text-right font-semibold">Interés</th><th scope="col" className="px-3 py-2 font-semibold">Desde</th><th scope="col" className="px-3 py-2 font-semibold">Vence</th><th scope="col" className="px-3 py-2 font-semibold">Garantía</th></tr></thead>
                <tbody>{plan.deudas.map(x => (
                  <tr key={x.id} className="border-t border-slate-100"><td className="px-3 py-2 text-slate-800">{x.concepto || 'Préstamo'}</td><td className="px-3 py-2 text-right tabular-nums">{euros(x.capital)}</td><td className="px-3 py-2 text-right tabular-nums">{pct(x.interes, 2)}</td><td className="px-3 py-2 capitalize">{nombreMes(x.inicio)}</td><td className="px-3 py-2 capitalize">{nombreMes(x.vencimiento)}</td><td className="px-3 py-2 text-slate-600">{x.garantia || '—'}</td></tr>
                ))}</tbody>
              </table>
            </div>
          </Seccion>
        )}

        {rondas.length > 0 && (
          <Seccion id="invertir" titulo="Invertir en el proyecto">
            <div className="grid grid-cols-1 gap-8">
              {rondas.map(x => (
                <article key={x.id} className="rounded-2xl border border-slate-200 p-5 sm:p-6 print:break-inside-avoid">
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                    <h3 className="text-xl font-bold text-slate-900">{x.nombre}</h3>
                    <span className={cn('rounded-full px-3 py-1 text-sm font-bold', x.estado === 'abierta' ? 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200' : 'bg-slate-100 text-slate-700')}>{x.estado === 'abierta' ? 'Abierta' : 'Cerrada'}</span>
                  </div>
                  <ResumenRonda x={x} entidad={p.entidad.nombre} />
                  {x.estado === 'abierta' && (
                    <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-5">
                      <BotonPrestar href={enlace(x.bloqueId)} grande className="print:hidden" />
                      <p className="text-sm text-slate-600 print:hidden">Rellenas tus datos, firmas el contrato y transfieres directamente a {p.entidad.nombre || 'la entidad'}. Unos cinco minutos.</p>
                      {direccion && <p className="hidden text-sm text-slate-700 print:block">Para prestar: {direccion}</p>}
                    </div>
                  )}
                </article>
              ))}
            </div>
          </Seccion>
        )}

        {(editar || d.equipo.trim()) && (
          <Seccion id="equipo" titulo="El equipo">
            <Texto editar={editar} valor={d.equipo} onCambio={v => set(x => { x.dossier.equipo = v; })} placeholder="Quién está detrás: experiencia, papel de cada uno, socios y apoyos." filas={6} />
          </Seccion>
        )}

        {(editar || d.riesgos.trim() || riesgos.length > 0 || rondas.length > 0) && (
        <Seccion id="riesgos" titulo="Riesgos">
          <Texto editar={editar} valor={d.riesgos} onCambio={v => set(x => { x.dossier.riesgos = v; })} placeholder="Una introducción a los riesgos (opcional). Los riesgos uno a uno se apuntan en la pestaña «Riesgos», y aquí salen solo los que marques «En el dossier»." filas={3} />
          {editar && !riesgos.length && <p className="mt-3 text-sm text-slate-500">Ningún riesgo de la pestaña «Riesgos» está marcado para el dossier: todos son internos.</p>}
          {riesgos.length > 0 && (
            <ul className="mt-6 grid list-none gap-4 p-0">
              {riesgos.map(x => {
                const n = nivelRiesgo(x);
                return (
                  <li key={x.id} className="rounded-2xl border border-slate-200 p-5 print:break-inside-avoid">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <h3 className="min-w-0 text-lg font-bold text-slate-900">{x.titulo || 'Riesgo'}</h3>
                      <span className="flex flex-wrap gap-2 text-xs font-semibold">
                        <span className={cn('rounded-full px-2.5 py-1 ring-1 ring-inset', n === 'alto' ? 'bg-rose-50 text-rose-800 ring-rose-200' : n === 'medio' ? 'bg-amber-50 text-amber-900 ring-amber-200' : 'bg-emerald-50 text-emerald-800 ring-emerald-200')}>Riesgo {NIVELES[n].toLowerCase()}</span>
                        {x.estado !== 'abierto' && <span className="rounded-full bg-slate-100 px-2.5 py-1 text-slate-700">{ESTADOS_RIESGO[x.estado]}</span>}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">Probabilidad {NIVELES_F[x.probabilidad].toLowerCase()} · gravedad {NIVELES_F[x.gravedad].toLowerCase()}{x.activoId && plan.activos.find(a => a.id === x.activoId) ? ` · ${plan.activos.find(a => a.id === x.activoId)!.nombre}` : ''}</p>
                    <dl className="mt-3 grid gap-3 text-[15px] leading-relaxed sm:grid-cols-2 print:grid-cols-2">
                      {x.solucion && <div><dt className="text-sm font-semibold text-slate-800">Cómo se soluciona</dt><dd className="whitespace-pre-line text-slate-700">{x.solucion}</dd></div>}
                      {x.impacto && <div><dt className="text-sm font-semibold text-slate-800">Si no se soluciona</dt><dd className="whitespace-pre-line text-slate-700">{x.impacto}</dd></div>}
                    </dl>
                  </li>
                );
              })}
            </ul>
          )}
          {rondas.length > 0 && (
            <div className="mt-6 rounded-2xl bg-amber-50 p-5 ring-1 ring-amber-200">
              <p className="flex items-center gap-2 font-bold text-amber-950"><ShieldAlert className="h-5 w-5 text-amber-700" aria-hidden />Antes de prestar dinero</p>
              <ul className="mt-2 grid list-disc gap-1.5 pl-5 text-sm leading-relaxed text-amber-950">{RIESGOS_DIRECTO.map(t => <li key={t}>{t}</li>)}</ul>
            </div>
          )}
        </Seccion>
        )}

        {(editar || d.contacto.trim() || p.entidad.correo) && (
          <Seccion id="contacto" titulo="Contacto">
            {editar ? <Texto editar={editar} valor={d.contacto} onCambio={v => set(x => { x.dossier.contacto = v; })} placeholder="Cómo contactar: persona, correo, teléfono." filas={3} max={1000} />
              : <Texto valor={d.contacto || p.entidad.correo} onCambio={() => {}} placeholder="" />}
            {p.entidad.nombre && <p className="mt-3 text-sm text-slate-500">{p.entidad.nombre}{p.entidad.nif ? ` · NIF ${p.entidad.nif}` : ''}{p.entidad.domicilio ? ` · ${p.entidad.domicilio}` : ''}</p>}
          </Seccion>
        )}

        {/* The call to action again at the end, for whoever read everything (Eugenio, 2026-12-05). Always there; what it
            promises depends on whether a round is open. */}
        <section aria-labelledby="cta-prestar" className="my-10 rounded-3xl bg-slate-900 px-6 py-10 text-center text-white sm:px-10 print:hidden" data-cta-prestar={abiertas.length ? 'abierta' : 'sin-ronda'}>
          <h2 id="cta-prestar" className="text-2xl font-extrabold tracking-tight sm:text-3xl">¿Quieres formar parte de {p.nombre}?</h2>
          <p className="mx-auto mt-3 max-w-2xl text-[17px] leading-relaxed text-slate-200">
            {abiertas.length > 0 ? <>
              Presta desde {euros(Math.min(...abiertas.map(x => x.importeMin)))}, al {interesesOfrecidos([...new Set(abiertas.flatMap(x => x.intereses))].sort((a, b) => a - b))}.
              {abiertas.some(x => x.socios.activo) && ' Pasas a ser socio sin cuota y con descuento en sus servicios.'}
              {abiertas.some(x => x.recompensas.some(q => q.valor > 0)) && ' Y si quieres, puedes canjear tu préstamo usando sus servicios.'}
            </> : 'Todavía no hay una ronda de financiación abierta. Si te interesa prestar a este proyecto, pulsa el botón para ver cómo contactar.'}
          </p>
          <BotonPrestar href={enlace()} grande className="mt-6" />
        </section>
        <footer className="border-t border-slate-200 py-8 text-sm text-slate-500">
          <p>Las cifras son proyecciones de la entidad promotora a partir de sus hipótesis: no son resultados garantizados.{actualizado ? ` Actualizado el ${new Date(actualizado).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' })}.` : ''}</p>
          <p className="mt-1">Preparado con el <a href="/planificador" className="font-semibold text-slate-700 underline">Planificador económico de proyectos</a> de Luz & Humanidad.</p>
        </footer>
      </div>
    </article>
  );
}
