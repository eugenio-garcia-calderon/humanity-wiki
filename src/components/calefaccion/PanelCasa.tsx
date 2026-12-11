import { useMemo } from 'react';
import { Home, Plus, Trash2, Thermometer, Layers, Wind } from 'lucide-react';
import { Deslizador } from '../ui/Deslizador';
import { Cifra, Indicador, Interruptor, Numero, Selector, Tarjeta, Barra } from './ui';
import { GraficaDia } from './Graficas';
import {
  TIPOS, envolvente, estancias, euros, fmt, partidasSugeridas, perdidas, perdidasSinMejoras, simularDia, temporada,
  type Parametros, type ResultadoDia, type TipoDia, type Economia,
} from './modelo';
import type { Calculo } from './estado';
import { cn } from '../../utils/cn';

const C = (c: string) => `var(--color-${c})`;
type Cambiar = (f: (p: Parametros) => Parametros) => void;

const INERCIAS = [
  { id: '30', nombre: 'Baja', texto: 'tabiques ligeros, poca masa' },
  { id: '50', nombre: 'Mediocre', texto: 'la de esta casa' },
  { id: '80', nombre: 'Media', texto: 'muros de ladrillo macizo' },
  { id: '120', nombre: 'Alta', texto: 'muros de piedra gruesos' },
];

