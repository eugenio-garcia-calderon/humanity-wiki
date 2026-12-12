// The editor of a pyramid page (2026-12-12, Eugenio: «quiero poder editar el
// contenido desde mi cuenta… yo veo el formato en el que ya se ve en el front,
// simplemente que en el back puedo editar los textos… y configurar los colores,
// los gradientes»). The drawing stays on screen and changes as he types; this
// panel holds every text of the pyramid (described by a small schema per page)
// and its colours. Only someone who can edit the page sees it.
import { useState, type ReactNode } from 'react';
import { ChevronDown, Paintbrush, Plus, RotateCcw, Save, Trash2, Type, X } from 'lucide-react';
import { BotonOscuro } from '../conciencia/botones';
import { cn } from '../../utils/cn';
import { PALETAS, pintarEscalera, esColor, type Colores } from './colores';

export type Campo =
  | { tipo: 'texto' | 'parrafo' | 'lineas' | 'numero'; k: string; etiqueta: string; ayuda?: string }
  | { tipo: 'objeto'; k: string; etiqueta: string; campos: Campo[] }
  | { tipo: 'fijos'; k: string; etiqueta: string; titulo: (v: any, i: number) => string; campos: Campo[] }
  | { tipo: 'textos'; k: string; etiqueta: string; titulo: (i: number) => string }
  | { tipo: 'lista'; k: string; etiqueta: string; titulo: (v: any, i: number) => string; campos: Campo[]; nuevo: () => any };

/** A copy of `obj` with `valor` at `ruta`. */
function poner(obj: any, ruta: (string | number)[], valor: any): any {
  if (!ruta.length) return valor;
  const [k, ...resto] = ruta;
  const copia = Array.isArray(obj) ? [...obj] : { ...obj };
  copia[k as any] = poner(obj?.[k as any], resto, valor);
  return copia;
}

const ENTRADA = 'w-full rounded-lg border border-white/15 bg-slate-950/70 px-2.5 py-1.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-amber-200/60 focus:outline-none';

function Seccion({ titulo, children, abierta = false, nivel = 0 }: { titulo: string; children: ReactNode; abierta?: boolean; nivel?: number }) {
  return (
    <details open={abierta} className={cn('group rounded-xl border border-white/10', nivel === 0 ? 'bg-white/[0.03]' : 'bg-slate-950/40')}>
      <summary className="flex cursor-pointer select-none items-center justify-between gap-2 px-3 py-2 text-sm font-semibold text-slate-100">
        <span className="min-w-0 truncate">{titulo}</span>
        <ChevronDown className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-open:rotate-180" />
      </summary>
      <div className="space-y-3 px-3 pb-3">{children}</div>
    </details>
  );
}

function Campos({ campos, valor, ruta, cambiar, nivel }: {
  campos: Campo[]; valor: any; ruta: (string | number)[]; cambiar(ruta: (string | number)[], v: any): void; nivel: number;
}) {
  return (
    <>
      {campos.map(c => {
        const v = valor?.[c.k];
        const r = [...ruta, c.k];
        switch (c.tipo) {
          case 'texto':
            return (
              <label key={c.k} className="block text-xs text-slate-400">{c.etiqueta}
                <input className={cn(ENTRADA, 'mt-1')} value={v ?? ''} onChange={e => cambiar(r, e.target.value)} />
              </label>
            );
          case 'numero':
            return (
              <label key={c.k} className="block text-xs text-slate-400">{c.etiqueta}
                <input type="number" className={cn(ENTRADA, 'mt-1 w-28')} value={v ?? 0} onChange={e => cambiar(r, Number(e.target.value))} />
                {c.ayuda && <span className="ml-2 text-slate-500">{c.ayuda}</span>}
              </label>
            );
          case 'parrafo':
            return (
              <label key={c.k} className="block text-xs text-slate-400">{c.etiqueta}
                <textarea className={cn(ENTRADA, 'mt-1 min-h-[84px] leading-snug')} value={v ?? ''} onChange={e => cambiar(r, e.target.value)} />
              </label>
            );
          case 'lineas':
            return (
              <label key={c.k} className="block text-xs text-slate-400">{c.etiqueta} <span className="text-slate-500">(una por línea)</span>
                <textarea className={cn(ENTRADA, 'mt-1 min-h-[72px] leading-snug')} value={(v ?? []).join('\n')}
                  onChange={e => cambiar(r, e.target.value.split('\n'))} />
              </label>
            );
          case 'objeto':
            return (
              <Seccion key={c.k} titulo={c.etiqueta} nivel={nivel}>
                <Campos campos={c.campos} valor={v} ruta={r} cambiar={cambiar} nivel={nivel + 1} />
              </Seccion>
            );
          case 'textos':
            return (
              <Seccion key={c.k} titulo={c.etiqueta} nivel={nivel}>
                {(v ?? []).map((t: string, i: number) => (
                  <label key={i} className="block text-xs text-slate-400">{c.titulo(i)}
                    <input className={cn(ENTRADA, 'mt-1')} value={t} onChange={e => cambiar([...r, i], e.target.value)} />
                  </label>
                ))}
              </Seccion>
            );
          case 'fijos':
            return (
              <Seccion key={c.k} titulo={c.etiqueta} nivel={nivel}>
                {(v ?? []).map((item: any, i: number) => (
                  <Seccion key={i} titulo={c.titulo(item, i)} nivel={nivel + 1}>
                    <Campos campos={c.campos} valor={item} ruta={[...r, i]} cambiar={cambiar} nivel={nivel + 2} />
                  </Seccion>
                ))}
              </Seccion>
            );
          case 'lista': {
            const lista: any[] = v ?? [];
            return (
              <Seccion key={c.k} titulo={`${c.etiqueta} (${lista.length})`} nivel={nivel}>
                {lista.map((item, i) => (
                  <div key={i} className="relative">
                    <Seccion titulo={c.titulo(item, i)} nivel={nivel + 1}>
                      <Campos campos={c.campos} valor={item} ruta={[...r, i]} cambiar={cambiar} nivel={nivel + 2} />
                      <BotonOscuro onClick={() => cambiar(r, lista.filter((_, j) => j !== i))} className="text-xs text-rose-200">
                        <Trash2 className="h-3.5 w-3.5" /> Quitar
                      </BotonOscuro>
                    </Seccion>
                  </div>
                ))}
                <BotonOscuro onClick={() => cambiar(r, [...lista, c.nuevo()])} className="text-xs text-teal-100">
                  <Plus className="h-3.5 w-3.5" /> Añadir
                </BotonOscuro>
              </Seccion>
            );
          }
        }
      })}
    </>
  );
}

