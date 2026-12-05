import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { usePlanAbierto } from '../Shell';
import { Campo, EntradaMes, EntradaNumero, EntradaTexto, SubirImagen, Tarjeta } from '../ui';
import { BotonConfirmar, CabeceraPestana, Editable } from './comun';
import { borrarPlan } from '../api';
import { nombreMes, sumarMeses } from '../modelo';

// The project's data and the assumptions every figure depends on (start, years, tax, discount rate, cash), and
// deleting the plan (to the recycle bin: 15 days to ask for it back).

export default function Ajustes() {
  const { id, plan, cambiar, soloLectura, cargado } = usePlanAbierto();
  const navigate = useNavigate();
  const [fallo, setFallo] = useState<string | null>(null);
  const pr = plan.proyecto;
  return (
    <div className="grid grid-cols-1 gap-6">
      <CabeceraPestana titulo="Ajustes" texto="Los datos del proyecto y las hipótesis de las que dependen todas las cifras." />
      <Editable solo={soloLectura} className="grid grid-cols-1 gap-6">
        <Tarjeta titulo="El proyecto">
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_22rem]">
            <div className="grid grid-cols-1 gap-4">
              <Campo etiqueta="Nombre">{fid => <EntradaTexto id={fid} valor={pr.nombre} onCambio={v => cambiar(p => { p.proyecto.nombre = v; })} maxLength={140} />}</Campo>
              <Campo etiqueta="Descripción">{fid => <EntradaTexto id={fid} multilinea filas={4} valor={pr.descripcion} onCambio={v => cambiar(p => { p.proyecto.descripcion = v; })} maxLength={2000} />}</Campo>
              <Campo etiqueta="Ubicación">{fid => <EntradaTexto id={fid} valor={pr.ubicacion} onCambio={v => cambiar(p => { p.proyecto.ubicacion = v; })} maxLength={200} />}</Campo>
            </div>
            <Campo etiqueta="Imagen de portada">{() => <SubirImagen url={pr.portada} onCambio={u => cambiar(p => { p.proyecto.portada = u; })} etiqueta="Portada" alto="h-52" disabled={soloLectura} />}</Campo>
          </div>
        </Tarjeta>

        <Tarjeta titulo="Hipótesis" descripcion="Cambian todas las cifras del plan a la vez.">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Campo etiqueta="Primer mes del plan" ayuda={`El plan acaba en ${nombreMes(sumarMeses(pr.inicio, pr.anos * 12 - 1), true)}.`}>{fid => <EntradaMes id={fid} valor={pr.inicio} onCambio={v => cambiar(p => { p.proyecto.inicio = v; })} />}</Campo>
            <Campo etiqueta="Años del plan" ayuda="Entre 1 y 30.">{fid => <EntradaNumero id={fid} valor={pr.anos} unidad="años" decimales={0} min={1} max={30} onCambio={v => cambiar(p => { p.proyecto.anos = Math.round(v); })} />}</Campo>
            <Campo etiqueta="Caja al empezar" ayuda="El dinero disponible el primer mes.">{fid => <EntradaNumero id={fid} valor={pr.cajaInicial} unidad="€" decimales={0} onCambio={v => cambiar(p => { p.proyecto.cajaInicial = v; })} />}</Campo>
            <Campo etiqueta="Impuesto sobre beneficios" ayuda="25 % es el general de sociedades en España; 15 % el de empresas nuevas los dos primeros años con beneficio; 10 % el de muchas entidades sin ánimo de lucro.">{fid => <EntradaNumero id={fid} valor={pr.impuesto} unidad="%" min={0} max={60} onCambio={v => cambiar(p => { p.proyecto.impuesto = v; })} />}</Campo>
            <Campo etiqueta="Tasa de descuento (VAN)" ayuda="Lo que podría rendir el dinero en otra inversión de riesgo parecido.">{fid => <EntradaNumero id={fid} valor={pr.descuento} unidad="%" min={0} max={50} onCambio={v => cambiar(p => { p.proyecto.descuento = v; })} />}</Campo>
          </div>
          <p className="mt-4 text-xs text-slate-500">Los datos de la entidad que firma los contratos están en «Financiación».</p>
        </Tarjeta>
      </Editable>

      {cargado.esDuenyo && (
        <Tarjeta titulo="Borrar el plan" descripcion="Va a la papelera con su dossier: deja de verse para todo el equipo y para los inversores, y a los 15 días se borra del todo. Un plan con préstamos firmados no se puede borrar: sus contratos tienen que conservarse.">
          {fallo && <p role="alert" className="mb-3 text-sm font-semibold text-rose-700">{fallo}</p>}
          <BotonConfirmar texto="Borrar este plan" pregunta={`¿Borrar «${pr.nombre}»?`} si="Sí, borrar el plan" pequeno={false}
            onConfirmar={async () => { const r = await borrarPlan(id); if (r.ok) navigate('/planificador'); else setFallo(r.error); }} />
        </Tarjeta>
      )}
    </div>
  );
}
