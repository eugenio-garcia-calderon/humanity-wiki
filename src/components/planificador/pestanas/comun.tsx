import { useState, type ReactNode } from 'react';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { cn } from '../../../utils/cn';
import { Boton, BotonIcono, Campo, EntradaMes, EntradaNumero, EntradaTexto, Selector } from '../ui';
import { gastoNuevo, nombreMes, sumarMeses, type Gasto, type Mes, type Plan } from '../modelo';

// Pieces shared by several tabs of the plan.

/** The head of a tab: its title, one line on what it is for, and its main action. */
export function CabeceraPestana({ titulo, texto, accion }: { titulo: string; texto?: ReactNode; accion?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0 max-w-3xl">
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-[28px]">{titulo}</h1>
        {texto && <p className="mt-1 text-[15px] leading-relaxed text-slate-600">{texto}</p>}
      </div>
      {accion}
    </header>
  );
}

/** Everything inside is disabled for someone who can only read. A fieldset does it for every control at once. */
export function Editable({ solo, children, className }: { solo: boolean; children: ReactNode; className?: string }) {
  return <fieldset disabled={solo} className={cn('m-0 min-w-0 border-0 p-0', className)}>{children}</fieldset>;
}

/** A destructive button that asks once, in place, before doing it. */
export function BotonConfirmar({ texto, pregunta = '¿Seguro?', si = 'Sí, borrar', onConfirmar, icono = true, pequeno = true }: {
  texto: string; pregunta?: string; si?: string; onConfirmar: () => void; icono?: boolean; pequeno?: boolean;
}) {
  const [preguntando, setPreguntando] = useState(false);
  if (!preguntando) return (
    <Boton variante="peligro" tamano={pequeno ? 'pequeno' : 'normal'} onClick={() => setPreguntando(true)}>
      {icono && <Trash2 className="h-4 w-4" aria-hidden />}{texto}
    </Boton>
  );
  return (
    <span role="group" aria-label={pregunta} className="inline-flex flex-wrap items-center gap-2">
      <span className="text-sm font-semibold text-rose-800">{pregunta}</span>
      <Boton variante="peligro" tamano={pequeno ? 'pequeno' : 'normal'} onClick={() => { setPreguntando(false); onConfirmar(); }}>{si}</Boton>
      <Boton variante="fantasma" tamano={pequeno ? 'pequeno' : 'normal'} onClick={() => setPreguntando(false)}>Cancelar</Boton>
    </span>
  );
}

/** Up and down for a list where the order matters (assets, clauses…). */
export function Mover<T>({ lista, i, cambiar, nombre }: { lista: (p: Plan) => T[]; i: number; cambiar: (c: (p: Plan) => void) => void; nombre: string }) {
  const mover = (d: -1 | 1) => cambiar(p => { const l = lista(p); const j = i + d; if (j < 0 || j >= l.length) return; [l[i], l[j]] = [l[j], l[i]]; });
  return (
    <span className="inline-flex">
      <BotonIcono etiqueta={`Subir ${nombre}`} onClick={() => mover(-1)}><ArrowUp className="h-4 w-4" /></BotonIcono>
      <BotonIcono etiqueta={`Bajar ${nombre}`} onClick={() => mover(1)}><ArrowDown className="h-4 w-4" /></BotonIcono>
    </span>
  );
}

// ── Expenses: the same editor for the project's fixed costs and for each asset's own costs ──────────────────────

/**
 * A list of expenses. `lista(p)` finds the list inside the plan each time a change is applied, so a change made while
 * someone else saved lands in the right place (see usePlan: changes are applied again on top of what is stored).
 */
