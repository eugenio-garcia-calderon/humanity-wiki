import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, Download, FileText, Landmark, Lock, Plus, RefreshCw, Scale, Trash2, Unlock } from 'lucide-react';
import { cn } from '../../../utils/cn';
import { usePlanAbierto } from '../Shell';
import { Boton, BotonIcono, Campo, Cifra, EntradaMes, EntradaNumero, EntradaTexto, Insignia, Interruptor, Panel, Tarjeta, Vacio } from '../ui';
import { BotonConfirmar, CabeceraPestana, Editable } from './comun';
import { cambiarEstadoFirma, firmasDe, type Firma } from '../api';
import { configPrestamoDeRonda, cuantos, euros, eurosCorto, mesesEntre, nombreMes, nuevoId, pct, rondaNueva, sumarMeses, type Deuda, type Ronda } from '../modelo';
import { contrato, faltaParaAbrir, ibanBonito, ibanValido, normalizarIban } from '../../bloquesDatos/prestamo/contrato';

// Financing: the debts the project already has (and new loans it plans), the rounds it offers to investors with their
// contract, and the loans signed. A round is the `prestamo` block of the platform in mode `directo`
// (prestamo/contrato.ts): the money goes from the lender to the project's account, the tool never touches it, and a
// round cannot open until the owner says a lawyer has read its contract (Eugenio, 2026-12-05: «tú una base; abogado
// revisa»).

const ESTADOS_FIRMA: Array<[string, string]> = [
  ['recibido', 'Firmado, falta comprobar el dinero'], ['verificado', 'Dinero comprobado'], ['devuelto', 'Devuelto'], ['incidencia', 'Incidencia'], ['anulado', 'Anulado'],
];
const CUENTAN = new Set(['recibido', 'verificado']);

