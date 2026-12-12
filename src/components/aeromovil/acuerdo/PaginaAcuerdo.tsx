/**
 * «Acuerdo» — the whole-page tab with the development agreement for the first prototype (2026-12-12). Every term is a
 * slider with a number box (any value can be typed), every requirement a switch; the money, the dates and how balanced
 * it is follow at once; «Ver el acuerdo» / «Descargar» build the document with the concrete numbers (modelo.ts).
 *
 * Private: the terms are a negotiation, so they live in the Aeromóvil's owner-only file (key `acuerdo-prototipo`,
 * `homologacion/epac/almacen.ts`) and only the owner or an admin sees the page.
 */
import { useMemo, useState } from 'react';
import { Copy, Download, ExternalLink, Handshake, Lock, RotateCcw } from 'lucide-react';
import { Button } from '../../ui/core';
import { cn } from '../../../utils/cn';
import { cambiar, guardarYa, leer, useExpediente } from '../homologacion/epac/almacen';
import { abrirHtml, descargarHtml, paginaHtml } from '../homologacion/epac/exportar';
import { Inline, hoyLargo } from '../homologacion/epac/ui';
import { EXIGENCIAS, GRUPOS_EXIGENCIA, type DatosDiseno } from './exigencias';
import { ACUERDO_DEFECTO, CLAVE_ACUERDO, RANGO, calcular, conDefecto, documento, equilibrio, eur, fechaLarga, type Acuerdo } from './modelo';

type Num = { [K in keyof Acuerdo]: Acuerdo[K] extends number ? K : never }[keyof Acuerdo];

const Tarjeta = ({ titulo, sub, children, className }: { titulo: string; sub?: string; children: React.ReactNode; className?: string }) => (
  <section className={cn('rounded-xl border border-slate-200 bg-white p-4', className)}>
    <h3 className="text-sm font-semibold text-slate-900">{titulo}</h3>
    {sub && <p className="mt-0.5 text-xs text-slate-500">{sub}</p>}
    <div className="mt-3 flex flex-col gap-3">{children}</div>
  </section>
);

function CampoNum({ a, k, etiqueta, unidad, ayuda, set }: { a: Acuerdo; k: Num; etiqueta: string; unidad?: string; ayuda?: string; set: (k: keyof Acuerdo, v: unknown) => void }) {
  const [min, max, paso] = RANGO[k] ?? [0, 100, 1];
  const v = a[k] as number;
  return (
    <div>
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={`ac-${k}`} className="text-xs text-slate-700">{etiqueta}</label>
        <span className="flex items-center gap-1">
          <input id={`ac-${k}`} type="number" inputMode="decimal" step={paso} value={Number.isFinite(v) ? v : ''}
            onChange={e => { const n = Number(e.target.value.replace(',', '.')); if (e.target.value !== '' && Number.isFinite(n) && n >= 0) set(k, n); }}
            className="w-24 rounded border border-slate-300 px-1.5 py-0.5 text-right text-xs tabular-nums focus:border-teal-600 focus:outline-none" />
          {unidad && <span className="w-8 text-[11px] text-slate-500">{unidad}</span>}
        </span>
      </div>
      <input type="range" aria-label={etiqueta} min={min} max={max} step={paso} value={Math.min(max, Math.max(min, v))} onChange={e => set(k, Number(e.target.value))} className="mt-1 w-full cursor-pointer accent-teal-600" />
      {ayuda && <p className="text-[11px] text-slate-500">{ayuda}</p>}
    </div>
  );
}

function CampoTexto({ a, k, etiqueta, set, ph }: { a: Acuerdo; k: keyof Acuerdo; etiqueta: string; set: (k: keyof Acuerdo, v: unknown) => void; ph?: string }) {
  return (
    <label className="block text-xs text-slate-700">{etiqueta}
      <input value={String(a[k] ?? '')} placeholder={ph} maxLength={200} onChange={e => set(k, e.target.value)} className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 text-sm focus:border-teal-600 focus:outline-none" />
    </label>
  );
}