function EditorColores({ colores, nombres, orden, acentos, cambiar }: {
  colores: Colores; nombres: string[]; orden: number[]; acentos: string[]; cambiar(c: Colores): void;
}) {
  const [paradas, setParadas] = useState<string[]>(PALETAS[0].paradas.slice(0, 4));
  const pintar = (p: string[]) => cambiar({ ...colores, escalones: pintarEscalera(p, orden) });
  return (
    <div className="space-y-4">
      <label className="flex items-center gap-2 text-sm text-slate-200">
        <input type="checkbox" checked={colores.encendido} onChange={e => cambiar({ ...colores, encendido: e.target.checked })} className="h-4 w-4 accent-amber-300" />
        La página se abre con el color encendido
      </label>

      <Seccion titulo="Escaleras de color preparadas" abierta>
        <div className="grid grid-cols-1 gap-2">
          {PALETAS.map(p => (
            <BotonOscuro key={p.nombre} onClick={() => { setParadas(p.paradas); pintar(p.paradas); }} className="justify-between text-xs">
              <span>{p.nombre}</span>
              <span className="h-4 w-32 rounded-full" style={{ backgroundImage: `linear-gradient(90deg, ${p.paradas.join(',')})` }} />
            </BotonOscuro>
          ))}
        </div>
      </Seccion>

      <Seccion titulo="Tu propia escalera">
        <p className="text-xs text-slate-400">Elige de dos a seis colores, de abajo arriba, y se reparten por todos los escalones.</p>
        <div className="flex flex-wrap items-center gap-2">
          {paradas.map((c, i) => (
            <span key={i} className="inline-flex items-center gap-1">
              <input type="color" value={c} onChange={e => setParadas(paradas.map((x, j) => (j === i ? e.target.value : x)))} className="h-8 w-10 cursor-pointer rounded border border-white/15 bg-transparent" aria-label={`Color ${i + 1}`} />
              {paradas.length > 2 && (
                <BotonOscuro onClick={() => setParadas(paradas.filter((_, j) => j !== i))} aria-label="Quitar este color" className="px-1"><X className="h-3 w-3" /></BotonOscuro>
              )}
            </span>
          ))}
          {paradas.length < 6 && <BotonOscuro onClick={() => setParadas([...paradas, paradas[paradas.length - 1]])} className="text-xs"><Plus className="h-3.5 w-3.5" /> Color</BotonOscuro>}
        </div>
        <div className="h-4 rounded-full" style={{ backgroundImage: `linear-gradient(90deg, ${paradas.filter(esColor).join(',')})` }} />
        <BotonOscuro onClick={() => pintar(paradas)} className="bg-amber-200/15 text-xs text-amber-100 ring-1 ring-amber-200/40"><Paintbrush className="h-3.5 w-3.5" /> Pintar la escalera</BotonOscuro>
      </Seccion>

      <Seccion titulo="Escalón a escalón (degradado de abajo a arriba)">
        {orden.slice().reverse().map(i => (
          <div key={i} className="flex items-center justify-between gap-2 text-xs text-slate-300">
            <span className="min-w-0 truncate">{nombres[i]}</span>
            <span className="flex shrink-0 items-center gap-1">
              <span className="h-6 w-14 rounded" style={{ backgroundImage: `linear-gradient(180deg, ${colores.escalones[i].arriba}, ${colores.escalones[i].abajo})` }} />
              <input type="color" aria-label={`${nombres[i]}: color de arriba`} value={colores.escalones[i].arriba}
                onChange={e => cambiar({ ...colores, escalones: colores.escalones.map((t, j) => (j === i ? { ...t, arriba: e.target.value } : t)) })}
                className="h-7 w-9 cursor-pointer rounded border border-white/15 bg-transparent" />
              <input type="color" aria-label={`${nombres[i]}: color de abajo`} value={colores.escalones[i].abajo}
                onChange={e => cambiar({ ...colores, escalones: colores.escalones.map((t, j) => (j === i ? { ...t, abajo: e.target.value } : t)) })}
                className="h-7 w-9 cursor-pointer rounded border border-white/15 bg-transparent" />
            </span>
          </div>
        ))}
      </Seccion>

      <Seccion titulo="Colores de acento">
        {acentos.map((nombre, i) => (
          <label key={i} className="flex items-center justify-between gap-2 text-xs text-slate-300">
            {nombre}
            <input type="color" value={colores.acentos[i]} onChange={e => cambiar({ ...colores, acentos: colores.acentos.map((c, j) => (j === i ? e.target.value : c)) })}
              className="h-7 w-9 cursor-pointer rounded border border-white/15 bg-transparent" />
          </label>
        ))}
      </Seccion>
    </div>
  );
}

