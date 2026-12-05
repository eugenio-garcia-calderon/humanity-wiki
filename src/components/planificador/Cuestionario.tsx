import { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Plus, Trash2 } from 'lucide-react';
import { cn } from '../../utils/cn';
import { usePlanAbierto } from './Shell';
import { Boton, BotonIcono, Campo, EntradaMes, EntradaNumero, EntradaTexto, Selector, SubirImagen } from './ui';
import {
  activoNuevo, cuantos, euros, gastoNuevo, ingresoNuevo, mesesEntre, nuevoId, partidaNueva, rondaNueva, sumarMeses, TIPOS_ACTIVO,
  type Mes, type TipoActivo,
} from './modelo';

// The first time a plan is opened: three short steps (the project, its assets, what there is today) that leave a
// complete first plan. Nothing is saved until the end; the plan is then built in one change, and every number can be
// refined afterwards in its tab. «Saltar» goes straight to an empty plan.

type Borrador = { id: string; nombre: string; tipo: TipoActivo; inversion: number; ingresos: number; gastos: number; desde: Mes; valoracion: number };
type DeudaB = { id: string; acreedor: string; capital: number; interes: number; cuota: number; vencimiento: Mes };

const PASOS = ['El proyecto', 'Sus activos', 'Lo que hay hoy'];

