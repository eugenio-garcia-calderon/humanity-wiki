import { usePlanAbierto } from '../Shell';
import { Tarjeta } from '../ui';
import { CabeceraPestana, EditorGastos, Editable } from './comun';
import { euros } from '../modelo';

// The project's fixed costs: the ones of the whole space, not of one asset (insurance, the accountant, common
// supplies, the land's taxes, general staff…). Each asset's own costs live in the asset.

export default function Gastos() {
  const { plan, r, cambiar, soloLectura } = usePlanAbierto();
  return (
    <div className="grid grid-cols-1 gap-6">
      <CabeceraPestana titulo="Gastos fijos del proyecto"
        texto="Los que tiene el espacio entero, funcione lo que funcione: seguros, gestoría, suministros comunes, impuestos del terreno, personal general… Los gastos de cada activo (su gerente, sus suministros) se apuntan dentro del activo." />
      <Editable solo={soloLectura}>
        <Tarjeta>
          <EditorGastos gastos={plan.gastosFijos} lista={p => p.gastosFijos} cambiar={cambiar} inicio={plan.proyecto.inicio} base="todos los ingresos"
            sugerencias={['Seguros', 'Gestoría y asesoría', 'Suministros comunes', 'IBI y tasas', 'Mantenimiento general', 'Personal general']} />
        </Tarjeta>
      </Editable>
      {r.anos.length > 0 && (
        <Tarjeta titulo="Año a año" descripcion="Gastos fijos del proyecto frente a los de los activos.">
          <div className="relative overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full border-collapse text-sm">
              <caption className="sr-only">Gastos por año</caption>
              <thead><tr className="bg-slate-50"><th scope="col" className="sticky left-0 bg-slate-50 px-3 py-2 text-left font-semibold text-slate-600">Gastos</th>{r.anos.map(a => <th key={a.ano} scope="col" className="whitespace-nowrap px-3 py-2 text-right font-semibold text-slate-600">Año {a.ano}</th>)}</tr></thead>
              <tbody>
                {([['Fijos del proyecto', 'gastosFijos'], ['De los activos', 'gastosActivos']] as const).map(([t, k]) => (
                  <tr key={k} className="border-t border-slate-100">
                    <th scope="row" className="sticky left-0 whitespace-nowrap bg-white px-3 py-2 text-left font-semibold text-slate-700">{t}</th>
                    {r.anos.map(a => <td key={a.ano} className="whitespace-nowrap px-3 py-2 text-right tabular-nums text-slate-800">{euros(a[k])}</td>)}
                  </tr>
                ))}
                <tr className="border-t border-slate-200 bg-slate-50/60">
                  <th scope="row" className="sticky left-0 whitespace-nowrap bg-slate-50 px-3 py-2 text-left font-bold text-slate-900">Total</th>
                  {r.anos.map(a => <td key={a.ano} className="whitespace-nowrap px-3 py-2 text-right font-bold tabular-nums text-slate-900">{euros(a.gastosFijos + a.gastosActivos)}</td>)}
                </tr>
              </tbody>
            </table>
          </div>
        </Tarjeta>
      )}
    </div>
  );
}
