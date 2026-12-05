import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, Navigate, NavLink, Route, Routes, useNavigate, useParams } from 'react-router-dom';
import { AlertTriangle, ArrowLeft, CheckCircle2, ChevronRight, Download, FileText, Gift, Landmark, Lock, Plus, RefreshCw, Scale, Trash2, Unlock, Users } from 'lucide-react';
import { cn } from '../../../utils/cn';
import { usePlanAbierto } from '../Shell';
import { Boton, BotonIcono, Campo, Cifra, EntradaMes, EntradaNumero, EntradaTexto, Insignia, Interruptor, Panel, Tarjeta, Vacio } from '../ui';
import { BotonConfirmar, CabeceraPestana, Editable } from './comun';
import { cambiarEstadoFirma, firmasDe, type Firma } from '../api';
import {
  configPrestamoDeRonda, cuantos, DESCUENTO_SOCIOS, euros, eurosCorto, interesPlan, mesesEntre, nombreMes, nuevoId, pct, rondaNueva, sumarMeses,
  type Deuda, type Recompensa, type Ronda,
} from '../modelo';
import { contrato, faltaParaAbrir, ibanBonito, ibanValido, normalizarIban } from '../../bloquesDatos/prestamo/contrato';

// Financing, in two parts (Eugenio, 2026-12-05: «un submenú que se divida en las deudas actuales y las rondas de
// financiación futuras; ahí que se pueda pinchar en una ronda y configurarla»):
//   deudas            the debts the project has and the new loans it plans, with their maturities
//   rondas            the rounds offered to investors, the borrowing entity and the loans signed
//   rondas/:rondaId   one round: conditions, the interest options the lender picks from, rewards (redeeming capital
//                     with the project's services), membership, guarantees, account, contract and opening
// A round is the platform's `prestamo` block in mode `directo` (prestamo/contrato.ts): the money goes from the lender
// to the project's account and the tool never touches it; a round cannot open until the owner says a lawyer read it.

const ESTADOS_FIRMA: Array<[string, string]> = [
  ['recibido', 'Firmado, falta comprobar el dinero'], ['verificado', 'Dinero comprobado'], ['devuelto', 'Devuelto'], ['incidencia', 'Incidencia'], ['anulado', 'Anulado'],
];
const CUENTAN = new Set(['recibido', 'verificado']);
const interesesTexto = (l: number[]) => l.map(i => (i === 0 ? '0 %' : pct(i, 2))).join(' o ');
const IDEAS_RECOMPENSA: Recompensa[] = [
  { nombre: 'Noche en el albergue con desayuno', descripcion: '', valor: 50, unidad: 'por noche' },
  { nombre: 'Entrada a un festival', descripcion: '', valor: 300, unidad: 'por entrada' },
];