export default function Financiacion() {
  const { plan, r, soloLectura } = usePlanAbierto();
  const nuevas = plan.deudas.filter(d => mesesEntre(plan.proyecto.inicio, d.inicio) > 0).reduce((t, d) => t + d.capital, 0);
  const enRondas = plan.rondas.filter(x => x.enPlan).reduce((t, x) => t + x.importe, 0);
  const viva = r.anos[0]?.deudaViva ?? 0;
  return (
    <div className="grid grid-cols-1 gap-6">
      <CabeceraPestana titulo="Financiación"
        texto="Las deudas que el proyecto ya tiene y sus vencimientos, los préstamos nuevos que prevés, y las rondas que ofreces a inversores, con su contrato y la firma online de cada uno." />

      <section aria-label="Cifras de la financiación" className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Cifra etiqueta="Deuda hoy" valor={eurosCorto(r.deudaHoy)} nota={cuantos(plan.deudas.filter(d => mesesEntre(plan.proyecto.inicio, d.inicio) <= 0).length, 'deuda existente', 'deudas existentes')} />
        <Cifra etiqueta="Préstamos nuevos previstos" valor={eurosCorto(nuevas)} />
        <Cifra etiqueta="Rondas en el plan" valor={eurosCorto(enRondas)} nota={cuantos(plan.rondas.length, 'ronda', 'rondas')} />
        <Cifra etiqueta="Deuda viva al acabar el año 1" valor={eurosCorto(viva)} />
      </section>

      <div className="flex items-start gap-3 rounded-2xl bg-sky-50 p-4 text-sm leading-relaxed text-sky-950 ring-1 ring-sky-200">
        <Scale className="mt-0.5 h-5 w-5 shrink-0 text-sky-700" aria-hidden />
        <p>
          <strong>Cómo funciona una ronda.</strong> Cada inversor lee el contrato, lo firma con el dedo o el ratón y transfiere el dinero <strong>directamente a la cuenta del proyecto</strong>. Esta herramienta no recibe ni guarda dinero: guarda el contrato firmado y avisa por correo a las dos partes. Prepara un contrato base; <strong>antes de abrir una ronda, que lo revise un abogado</strong>. Pedir dinero al público tiene normas (la ley de financiación participativa, la publicidad de productos financieros): consúltalo también.
        </p>
      </div>

      <Editable solo={soloLectura} className="grid grid-cols-1 gap-6">
        <Entidad />
        <Deudas />
        <Rondas />
      </Editable>
      <Vencimientos />
      <Firmas />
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

function Rondas() {
  const { plan, cambiar } = usePlanAbierto();
  return (
    <section aria-labelledby="t-rondas" className="grid grid-cols-1 gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="t-rondas" className="text-lg font-bold text-slate-900">Rondas de financiación</h2>
          <p className="text-sm text-slate-500">Lo que pides a inversores, con sus condiciones. Mientras está en borrador nadie la ve; abierta, aparece en el dossier y se puede firmar.</p>
        </div>
        <Boton variante="primario" onClick={() => cambiar(p => { p.rondas.push(rondaNueva(sumarMeses(p.proyecto.inicio, 3), p.rondas.length + 1)); })}><Plus className="h-4 w-4" aria-hidden />Nueva ronda</Boton>
      </div>
      {!plan.rondas.length && <Vacio icono={<Landmark className="h-8 w-8" />} titulo="Sin rondas" texto="Una ronda es un préstamo que pides a varias personas a la vez, con un interés y un plazo. Cada inversor firma su propio contrato." />}
      {plan.rondas.map(x => <EditorRonda key={x.id} ronda={x} />)}
    </section>
  );
}

function EditorRonda({ ronda: x }: { ronda: Ronda }) {
  const { id, plan, cambiar, dossier, soloLectura } = usePlanAbierto();
  const [verContrato, setVerContrato] = useState(false);
  const con = (f: (r: Ronda) => void) => cambiar(p => { const r = p.rondas.find(y => y.id === x.id); if (r) f(r); });
  const cfg = useMemo(() => configPrestamoDeRonda(x, plan), [x, plan]);
  const falta = faltaParaAbrir(cfg);
  const vence = sumarMeses(x.inicio, x.plazoMeses);
  const intereses = x.importe * x.interes / 100 * x.plazoMeses / 12;
  const ibanMal = !!x.iban && !ibanValido(x.iban);
  const bloqueado = x.estado !== 'borrador';

  return (
    <article className="rounded-2xl border border-slate-200 bg-white shadow-sm" aria-label={x.nombre}>
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-3 sm:px-5">
        <div className="flex min-w-0 items-center gap-2">
          <h3 className="truncate text-base font-bold text-slate-900">{x.nombre || 'Ronda sin nombre'}</h3>
          <Insignia tono={x.estado === 'abierta' ? 'verde' : x.estado === 'cerrada' ? 'gris' : 'ambar'}>{x.estado === 'abierta' ? 'Abierta: se puede firmar' : x.estado === 'cerrada' ? 'Cerrada' : 'Borrador'}</Insignia>
        </div>
        <div className="flex flex-wrap gap-2">
          <Boton tamano="pequeno" onClick={() => setVerContrato(true)} disabled={false}><FileText className="h-4 w-4" aria-hidden />Ver el contrato</Boton>
          {x.estado !== 'abierta'
            ? <Boton tamano="pequeno" variante="primario" disabled={!!falta} title={falta || undefined} onClick={() => con(r => { r.estado = 'abierta'; })}><Unlock className="h-4 w-4" aria-hidden />{x.estado === 'cerrada' ? 'Volver a abrir' : 'Abrir la ronda'}</Boton>
            : <Boton tamano="pequeno" onClick={() => con(r => { r.estado = 'cerrada'; })}><Lock className="h-4 w-4" aria-hidden />Cerrar la ronda</Boton>}
        </div>
      </header>

      <div className="grid grid-cols-1 gap-5 p-4 sm:p-5">
        {falta && x.estado !== 'abierta' && <p className="flex items-start gap-2 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-950 ring-1 ring-amber-200"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden />Para abrirla: {falta.charAt(0).toLowerCase() + falta.slice(1)}</p>}
        {x.estado === 'abierta' && !plan.dossier.publicado && <p className="flex items-start gap-2 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-950 ring-1 ring-amber-200"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden /><span>La ronda está abierta, pero el dossier no está publicado: solo tu equipo la ve. <Link to={`/planificador/${id}/dossier`} className="font-semibold underline">Publícalo</Link> para que los inversores puedan firmar.</span></p>}
        {bloqueado && <p className="text-xs text-slate-500">Las condiciones (importe, interés, plazo, garantías, cláusulas y cuenta) no se pueden cambiar con la ronda abierta o cerrada: lo que ya firmó alguien no cambia. Para otras condiciones, crea otra ronda.</p>}

        <fieldset disabled={bloqueado || soloLectura} className="m-0 grid min-w-0 gap-4 border-0 p-0 sm:grid-cols-2 lg:grid-cols-4">
          <Campo etiqueta="Nombre" className="sm:col-span-2">{fid => <EntradaTexto id={fid} valor={x.nombre} onCambio={v => con(r => { r.nombre = v; })} maxLength={120} />}</Campo>
          <Campo etiqueta="Importe que se pide">{fid => <EntradaNumero id={fid} valor={x.importe} unidad="€" decimales={0} min={0} onCambio={v => con(r => { r.importe = v; if (r.importeMax > v) r.importeMax = v; })} />}</Campo>
          <Campo etiqueta="Interés anual">{fid => <EntradaNumero id={fid} valor={x.interes} unidad="%" min={0} max={30} onCambio={v => con(r => { r.interes = v; })} />}</Campo>
          <Campo etiqueta="Plazo">{fid => <EntradaNumero id={fid} valor={x.plazoMeses} unidad="meses" decimales={0} min={1} max={240} onCambio={v => con(r => { r.plazoMeses = Math.round(v); })} />}</Campo>
          <Campo etiqueta="El dinero entra en" ayuda={`Se devuelve en ${nombreMes(vence, true)}.`}>{fid => <EntradaMes id={fid} valor={x.inicio} onCambio={v => con(r => { r.inicio = v; })} />}</Campo>
          <Campo etiqueta="Mínimo por inversor">{fid => <EntradaNumero id={fid} valor={x.importeMin} unidad="€" decimales={0} min={1} onCambio={v => con(r => { r.importeMin = v; })} />}</Campo>
          <Campo etiqueta="Máximo por inversor">{fid => <EntradaNumero id={fid} valor={x.importeMax} unidad="€" decimales={0} min={1} onCambio={v => con(r => { r.importeMax = v; })} />}</Campo>
          <Campo etiqueta="Para qué es el dinero" className="sm:col-span-2 lg:col-span-4" ayuda="Aparece en el contrato.">{fid => <EntradaTexto id={fid} multilinea filas={2} valor={x.destino} onCambio={v => con(r => { r.destino = v; })} maxLength={1000} placeholder={`Las inversiones de ${plan.proyecto.nombre}.`} />}</Campo>
        </fieldset>
        <p className="-mt-1 text-sm text-slate-600">Al vencer se devuelven <strong className="tabular-nums text-slate-900">{euros(x.importe)}</strong> más <strong className="tabular-nums text-slate-900">{euros(intereses)}</strong> de intereses (simples, en un solo pago, como dice el contrato).</p>

        <fieldset disabled={bloqueado || soloLectura} className="m-0 grid min-w-0 gap-4 border-0 p-0 lg:grid-cols-2">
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
            <p className="text-xs text-slate-500">Se añaden al contrato base, cada una con su título. Por ejemplo: «Información trimestral», «Amortización anticipada voluntaria».</p>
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

        <fieldset disabled={bloqueado || soloLectura} className="m-0 grid min-w-0 gap-4 border-0 p-0 sm:grid-cols-2 lg:grid-cols-3">
          <legend className="mb-2 text-[13px] font-semibold text-slate-700">Dónde transfieren los inversores</legend>
          <Campo etiqueta="Titular de la cuenta">{fid => <EntradaTexto id={fid} valor={x.titularCuenta} placeholder={plan.proyecto.entidad.nombre || 'La entidad'} onCambio={v => con(r => { r.titularCuenta = v; })} maxLength={200} />}</Campo>
          <Campo etiqueta="IBAN" ayuda={ibanMal ? <span className="font-semibold text-rose-700">Ese IBAN no es válido: revisa los números.</span> : x.iban ? ibanBonito(x.iban) : 'La cuenta del proyecto.'}>{fid => <EntradaTexto id={fid} valor={x.iban ? ibanBonito(x.iban) : ''} onCambio={v => con(r => { r.iban = normalizarIban(v); })} maxLength={42} autoComplete="off" />}</Campo>
          <Campo etiqueta="Correo que recibe cada contrato" ayuda="Si lo dejas vacío, el de la entidad.">{fid => <EntradaTexto id={fid} type="email" valor={x.correoAvisos} placeholder={plan.proyecto.entidad.correo} onCambio={v => con(r => { r.correoAvisos = v; })} maxLength={254} />}</Campo>
        </fieldset>

        <fieldset disabled={soloLectura} className="m-0 grid min-w-0 gap-4 border-0 border-t border-slate-100 p-0 pt-4 lg:grid-cols-2">
          <Interruptor activo={x.enPlan} onCambio={v => con(r => { r.enPlan = v; })} etiqueta="Contar esta ronda en las cuentas del plan" descripcion="Su dinero entra en la caja el mes de inicio y sale, con sus intereses, al vencer." />
          <Interruptor activo={x.revisadoJuridico} disabled={bloqueado} onCambio={v => con(r => { r.revisadoJuridico = v; })} etiqueta="Un abogado ha revisado este contrato" descripcion="Obligatorio para abrir la ronda. Lo confirmas tú: la herramienta no lo comprueba." />
        </fieldset>

        {!soloLectura && x.estado === 'borrador' && (
          <div className="flex justify-end"><BotonConfirmar texto="Borrar ronda" onConfirmar={() => cambiar(p => { p.rondas = p.rondas.filter(y => y.id !== x.id); })} /></div>
        )}
        {!dossier && x.estado !== 'borrador' && <p className="text-xs text-slate-500">La página de la ronda se crea al guardar.</p>}
      </div>

      <Panel abierto={verContrato} titulo="Contrato de la ronda" onCerrar={() => setVerContrato(false)} pie={<Boton variante="primario" onClick={() => setVerContrato(false)}>Cerrar</Boton>}>
        <p className="mb-4 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-950 ring-1 ring-amber-200">Es una base preparada por la herramienta. Antes de abrir la ronda, que la revise un abogado. Los datos del inversor (entre corchetes) se rellenan cuando firma.</p>
        <article className="grid grid-cols-1 gap-4 text-[14px] leading-relaxed text-slate-800">
          {contrato(cfg, { importe: Math.max(x.importeMin, Math.min(x.importeMax, 1000)), interes: x.interes, plazo: x.plazoMeses }).map(s => (
            <section key={s.titulo}>
              <h3 className="font-bold text-slate-900">{s.titulo}</h3>
              {s.parrafos.map((t, k) => <p key={k} className="mt-1.5 whitespace-pre-line">{t}</p>)}
            </section>
          ))}
        </article>
      </Panel>
    </article>
  );
}

function Vencimientos() {
  const { plan } = usePlanAbierto();
  const lista = [
    ...plan.deudas.map(d => ({ id: d.id, mes: d.vencimiento, que: [d.concepto, d.acreedor].filter(Boolean).join(' · ') || 'Deuda', importe: d.cuota > 0 ? null : d.capital, nota: d.cuota > 0 ? `Cuota de ${euros(d.cuota)} al mes hasta entonces` : 'Capital al vencer' })),
    ...plan.rondas.filter(x => x.enPlan).map(x => ({ id: x.id, mes: sumarMeses(x.inicio, x.plazoMeses), que: x.nombre, importe: x.importe * (1 + x.interes / 100 * x.plazoMeses / 12) as number | null, nota: 'Capital e intereses' })),
  ].sort((a, b) => a.mes.localeCompare(b.mes));
  if (!lista.length) return null;
  return (
    <Tarjeta titulo="Vencimientos" descripcion="Cuándo se devuelve cada deuda y cada ronda.">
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

function Firmas() {
  const { plan, dossier, cargado } = usePlanAbierto();
  const [lista, setLista] = useState<Firma[] | null>(null);
  const [fallo, setFallo] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);
  const leer = useCallback(async () => {
    if (!dossier) return;
    setCargando(true);
    const r = await firmasDe(dossier);
    setCargando(false);
    if (r.ok) { setLista(r.datos.prestamos); setFallo(null); } else setFallo(r.error);
  }, [dossier]);
  useEffect(() => { if (cargado.puedeGestionar) void leer(); }, [leer, cargado.puedeGestionar]);
  const abiertas = plan.rondas.filter(x => x.estado !== 'borrador');
  if (!abiertas.length) return null;
  if (!cargado.puedeGestionar) return <Tarjeta titulo="Préstamos firmados"><p className="text-sm text-slate-600">Solo quien gestiona el plan ve los préstamos firmados y los datos de los inversores.</p></Tarjeta>;

  const cambiarEstado = async (f: Firma, estado: string) => {
    setLista(l => l?.map(x => (x.id === f.id ? { ...x, estado } : x)) ?? null);
    const r = await cambiarEstadoFirma(f.id, estado);
    if (!r.ok) { setFallo(r.error); void leer(); }
  };

  return (
    <Tarjeta titulo="Préstamos firmados" descripcion="Cada inversor que ha firmado. Cuando veas su transferencia en la cuenta, márcala como «Dinero comprobado»."
      accion={<Boton tamano="pequeno" onClick={() => void leer()} cargando={cargando}><RefreshCw className="h-4 w-4" aria-hidden />Actualizar</Boton>}>
      {!dossier && <p className="text-sm text-slate-600">La página de la ronda todavía no existe: se crea al guardar con una ronda abierta o el dossier publicado.</p>}
      {fallo && <p role="alert" className="mb-3 text-sm font-semibold text-rose-700">{fallo}</p>}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {abiertas.map(x => {
          const suyas = (lista ?? []).filter(f => f.bloque_id === x.bloqueId && !f.borrado_at && CUENTAN.has(f.estado));
          const firmado = suyas.reduce((t, f) => t + Number(f.importe), 0);
          const comprobado = suyas.filter(f => f.estado === 'verificado').reduce((t, f) => t + Number(f.importe), 0);
          const parte = x.importe > 0 ? Math.min(100, firmado / x.importe * 100) : 0;
          return (
            <div key={x.id} className="rounded-xl border border-slate-200 p-4">
              <p className="font-bold text-slate-900">{x.nombre}</p>
              <p className="mt-1 text-sm text-slate-600"><strong className="tabular-nums text-slate-900">{euros(firmado)}</strong> firmados de {euros(x.importe)} · {cuantos(suyas.length, 'inversor', 'inversores')}</p>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-valuenow={Math.round(parte)} aria-valuemin={0} aria-valuemax={100} aria-label={`${x.nombre}: firmado`}><div className="h-full rounded-full bg-emerald-600" style={{ width: `${parte}%` }} /></div>
              <p className="mt-1 text-xs text-slate-500">Dinero comprobado: {euros(comprobado)} ({pct(x.importe ? comprobado / x.importe * 100 : 0, 0)})</p>
            </div>
          );
        })}
      </div>
      {lista && !lista.length && <p className="mt-4 text-sm text-slate-500">Todavía no ha firmado nadie.</p>}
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