export default function Cuestionario() {
  const { plan, cambiar } = usePlanAbierto();
  const [paso, setPaso] = useState(0);
  const [nombre, setNombre] = useState(plan.proyecto.nombre === 'Mi proyecto' ? '' : plan.proyecto.nombre);
  const [descripcion, setDescripcion] = useState(plan.proyecto.descripcion);
  const [ubicacion, setUbicacion] = useState(plan.proyecto.ubicacion);
  const [inicio, setInicio] = useState<Mes>(plan.proyecto.inicio);
  const [portada, setPortada] = useState<string | null>(plan.proyecto.portada);
  const nuevoBorrador = (): Borrador => ({ id: nuevoId('q'), nombre: '', tipo: 'negocio', inversion: 0, ingresos: 0, gastos: 0, desde: sumarMeses(inicio, 6), valoracion: 0 });
  const [activos, setActivos] = useState<Borrador[]>(() => [nuevoBorrador()]);
  const [caja, setCaja] = useState(plan.proyecto.cajaInicial);
  const [deudas, setDeudas] = useState<DeudaB[]>([]);
  const [pedir, setPedir] = useState(0);
  const [falta, setFalta] = useState<string | null>(null);

  const cambiarActivo = (id: string, c: Partial<Borrador>) => setActivos(l => l.map(a => (a.id === id ? { ...a, ...c } : a)));
  const cambiarDeuda = (id: string, c: Partial<DeudaB>) => setDeudas(l => l.map(d => (d.id === id ? { ...d, ...c } : d)));

  const siguiente = () => {
    if (paso === 0 && !nombre.trim()) { setFalta('Escribe el nombre del proyecto.'); return; }
    setFalta(null); setPaso(p => Math.min(PASOS.length - 1, p + 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const terminar = () => {
    const datos = { nombre: nombre.trim(), descripcion, ubicacion, inicio, portada, caja, pedir, activos: activos.filter(a => a.nombre.trim() || a.inversion || a.ingresos), deudas: deudas.filter(d => d.capital > 0) };
    cambiar(p => {
      p.proyecto.nombre = datos.nombre; p.proyecto.descripcion = datos.descripcion; p.proyecto.ubicacion = datos.ubicacion;
      p.proyecto.inicio = datos.inicio; p.proyecto.portada = datos.portada; p.proyecto.cajaInicial = datos.caja;
      for (const b of datos.activos) {
        const a = activoNuevo(b.nombre.trim() || 'Activo sin nombre', b.tipo);
        a.valoracion = b.valoracion;
        if (b.inversion > 0) a.partidas.push(partidaNueva(datos.inicio, 'Inversión inicial', b.inversion));
        const desde = mesesEntre(datos.inicio, b.desde) < 0 ? datos.inicio : b.desde;
        if (b.ingresos > 0) { const i = ingresoNuevo(desde, 'fijo', 'Ingresos'); if (i.modelo.tipo === 'fijo') i.modelo.mensual = Math.round(b.ingresos / 12); a.ingresos.push(i); }
        if (b.gastos > 0) { const g = gastoNuevo(desde, 'Gastos de funcionamiento'); g.mensual = Math.round(b.gastos / 12); g.crecimiento = 2; a.gastos.push(g); }
        p.activos.push(a);
      }
      for (const d of datos.deudas) {
        p.deudas.push({ id: nuevoId('d'), acreedor: d.acreedor, concepto: '', capital: d.capital, interes: d.interes, cuota: d.cuota, inicio: datos.inicio, vencimiento: d.vencimiento, garantia: '' });
      }
      // The money asked for comes in when the plan starts, with the first investment: a round three months later would
      // leave the first months in the red for no reason the person chose.
      if (datos.pedir > 0) { const r = rondaNueva(datos.inicio, p.rondas.length + 1); r.importe = datos.pedir; r.importeMax = datos.pedir; p.rondas.push(r); }
      p.cuestionarioHecho = true;
    });
  };

  return (
    <main id="contenido" className="mx-auto max-w-3xl px-4 pb-28 pt-8 sm:px-6">
      <p className="text-sm font-bold uppercase tracking-[0.14em] text-emerald-700">Tu primer plan, en tres pasos</p>
      <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">{PASOS[paso]}</h1>
      <ol className="mt-5 grid list-none grid-cols-3 gap-2 p-0" aria-label="Pasos">
        {PASOS.map((t, i) => (
          <li key={t} aria-current={i === paso ? 'step' : undefined}>
            <span className={cn('block h-1.5 rounded-full', i <= paso ? 'bg-slate-900' : 'bg-slate-200')} />
            <span className={cn('mt-1.5 block text-xs font-semibold', i === paso ? 'text-slate-900' : 'text-slate-500')}>{i + 1}. {t}</span>
          </li>
        ))}
      </ol>

      <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        {paso === 0 && (
          <div className="grid grid-cols-1 gap-5">
            <Campo etiqueta="Nombre del proyecto">{id => <input id={id} value={nombre} onChange={e => setNombre(e.target.value)} maxLength={120} placeholder="Albergue rural Los Olivos" className="h-11 w-full rounded-lg border border-slate-300 px-3 text-base outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10" autoFocus />}</Campo>
            <Campo etiqueta="En pocas palabras, ¿qué es?" ayuda="Lo verán también tus inversores, si publicas el dossier.">{id => <EntradaTexto id={id} multilinea filas={3} valor={descripcion} onCambio={setDescripcion} maxLength={2000} placeholder="Un albergue de 40 plazas con huerta y aula, en una finca de 12 hectáreas…" />}</Campo>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <Campo etiqueta="Dónde">{id => <EntradaTexto id={id} valor={ubicacion} onCambio={setUbicacion} maxLength={200} placeholder="Municipio, provincia" />}</Campo>
              <Campo etiqueta="Cuándo empieza el plan" ayuda="El primer mes de las cuentas.">{id => <EntradaMes id={id} valor={inicio} onCambio={setInicio} />}</Campo>
            </div>
            <Campo etiqueta="Imagen de portada">{() => <SubirImagen url={portada} onCambio={setPortada} etiqueta="Portada" alto="h-48" />}</Campo>
          </div>
        )}

        {paso === 1 && (
          <div className="grid grid-cols-1 gap-5">
            <p className="text-[15px] leading-relaxed text-slate-600">
              Un activo es cada cosa en la que inviertes y que da (o sostiene) ingresos: un terreno, un edificio, un albergue, un restaurante, una nave… Pon cifras aproximadas: luego, en cada activo, podrás desglosar la inversión en partidas y calcular los ingresos con más detalle (por ejemplo plazas × ocupación × precio).
            </p>
            {activos.map((a, i) => (
              <fieldset key={a.id} className="m-0 min-w-0 rounded-xl border border-slate-200 p-4">
                <legend className="px-1 text-sm font-bold text-slate-800">Activo {i + 1}</legend>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Campo etiqueta="Nombre">{id => <EntradaTexto id={id} valor={a.nombre} onCambio={v => cambiarActivo(a.id, { nombre: v })} maxLength={120} placeholder="Albergue" />}</Campo>
                  <Campo etiqueta="Tipo">{id => <Selector id={id} valor={a.tipo} onCambio={v => cambiarActivo(a.id, { tipo: v })} opciones={Object.entries(TIPOS_ACTIVO).map(([k, t]) => ({ valor: k as TipoActivo, texto: t.nombre }))} />}</Campo>
                  <Campo etiqueta="Inversión que necesita">{id => <EntradaNumero id={id} valor={a.inversion} unidad="€" decimales={0} min={0} onCambio={v => cambiarActivo(a.id, { inversion: v })} />}</Campo>
                  <Campo etiqueta="Cuánto vale hoy" ayuda="Tu valoración actual. 0 si todavía no existe.">{id => <EntradaNumero id={id} valor={a.valoracion} unidad="€" decimales={0} min={0} onCambio={v => cambiarActivo(a.id, { valoracion: v })} />}</Campo>
                  <Campo etiqueta="Ingresos al año, cuando funcione">{id => <EntradaNumero id={id} valor={a.ingresos} unidad="€" decimales={0} min={0} onCambio={v => cambiarActivo(a.id, { ingresos: v })} />}</Campo>
                  <Campo etiqueta="Gastos al año para funcionar" ayuda="Personal, suministros, mantenimiento…">{id => <EntradaNumero id={id} valor={a.gastos} unidad="€" decimales={0} min={0} onCambio={v => cambiarActivo(a.id, { gastos: v })} />}</Campo>
                  <Campo etiqueta="Empieza a ingresar en">{id => <EntradaMes id={id} valor={a.desde} onCambio={v => cambiarActivo(a.id, { desde: v })} />}</Campo>
                  <div className="flex items-end justify-end">
                    {activos.length > 1 && <Boton variante="fantasma" tamano="pequeno" onClick={() => setActivos(l => l.filter(x => x.id !== a.id))}><Trash2 className="h-4 w-4" aria-hidden />Quitar este activo</Boton>}
                  </div>
                </div>
              </fieldset>
            ))}
            <div><Boton onClick={() => setActivos(l => [...l, nuevoBorrador()])}><Plus className="h-4 w-4" aria-hidden />Añadir otro activo</Boton></div>
          </div>
        )}

        {paso === 2 && (
          <div className="grid grid-cols-1 gap-6">
            <Campo etiqueta="Dinero disponible hoy para el proyecto" ayuda="La caja con la que empieza el plan: ahorros, aportaciones de los socios…">{id => <EntradaNumero id={id} valor={caja} unidad="€" decimales={0} onCambio={setCaja} className="sm:max-w-xs" />}</Campo>
            <div>
              <h2 className="text-base font-bold text-slate-900">Deudas que ya tienes</h2>
              <p className="mt-0.5 text-sm text-slate-500">Préstamos o hipotecas que el proyecto ya está pagando. Si no hay, sigue.</p>
              <ul className="mt-3 grid list-none gap-3 p-0">
                {deudas.map(d => (
                  <li key={d.id} className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 p-3 sm:grid-cols-[1.3fr_1fr_0.7fr_0.9fr_1fr_auto] sm:items-end">
                    <Campo etiqueta="Con quién">{id => <EntradaTexto id={id} valor={d.acreedor} onCambio={v => cambiarDeuda(d.id, { acreedor: v })} placeholder="Banco" maxLength={120} />}</Campo>
                    <Campo etiqueta="Queda por pagar">{id => <EntradaNumero id={id} valor={d.capital} unidad="€" decimales={0} min={0} onCambio={v => cambiarDeuda(d.id, { capital: v })} />}</Campo>
                    <Campo etiqueta="Interés">{id => <EntradaNumero id={id} valor={d.interes} unidad="%" min={0} max={40} onCambio={v => cambiarDeuda(d.id, { interes: v })} />}</Campo>
                    <Campo etiqueta="Cuota al mes">{id => <EntradaNumero id={id} valor={d.cuota} unidad="€" decimales={0} min={0} onCambio={v => cambiarDeuda(d.id, { cuota: v })} />}</Campo>
                    <Campo etiqueta="Vence">{id => <EntradaMes id={id} valor={d.vencimiento} onCambio={v => cambiarDeuda(d.id, { vencimiento: v })} />}</Campo>
                    <BotonIcono etiqueta="Quitar esta deuda" peligro onClick={() => setDeudas(l => l.filter(x => x.id !== d.id))}><Trash2 className="h-4 w-4" /></BotonIcono>
                  </li>
                ))}
              </ul>
              <Boton className="mt-3" onClick={() => setDeudas(l => [...l, { id: nuevoId('qd'), acreedor: '', capital: 0, interes: 4, cuota: 0, vencimiento: sumarMeses(inicio, 60) }])}><Plus className="h-4 w-4" aria-hidden />Añadir una deuda</Boton>
            </div>
            <Campo etiqueta="¿Cuánto quieres pedir prestado a inversores?" ayuda="Opcional. Se prepara una ronda de financiación en borrador; sus condiciones y su contrato se completan en «Financiación».">{id => <EntradaNumero id={id} valor={pedir} unidad="€" decimales={0} min={0} onCambio={setPedir} className="sm:max-w-xs" />}</Campo>
            <div className="rounded-xl bg-slate-50 p-4 text-sm text-slate-700">
              <p className="font-semibold text-slate-900">Tu plan empezará con</p>
              <p className="mt-1">
                {cuantos(activos.filter(a => a.nombre.trim() || a.inversion || a.ingresos).length, 'activo', 'activos')} · {euros(activos.reduce((t, a) => t + a.inversion, 0))} de inversión · {euros(activos.reduce((t, a) => t + a.ingresos, 0))} de ingresos al año
                {deudas.length ? ` · ${cuantos(deudas.length, 'deuda', 'deudas')}` : ''}{pedir ? ` · una ronda de ${euros(pedir)}` : ''}.
              </p>
            </div>
          </div>
        )}

        {falta && <p role="alert" className="mt-4 text-sm font-semibold text-rose-700">{falta}</p>}
        <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
          {paso > 0 ? <Boton variante="fantasma" onClick={() => setPaso(p => p - 1)}><ArrowLeft className="h-4 w-4" aria-hidden />Atrás</Boton>
            : <Boton variante="fantasma" onClick={() => cambiar(p => { p.cuestionarioHecho = true; })}>Saltar y empezar en blanco</Boton>}
          {paso < PASOS.length - 1
            ? <Boton variante="primario" tamano="grande" onClick={siguiente}>Siguiente <ArrowRight className="h-5 w-5" aria-hidden /></Boton>
            : <Boton variante="primario" tamano="grande" onClick={terminar}><Check className="h-5 w-5" aria-hidden />Crear mi plan</Boton>}
        </div>
      </div>
    </main>
  );
}