export default function Financiacion() {
  // Absolute paths: inside a «financiacion/*» route a relative «rondas» resolves against the splat on some versions
  // of the router (it went to …/deudas/deudas in testing).
  const { id } = usePlanAbierto();
  const base = `/planificador/${id}/financiacion`;
  const sub = 'flex h-9 items-center gap-2 whitespace-nowrap rounded-lg px-3 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-slate-900';
  return (
    <div className="grid grid-cols-1 gap-6">
      <CabeceraPestana titulo="Financiación"
        texto="Las deudas que el proyecto ya tiene y los préstamos que prevé, y las rondas que ofreces a inversores: sus condiciones, recompensas, el contrato y la firma online de cada uno." />
      <nav aria-label="Partes de la financiación" className="-mt-2">
        <ul className="flex list-none flex-wrap gap-1 rounded-xl border border-slate-200 bg-white p-1 sm:inline-flex">
          <li><NavLink to={`${base}/deudas`} className={({ isActive }) => cn(sub, isActive ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100')}><Landmark className="h-4 w-4" aria-hidden />Deudas actuales</NavLink></li>
          <li><NavLink to={`${base}/rondas`} className={({ isActive }) => cn(sub, isActive ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100')}><Users className="h-4 w-4" aria-hidden />Rondas de financiación</NavLink></li>
        </ul>
      </nav>
      <Routes>
        <Route index element={<Navigate to={`${base}/deudas`} replace />} />
        <Route path="deudas" element={<VistaDeudas />} />
        <Route path="rondas" element={<VistaRondas />} />
        <Route path="rondas/:rondaId" element={<PaginaRonda />} />
        <Route path="*" element={<Navigate to={`${base}/deudas`} replace />} />
      </Routes>
    </div>
  );
}

// ── Debts ─────────────────────────────────────────────────────────────────────

function VistaDeudas() {
  const { plan, r, soloLectura } = usePlanAbierto();
  const nuevas = plan.deudas.filter(d => mesesEntre(plan.proyecto.inicio, d.inicio) > 0).reduce((t, d) => t + d.capital, 0);
  return (
    <div className="grid grid-cols-1 gap-6">
      <section aria-label="Cifras de la deuda" className="grid grid-cols-2 gap-3 md:grid-cols-3">
        <Cifra etiqueta="Deuda hoy" valor={eurosCorto(r.deudaHoy)} nota={cuantos(plan.deudas.filter(d => mesesEntre(plan.proyecto.inicio, d.inicio) <= 0).length, 'deuda existente', 'deudas existentes')} />
        <Cifra etiqueta="Préstamos nuevos previstos" valor={eurosCorto(nuevas)} />
        <Cifra etiqueta="Deuda viva al acabar el año 1" valor={eurosCorto(r.anos[0]?.deudaViva ?? 0)} nota="Con las rondas del plan" />
      </section>
      <Editable solo={soloLectura}><Deudas /></Editable>
      <Vencimientos />
    </div>
  );
}

function Entidad() {
  const { plan, cambiar } = usePlanAbierto();
  const e = plan.proyecto.entidad;
  const con = (k: keyof typeof e) => (v: string) => cambiar(p => { p.proyecto.entidad[k] = v; });
  return (
    <Tarjeta titulo="Quién pide el dinero" descripcion="La entidad que firma los contratos con los inversores y recibe las transferencias: una sociedad, una asociación, una cooperativa…">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Campo etiqueta="Nombre o razón social">{id => <EntradaTexto id={id} valor={e.nombre} onCambio={con('nombre')} maxLength={200} placeholder="Albergue Los Olivos, S.L." />}</Campo>
        <Campo etiqueta="NIF">{id => <EntradaTexto id={id} valor={e.nif} onCambio={con('nif')} maxLength={20} />}</Campo>
        <Campo etiqueta="Representante" ayuda="Quien firma en nombre de la entidad.">{id => <EntradaTexto id={id} valor={e.representante} onCambio={con('representante')} maxLength={200} />}</Campo>
        <Campo etiqueta="Domicilio" className="sm:col-span-2">{id => <EntradaTexto id={id} valor={e.domicilio} onCambio={con('domicilio')} maxLength={300} />}</Campo>
        <Campo etiqueta="Correo de la entidad" ayuda="Se publica con la ronda y recibe copia de cada contrato.">{id => <EntradaTexto id={id} type="email" valor={e.correo} onCambio={con('correo')} maxLength={254} />}</Campo>
      </div>
    </Tarjeta>
  );
}

function Deudas() {
  const { plan, cambiar } = usePlanAbierto();
  const con = (id: string, f: (d: Deuda) => void) => cambiar(p => { const d = p.deudas.find(x => x.id === id); if (d) f(d); });
  const anadir = (nueva: boolean) => cambiar(p => {
    const ini = nueva ? sumarMeses(p.proyecto.inicio, 3) : p.proyecto.inicio;
    p.deudas.push({ id: nuevoId('d'), acreedor: '', concepto: nueva ? 'Préstamo nuevo' : '', capital: 0, interes: 4, cuota: 0, inicio: ini, vencimiento: sumarMeses(ini, 60), garantia: '' });
  });
  return (
    <Tarjeta titulo="Deudas y préstamos" descripcion={`Las que empiezan en ${nombreMes(plan.proyecto.inicio, true)} o antes ya existen (es lo que se debe hoy). Las que empiezan después son préstamos nuevos: su dinero entra ese mes.`}
      accion={<div className="flex flex-wrap gap-2"><Boton onClick={() => anadir(false)}><Plus className="h-4 w-4" aria-hidden />Deuda que ya existe</Boton><Boton onClick={() => anadir(true)}><Plus className="h-4 w-4" aria-hidden />Préstamo nuevo</Boton></div>}>
      {!plan.deudas.length ? <p className="rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-600">Sin deudas. Añade la hipoteca, el préstamo bancario o lo que deba el proyecto a socios o terceros.</p> : (
        <ul className="grid list-none gap-3 p-0">
          {plan.deudas.map(d => {
            const existe = mesesEntre(plan.proyecto.inicio, d.inicio) <= 0;
            const interesMes = d.capital * d.interes / 100 / 12;
            return (
              <li key={d.id} className="rounded-xl border border-slate-200 p-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <Insignia tono={existe ? 'gris' : 'azul'}>{existe ? 'Ya existe' : `Préstamo nuevo · entra en ${nombreMes(d.inicio)}`}</Insignia>
                  <BotonConfirmar texto="Quitar" si="Sí, quitar" onConfirmar={() => cambiar(p => { p.deudas = p.deudas.filter(x => x.id !== d.id); })} />
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <Campo etiqueta="Con quién">{id => <EntradaTexto id={id} valor={d.acreedor} onCambio={v => con(d.id, x => { x.acreedor = v; })} maxLength={200} placeholder="Banco, socio…" />}</Campo>
                  <Campo etiqueta="Concepto">{id => <EntradaTexto id={id} valor={d.concepto} onCambio={v => con(d.id, x => { x.concepto = v; })} maxLength={200} placeholder="Hipoteca de la finca" />}</Campo>
                  <Campo etiqueta={existe ? 'Queda por pagar' : 'Importe'}>{id => <EntradaNumero id={id} valor={d.capital} unidad="€" decimales={0} min={0} onCambio={v => con(d.id, x => { x.capital = v; })} />}</Campo>
                  <Campo etiqueta="Interés anual">{id => <EntradaNumero id={id} valor={d.interes} unidad="%" min={0} max={40} onCambio={v => con(d.id, x => { x.interes = v; })} />}</Campo>
                  <Campo etiqueta="Cuota al mes" ayuda={d.cuota > 0 && d.cuota <= interesMes ? 'No llega a cubrir los intereses: el capital se paga al vencer.' : 'Con intereses. 0 = solo intereses y el capital al final.'}>{id => <EntradaNumero id={id} valor={d.cuota} unidad="€" decimales={0} min={0} onCambio={v => con(d.id, x => { x.cuota = v; })} />}</Campo>
                  <Campo etiqueta={existe ? 'Desde (inicio del plan)' : 'El dinero entra en'}>{id => <EntradaMes id={id} valor={d.inicio} onCambio={v => con(d.id, x => { x.inicio = v; })} />}</Campo>
                  <Campo etiqueta="Vence">{id => <EntradaMes id={id} valor={d.vencimiento} onCambio={v => con(d.id, x => { x.vencimiento = v; })} />}</Campo>
                  <Campo etiqueta="Garantía">{id => <EntradaTexto id={id} valor={d.garantia} onCambio={v => con(d.id, x => { x.garantia = v; })} maxLength={300} placeholder="Hipoteca sobre la finca" />}</Campo>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Tarjeta>
  );
}

function Vencimientos() {
  const { plan } = usePlanAbierto();
  const lista = plan.deudas.map(d => ({ id: d.id, mes: d.vencimiento, que: [d.concepto, d.acreedor].filter(Boolean).join(' · ') || 'Deuda', importe: d.cuota > 0 ? null : d.capital, nota: d.cuota > 0 ? `Cuota de ${euros(d.cuota)} al mes hasta entonces` : 'Capital al vencer' }))
    .sort((a, b) => a.mes.localeCompare(b.mes));
  if (!lista.length) return null;
  return (
    <Tarjeta titulo="Vencimientos" descripcion="Cuándo se devuelve cada deuda. Los de las rondas están en cada ronda.">
      <ul className="grid list-none divide-y divide-slate-100 p-0">
        {lista.map(v => (
          <li key={v.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
            <span className="min-w-0"><strong className="capitalize text-slate-900">{nombreMes(v.mes, true)}</strong> <span className="text-slate-600">· {v.que}</span><span className="block text-xs text-slate-500">{v.nota}</span></span>
            {v.importe !== null && <span className="font-semibold tabular-nums text-slate-900">{euros(v.importe)}</span>}
          </li>
        ))}
      </ul>
    </Tarjeta>
  );
}

// ── Rounds ────────────────────────────────────────────────────────────────────

/** The loans signed on this plan's dossier (only for whoever manages the plan). */
function useFirmas() {
  const { dossier, cargado } = usePlanAbierto();
  const [lista, setLista] = useState<Firma[] | null>(null);
  const [fallo, setFallo] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);
  const leer = useCallback(async () => {
    if (!dossier || !cargado.puedeGestionar) return;
    setCargando(true);
    const r = await firmasDe(dossier);
    setCargando(false);
    if (r.ok) { setLista(r.datos.prestamos); setFallo(null); } else setFallo(r.error);
  }, [dossier, cargado.puedeGestionar]);
  useEffect(() => { void leer(); }, [leer]);
  const cambiarEstado = async (f: Firma, estado: string) => {
    setLista(l => l?.map(x => (x.id === f.id ? { ...x, estado } : x)) ?? null);
    const r = await cambiarEstadoFirma(f.id, estado);
    if (!r.ok) { setFallo(r.error); void leer(); }
  };
  return { lista, fallo, cargando, leer, cambiarEstado };
}
const firmadoDe = (lista: Firma[] | null, x: Ronda) => {
  const suyas = (lista ?? []).filter(f => f.bloque_id === x.bloqueId && !f.borrado_at && CUENTAN.has(f.estado));
  return { n: suyas.length, firmado: suyas.reduce((t, f) => t + Number(f.importe), 0), comprobado: suyas.filter(f => f.estado === 'verificado').reduce((t, f) => t + Number(f.importe), 0) };
};

function VistaRondas() {
  const { id, plan, cambiar, soloLectura, cargado } = usePlanAbierto();
  const navigate = useNavigate();
  const firmas = useFirmas();
  const nueva = () => { const x = rondaNueva(sumarMeses(plan.proyecto.inicio, 3), plan.rondas.length + 1); cambiar(p => { p.rondas.push(x); }); navigate(`/planificador/${id}/financiacion/rondas/${x.id}`); };
  return (
    <div className="grid grid-cols-1 gap-6">
      <div className="flex items-start gap-3 rounded-2xl bg-sky-50 p-4 text-sm leading-relaxed text-sky-950 ring-1 ring-sky-200">
        <Scale className="mt-0.5 h-5 w-5 shrink-0 text-sky-700" aria-hidden />
        <p>
          <strong>Cómo funciona una ronda.</strong> En el dossier publicado aparece el botón «Hacer un préstamo». Cada inversor rellena sus datos, elige el interés, lee el contrato, lo firma con el dedo o el ratón, transfiere el dinero <strong>directamente a la cuenta del proyecto</strong> y adjunta el justificante. Esta herramienta no recibe ni guarda dinero: guarda el contrato firmado y avisa por correo a las dos partes. Prepara un contrato base; <strong>antes de abrir una ronda, que lo revise un abogado</strong>. Pedir dinero al público tiene normas (la ley de financiación participativa, la publicidad de productos financieros): consúltalo también.
        </p>
      </div>

      <section aria-labelledby="t-rondas" className="grid grid-cols-1 gap-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="t-rondas" className="text-lg font-bold text-slate-900">Rondas de financiación</h2>
            <p className="text-sm text-slate-500">Pincha en una para configurarla: mínimo, interés, plazo, recompensas, socios y contrato.</p>
          </div>
          {!soloLectura && <Boton variante="primario" onClick={nueva}><Plus className="h-4 w-4" aria-hidden />Nueva ronda</Boton>}
        </div>
        {!plan.rondas.length && <Vacio icono={<Landmark className="h-8 w-8" />} titulo="Sin rondas" texto="Una ronda es un préstamo que pides a varias personas a la vez. Cada una presta desde el mínimo que fijes, elige el interés entre los que ofreces y firma su propio contrato." />}
        <ul className="grid list-none grid-cols-1 gap-4 p-0 lg:grid-cols-2">
          {plan.rondas.map(x => {
            const f = firmadoDe(firmas.lista, x);
            const parte = x.importe > 0 ? Math.min(100, f.firmado / x.importe * 100) : 0;
            return (
              <li key={x.id} className="group relative rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="min-w-0 text-lg font-bold text-slate-900"><Link to={`/planificador/${id}/financiacion/rondas/${x.id}`} className="after:absolute after:inset-0 focus-visible:outline-none group-focus-within:underline">{x.nombre || 'Ronda sin nombre'}</Link></h3>
                  <span className="flex items-center gap-2"><EstadoRonda x={x} /><ChevronRight className="h-5 w-5 text-slate-400" aria-hidden /></span>
                </div>
                <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm sm:grid-cols-4">
                  <div><dt className="text-slate-500">Se buscan</dt><dd className="font-semibold tabular-nums">{euros(x.importe)}</dd></div>
                  <div><dt className="text-slate-500">Mínimo</dt><dd className="font-semibold tabular-nums">{euros(x.importeMin)}</dd></div>
                  <div><dt className="text-slate-500">Interés</dt><dd className="font-semibold tabular-nums">{interesesTexto(x.intereses)}</dd></div>
                  <div><dt className="text-slate-500">Plazo</dt><dd className="font-semibold tabular-nums">{x.plazoMeses} meses</dd></div>
                </dl>
                <p className="mt-3 flex flex-wrap gap-2 text-xs">
                  {x.socios.activo && <Insignia tono="violeta">Socios · {pct(x.socios.descuento, 2)} de descuento</Insignia>}
                  {x.recompensas.length > 0 && <Insignia tono="azul">{cuantos(x.recompensas.length, 'recompensa', 'recompensas')}</Insignia>}
                  <span className="text-slate-500">Entra en {nombreMes(x.inicio, true)} · se devuelve en {nombreMes(sumarMeses(x.inicio, x.plazoMeses), true)}</span>
                </p>
                {x.estado !== 'borrador' && cargado.puedeGestionar && (
                  <div className="mt-3">
                    <div className="h-2 overflow-hidden rounded-full bg-slate-100" aria-hidden><div className="h-full rounded-full bg-emerald-600" style={{ width: `${parte}%` }} /></div>
                    <p className="mt-1 text-xs text-slate-600"><strong className="tabular-nums text-slate-900">{euros(f.firmado)}</strong> firmados de {euros(x.importe)} · {cuantos(f.n, 'inversor', 'inversores')}</p>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <Editable solo={soloLectura}><Entidad /></Editable>
      <Firmas firmas={firmas} />
    </div>
  );
}

function EstadoRonda({ x }: { x: Ronda }) {
  return <Insignia tono={x.estado === 'abierta' ? 'verde' : x.estado === 'cerrada' ? 'gris' : 'ambar'}>{x.estado === 'abierta' ? 'Abierta: se puede firmar' : x.estado === 'cerrada' ? 'Cerrada' : 'Borrador'}</Insignia>;
}

function PaginaRonda() {
  const { rondaId = '' } = useParams();
  const { id, plan, cambiar, dossier, soloLectura } = usePlanAbierto();
  const navigate = useNavigate();
  const firmas = useFirmas();
  const [verContrato, setVerContrato] = useState(false);
  const x = plan.rondas.find(r => r.id === rondaId);
  const cfg = useMemo(() => (x ? configPrestamoDeRonda(x, plan) : null), [x, plan]);
  if (!x || !cfg) return <Vacio titulo="Esa ronda ya no existe" texto="Puede que alguien la haya borrado." accion={<Link to={`/planificador/${id}/financiacion/rondas`} className="font-semibold text-emerald-700 underline">Volver a las rondas</Link>} />;
  const con = (f: (r: Ronda) => void) => cambiar(p => { const r = p.rondas.find(y => y.id === x.id); if (r) f(r); });
  const falta = faltaParaAbrir(cfg);
  const vence = sumarMeses(x.inicio, x.plazoMeses);
  const maximo = interesPlan(x);
  const ibanMal = !!x.iban && !ibanValido(x.iban);
  const bloqueado = x.estado !== 'borrador';
  const quieto = bloqueado || soloLectura;
  const f = firmadoDe(firmas.lista, x);
  const ejemplo = x.recompensas.find(r => r.valor > 0);

  return (
    <div className="grid grid-cols-1 gap-6">
      <div>
        <Link to={`/planificador/${id}/financiacion/rondas`} className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-slate-900"><ArrowLeft className="h-4 w-4" aria-hidden />Todas las rondas</Link>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 flex-wrap items-center gap-3">
            <h2 className="text-2xl font-extrabold tracking-tight text-slate-900">{x.nombre || 'Ronda sin nombre'}</h2>
            <EstadoRonda x={x} />
          </div>
          <div className="flex flex-wrap gap-2">
            <Boton onClick={() => setVerContrato(true)}><FileText className="h-4 w-4" aria-hidden />Ver el contrato</Boton>
            {!soloLectura && (x.estado !== 'abierta'
              ? <Boton variante="primario" disabled={!!falta} title={falta || undefined} onClick={() => con(r => { r.estado = 'abierta'; })}><Unlock className="h-4 w-4" aria-hidden />{x.estado === 'cerrada' ? 'Volver a abrir' : 'Abrir la ronda'}</Boton>
              : <Boton onClick={() => con(r => { r.estado = 'cerrada'; })}><Lock className="h-4 w-4" aria-hidden />Cerrar la ronda</Boton>)}
          </div>
        </div>
      </div>

      {falta && x.estado !== 'abierta' && <p className="flex items-start gap-2 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-950 ring-1 ring-amber-200"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden />Para abrirla: {falta.charAt(0).toLowerCase() + falta.slice(1)}</p>}
      {x.estado === 'abierta' && !plan.dossier.publicado && <p className="flex items-start gap-2 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-950 ring-1 ring-amber-200"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden /><span>La ronda está abierta, pero el dossier no está publicado: nadie puede firmar todavía. <Link to={`/planificador/${id}/dossier`} className="font-semibold underline">Publícalo</Link> y aparecerá el botón «Hacer un préstamo».</span></p>}
      {bloqueado && <p className="rounded-xl bg-slate-100 px-4 py-3 text-sm text-slate-700">Con la ronda abierta o cerrada, sus condiciones (importe, mínimo, intereses, plazo, recompensas, socios, garantías, cláusulas y cuenta) no se pueden cambiar: lo que ya firmó alguien no cambia. Para otras condiciones, crea otra ronda.</p>}

      <Tarjeta titulo="Condiciones" descripcion={`Al vencer, en ${nombreMes(vence, true)}, se devuelve el capital y, a quien eligió interés, sus intereses (simples, en un solo pago).`}>
        <fieldset disabled={quieto} className="m-0 grid min-w-0 gap-4 border-0 p-0 sm:grid-cols-2 lg:grid-cols-4">
          <Campo etiqueta="Nombre" className="sm:col-span-2">{fid => <EntradaTexto id={fid} valor={x.nombre} onCambio={v => con(r => { r.nombre = v; })} maxLength={120} />}</Campo>
          <Campo etiqueta="Importe que se busca">{fid => <EntradaNumero id={fid} valor={x.importe} unidad="€" decimales={0} min={0} onCambio={v => con(r => { r.importe = v; if (r.importeMax > v) r.importeMax = v; })} />}</Campo>
          <Campo etiqueta="El dinero entra en">{fid => <EntradaMes id={fid} valor={x.inicio} onCambio={v => con(r => { r.inicio = v; })} />}</Campo>
          <Campo etiqueta="Inversión mínima" ayuda="Lo menos que puede prestar una persona.">{fid => <EntradaNumero id={fid} valor={x.importeMin} unidad="€" decimales={0} min={1} onCambio={v => con(r => { r.importeMin = v; })} />}</Campo>
          <Campo etiqueta="Inversión máxima">{fid => <EntradaNumero id={fid} valor={x.importeMax} unidad="€" decimales={0} min={1} onCambio={v => con(r => { r.importeMax = v; })} />}</Campo>
          <Campo etiqueta="Tiempo de devolución" ayuda={`Se devuelve en ${nombreMes(vence, true)}.`}>{fid => <EntradaNumero id={fid} valor={x.plazoMeses} unidad="meses" decimales={0} min={1} max={120} onCambio={v => con(r => { r.plazoMeses = Math.round(v); })} />}</Campo>
          <Campo etiqueta="Para qué es el dinero" className="sm:col-span-2 lg:col-span-4" ayuda="Aparece en el contrato.">{fid => <EntradaTexto id={fid} multilinea filas={2} valor={x.destino} onCambio={v => con(r => { r.destino = v; })} maxLength={1000} placeholder={`Las inversiones de ${plan.proyecto.nombre}.`} />}</Campo>
        </fieldset>
      </Tarjeta>

      <Tarjeta titulo="Interés que puede elegir el inversor" descripcion={`Quien presta elige uno al firmar. Las cifras del plan usan el más alto (${pct(maximo, 2)}), por prudencia.`}>
        <fieldset disabled={quieto} className="m-0 min-w-0 border-0 p-0">
          <ul className="flex list-none flex-wrap items-end gap-3 p-0">
            {x.intereses.map((v, k) => (
              <li key={k} className="flex items-end gap-1">
                <Campo etiqueta={`Opción ${k + 1}`} className="w-32">{fid => <EntradaNumero id={fid} valor={v} unidad="%" decimales={2} min={0} max={20} onCambio={n => con(r => { r.intereses[k] = n; r.intereses = [...new Set(r.intereses)].sort((a, b) => a - b); })} />}</Campo>
                {x.intereses.length > 1 && <BotonIcono etiqueta={`Quitar la opción ${pct(v, 2)}`} peligro onClick={() => con(r => { r.intereses.splice(k, 1); })}><Trash2 className="h-4 w-4" /></BotonIcono>}
              </li>
            ))}
            {x.intereses.length < 4 && <li><Boton tamano="pequeno" onClick={() => con(r => { const sig = Math.max(0, ...r.intereses) + 1; r.intereses = [...new Set([...r.intereses, sig])].sort((a, b) => a - b); })}><Plus className="h-4 w-4" aria-hidden />Otra opción</Boton></li>}
          </ul>
          <p className="mt-3 text-sm text-slate-600">El inversor verá: <strong className="text-slate-900">{x.intereses.map(i => (i === 0 ? '0 % (solidario, sin intereses)' : `${pct(i, 2)} anual`)).join(' o ')}</strong>.</p>
        </fieldset>
      </Tarjeta>

      <Tarjeta titulo="Recompensas: canjear el préstamo por servicios" descripcion="Por defecto se devuelve el capital en dinero. Si el inversor quiere, puede canjear una parte o todo usando los servicios del proyecto: cada uso se resta del préstamo al valor que pongas aquí. Sale en el contrato y en el dossier.">
        <fieldset disabled={quieto} className="m-0 grid min-w-0 grid-cols-1 gap-3 border-0 p-0">
          {!x.recompensas.length && <p className="rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-600">Sin recompensas. Por ejemplo: una noche en el albergue con desayuno, que resta 50 € del préstamo; o un festival, que resta 300 €.</p>}
          {x.recompensas.map((q, k) => (
            <div key={k} className="grid gap-3 rounded-xl border border-slate-200 p-3 sm:grid-cols-[1.6fr_0.8fr_0.8fr_auto] sm:items-end">
              <Campo etiqueta="Qué puede hacer">{fid => <EntradaTexto id={fid} valor={q.nombre} placeholder="Noche en el albergue con desayuno" onCambio={v => con(r => { if (r.recompensas[k]) r.recompensas[k].nombre = v; })} maxLength={120} />}</Campo>
              <Campo etiqueta="Resta del préstamo">{fid => <EntradaNumero id={fid} valor={q.valor} unidad="€" min={0} onCambio={v => con(r => { if (r.recompensas[k]) r.recompensas[k].valor = v; })} />}</Campo>
              <Campo etiqueta="Por">{fid => <EntradaTexto id={fid} valor={q.unidad} placeholder="por noche" onCambio={v => con(r => { if (r.recompensas[k]) r.recompensas[k].unidad = v; })} maxLength={40} />}</Campo>
              <BotonIcono etiqueta={`Quitar ${q.nombre || 'la recompensa'}`} peligro onClick={() => con(r => { r.recompensas.splice(k, 1); })}><Trash2 className="h-4 w-4" /></BotonIcono>
              <Campo etiqueta="Detalle (opcional)" className="sm:col-span-4">{fid => <EntradaTexto id={fid} valor={q.descripcion} placeholder="Según disponibilidad, temporada…" onCambio={v => con(r => { if (r.recompensas[k]) r.recompensas[k].descripcion = v; })} maxLength={600} />}</Campo>
            </div>
          ))}
          <div className="flex flex-wrap gap-2">
            <Boton tamano="pequeno" onClick={() => con(r => { r.recompensas.push({ nombre: '', descripcion: '', valor: 0, unidad: 'por uso' }); })}><Gift className="h-4 w-4" aria-hidden />Añadir recompensa</Boton>
            {IDEAS_RECOMPENSA.filter(i => !x.recompensas.some(q => q.nombre === i.nombre)).map(i => (
              <Boton key={i.nombre} tamano="pequeno" variante="fantasma" onClick={() => con(r => { r.recompensas.push({ ...i }); })}><Plus className="h-3.5 w-3.5" aria-hidden />{i.nombre} · {euros(i.valor)}</Boton>
            ))}
          </div>
          {ejemplo && <p className="text-sm text-slate-600">Con la inversión mínima de {euros(x.importeMin)}, por ejemplo: {Math.floor(x.importeMin / ejemplo.valor)} × «{ejemplo.nombre.toLowerCase()}».</p>}
        </fieldset>
      </Tarjeta>

      <Tarjeta titulo="Socios" descripcion="Quien presta pasa a ser socio de la entidad mientras dure su préstamo, sin pagar la cuota anual, y con un descuento en los servicios del proyecto. Sale en el contrato y en el dossier. Pensado para una asociación o una cooperativa.">
        <fieldset disabled={quieto} className="m-0 grid min-w-0 gap-4 border-0 p-0 sm:grid-cols-[1.4fr_1fr_1fr] sm:items-end">
          <Interruptor activo={x.socios.activo} onCambio={v => con(r => { r.socios.activo = v; if (v && !r.socios.descuento) r.socios.descuento = DESCUENTO_SOCIOS; })} etiqueta="Los prestamistas pasan a ser socios" descripcion="Sin cuota anual mientras el préstamo esté vigente." />
          <Campo etiqueta="Descuento en los servicios">{fid => <EntradaNumero id={fid} valor={x.socios.descuento} unidad="%" decimales={1} min={0} max={100} disabled={!x.socios.activo} onCambio={v => con(r => { r.socios.descuento = v; })} />}</Campo>
          <Campo etiqueta="Cuota anual que se ahorra" ayuda="Opcional: si la pones, sale en el contrato.">{fid => <EntradaNumero id={fid} valor={x.socios.cuota} unidad="€" min={0} disabled={!x.socios.activo} onCambio={v => con(r => { r.socios.cuota = v; })} />}</Campo>
        </fieldset>
      </Tarjeta>

      <Tarjeta titulo="Garantías y cláusulas propias">
        <fieldset disabled={quieto} className="m-0 grid min-w-0 gap-4 border-0 p-0 lg:grid-cols-2">
          <div>
            <p className="text-[13px] font-semibold text-slate-700">Garantías</p>
            <p className="text-xs text-slate-500">Lo que respalda la devolución: una hipoteca sobre la finca, un aval de los socios, la prenda de un equipo… Cada una es una línea del contrato.</p>
            <ul className="mt-2 grid list-none gap-2 p-0">
              {x.garantias.map((g, k) => (
                <li key={k} className="flex items-start gap-2">
                  <EntradaTexto aria-label={`Garantía ${k + 1}`} multilinea filas={2} valor={g} onCambio={v => con(r => { r.garantias[k] = v; })} maxLength={1000} />
                  <BotonIcono etiqueta={`Quitar la garantía ${k + 1}`} peligro onClick={() => con(r => { r.garantias.splice(k, 1); })}><Trash2 className="h-4 w-4" /></BotonIcono>
                </li>
              ))}
            </ul>
            <Boton className="mt-2" tamano="pequeno" onClick={() => con(r => { r.garantias.push(''); })}><Plus className="h-4 w-4" aria-hidden />Añadir garantía</Boton>
          </div>
          <div>
            <p className="text-[13px] font-semibold text-slate-700">Cláusulas propias</p>
            <p className="text-xs text-slate-500">Se añaden al contrato base, cada una con su título. Por ejemplo: «Información trimestral».</p>
            <ul className="mt-2 grid list-none gap-3 p-0">
              {x.clausulas.map((c, k) => (
                <li key={k} className="grid grid-cols-1 gap-2 rounded-xl border border-slate-200 p-3">
                  <div className="flex items-center gap-2">
                    <EntradaTexto aria-label={`Título de la cláusula ${k + 1}`} valor={c.titulo} placeholder="Título" onCambio={v => con(r => { if (r.clausulas[k]) r.clausulas[k].titulo = v; })} maxLength={120} />
                    <BotonIcono etiqueta={`Quitar la cláusula ${k + 1}`} peligro onClick={() => con(r => { r.clausulas.splice(k, 1); })}><Trash2 className="h-4 w-4" /></BotonIcono>
                  </div>
                  <EntradaTexto aria-label={`Texto de la cláusula ${k + 1}`} multilinea filas={3} valor={c.texto} placeholder="Texto de la cláusula" onCambio={v => con(r => { if (r.clausulas[k]) r.clausulas[k].texto = v; })} maxLength={4000} />
                </li>
              ))}
            </ul>
            <Boton className="mt-2" tamano="pequeno" onClick={() => con(r => { r.clausulas.push({ titulo: '', texto: '' }); })}><Plus className="h-4 w-4" aria-hidden />Añadir cláusula</Boton>
          </div>
        </fieldset>
      </Tarjeta>

      <Tarjeta titulo="Dónde transfieren los inversores" descripcion="Se enseña a cada inversor, con las instrucciones para hacer la transferencia y adjuntar el justificante.">
        <fieldset disabled={quieto} className="m-0 grid min-w-0 gap-4 border-0 p-0 sm:grid-cols-2 lg:grid-cols-3">
          <Campo etiqueta="Titular de la cuenta">{fid => <EntradaTexto id={fid} valor={x.titularCuenta} placeholder={plan.proyecto.entidad.nombre || 'La entidad'} onCambio={v => con(r => { r.titularCuenta = v; })} maxLength={200} />}</Campo>
          <Campo etiqueta="IBAN" ayuda={ibanMal ? <span className="font-semibold text-rose-700">Ese IBAN no es válido: revisa los números.</span> : x.iban ? ibanBonito(x.iban) : 'La cuenta del proyecto.'}>{fid => <EntradaTexto id={fid} valor={x.iban ? ibanBonito(x.iban) : ''} onCambio={v => con(r => { r.iban = normalizarIban(v); })} maxLength={42} autoComplete="off" />}</Campo>
          <Campo etiqueta="Correo que recibe cada contrato" ayuda="Si lo dejas vacío, el de la entidad.">{fid => <EntradaTexto id={fid} type="email" valor={x.correoAvisos} placeholder={plan.proyecto.entidad.correo} onCambio={v => con(r => { r.correoAvisos = v; })} maxLength={254} />}</Campo>
        </fieldset>
        <p className="mt-3 text-xs text-slate-500">Los datos de la entidad que firma (nombre, NIF, representante) están en <Link to={`/planificador/${id}/financiacion/rondas`} className="font-semibold underline">Rondas de financiación</Link>.</p>
      </Tarjeta>

      <Tarjeta titulo="Contrato y apertura">
        <fieldset disabled={soloLectura} className="m-0 grid min-w-0 gap-4 border-0 p-0 lg:grid-cols-2">
          <Interruptor activo={x.enPlan} onCambio={v => con(r => { r.enPlan = v; })} etiqueta="Contar esta ronda en las cuentas del plan" descripcion={`Su dinero entra en la caja el mes de inicio y sale al vencer, con un ${pct(maximo, 2)} de interés.`} />
          <Interruptor activo={x.revisadoJuridico} disabled={bloqueado} onCambio={v => con(r => { r.revisadoJuridico = v; })} etiqueta="Un abogado ha revisado este contrato" descripcion="Obligatorio para abrir la ronda. Lo confirmas tú: la herramienta no lo comprueba." />
        </fieldset>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <Boton onClick={() => setVerContrato(true)}><FileText className="h-4 w-4" aria-hidden />Ver el contrato</Boton>
          {!soloLectura && x.estado === 'borrador' && <BotonConfirmar texto="Borrar ronda" onConfirmar={() => { cambiar(p => { p.rondas = p.rondas.filter(y => y.id !== x.id); }); navigate(`/planificador/${id}/financiacion/rondas`); }} />}
        </div>
        {!dossier && x.estado !== 'borrador' && <p className="mt-2 text-xs text-slate-500">La página de la ronda se crea al guardar.</p>}
      </Tarjeta>

      {x.estado !== 'borrador' && <Firmas firmas={firmas} soloDe={x} resumen={f} />}

      <Panel abierto={verContrato} titulo="Contrato de la ronda" onCerrar={() => setVerContrato(false)} pie={<Boton variante="primario" onClick={() => setVerContrato(false)}>Cerrar</Boton>}>
        <p className="mb-4 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-950 ring-1 ring-amber-200">Es una base preparada por la herramienta. Antes de abrir la ronda, que la revise un abogado. Los datos del inversor (entre corchetes) se rellenan cuando firma; aquí, de ejemplo, presta {euros(x.importeMin)} al {pct(x.intereses[0] ?? 0, 2)}.</p>
        <article className="grid grid-cols-1 gap-4 text-[14px] leading-relaxed text-slate-800">
          {contrato(cfg, { importe: x.importeMin, interes: x.intereses[0] ?? 0, plazo: x.plazoMeses }).map(s => (
            <section key={s.titulo}>
              <h3 className="font-bold text-slate-900">{s.titulo}</h3>
              {s.parrafos.map((t, k) => <p key={k} className="mt-1.5 whitespace-pre-line">{t}</p>)}
            </section>
          ))}
        </article>
      </Panel>
    </div>
  );
}

function Firmas({ firmas, soloDe, resumen }: { firmas: ReturnType<typeof useFirmas>; soloDe?: Ronda; resumen?: ReturnType<typeof firmadoDe> }) {
  const { plan, dossier, cargado } = usePlanAbierto();
  const { fallo, cargando, leer, cambiarEstado } = firmas;
  if (!plan.rondas.some(x => x.estado !== 'borrador')) return null;
  if (!cargado.puedeGestionar) return <Tarjeta titulo="Préstamos firmados"><p className="text-sm text-slate-600">Solo quien gestiona el plan ve los préstamos firmados y los datos de los inversores.</p></Tarjeta>;
  const lista = firmas.lista && soloDe ? firmas.lista.filter(f => f.bloque_id === soloDe.bloqueId) : firmas.lista;
  return (
    <Tarjeta titulo="Préstamos firmados" descripcion="Cada inversor que ha firmado. Cuando veas su transferencia en la cuenta, márcala como «Dinero comprobado»."
      accion={<Boton tamano="pequeno" onClick={() => void leer()} cargando={cargando}><RefreshCw className="h-4 w-4" aria-hidden />Actualizar</Boton>}>
      {!dossier && <p className="text-sm text-slate-600">La página de la ronda todavía no existe: se crea al guardar con una ronda abierta o el dossier publicado.</p>}
      {fallo && <p role="alert" className="mb-3 text-sm font-semibold text-rose-700">{fallo}</p>}
      {soloDe && resumen && (
        <p className="mb-3 text-sm text-slate-600"><strong className="tabular-nums text-slate-900">{euros(resumen.firmado)}</strong> firmados de {euros(soloDe.importe)} · {cuantos(resumen.n, 'inversor', 'inversores')} · dinero comprobado: {euros(resumen.comprobado)}</p>
      )}
      {lista && !lista.length && <p className="mt-2 text-sm text-slate-500">Todavía no ha firmado nadie.</p>}
      {lista && lista.length > 0 && (
        <div className="mt-4 relative overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full min-w-[54rem] border-collapse text-sm">
            <caption className="sr-only">Préstamos firmados</caption>
            <thead><tr className="bg-slate-50 text-left text-[13px] text-slate-600">
              <th scope="col" className="px-3 py-2 font-semibold">Inversor</th><th scope="col" className="px-3 py-2 font-semibold">Ronda</th>
              <th scope="col" className="px-3 py-2 text-right font-semibold">Importe</th><th scope="col" className="px-3 py-2 font-semibold">Firmado</th>
              <th scope="col" className="px-3 py-2 font-semibold">Vence</th><th scope="col" className="px-3 py-2 font-semibold">Estado</th><th scope="col" className="px-3 py-2 font-semibold">Documentos</th>
            </tr></thead>
            <tbody>
              {lista.map(f => {
                const ronda = plan.rondas.find(x => x.bloqueId === f.bloque_id);
                const firmado = new Date(f.firmado_at);
                const vence = new Date(firmado); vence.setMonth(vence.getMonth() + Number(f.plazo_meses));
                return (
                  <tr key={f.id} className={cn('border-t border-slate-100 align-top', f.borrado_at && 'text-slate-400')}>
                    <td className="px-3 py-2">{f.borrado_at ? <em>Datos borrados a petición</em> : <><span className="font-semibold text-slate-900">{f.nombre}</span><span className="block text-xs text-slate-500">{f.email}{f.telefono ? ` · ${f.telefono}` : ''}</span></>}</td>
                    <td className="px-3 py-2 text-slate-700">{ronda?.nombre || '—'}</td>
                    <td className="px-3 py-2 text-right tabular-nums"><span className="font-semibold text-slate-900">{euros(Number(f.importe))}</span><span className="block text-xs text-slate-500">{pct(Number(f.interes))} · {f.plazo_meses} meses</span></td>
                    <td className="whitespace-nowrap px-3 py-2 text-slate-700">{firmado.toLocaleDateString('es-ES')}</td>
                    <td className="whitespace-nowrap px-3 py-2 text-slate-700">{vence.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' })}</td>
                    <td className="px-3 py-2">
                      <select aria-label={`Estado del préstamo de ${f.nombre || 'inversor'}`} value={f.estado} disabled={!!f.borrado_at} onChange={e => void cambiarEstado(f, e.target.value)} className="h-9 rounded-lg border border-slate-300 bg-white px-2 text-sm">
                        {ESTADOS_FIRMA.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
                      </select>
                    </td>
                    <td className="px-3 py-2">
                      {!f.borrado_at && <span className="flex flex-col gap-1">
                        <a href={`/api/prestamo/archivo/${encodeURIComponent(f.id)}/pdf`} className="inline-flex items-center gap-1 font-semibold text-slate-700 hover:underline"><Download className="h-3.5 w-3.5" aria-hidden />Contrato</a>
                        {f.hay_justificante && <a href={`/api/prestamo/archivo/${encodeURIComponent(f.id)}/justificante`} className="inline-flex items-center gap-1 font-semibold text-slate-700 hover:underline"><Download className="h-3.5 w-3.5" aria-hidden />Justificante</a>}
                      </span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <p className="mt-3 flex items-start gap-2 text-xs text-slate-500"><CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />Cada contrato firmado lleva su huella (SHA-256) y una copia en PDF que reciben por correo el inversor y la entidad.</p>
    </Tarjeta>
  );
}
