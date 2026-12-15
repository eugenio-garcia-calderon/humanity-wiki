// The side panel of one parcel: what the Catastro says, which Red Natura zone it is in, what the forest map
// says, every public constraint found on it, the documents that concern it and the team's note.
import { Building2, Copy, Droplets, ExternalLink, Flame, Route, TreePine, X } from 'lucide-react';
import { useState } from 'react';
import { CLASES_SUELO, SUELO, type ClaseSuelo, type Parcela } from './datos';
import { COLOR_SUELO, COLOR_ZONA, FORESTAL } from './colores';
import { DOCUMENTOS, ESTADOS } from './documentos';
import type { Notas } from './notas';
import { cn } from '../../utils/cn';

/** 2495 → «2.495»: es-ES leaves four-digit numbers ungrouped. */
export const miles = (n: number) => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
export const ha = (m2: number, d = 2) => (m2 / 10000).toLocaleString('es-ES', { minimumFractionDigits: d, maximumFractionDigits: d });
const pct = (v: number) => v.toLocaleString('es-ES', { maximumFractionDigits: 1 }) + ' %';

export function Barra({ partes }: { partes: { pct: number; color: string; nombre: string }[] }) {
  return (
    <div className="flex h-3 w-full overflow-hidden rounded-full bg-slate-100">
      {partes.filter(p => p.pct > 0).map(p => (
        <div key={p.nombre} title={`${p.nombre}: ${pct(p.pct)}`} style={{ width: `${p.pct}%`, background: p.color }} />
      ))}
    </div>
  );
}

