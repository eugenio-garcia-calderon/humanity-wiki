import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Copy, ExternalLink, Eye, HandCoins, Printer } from 'lucide-react';
import { usePlanAbierto } from '../Shell';
import { Boton, Interruptor, Tarjeta } from '../ui';
import { CabeceraPestana, Editable } from './comun';
import DossierContenido from '../DossierContenido';
import { calcular, planParaInversores } from '../modelo';

// The investor dossier: publish it (a page anyone with the link can read, with the open rounds to sign), share its
// link, print it to PDF, and write its texts on the preview itself, which is exactly what investors will see.

export default function Dossier() {
  const { id, plan, cambiar, dossier, soloLectura, estado } = usePlanAbierto();
  const abiertas = plan.rondas.filter(x => x.estado === 'abierta').length;
  const borradores = plan.rondas.filter(x => x.estado === 'borrador').length;
  const [copiado, setCopiado] = useState(false);
  const inv = useMemo(() => planParaInversores(plan), [plan]);
  const r = useMemo(() => calcular(inv), [inv]);
  const enlace = dossier ? `${window.location.origin}/planificador/inversores/${dossier}` : null;
  const copiar = async () => { if (!enlace) return; try { await navigator.clipboard.writeText(enlace); setCopiado(true); window.setTimeout(() => setCopiado(false), 2000); } catch { /* the link is on screen to copy by hand */ } };
  const guardando = estado === 'pendiente' || estado === 'guardando';

  return (
    <div className="grid grid-cols-1 gap-6">
      <CabeceraPestana titulo="Dossier para inversores"
        texto="El plan como lo lee un inversor: portada, cifras, activos, gráficos, deuda, rondas para firmar, equipo y los riesgos que elijas. Sin el menú de la herramienta, sin tareas, proveedores, notas, nombres de acreedores ni riesgos internos. Escribe los textos directamente sobre la vista previa." />

      <Tarjeta>
        <Editable solo={soloLectura} className="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_auto] lg:items-start">
          <div className="grid grid-cols-1 gap-4">
            <Interruptor activo={plan.dossier.publicado} onCambio={v => cambiar(p => { p.dossier.publicado = v; })}
              etiqueta={plan.dossier.publicado ? 'Publicado: cualquiera con el enlace puede verlo' : 'Sin publicar: solo lo ve tu equipo'}
              descripcion="Publicarlo no lo anuncia en ningún sitio: lo ve quien tenga el enlace. Puedes despublicarlo cuando quieras." />
            <Interruptor activo={plan.dossier.partidas} onCambio={v => cambiar(p => { p.dossier.partidas = v; })}
              etiqueta="Enseñar las partidas de la inversión" descripcion="Concepto, mes e importe de cada una. Nunca con quién ni sus notas." />
          </div>
          <div className="grid grid-cols-1 gap-2 lg:w-80">
            {enlace ? <>
              <p className="text-[13px] font-semibold text-slate-700">Enlace del dossier</p>
              <p className="break-all rounded-lg bg-slate-50 px-3 py-2 font-mono text-xs text-slate-700">{enlace}</p>
              <div className="flex flex-wrap gap-2">
                <Boton tamano="pequeno" onClick={() => void copiar()}>{copiado ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}{copiado ? 'Copiado' : 'Copiar'}</Boton>
                <a href={enlace} target="_blank" rel="noreferrer" className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-800 hover:bg-slate-50"><ExternalLink className="h-4 w-4" aria-hidden />Abrir</a>
                <a href={`${enlace}?imprimir=1`} target="_blank" rel="noreferrer" className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-800 hover:bg-slate-50"><Printer className="h-4 w-4" aria-hidden />PDF</a>
              </div>
              <p className="text-xs text-slate-500">«PDF» abre el dossier y el diálogo de imprimir: elige «Guardar como PDF».</p>
            </> : (
              <p className="rounded-xl bg-slate-50 px-3 py-2 text-sm text-slate-600">{guardando ? 'Creando la página del dossier…' : 'La página del dossier, con su enlace y su PDF, se crea al publicarlo o al abrir una ronda.'}</p>
            )}
          </div>
        </Editable>
        {/* What «Hacer un préstamo» does right now, so the owner is never surprised by it (2026-12-05). */}
        <p className="mt-5 flex items-start gap-2 rounded-xl bg-amber-50 px-3 py-2.5 text-sm text-amber-950" data-estado-prestamo={abiertas ? 'abierta' : 'sin-ronda'}>
          <HandCoins className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          <span>
            {abiertas
              ? <>El botón <strong>«Hacer un préstamo»</strong> del dossier lleva al formulario para prestar y firmar {abiertas === 1 ? 'la ronda abierta' : `las ${abiertas} rondas abiertas`}.</>
              : <>El botón <strong>«Hacer un préstamo»</strong> sale siempre en el dossier, pero hasta que abras una ronda solo dice que aún no hay ninguna abierta y cómo contactar{borradores ? ` (tienes ${borradores === 1 ? 'una ronda' : `${borradores} rondas`} en borrador)` : ''}. </>}
            {!abiertas && <Link to={`/planificador/${id}/financiacion/rondas`} className="font-bold underline underline-offset-2">Abrir una ronda en Financiación</Link>}
          </span>
        </p>
      </Tarjeta>

      <section aria-label="Vista previa del dossier" className="overflow-hidden rounded-2xl border border-slate-300 shadow-sm">
        <p className="flex items-center gap-2 border-b border-slate-200 bg-slate-50 px-4 py-2 text-sm font-semibold text-slate-600"><Eye className="h-4 w-4" aria-hidden />Vista previa{soloLectura ? '' : ' · los campos con fondo claro se escriben aquí mismo'}</p>
        <DossierContenido plan={inv} r={r} previa editar={soloLectura ? undefined : { cambiar }} />
      </section>
    </div>
  );
}