export function EditorGastos({ gastos, lista, cambiar, inicio, base, sugerencias = [] }: {
  gastos: Gasto[]; lista: (p: Plan) => Gasto[] | undefined; cambiar: (c: (p: Plan) => void) => void; inicio: Mes;
  /** What a % expense is a percentage of: «sus ingresos» (an asset) or «todos los ingresos» (the project). */
  base: string; sugerencias?: string[];
}) {
  const con = (id: string, f: (g: Gasto) => void) => cambiar(p => { const g = lista(p)?.find(x => x.id === id); if (g) f(g); });
  const anadir = (concepto = '') => cambiar(p => { lista(p)?.push(gastoNuevo(inicio, concepto)); });
  return (
    <div className="grid grid-cols-1 gap-3">
      {!gastos.length && <p className="rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-600">Todavía no hay gastos. Añade los que se pagan cada mes, o un porcentaje de {base} (comisiones, suministros que crecen con la ocupación…).</p>}
      {gastos.map(g => (
        <article key={g.id} className="rounded-xl border border-slate-200 p-3 sm:p-4" aria-label={g.concepto || 'Gasto sin nombre'}>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
            <Campo etiqueta="Concepto" className="sm:col-span-4">{id => <EntradaTexto id={id} valor={g.concepto} placeholder="Gerente del albergue" onCambio={v => con(g.id, x => { x.concepto = v; })} maxLength={120} />}</Campo>
            <Campo etiqueta="Cómo se calcula" className="sm:col-span-3">{id => (
              <Selector id={id} valor={g.modo} onCambio={v => con(g.id, x => { x.modo = v; })}
                opciones={[{ valor: 'fijo', texto: 'Importe al mes' }, { valor: 'porcentaje', texto: `% de ${base}` }]} />
            )}</Campo>
            {g.modo === 'fijo' ? <>
              <Campo etiqueta="Al mes" className="sm:col-span-3">{id => <EntradaNumero id={id} valor={g.mensual} unidad="€" min={0} onCambio={v => con(g.id, x => { x.mensual = v; })} />}</Campo>
              <Campo etiqueta="Sube cada año" className="sm:col-span-2">{id => <EntradaNumero id={id} valor={g.crecimiento} unidad="%" min={-50} max={100} onCambio={v => con(g.id, x => { x.crecimiento = v; })} />}</Campo>
            </> : (
              <Campo etiqueta={`% de ${base}`} className="sm:col-span-5">{id => <EntradaNumero id={id} valor={g.porcentaje} unidad="%" min={0} max={100} onCambio={v => con(g.id, x => { x.porcentaje = v; })} />}</Campo>
            )}
            <Campo etiqueta="Desde" className="sm:col-span-3">{id => <EntradaMes id={id} valor={g.inicio} onCambio={v => con(g.id, x => { x.inicio = v; })} />}</Campo>
            <Campo etiqueta="Hasta (opcional)" className="sm:col-span-3">{id => <EntradaMes id={id} valor={g.fin || ''} permitirVacio onCambio={v => con(g.id, x => { x.fin = v || null; })} />}</Campo>
            <div className="flex items-end justify-end gap-2 sm:col-span-6">
              {g.modo === 'fijo' && <Boton tamano="pequeno" variante="fantasma" onClick={() => con(g.id, x => { const u = x.pasos.at(-1); x.pasos.push({ desde: sumarMeses(u?.desde ?? x.inicio, 12), mensual: u?.mensual ?? x.mensual }); })}><Plus className="h-4 w-4" aria-hidden />Cambia desde una fecha</Boton>}
              <BotonConfirmar texto="Quitar" onConfirmar={() => cambiar(p => { const l = lista(p); if (!l) return; const i = l.findIndex(x => x.id === g.id); if (i >= 0) l.splice(i, 1); })} si="Sí, quitar" />
            </div>
          </div>
          {g.modo === 'fijo' && g.pasos.length > 0 && (
            <div className="mt-3 rounded-lg bg-slate-50 p-3">
              <p className="text-[13px] font-semibold text-slate-700">Cambios de importe</p>
              <p className="text-xs text-slate-500">Desde ese mes el gasto pasa a ser ese importe (y sigue subiendo cada año desde ahí). Por ejemplo, el gerente que pasa a jornada completa.</p>
              <ul className="mt-2 grid list-none gap-2 p-0">
                {g.pasos.map((s, i) => (
                  <li key={i} className="flex flex-wrap items-end gap-2">
                    <Campo etiqueta="Desde" className="w-44">{id => <EntradaMes id={id} valor={s.desde} onCambio={v => con(g.id, x => { if (x.pasos[i]) x.pasos[i].desde = v; })} />}</Campo>
                    <Campo etiqueta="Pasa a ser, al mes" className="w-44">{id => <EntradaNumero id={id} valor={s.mensual} unidad="€" min={0} onCambio={v => con(g.id, x => { if (x.pasos[i]) x.pasos[i].mensual = v; })} />}</Campo>
                    <BotonIcono etiqueta={`Quitar el cambio de ${nombreMes(s.desde)}`} peligro onClick={() => con(g.id, x => { x.pasos.splice(i, 1); })}><Trash2 className="h-4 w-4" /></BotonIcono>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </article>
      ))}
      <div className="flex flex-wrap items-center gap-2">
        <Boton onClick={() => anadir()}><Plus className="h-4 w-4" aria-hidden />Añadir gasto</Boton>
        {sugerencias.filter(s => !gastos.some(g => g.concepto.toLowerCase() === s.toLowerCase())).map(s => (
          <Boton key={s} tamano="pequeno" variante="fantasma" onClick={() => anadir(s)}><Plus className="h-3.5 w-3.5" aria-hidden />{s}</Boton>
        ))}
      </div>
    </div>
  );
}