function Interruptor({ on, alCambiar, children }: { on: boolean; alCambiar: (v: boolean) => void; children: React.ReactNode }) {
  return (
    <label className="flex cursor-pointer items-start gap-2 text-xs text-slate-700">
      <input type="checkbox" checked={on} onChange={e => alCambiar(e.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-teal-600" />
      <span>{children}</span>
    </label>
  );
}

function Opciones<T extends string>({ valor, opciones, alCambiar, etiqueta }: { valor: T; opciones: [T, string][]; alCambiar: (v: T) => void; etiqueta: string }) {
  return (
    <div role="radiogroup" aria-label={etiqueta}>
      <p className="mb-1 text-xs text-slate-700">{etiqueta}</p>
      <div className="flex flex-wrap gap-1">
        {opciones.map(([v, n]) => (
          <button key={v} type="button" role="radio" aria-checked={valor === v} onClick={() => alCambiar(v)}
            className={cn('rounded-full border px-2.5 py-0.5 text-xs', valor === v ? 'border-teal-700 bg-teal-700 text-white' : 'border-slate-300 text-slate-700 hover:border-teal-600')}>{n}</button>
        ))}
      </div>
    </div>
  );
}

export function PaginaAcuerdo({ puedeDecidir, diseno }: { puedeDecidir: boolean; diseno: DatosDiseno }) {
  const exp = useExpediente(puedeDecidir);
  const [copiado, setCopiado] = useState(false);
  const a = conDefecto(exp.carga === 'listo' ? leer<Partial<Acuerdo>>(CLAVE_ACUERDO, {}) : {});
  const set = (k: keyof Acuerdo, v: unknown) => cambiar<Partial<Acuerdo>>(CLAVE_ACUERDO, {}, g => ({ ...g, [k]: v }));
  const c = useMemo(() => calcular(a), [JSON.stringify(a)]); // eslint-disable-line react-hooks/exhaustive-deps
  const eq = useMemo(() => equilibrio(a, c), [c]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!puedeDecidir || exp.carga === 'sinAcceso') return (
    <div className="mx-auto max-w-3xl rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-700">
      <p className="flex items-center gap-2 font-semibold text-slate-900"><Lock className="h-4 w-4" />El acuerdo de colaboración es privado</p>
      <p className="mt-2">Aquí el responsable del Aeromóvil prepara el acuerdo de desarrollo del prototipo con el fabricante: exigencias, fechas, pagos y propiedad intelectual. Solo lo ve él (o un administrador), porque es una negociación.</p>
    </div>
  );
  if (exp.carga !== 'listo') return <p className="mx-auto max-w-3xl p-6 text-sm text-slate-600">{exp.carga === 'error' ? exp.mensaje : 'Cargando el acuerdo…'}</p>;

  const doc = () => documento(a, diseno, hoyLargo());
  const markdown = () => { const d = doc(); return [`# ${d.titulo}`, d.subtitulo, `> ${d.aviso}`, ...d.secciones.map(s => `## ${s.titulo}\n\n${s.md}`), d.pie].join('\n\n'); };
  const pos = (eq.total + 100) / 2;
  const totalPct = a.anticipo + a.pctHitos + a.retencion;

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-4">
      <header className="rounded-xl border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900"><Handshake className="h-5 w-5 text-teal-700" />Acuerdo de colaboración: el primer prototipo</h2>
            <p className="mt-1 max-w-3xl text-sm text-slate-600">Las condiciones para que {a.fabricante || 'el fabricante'} construya el prototipo de bicicleta de cuatro ruedas carenada: qué le pedimos, cuándo, cuánto y cómo se paga, de quién es lo que salga y cómo se trabaja a libro abierto. Mueve cada valor o escríbelo; se guarda solo. Al final, exporta el acuerdo con los números concretos.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="primary" onClick={() => { guardarYa(); abrirHtml(paginaHtml(doc(), true)); }} className="gap-1.5 px-3 py-1.5 text-xs normal-case tracking-normal"><ExternalLink className="h-3.5 w-3.5" />Ver el acuerdo</Button>
            <Button variant="outline" onClick={() => descargarHtml(`Acuerdo-prototipo-${a.fabricante || 'fabricante'}`, paginaHtml(doc(), true))} className="gap-1.5 px-3 py-1.5 text-xs normal-case tracking-normal"><Download className="h-3.5 w-3.5" />Descargar</Button>
            <Button variant="outline" onClick={() => { void navigator.clipboard?.writeText(markdown()).then(() => { setCopiado(true); setTimeout(() => setCopiado(false), 2000); }); }} className="gap-1.5 px-3 py-1.5 text-xs normal-case tracking-normal"><Copy className="h-3.5 w-3.5" />{copiado ? 'Copiado' : 'Copiar texto'}</Button>
          </div>
        </div>
        <p className="mt-2 text-[11px] text-slate-500">{exp.pendientes ? 'Guardando…' : 'Guardado en el expediente privado del Aeromóvil.'}{exp.aviso ? ` ${exp.aviso}` : ''} El documento es un borrador para negociar: revisadlo con un abogado antes de firmarlo.</p>
      </header>

      {/* the numbers at a glance and the balance */}
      <section className="grid gap-3 md:grid-cols-[1fr_1.2fr]">
        <div className="grid grid-cols-2 gap-2 rounded-xl border border-slate-200 bg-white p-4 text-sm">
          <div><p className="text-[11px] text-slate-500">Precio sin IVA</p><p className="text-xl font-semibold tabular-nums text-slate-900">{eur(c.base)}</p></div>
          <div><p className="text-[11px] text-slate-500">Con IVA ({a.iva} %)</p><p className="text-xl font-semibold tabular-nums text-slate-900">{eur(c.conIva)}</p></div>
          <div><p className="text-[11px] text-slate-500">Inicio</p><p className="font-medium text-slate-900">{fechaLarga(a.inicio)}</p></div>
          <div><p className="text-[11px] text-slate-500">Entrega prevista</p><p className="font-medium text-slate-900">{fechaLarga(c.fin)}</p><p className="text-[11px] text-slate-500">{a.semanas} semanas{a.holgura ? `, +${a.holgura} de margen` : ''}</p></div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-baseline justify-between gap-2">
            <p className="text-sm font-semibold text-slate-900">¿Está equilibrado?</p>
            <p className={cn('text-sm font-semibold', Math.abs(eq.total) < 12 ? 'text-emerald-700' : 'text-amber-700')}>{eq.veredicto}</p>
          </div>
          <div className="relative mt-3 h-3 rounded-full bg-gradient-to-r from-violet-200 via-emerald-200 to-sky-200" aria-label={`Equilibrio: ${eq.total} sobre 100`}>
            <div className="absolute inset-y-0 left-[44%] right-[44%] rounded bg-emerald-400/40" />
            <div className="absolute -top-1 h-5 w-1.5 -translate-x-1/2 rounded bg-slate-900" style={{ left: `${pos}%` }} />
          </div>
          <div className="mt-1 flex justify-between text-[10px] text-slate-500"><span>Favorece al fabricante</span><span>Equilibrado</span><span>Favorece a Luz & Humanidad</span></div>
          <details className="mt-2 text-xs text-slate-600">
            <summary className="cursor-pointer text-slate-800">Por qué: seis cosas que pesan</summary>
            <ul className="mt-1 flex flex-col gap-1">{eq.factores.map(f => (
              <li key={f.id}><span className={cn('font-medium', f.valor > 0.15 ? 'text-sky-800' : f.valor < -0.15 ? 'text-violet-800' : 'text-emerald-800')}>{f.nombre}</span> ({f.valor > 0.15 ? 'favorece a Luz & Humanidad' : f.valor < -0.15 ? 'favorece al fabricante' : 'equilibrado'}): {f.porque}</li>
            ))}</ul>
            <p className="mt-1 text-[11px] text-slate-500">Es una medida orientativa que hemos definido nosotros (quién adelanta dinero, quién se queda los resultados, quién asume el plazo), no una valoración legal.</p>
          </details>
        </div>
      </section>
      {c.aviso.length > 0 && <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">{c.aviso.map((x, i) => <p key={i}>{x}</p>)}</div>}

      <div className="grid gap-4 lg:grid-cols-2">
        <Tarjeta titulo="1. Las partes">
          <CampoTexto a={a} k="ingenieria" etiqueta="La ingeniería (quien encarga y paga)" set={set} />
          <CampoTexto a={a} k="ingenieriaRep" etiqueta="Su representante" set={set} />
          <CampoTexto a={a} k="fabricante" etiqueta="El inventor y fabricante" set={set} />
          <CampoTexto a={a} k="fabricanteNif" etiqueta="NIF del fabricante" ph="Pendiente" set={set} />
          <CampoTexto a={a} k="lugar" etiqueta="Lugar de la firma" set={set} />
        </Tarjeta>

        <Tarjeta titulo="2. El vehículo que se pide" sub="Bicicleta de pedaleo asistido (EPAC): 250 W nominales continuos y corte a 25 km/h. Eso no se mueve; el resto, sí.">
          <CampoTexto a={a} k="vehiculo" etiqueta="Descripción" set={set} />
          <CampoNum a={a} k="potPico" etiqueta="Potencia de pico del motor" unidad="W" set={set} ayuda="La nominal es 250 W; el pico lo da el controlador unos segundos para arrancar y subir cuestas." />
          <Opciones etiqueta="Tensión de la batería" valor={String(a.tension) as '36' | '48' | '52'} opciones={[['36', '36 V'], ['48', '48 V'], ['52', '52 V']]} alCambiar={v => set('tension', Number(v))} />
          <CampoNum a={a} k="pesoMax" etiqueta="Masa máxima en vacío, sin batería" unidad="kg" set={set} ayuda={diseno.kgVacio ? `El diseño abierto calcula ${Math.round(diseno.kgVacio)} kg con batería.` : undefined} />
          <CampoNum a={a} k="cargaUtil" etiqueta="Carga útil" unidad="kg" set={set} />
          <CampoNum a={a} k="autonomia" etiqueta="Autonomía mínima con ayuda" unidad="km" set={set} />
          <CampoNum a={a} k="unidades" etiqueta="Prototipos" unidad="ud" set={set} />
        </Tarjeta>

        <Tarjeta titulo="3. Lo que exigimos al fabricante" sub={`${EXIGENCIAS.length - a.sinExigencia.length} de ${EXIGENCIAS.length} exigencias marcadas. Las que desmarques no salen en el acuerdo.`} className="lg:col-span-2">
          <div className="grid gap-4 md:grid-cols-2">
            {GRUPOS_EXIGENCIA.map(g => (
              <div key={g.id}>
                <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">{g.nombre}</p>
                <div className="flex flex-col gap-1.5">
                  {EXIGENCIAS.filter(e => e.grupo === g.id).map(e => (
                    <Interruptor key={e.id} on={!a.sinExigencia.includes(e.id)} alCambiar={on => set('sinExigencia', on ? a.sinExigencia.filter(x => x !== e.id) : [...a.sinExigencia, e.id])}>
                      <Inline s={e.texto(a, diseno)} />
                      {e.por && <span className="mt-0.5 block text-[11px] text-slate-500">Por qué: {e.por}</span>}
                    </Interruptor>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </Tarjeta>

        <Tarjeta titulo="4. Fechas">
          <label className="block text-xs text-slate-700">Fecha de inicio
            <input type="date" value={a.inicio} onChange={e => e.target.value && set('inicio', e.target.value)} className="mt-0.5 block rounded border border-slate-300 px-2 py-1 text-sm" />
          </label>
          <CampoNum a={a} k="semanas" etiqueta="Duración" unidad="sem" set={set} ayuda={`Entrega prevista: ${fechaLarga(c.fin)}.`} />
          <CampoNum a={a} k="holgura" etiqueta="Margen sin penalización" unidad="sem" set={set} ayuda={`Hasta el ${fechaLarga(c.finConHolgura)}.`} />
        </Tarjeta>

        <Tarjeta titulo="5. Precio" sub="Materiales al coste real, contra factura (libro abierto); el trabajo, por horas.">
          {(diseno.materiales != null && diseno.manoObra != null) && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 p-2 text-[11px] text-slate-600">
              <span>El diseño abierto estima {eur(diseno.materiales)} de materiales y {eur(diseno.manoObra)} de mano de obra.</span>
              <button type="button" onClick={() => { set('materiales', Math.round(diseno.materiales! / 100) * 100); set('horas', Math.max(10, Math.round(diseno.manoObra! / a.eurHora / 10) * 10)); }} className="rounded border border-slate-300 px-2 py-0.5 text-slate-700 hover:border-teal-600">Usar los números del diseño</button>
            </div>
          )}
          <CampoNum a={a} k="materiales" etiqueta="Materiales y componentes (estimación)" unidad="€" set={set} />
          <CampoNum a={a} k="margenMaterial" etiqueta="Margen del fabricante sobre los materiales" unidad="%" set={set} ayuda="0 % = los cobra a precio de factura. Un 5–10 % paga el tiempo de buscar y comprar." />
          <CampoNum a={a} k="horas" etiqueta="Horas de trabajo" unidad="h" set={set} />
          <CampoNum a={a} k="eurHora" etiqueta="Precio de la hora" unidad="€/h" set={set} />
          <Opciones etiqueta="El trabajo se paga" valor={a.manoObra} opciones={[['cerrada', 'Precio cerrado'], ['horas-con-tope', 'Por horas reales, con tope']]} alCambiar={v => set('manoObra', v)} />
          <CampoNum a={a} k="contingencia" etiqueta="Reserva para imprevistos" unidad="%" set={set} ayuda={`Hasta ${eur(c.contingenciaEur)}, solo gastando con aprobación escrita.`} />
          <CampoNum a={a} k="iva" etiqueta="IVA" unidad="%" set={set} />
          <p className="text-xs text-slate-700">Materiales {eur(c.materialesFact)} + trabajo {eur(c.trabajo)} = <strong>{eur(c.base)}</strong> sin IVA · <strong>{eur(c.conIva)}</strong> con IVA.</p>
        </Tarjeta>

        <Tarjeta titulo="6. Forma de pago" sub="Una parte al principio, otra durante (por hitos comprobados) y otra al final, en la entrega." className="lg:col-span-2">
          <div className="grid gap-3 md:grid-cols-4">
            <CampoNum a={a} k="anticipo" etiqueta="A la firma" unidad="%" set={set} />
            <CampoNum a={a} k="pctHitos" etiqueta="Durante, por hitos" unidad="%" set={set} />
            <CampoNum a={a} k="hitos" etiqueta="Número de hitos" unidad="" set={set} />
            <CampoNum a={a} k="retencion" etiqueta="Retenido hasta fin de garantía" unidad="%" set={set} />
          </div>
          <p className={cn('text-xs', c.pctFinal < 0 ? 'font-semibold text-red-700' : 'text-slate-700')}>A la entrega queda el {c.pctFinal.toLocaleString('es-ES')} % (lo que falta hasta 100 % después de {totalPct.toLocaleString('es-ES')} %).</p>
          <div className="flex h-6 overflow-hidden rounded" aria-hidden>
            {c.pagos.map((p, i) => <div key={i} className={cn('flex items-center justify-center border-r-2 border-white text-[10px] text-white last:border-r-0', ['bg-teal-700', 'bg-teal-500', 'bg-sky-600', 'bg-slate-500'][p.cuando.startsWith('Hito') ? 1 : p.cuando === 'A la firma' ? 0 : p.cuando === 'A la entrega' ? 2 : 3])} style={{ width: `${Math.max(0, p.pct)}%` }}>{p.pct >= 6 ? `${Math.round(p.pct)} %` : ''}</div>)}
          </div>
          <div className="overflow-x-auto rounded-lg border border-slate-200">
            <table className="w-full min-w-[36rem] text-left text-xs">
              <thead className="bg-slate-50 text-slate-600"><tr><th className="px-2 py-1">Pago</th><th className="px-2 py-1">Condición</th><th className="px-2 py-1">Fecha prevista</th><th className="px-2 py-1 text-right">%</th><th className="px-2 py-1 text-right">Importe</th></tr></thead>
              <tbody>{c.pagos.map((p, i) => <tr key={i} className="border-t border-slate-100 align-top"><td className="px-2 py-1 font-medium">{p.cuando}</td><td className="px-2 py-1 text-slate-600">{p.condicion}</td><td className="whitespace-nowrap px-2 py-1">{fechaLarga(p.fecha)}</td><td className="px-2 py-1 text-right tabular-nums">{p.pct.toLocaleString('es-ES')} %</td><td className="px-2 py-1 text-right tabular-nums">{eur(p.eur)}</td></tr>)}
                <tr className="border-t border-slate-200 font-semibold"><td className="px-2 py-1" colSpan={4}>Total sin IVA</td><td className="px-2 py-1 text-right tabular-nums">{eur(c.base)}</td></tr></tbody>
            </table>
          </div>
        </Tarjeta>

        <Tarjeta titulo="7. Plazo: penalización y premio">
          <CampoNum a={a} k="penalSemana" etiqueta="Penalización por semana de retraso" unidad="%" set={set} />
          <CampoNum a={a} k="penalTope" etiqueta="Penalización máxima" unidad="%" set={set} ayuda={`Como mucho ${eur(c.penalMax)}.`} />
          <CampoNum a={a} k="bonusSemana" etiqueta="Premio por semana de adelanto" unidad="%" set={set} />
          <CampoNum a={a} k="bonusTope" etiqueta="Premio máximo" unidad="%" set={set} ayuda={`Como mucho ${eur(c.bonusMax)}.`} />
        </Tarjeta>

        <Tarjeta titulo="8. Aceptación y garantía">
          <CampoNum a={a} k="diasAceptacion" etiqueta="Días para hacer las pruebas de aceptación" unidad="días" set={set} />
          <CampoNum a={a} k="diasSubsanar" etiqueta="Días para corregir lo que falle" unidad="días" set={set} />
          <CampoNum a={a} k="mesesGarantia" etiqueta="Garantía" unidad="meses" set={set} />
        </Tarjeta>

        <Tarjeta titulo="9. Libro abierto" sub="Facturas, horas y técnicas a la vista: sabremos lo que cuesta cada material y cómo se ha hecho.">
          <CampoNum a={a} k="informeDias" etiqueta="Un informe de avance cada" unidad="días" set={set} />
          <CampoNum a={a} k="topeSinAprobar" etiqueta="Compras fuera de lista que necesitan aprobación, desde" unidad="€" set={set} />
        </Tarjeta>

        <Tarjeta titulo="10. Propiedad intelectual y comercial">
          <Opciones etiqueta="De quién son los resultados del proyecto" valor={a.pi} opciones={[['ingenieria', 'De Luz & Humanidad'], ['copropiedad', 'Compartidos'], ['fabricante', 'Del fabricante']]} alCambiar={v => set('pi', v)} />
          {a.pi === 'copropiedad' && <CampoNum a={a} k="pctIngenieria" etiqueta="Parte de Luz & Humanidad" unidad="%" set={set} />}
          <p className="text-[11px] text-slate-500">Lo que cada uno sabía o tenía antes sigue siendo suyo; si algo previo del fabricante queda dentro del vehículo, Luz & Humanidad puede usarlo en este vehículo.</p>
          <Interruptor on={a.abierto} alCambiar={v => set('abierto', v)}>Luz & Humanidad puede publicar el diseño como hardware abierto, con el nombre del fabricante.</Interruptor>
          <Interruptor on={a.preferencia} alCambiar={v => set('preferencia', v)}>El fabricante tiene preferencia para fabricar la serie (iguala la mejor oferta).</Interruptor>
          {a.preferencia && <CampoNum a={a} k="anosPreferencia" etiqueta="Años de preferencia" unidad="años" set={set} />}
          <CampoNum a={a} k="royalty" etiqueta="Regalía para el fabricante por unidad vendida" unidad="%" set={set} ayuda="Sobre el precio de venta sin IVA. Premia lo que su invención aporte si el vehículo se vende." />
          {a.royalty > 0 && <CampoNum a={a} k="anosRoyalty" etiqueta="Durante" unidad="años" set={set} />}
          <CampoNum a={a} k="confidencialidad" etiqueta="Confidencialidad" unidad="años" set={set} />
        </Tarjeta>

        <Tarjeta titulo="11. Si el proyecto se para, y otros acuerdos">
          <CampoNum a={a} k="preaviso" etiqueta="Preaviso para terminar el acuerdo" unidad="días" set={set} ayuda="Se paga lo hecho y los materiales comprados; cada uno se queda lo que ha pagado." />
          <CampoTexto a={a} k="jurisdiccion" etiqueta="Juzgados, si no hay acuerdo tras 30 días de mediación" set={set} />
          <label className="block text-xs text-slate-700">Otros acuerdos (salen tal cual en el documento)
            <textarea value={a.notas} maxLength={4000} rows={4} onChange={e => set('notas', e.target.value)} className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 text-sm focus:border-teal-600 focus:outline-none" />
          </label>
          <button type="button" onClick={() => { if (window.confirm('¿Volver a los valores de partida? Se perderán los que has puesto.')) cambiar<Partial<Acuerdo>>(CLAVE_ACUERDO, {}, () => ({})); }} className="inline-flex items-center gap-1 self-start text-[11px] text-slate-500 hover:text-slate-800"><RotateCcw className="h-3 w-3" />Volver a los valores de partida</button>
        </Tarjeta>
      </div>
      <p className="pb-6 text-center text-[11px] text-slate-500">Valores de partida: {eur(calcular(ACUERDO_DEFECTO).base)} sin IVA, {ACUERDO_DEFECTO.semanas} semanas; {ACUERDO_DEFECTO.anticipo} % a la firma, {ACUERDO_DEFECTO.pctHitos} % en {ACUERDO_DEFECTO.hitos} hitos, {calcular(ACUERDO_DEFECTO).pctFinal} % a la entrega y {ACUERDO_DEFECTO.retencion} % al acabar la garantía.</p>
    </div>
  );
}