/** The editing panel: a drawer on the right on a computer, a sheet from below on a phone. */
export function EditorPiramide<T extends { colores: Colores }>({ borrador, setBorrador, esquema, porDefecto, nombresEscalones, ordenFilas, acentos, guardar, descartar, estado, error }: {
  borrador: T; setBorrador(v: T): void; esquema: Campo[]; porDefecto: T; nombresEscalones: string[]; ordenFilas: number[]; acentos: string[];
  guardar(): void; descartar(): void; estado: string; error: string;
}) {
  const [pestana, setPestana] = useState<'textos' | 'colores'>('textos');
  const cambiar = (ruta: (string | number)[], v: any) => setBorrador(poner(borrador, ruta, v));
  return (
    <aside aria-label="Editar la pirámide"
      className="fixed inset-x-0 bottom-0 z-50 flex max-h-[70vh] flex-col border-t border-white/15 bg-slate-950/95 shadow-2xl backdrop-blur lg:inset-y-0 lg:left-auto lg:right-0 lg:max-h-none lg:w-[430px] lg:border-l lg:border-t-0">
      <div className="flex flex-wrap items-center gap-2 border-b border-white/10 p-3">
        <div className="flex rounded-lg border border-white/15 p-0.5">
          <BotonOscuro activo={pestana === 'textos'} onClick={() => setPestana('textos')} className="text-xs"><Type className="h-3.5 w-3.5" /> Textos</BotonOscuro>
          <BotonOscuro activo={pestana === 'colores'} onClick={() => setPestana('colores')} className="text-xs"><Paintbrush className="h-3.5 w-3.5" /> Colores</BotonOscuro>
        </div>
        <span className="ml-auto" />
        <BotonOscuro onClick={descartar} className="text-xs"><X className="h-3.5 w-3.5" /> Cancelar</BotonOscuro>
        <BotonOscuro onClick={guardar} disabled={estado === 'guardando'} className="bg-amber-200/20 text-xs text-amber-50 ring-1 ring-amber-200/50">
          <Save className="h-3.5 w-3.5" /> {estado === 'guardando' ? 'Guardando…' : 'Guardar'}
        </BotonOscuro>
      </div>
      {error && <p className="border-b border-rose-300/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-100">{error}</p>}
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-3">
        {pestana === 'textos'
          ? <Campos campos={esquema} valor={borrador} ruta={[]} cambiar={cambiar} nivel={0} />
          : <EditorColores colores={borrador.colores} nombres={nombresEscalones} orden={ordenFilas} acentos={acentos} cambiar={c => cambiar(['colores'], c)} />}
        <div className="border-t border-white/10 pt-3">
          <BotonOscuro onClick={() => { if (window.confirm('¿Volver al contenido original? Perderás los cambios que no hayas guardado.')) setBorrador(structuredClone(porDefecto)); }}
            className="text-xs text-slate-400">
            <RotateCcw className="h-3.5 w-3.5" /> Volver al contenido original
          </BotonOscuro>
          <p className="mt-2 text-[11px] leading-snug text-slate-500">Los cambios se ven en el dibujo mientras escribes, pero solo los verá la gente cuando pulses «Guardar».</p>
        </div>
      </div>
    </aside>
  );
}