export default function PanelCasa({ p, calc, cambiar, eco }: { p: Parametros; calc: Calculo; cambiar: Cambiar; eco: Economia }) {
  const per = perdidas(p);
  const sin = perdidasSinMejoras(p);
  const env = envolvente(p);
  const est = estancias(p, p.clima.frio.min);
  const m2Rad = p.radiadores.reduce((s, r) => s + r.m2, 0);
  const setCasa = (v: Partial<Parametros['casa']>) => cambiar(q => ({ ...q, casa: { ...q.casa, ...v } }));
  const setParte = (k: 'muros' | 'cubierta' | 'ventanas' | 'suelo', v: Partial<{ area: number; u: number }>) => cambiar(q => ({ ...q, casa: { ...q.casa, [k]: { ...q.casa[k], ...v } } }));

  // What each improvement saves on its own, over the current design
  const ahorro = useMemo(() => {
    const base = calc.tempo.lenaKg;
    return Object.fromEntries(p.mejoras.map(m => {
      const q: Parametros = { ...p, mejoras: p.mejoras.map(x => x.id === m.id ? { ...x, activa: !x.activa } : x) };
      const dias = Object.fromEntries(TIPOS.map(t => [t.id, simularDia(q, t.id)])) as Record<TipoDia, ResultadoDia>;
      const kg = temporada(q, dias).lenaKg;
      const sola = partidasSugeridas({ ...p, mejoras: p.mejoras.map(x => ({ ...x, activa: x.id === m.id })) }).find(x => x.id === `ais-${m.id}`);
      const coste = sola ? sola.precio * sola.cantidad : 0;
      return [m.id, { kg: m.activa ? kg - base : base - kg, coste }];
    }));
  }, [p, calc.tempo.lenaKg]);

  const piezas = [
    { k: 'muros' as const, nombre: 'Muros', icono: '▥' }, { k: 'cubierta' as const, nombre: 'Tejado', icono: '⌂' },
    { k: 'ventanas' as const, nombre: 'Ventanas', icono: '▦' }, { k: 'suelo' as const, nombre: 'Suelo', icono: '▁' },
  ];
  const maxParte = Math.max(...Object.values(per.partes));

  return (
    <div className="space-y-5">
      <div className="grid gap-4 lg:grid-cols-[1.1fr_1fr]">
        <Tarjeta titulo="Por dónde se escapa el calor" icono={<Home className="h-4 w-4" />}>
          <CasaPerdidas partes={per.partes} />
          <div className="mt-3 grid grid-cols-3 gap-2">
            <Indicador tono="rose" etiqueta="Pérdidas" valor={per.total} unidad="W/°C" nota={sin > per.total ? `sin mejoras: ${fmt(sin)}` : 'por cada grado de diferencia'} />
            <Indicador tono="slate" etiqueta="Con 0 °C fuera" valor={per.total * 20 / 1000} d={1} unidad="kW" nota="para tener 20 °C dentro" />
            <Indicador tono="violet" etiqueta="Inercia" valor={p.casa.superficie * p.casa.inercia / 1000} d={1} unidad="kWh/°C" nota={`se enfría ~${fmt(per.total / 1000 / Math.max(0.1, p.casa.superficie * p.casa.inercia / 1000) * 15, 1)} °C/h a 15 °C de diferencia`} />
          </div>
        </Tarjeta>

        <Tarjeta titulo="Mejorar el aislamiento" icono={<Layers className="h-4 w-4" />}>
          <ul className="space-y-2">
            {p.mejoras.map(m => {
              const a = ahorro[m.id];
              const anos = a && a.kg > 0 ? a.coste / (a.kg / 1000 * eco.lenaMercado) : Infinity;
              return (
                <li key={m.id} className={cn('rounded-2xl border p-3 transition-colors', m.activa ? 'border-emerald-300 bg-emerald-50' : 'border-slate-200 bg-white')}>
                  <div className="flex items-start gap-3">
                    <Interruptor activo={m.activa} etiqueta={m.nombre} onChange={v => cambiar(q => ({ ...q, mejoras: q.mejoras.map(x => x.id === m.id ? { ...x, activa: v } : x) }))} />
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-black text-slate-900">{m.nombre}</div>
                      <div className="text-xs leading-snug text-slate-600">{m.texto}</div>
                      {a && <div className="mt-1 flex flex-wrap gap-x-3 text-xs">
                        <span className="font-bold text-emerald-700">ahorra {fmt(a.kg / 1000, 2)} t de leña al año</span>
                        <span className="text-slate-500">cuesta unos {euros(a.coste)}</span>
                        {Number.isFinite(anos) && <span className="text-slate-500">≈ {fmt(anos, anos < 10 ? 1 : 0)} años en leña comprada</span>}
                      </div>}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </Tarjeta>
      </div>

      <Tarjeta titulo="La envolvente, a medida" icono={<Wind className="h-4 w-4" />}>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          <div className="space-y-3">
            <Deslizador tono="claro" etiqueta="Superficie calefactada" valor={p.casa.superficie} min={40} max={400} paso={5} unidad="m²" onChange={v => setCasa({ superficie: v })} />
            <Deslizador tono="claro" etiqueta="Altura de techos" valor={p.casa.altura} min={2.2} max={4} paso={0.1} unidad="m" onChange={v => setCasa({ altura: v })} />
            <Deslizador tono="claro" etiqueta="Renovaciones de aire por hora" valor={p.casa.renovaciones} min={0.2} max={2} paso={0.05} unidad="/h" onChange={v => setCasa({ renovaciones: v })} />
            <Deslizador tono="claro" etiqueta="Calor de personas y aparatos" valor={p.casa.ganancias} min={0} max={1.5} paso={0.05} unidad="kW" onChange={v => setCasa({ ganancias: v })} />
            <div>
              <div className="mb-1 text-[11px] text-slate-600">Capacidad de guardar el calor (inercia)</div>
              <Selector tamano="sm" valor={String(p.casa.inercia)} onChange={v => setCasa({ inercia: Number(v) })}
                opciones={[...INERCIAS, ...(INERCIAS.some(i => i.id === String(p.casa.inercia)) ? [] : [{ id: String(p.casa.inercia), nombre: `${p.casa.inercia}`, texto: '' }])].map(i => ({ id: i.id, nombre: i.nombre }))} />
              <div className="mt-1 text-xs text-slate-500">{INERCIAS.find(i => i.id === String(p.casa.inercia))?.texto}</div>
            </div>
          </div>
          {piezas.map(x => (
            <div key={x.k} className="rounded-2xl bg-slate-50 p-3">
              <div className="mb-2 flex items-center justify-between text-sm font-black text-slate-800"><span>{x.nombre}</span>
                <span className="text-xs font-bold text-rose-600">{fmt(per.partes[x.k])} W/°C</span></div>
              <div className="space-y-3">
                <Deslizador tono="claro" etiqueta="Superficie" valor={p.casa[x.k].area} min={0} max={400} paso={1} unidad="m²" onChange={v => setParte(x.k, { area: v })} />
                <Deslizador tono="claro" etiqueta={`Transmitancia U${env[x.k].u < p.casa[x.k].u ? ` (con mejora: ${fmt(env[x.k].u, 2)})` : ''}`} valor={p.casa[x.k].u} min={0.1} max={x.k === 'ventanas' ? 6 : 2.5} paso={0.05} unidad="W/m²K" onChange={v => setParte(x.k, { u: v })} />
              </div>
              <div className="mt-2"><Barra fraccion={per.partes[x.k] / Math.max(1, maxParte)} className="bg-rose-400" /></div>
            </div>
          ))}
        </div>
      </Tarjeta>

      <Tarjeta titulo="Los radiadores, estancia por estancia" icono={<Thermometer className="h-4 w-4" />}
        accion={<button type="button" onClick={() => cambiar(q => ({ ...q, radiadores: [...q.radiadores, { id: `r${Date.now()}`, estancia: `Estancia ${q.radiadores.length + 1}`, m2: 12, potencia: 1200, consigna: 20 }] }))}
          className="inline-flex items-center gap-1 rounded-full bg-slate-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-slate-700"><Plus className="h-3.5 w-3.5" />Añadir radiador</button>}>
        <p className="mb-3 text-sm text-slate-600">Cada barra compara lo que pierde la estancia en la noche más fría ({fmt(p.clima.frio.min)} °C fuera) con lo que da su radiador con agua de la aerotermia ({fmt(p.aero.tMax)} °C) y con agua de la leña ({fmt(p.deposito.tParo)} °C). La potencia de cada radiador es la de catálogo (agua a 70 °C).</p>
        <div className="space-y-2">
          <div className="hidden grid-cols-[1.6fr_.6fr_.8fr_.6fr_2fr_auto] gap-2 px-2 text-[11px] font-bold uppercase tracking-wide text-slate-500 md:grid">
            <span>Estancia</span><span>m²</span><span>Potencia</span><span>Quiere</span><span>Necesita / da</span><span />
          </div>
          {est.map(e => {
            const max = Math.max(e.necesita, e.conLena, 1);
            return (
              <div key={e.id} className="grid grid-cols-2 items-center gap-2 rounded-2xl border border-slate-200 bg-white p-2 md:grid-cols-[1.6fr_.6fr_.8fr_.6fr_2fr_auto]">
                <input value={e.estancia} aria-label="Nombre de la estancia" onChange={ev => cambiar(q => ({ ...q, radiadores: q.radiadores.map(r => r.id === e.id ? { ...r, estancia: ev.target.value } : r) }))}
                  className="col-span-2 min-w-0 rounded-lg border border-transparent px-2 py-1 text-sm font-bold text-slate-900 hover:border-slate-200 focus:border-emerald-500 focus:outline-none md:col-span-1" />
                <Numero etiqueta="Superficie" valor={e.m2} min={1} max={200} unidad="m²" onChange={v => cambiar(q => ({ ...q, radiadores: q.radiadores.map(r => r.id === e.id ? { ...r, m2: v } : r) }))} />
                <Numero etiqueta="Potencia" valor={e.potencia} min={100} max={6000} paso={50} unidad="W" onChange={v => cambiar(q => ({ ...q, radiadores: q.radiadores.map(r => r.id === e.id ? { ...r, potencia: v } : r) }))} />
                <Numero etiqueta="Temperatura deseada" valor={e.consigna} min={10} max={26} paso={0.5} unidad="°C" onChange={v => cambiar(q => ({ ...q, radiadores: q.radiadores.map(r => r.id === e.id ? { ...r, consigna: v } : r) }))} />
                <div className="col-span-2 md:col-span-1">
                  <div className="relative h-6 overflow-hidden rounded-full bg-slate-100">
                    <div className="absolute inset-y-0 left-0 rounded-full bg-rose-300/80 transition-[width] duration-700" style={{ width: `${e.conLena / max * 100}%` }} />
                    <div className="absolute inset-y-0 left-0 rounded-full bg-emerald-400 transition-[width] duration-700" style={{ width: `${e.conSol / max * 100}%` }} />
                    <div className="absolute inset-y-0 w-1 rounded bg-slate-900 transition-[left] duration-700" style={{ left: `calc(${e.necesita / max * 100}% - 2px)` }} />
                  </div>
                  <div className="mt-0.5 flex justify-between text-[11px] text-slate-500">
                    <span>necesita {fmt(e.necesita)} W</span>
                    <span className={cn('font-bold', e.estado === 'sol' ? 'text-emerald-700' : e.estado === 'lena' ? 'text-orange-700' : 'text-rose-700')}>
                      {e.estado === 'sol' ? 'basta el sol' : e.estado === 'lena' ? 'necesita la leña' : 'se queda corto'}</span>
                  </div>
                </div>
                <button type="button" aria-label={`Quitar ${e.estancia}`} onClick={() => cambiar(q => ({ ...q, radiadores: q.radiadores.filter(r => r.id !== e.id) }))}
                  className="justify-self-end rounded-full p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"><Trash2 className="h-4 w-4" /></button>
              </div>
            );
          })}
        </div>
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1"><span className="h-2.5 w-4 rounded bg-emerald-400" />Con agua de la aerotermia</span>
          <span className="inline-flex items-center gap-1"><span className="h-2.5 w-4 rounded bg-rose-300" />Con agua de la leña</span>
          <span className="inline-flex items-center gap-1"><span className="h-3 w-1 rounded bg-slate-900" />Lo que pierde la estancia</span>
          <span className="ml-auto">{p.radiadores.length} radiadores · <Cifra valor={p.radiadores.reduce((s, r) => s + r.potencia, 0) / 1000} d={1} /> kW · {fmt(m2Rad)} m² repartidos</span>
        </div>
      </Tarjeta>

      <Tarjeta titulo="Cómo fluctúa la temperatura de la casa" icono={<Thermometer className="h-4 w-4" />}>
        <GraficaDia horas={calc.dias.soleado.pasos.map(x => x.hora)} unidad="°C" alto={200}
          min={Math.floor(Math.min(calc.dias.soleado.tMin, calc.dias.nublado.tMin, calc.dias.frio.tMin, p.confort.noche)) - 1}
          max={Math.ceil(Math.max(calc.dias.soleado.tMax, calc.dias.nublado.tMax, calc.dias.frio.tMax)) + 1} series={[
          { nombre: 'Día con sol', valores: calc.dias.soleado.pasos.map(x => x.tCasa), color: C('amber-500'), ancho: 3 },
          { nombre: 'Día nublado', valores: calc.dias.nublado.pasos.map(x => x.tCasa), color: C('slate-500'), ancho: 3 },
          { nombre: 'Ola de frío', valores: calc.dias.frio.pasos.map(x => x.tCasa), color: C('sky-600'), ancho: 3 },
          { nombre: 'Consigna', valores: calc.dias.soleado.pasos.map(x => x.consigna), color: C('violet-400'), discontinua: true },
        ]} />
        <p className="mt-2 text-xs text-slate-500">Con poca inercia y mucho que perder, la casa cae rápido de madrugada. Prueba a aislar el tejado o a subir la inercia y mira cómo se aplana la curva y cuánta leña se ahorra.</p>
      </Tarjeta>
    </div>
  );
}

/** A house in section with arrows of heat leaving, each as thick as its loss. */
function CasaPerdidas({ partes }: { partes: Record<'muros' | 'cubierta' | 'ventanas' | 'suelo' | 'aire', number> }) {
  const max = Math.max(1, ...Object.values(partes));
  const g = (v: number) => 2 + 10 * v / max;
  const flecha = (x: number, y: number, a: number, v: number, k: number) => (
    <g key={k} transform={`translate(${x} ${y}) rotate(${a})`}>
      <path d="M0 0 H 34 M 24 -9 L 36 0 L 24 9" fill="none" stroke={C('rose-500')} strokeWidth={g(v)} strokeLinecap="round" strokeLinejoin="round"
        className="cr-perdida" style={{ animationDelay: `${k * 0.15}s`, opacity: 0.35 + 0.65 * v / max }} />
    </g>
  );
  return (
    <svg viewBox="0 0 420 240" className="h-auto w-full" role="img" aria-label="Pérdidas de calor de la casa por partes">
      <rect x={0} y={0} width={420} height={240} rx={18} fill={C('sky-50')} />
      <path d="M110 200 V 110 L 210 50 L 310 110 V 200Z" fill={C('orange-50')} stroke={C('stone-500')} strokeWidth={4} />
      <rect x={136} y={130} width={36} height={30} fill={C('sky-200')} stroke={C('stone-500')} strokeWidth={3} />
      <rect x={248} y={130} width={36} height={30} fill={C('sky-200')} stroke={C('stone-500')} strokeWidth={3} />
      <rect x={196} y={150} width={28} height={50} fill={C('amber-700')} />
      <rect x={0} y={200} width={420} height={40} fill={C('lime-800')} opacity={0.7} />
      {flecha(160, 70, -120, partes.cubierta, 1)}{flecha(260, 70, -60, partes.cubierta, 2)}
      {flecha(104, 180, 180, partes.muros, 3)}{flecha(316, 180, 0, partes.muros, 4)}
      {flecha(132, 145, 180, partes.ventanas, 5)}{flecha(288, 145, 0, partes.ventanas, 6)}
      {flecha(210, 204, 90, partes.suelo, 7)}
      {flecha(222, 80, -90, partes.aire, 8)}
      <g fontSize={12} fontWeight={800} fill={C('slate-700')}>
        <text x={210} y={22} textAnchor="middle">Tejado {fmt(partes.cubierta)} · aire {fmt(partes.aire)} W/°C</text>
        <text x={12} y={150}>Muros</text><text x={12} y={166}>{fmt(partes.muros)}</text>
        <text x={360} y={130}>Ventanas</text><text x={360} y={146}>{fmt(partes.ventanas)}</text>
        <text x={240} y={232} fill="white">Suelo {fmt(partes.suelo)}</text>
      </g>
    </svg>
  );
}
