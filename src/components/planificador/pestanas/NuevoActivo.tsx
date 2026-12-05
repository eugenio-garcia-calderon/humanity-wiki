import { useMemo, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check } from 'lucide-react';
import { usePlanAbierto } from '../Shell';
import { Boton, Campo, EntradaMes, EntradaNumero, EntradaTexto, Selector, SubirImagen, Ventana } from '../ui';
import {
  activoNuevo, ESTADOS_PRESUPUESTO, euros, gastoNuevo, ingresoEn, ingresoNuevo, mesesEntre, partidaNueva, sumarMeses, TIPOS_ACTIVO,
  type EstadoPresupuesto, type Mes, type ModeloIngreso, type TipoActivo,
} from '../modelo';

// «Añadir activo» opens this window (Eugenio, 2026-12-05: «un pop-up con un formulario para rellenar la información del
// activo, y que luego en la página se pueda editar»). Nothing is saved until «Crear activo»: cancelling leaves no empty
// asset behind. The asset is then built in one change and its page opens, where every field stays editable.

type Modo = 'ninguno' | ModeloIngreso['tipo'];

function Bloque({ titulo, texto, children }: { titulo: string; texto?: string; children: ReactNode }) {
  return (
    <fieldset className="m-0 grid min-w-0 gap-4 border-0 border-t border-slate-100 p-0 pt-5 first:border-t-0 first:pt-0">
      <legend className="float-left w-full p-0">
        <span className="block text-base font-bold text-slate-900">{titulo}</span>
        {texto && <span className="mt-0.5 block text-sm text-slate-500">{texto}</span>}
      </legend>
      {children}
    </fieldset>
  );
}

export default function NuevoActivo({ abierto, cerrar }: { abierto: boolean; cerrar: () => void }) {
  // Mounted only while open, so every opening starts from an empty form.
  if (!abierto) return null;
  return <Formulario cerrar={cerrar} />;
}