export default function Ficha({ p, notas, editando, cambiar, onCerrar }: {
  p: Parcela; notas: Notas; editando: boolean; cambiar: (f: (n: Notas) => Notas) => void; onCerrar: () => void;
}) {
  const [copiado, setCopiado] = useState(false);
  const zonas = (['A', 'B', 'C'] as const).filter(z => (p.zonas[z] || 0) > 0);
  const forestal = Object.entries(p.forestal).sort((a, b) => b[1] - a[1]);
  const quemado = p.forestal.quemado || 0;
  const docs = DOCUMENTOS.filter(d => d.parcelas.includes(p.ref));
  const construido = p.construcciones.reduce((s, c) => s + c.m2, 0);
  const copiar = async () => { try { await navigator.clipboard.writeText(p.ref); setCopiado(true); setTimeout(() => setCopiado(false), 1800); } catch { /* ignore */ } };

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-start gap-2 border-b border-slate-200 p-4">
        <div className="min-w-0 flex-1">
          <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">Paraje {p.paraje}</div>
          <h3 className="text-lg font-black leading-tight text-slate-900">Polígono {p.poligono} · Parcela {p.parcela}</h3>
          <button type="button" onClick={copiar} className="mt-1 inline-flex items-center gap-1 font-mono text-xs text-slate-500 hover:text-slate-800" title="Copiar la referencia catastral">
            {p.ref} <Copy className="h-3 w-3" />{copiado && <span className="font-sans text-emerald-600">copiada</span>}
          </button>
        </div>
        <div className="text-right">
          <div className="text-2xl font-black text-slate-900">{ha(p.superficie)}</div>
          <div className="text-[11px] font-bold uppercase text-slate-500">hectáreas</div>
        </div>
        <button type="button" onClick={onCerrar} aria-label="Cerrar la ficha" className="rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"><X className="h-5 w-5" /></button>
      </div>

      <div className="flex-1 space-y-5 overflow-y-auto p-4 text-sm">
        <section>
          <h4 className="mb-1.5 text-xs font-black uppercase tracking-wide text-slate-500">Red Natura 2000 · plan de gestión</h4>
          <Barra partes={zonas.map(z => ({ pct: p.zonas[z] || 0, color: COLOR_ZONA[z].relleno, nombre: COLOR_ZONA[z].nombre }))} />
          <ul className="mt-2 space-y-1">
            {zonas.map(z => (
              <li key={z} className="flex items-start gap-2">
                <span className="mt-1 h-3 w-3 shrink-0 rounded-sm" style={{ background: COLOR_ZONA[z].relleno }} />
                <span><b>{COLOR_ZONA[z].nombre}</b>: {pct(p.zonas[z] || 0)} <span className="text-slate-500">({ha(p.superficie * (p.zonas[z] || 0) / 100, 1)} ha)</span></span>
              </li>
            ))}
          </ul>
          <p className="mt-1 text-xs text-slate-500">Dentro de la ZEC «Cuencas de los ríos Alberche y Cofio» y la ZEPA «Encinares del río Alberche y río Cofio».</p>
        </section>

        <section>
          <h4 className="mb-1.5 text-xs font-black uppercase tracking-wide text-slate-500">Clase de suelo · Normas Subsidiarias 1997</h4>
          <Barra partes={(Object.entries(SUELO[p.ref] || {}) as [ClaseSuelo, number][]).map(([k, v]) => ({ pct: v, color: COLOR_SUELO[k], nombre: CLASES_SUELO[k].nombre }))} />
          <ul className="mt-2 space-y-1.5">
            {(Object.entries(SUELO[p.ref] || {}) as [ClaseSuelo, number][]).filter(([, v]) => v >= 2).map(([k, v]) => (
              <li key={k} className="flex items-start gap-2">
                <span className="mt-1 h-3 w-3 shrink-0 rounded-sm" style={{ background: COLOR_SUELO[k] }} />
                <span><b>{CLASES_SUELO[k].nombre}</b>: {pct(v)} <span className="text-slate-500">({ha(p.superficie * v / 100, 1)} ha)</span>. <span className="text-slate-600">{CLASES_SUELO[k].texto}</span></span>
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h4 className="mb-1.5 text-xs font-black uppercase tracking-wide text-slate-500">Mapa forestal</h4>
          <Barra partes={forestal.map(([k, v]) => ({ pct: v, color: FORESTAL[k]?.color || '#94a3b8', nombre: FORESTAL[k]?.nombre || k }))} />
          <ul className="mt-2 grid grid-cols-1 gap-1">
            {forestal.map(([k, v]) => (
              <li key={k} className="flex items-center gap-2">
                <span className="h-3 w-3 shrink-0 rounded-sm" style={{ background: FORESTAL[k]?.color }} />
                <span className="flex-1">{FORESTAL[k]?.nombre || k}</span><span className="tabular-nums text-slate-600">{pct(v)}</span>
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h4 className="mb-1.5 text-xs font-black uppercase tracking-wide text-slate-500">Lo que dice el Catastro</h4>
          <table className="w-full text-xs">
            <tbody>
              {p.cultivos.map((c, i) => (
                <tr key={i} className="border-b border-slate-100 last:border-0">
                  <td className="py-1 pr-2">{c.uso}</td>
                  <td className="py-1 text-right tabular-nums">{ha(c.m2)} ha</td>
                </tr>
              ))}
            </tbody>
          </table>
          {construido > 0 && (
            <p className="mt-2 flex items-start gap-1.5 text-xs text-slate-700">
              <Building2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-purple-600" />
              <span><b>{miles(construido)} m² construidos</b>{p.anioConstruccion ? ` (desde ${p.anioConstruccion})` : ''}: {p.construcciones.map(c => `${c.uso.toLowerCase()} ${c.m2} m²`).join(', ')}.</span>
            </p>
          )}
        </section>

        <section>
          <h4 className="mb-1.5 text-xs font-black uppercase tracking-wide text-slate-500">Afecciones encontradas</h4>
          <ul className="space-y-1.5">
            {quemado > 0 && <Afeccion Icono={Flame} color="text-red-700"><b>{pct(quemado)} desarbolado tras un incendio</b> (unas {ha(p.superficie * quemado / 100, 1)} ha). La Ley de Montes impide, salvo excepciones, cambiar el uso forestal de un terreno quemado durante 30 años.</Afeccion>}
            {p.montesPreservados > 0.5 && <Afeccion Icono={TreePine} color="text-green-800"><b>{pct(p.montesPreservados)} monte preservado</b> (Ley 16/1995 de Madrid).</Afeccion>}
            {Object.entries(p.habitats).map(([h, v]) => <Afeccion key={h} Icono={TreePine} color="text-emerald-700">Hábitat: {h}, {pct(v)}.</Afeccion>)}
            {p.arroyos.length > 0 && <Afeccion Icono={Droplets} color="text-sky-600">Cauces: {p.arroyos.join(', ')}. Dominio público hidráulico: zona de servidumbre (5 m) y de policía (100 m).</Afeccion>}
            {p.viaPecuaria && <Afeccion Icono={Route} color="text-amber-700">Vía pecuaria: {p.viaPecuaria}.</Afeccion>}
            <Afeccion Icono={Route} color="text-slate-500">Coto de caza menor M-10254 «Alberche».</Afeccion>
          </ul>
        </section>

        {docs.length > 0 && (
          <section>
            <h4 className="mb-1.5 text-xs font-black uppercase tracking-wide text-slate-500">Documentos que la afectan</h4>
            <ul className="space-y-1">
              {docs.map(d => {
                const e = notas.documentos[d.id];
                return (
                  <li key={d.id} className="flex items-center gap-2">
                    <EstadoChip estado={e?.estado || 'pendiente'} />
                    <span className="flex-1">{d.titulo}</span>
                  </li>
                );
              })}
            </ul>
            <p className="mt-1 text-xs text-slate-500">Más los que valen para toda la finca, en la pestaña «Documentación».</p>
          </section>
        )}

        <section>
          <h4 className="mb-1.5 text-xs font-black uppercase tracking-wide text-slate-500">Notas del equipo</h4>
          {editando ? (
            <textarea value={notas.parcelas[p.ref] || ''} rows={5} placeholder="Lo que sabemos de esta parcela: visitas, dudas, conversaciones…"
              onChange={e => { const v = e.target.value; cambiar(n => ({ ...n, parcelas: { ...n.parcelas, [p.ref]: v } })); }}
              className="w-full rounded-xl border border-slate-300 p-2 text-sm focus:border-emerald-500 focus:outline-none" />
          ) : notas.parcelas[p.ref]
            ? <p className="whitespace-pre-wrap text-slate-700">{notas.parcelas[p.ref]}</p>
            : <p className="text-slate-400">Todavía no hay notas.</p>}
        </section>

        <section className="flex flex-wrap gap-2 pb-2">
          <Enlace href={`https://www1.sedecatastro.gob.es/Cartografia/mapa.aspx?refcat=${p.ref}`}>Ver en el Catastro</Enlace>
          <Enlace href={`https://idem.comunidad.madrid/visor/?v=ambiental&ZONE=${p.centroUtm[0]},${p.centroUtm[1]},15`}>Visor de Medio Ambiente</Enlace>
        </section>
      </div>
    </div>
  );
}

function Afeccion({ Icono, color, children }: { Icono: typeof Flame; color: string; children: React.ReactNode }) {
  return <li className="flex items-start gap-2"><Icono className={cn('mt-0.5 h-4 w-4 shrink-0', color)} /><span>{children}</span></li>;
}

function Enlace({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer"
      className="inline-flex items-center gap-1 rounded-full border border-slate-300 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50">
      {children} <ExternalLink className="h-3 w-3" />
    </a>
  );
}

const COLOR_ESTADO: Record<string, string> = {
  pendiente: 'bg-slate-100 text-slate-600', pedido: 'bg-amber-100 text-amber-800', recibido: 'bg-sky-100 text-sky-800',
  revisado: 'bg-emerald-100 text-emerald-800', no_aplica: 'bg-slate-50 text-slate-400 line-through',
};
export function EstadoChip({ estado }: { estado: string }) {
  return <span className={cn('shrink-0 rounded-full px-2 py-0.5 text-[10px] font-black uppercase tracking-wide', COLOR_ESTADO[estado] || COLOR_ESTADO.pendiente)}>
    {ESTADOS.find(e => e.id === estado)?.nombre || 'Pendiente'}
  </span>;
}