function Formulario({ cerrar }: { cerrar: () => void }) {
  const { id, plan, cambiar } = usePlanAbierto();
  const navigate = useNavigate();
  const inicio = plan.proyecto.inicio;
  const [nombre, setNombre] = useState('');
  const [tipo, setTipo] = useState<TipoActivo>('negocio');
  const [vidaUtil, setVidaUtil] = useState<number | null>(null);   // null = the type's own
  const [descripcion, setDescripcion] = useState('');
  const [ubicacion, setUbicacion] = useState('');
  const [valoracion, setValoracion] = useState(0);
  const [imagen, setImagen] = useState<string | null>(null);
  const [inversion, setInversion] = useState(0);
  const [concepto, setConcepto] = useState('');
  const [proveedor, setProveedor] = useState('');
  const [estado, setEstado] = useState<EstadoPresupuesto>('por_pedir');
  const [mesInversion, setMesInversion] = useState<Mes>(inicio);
  const [modo, setModo] = useState<Modo>('ninguno');
  const [desde, setDesde] = useState<Mes>(sumarMeses(inicio, 6));
  const [plazas, setPlazas] = useState(20);
  const [precio, setPrecio] = useState(25);
  const [ocupacion1, setOcupacion1] = useState(30);
  const [ocupacionPlena, setOcupacionPlena] = useState(55);
  const [unidades, setUnidades] = useState(100);
  const [precioUnidad, setPrecioUnidad] = useState(10);
  const [mensual, setMensual] = useState(0);
  const [gasto, setGasto] = useState(0);
  const [falta, setFalta] = useState<string | null>(null);

  // The income line exactly as it will be saved, so the preview uses the same calculation as the plan.
  const ingreso = useMemo(() => {
    if (modo === 'ninguno') return null;
    const i = ingresoNuevo(mesesEntre(inicio, desde) < 0 ? inicio : desde, modo, modo === 'ocupacion' ? 'Alojamiento' : modo === 'unidades' ? 'Ventas' : 'Ingresos');
    const m = i.modelo;
    if (m.tipo === 'ocupacion') { m.plazas = plazas; m.precio = precio; m.ocupacion = [ocupacion1, Math.round((ocupacion1 + ocupacionPlena) / 2), ocupacionPlena]; }
    if (m.tipo === 'unidades') { m.unidades = unidades; m.precio = precioUnidad; }
    if (m.tipo === 'fijo') m.mensual = mensual;
    return i;
  }, [modo, desde, inicio, plazas, precio, ocupacion1, ocupacionPlena, unidades, precioUnidad, mensual]);
  const primerAno = ingreso ? Array.from({ length: 12 }, (_, k) => ingresoEn(ingreso, sumarMeses(ingreso.inicio, k))).reduce((t, v) => t + v, 0) : 0;

  const crear = () => {
    if (!nombre.trim()) { setFalta('Escribe el nombre del activo.'); document.getElementById('nuevo-activo-nombre')?.focus(); return; }
    const a = activoNuevo(nombre.trim(), tipo);
    a.descripcion = descripcion.trim(); a.ubicacion = ubicacion.trim(); a.valoracion = valoracion; a.imagen = imagen;
    if (vidaUtil !== null) a.vidaUtil = vidaUtil;
    if (inversion > 0) {
      const q = partidaNueva(mesInversion, concepto.trim() || 'Inversión inicial', inversion);
      q.proveedor = proveedor.trim(); q.estado = estado;
      a.partidas.push(q);
    }
    if (ingreso) a.ingresos.push(ingreso);
    if (gasto > 0) { const g = gastoNuevo(ingreso?.inicio ?? inicio, 'Gastos de funcionamiento'); g.mensual = gasto; g.crecimiento = 2; a.gastos.push(g); }
    cambiar(p => { p.activos.push(a); });
    cerrar();
    navigate(`/planificador/${id}/activos/${a.id}`, { state: { nuevo: true } });
  };

  return (
    <Ventana abierto titulo="Nuevo activo" descripcion="Rellena lo que sepas: todo se puede cambiar después en la página del activo." onCerrar={cerrar}
      pie={<>
        {falta && <p role="alert" className="mr-auto text-sm font-semibold text-rose-700">{falta}</p>}
        <Boton variante="fantasma" onClick={cerrar}>Cancelar</Boton>
        <Boton variante="primario" onClick={crear}><Check className="h-4 w-4" aria-hidden />Crear activo</Boton>
      </>}>
      <div className="grid grid-cols-1 gap-6">
        <Bloque titulo="El activo">
          <div className="grid gap-4 sm:grid-cols-2">
            <Campo etiqueta="Nombre">{() => (
              <input id="nuevo-activo-nombre" autoFocus value={nombre} maxLength={140} placeholder="Albergue, finca, restaurante…" aria-invalid={!!falta && !nombre.trim()}
                onChange={e => { setNombre(e.target.value); if (falta) setFalta(null); }}
                className="h-10 w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 text-[15px] text-slate-900 outline-none placeholder:text-slate-400 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10" />
            )}</Campo>
            <Campo etiqueta="Tipo">{fid => <Selector id={fid} valor={tipo} onCambio={v => setTipo(v as TipoActivo)} opciones={Object.entries(TIPOS_ACTIVO).map(([k, t]) => ({ valor: k as TipoActivo, texto: t.nombre }))} />}</Campo>
            <Campo etiqueta="Descripción" className="sm:col-span-2" ayuda="Aparece en el dossier para inversores.">{fid => <EntradaTexto id={fid} multilinea filas={3} valor={descripcion} onCambio={setDescripcion} maxLength={3000} placeholder="Qué es, cómo es, qué ofrece…" />}</Campo>
            <Campo etiqueta="Ubicación">{fid => <EntradaTexto id={fid} valor={ubicacion} onCambio={setUbicacion} maxLength={200} placeholder="Municipio, provincia" />}</Campo>
            <Campo etiqueta="Cuánto vale hoy" ayuda="Vuestra valoración o una tasación. 0 si todavía no existe.">{fid => <EntradaNumero id={fid} valor={valoracion} unidad="€" decimales={0} min={0} onCambio={setValoracion} />}</Campo>
            <Campo etiqueta="Vida útil" ayuda={`Años en que se amortiza. Para «${TIPOS_ACTIVO[tipo].nombre}», ${TIPOS_ACTIVO[tipo].vidaUtil || 'no se amortiza'}${TIPOS_ACTIVO[tipo].vidaUtil ? ' años' : ''}.`}>{fid => (
              <EntradaNumero id={fid} valor={vidaUtil ?? TIPOS_ACTIVO[tipo].vidaUtil} unidad="años" decimales={0} min={0} max={100} onCambio={setVidaUtil} />
            )}</Campo>
            <Campo etiqueta="Imagen" className="sm:col-span-2">{() => <SubirImagen url={imagen} onCambio={setImagen} alto="h-36" />}</Campo>
          </div>
        </Bloque>

        <Bloque titulo="Inversión" texto="La primera partida. Después, en su página, puedes desglosarla en todas las que haga falta.">
          <div className="grid gap-4 sm:grid-cols-2">
            <Campo etiqueta="Importe">{fid => <EntradaNumero id={fid} valor={inversion} unidad="€" decimales={0} min={0} onCambio={setInversion} />}</Campo>
            <Campo etiqueta="Concepto">{fid => <EntradaTexto id={fid} valor={concepto} onCambio={setConcepto} maxLength={200} placeholder="Inversión inicial" />}</Campo>
            <Campo etiqueta="Con quién">{fid => <EntradaTexto id={fid} valor={proveedor} onCambio={setProveedor} maxLength={160} placeholder="Empresa o persona" />}</Campo>
            <Campo etiqueta="Presupuesto">{fid => <Selector id={fid} valor={estado} onCambio={v => setEstado(v as EstadoPresupuesto)} opciones={(Object.keys(ESTADOS_PRESUPUESTO) as EstadoPresupuesto[]).map(k => ({ valor: k, texto: ESTADOS_PRESUPUESTO[k] }))} />}</Campo>
            <Campo etiqueta="Fecha prevista">{fid => <EntradaMes id={fid} valor={mesInversion} onCambio={setMesInversion} />}</Campo>
          </div>
        </Bloque>

        <Bloque titulo="Ingresos" texto="Cómo gana dinero este activo. Se puede afinar después (temporadas, subidas de precio, varias líneas).">
          <div className="grid gap-4 sm:grid-cols-2">
            <Campo etiqueta="Cómo se calculan">{fid => (
              <Selector id={fid} valor={modo} onCambio={v => setModo(v as Modo)} opciones={[
                { valor: 'ninguno', texto: 'Sin ingresos todavía' }, { valor: 'ocupacion', texto: 'Por ocupación (plazas × precio)' },
                { valor: 'unidades', texto: 'Por unidades vendidas' }, { valor: 'fijo', texto: 'Fijo al mes (alquiler, cuota)' },
              ]} />
            )}</Campo>
            {modo !== 'ninguno' && <Campo etiqueta="Empieza a ingresar en">{fid => <EntradaMes id={fid} valor={desde} onCambio={setDesde} />}</Campo>}
            {modo === 'ocupacion' && <>
              <Campo etiqueta="Plazas (camas, habitaciones…)">{fid => <EntradaNumero id={fid} valor={plazas} decimales={0} min={0} onCambio={setPlazas} />}</Campo>
              <Campo etiqueta="Precio por plaza y noche">{fid => <EntradaNumero id={fid} valor={precio} unidad="€" min={0} onCambio={setPrecio} />}</Campo>
              <Campo etiqueta="Ocupación el primer año">{fid => <EntradaNumero id={fid} valor={ocupacion1} unidad="%" decimales={1} min={0} max={100} onCambio={setOcupacion1} />}</Campo>
              <Campo etiqueta="Ocupación en marcha (año 3)">{fid => <EntradaNumero id={fid} valor={ocupacionPlena} unidad="%" decimales={1} min={0} max={100} onCambio={setOcupacionPlena} />}</Campo>
            </>}
            {modo === 'unidades' && <>
              <Campo etiqueta="Unidades al mes">{fid => <EntradaNumero id={fid} valor={unidades} decimales={0} min={0} onCambio={setUnidades} />}</Campo>
              <Campo etiqueta="Precio por unidad">{fid => <EntradaNumero id={fid} valor={precioUnidad} unidad="€" min={0} onCambio={setPrecioUnidad} />}</Campo>
            </>}
            {modo === 'fijo' && <Campo etiqueta="Al mes">{fid => <EntradaNumero id={fid} valor={mensual} unidad="€" min={0} onCambio={setMensual} />}</Campo>}
          </div>
          {ingreso && (
            <p className="rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-700">
              Primer año completo: <strong className="tabular-nums text-slate-900">{euros(primerAno)}</strong>
              {modo === 'ocupacion' && ' (con la temporada del turismo rural; se cambia en su página)'}
              {modo !== 'fijo' && '. Sube un 2 % de precio al año'}
              {modo === 'unidades' && ' y se venden un 5 % más de unidades'}
              {modo !== 'fijo' ? '.' : '; sube un 2 % al año.'}
            </p>
          )}
        </Bloque>

        <Bloque titulo="Gastos" texto="Lo que cuesta al mes que funcione: personal, suministros, mantenimiento… Sube un 2 % al año; se detalla en su página.">
          <div className="grid gap-4 sm:grid-cols-2">
            <Campo etiqueta="Gastos al mes">{fid => <EntradaNumero id={fid} valor={gasto} unidad="€" decimales={0} min={0} onCambio={setGasto} />}</Campo>
          </div>
        </Bloque>
      </div>
    </Ventana>
  );
}
