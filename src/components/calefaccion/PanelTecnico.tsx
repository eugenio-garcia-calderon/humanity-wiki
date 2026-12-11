import { useMemo, type ReactNode } from 'react';
import { Sun, Fan, Droplets, Flame, GitMerge, CloudSnow, Clock, ShieldAlert, Ruler } from 'lucide-react';
import { Deslizador } from '../ui/Deslizador';
import { Aviso, Indicador, Selector, Tarjeta, Barra } from './ui';
import { BarrasApiladas } from './Graficas';
import { TIPOS, colorTemp, consignaDia, fmt, kwhPorGrado, perdidas, simularDia, solarDelDia, temporada, type Parametros, type TipoDia, type ResultadoDia } from './modelo';
import type { Calculo } from './estado';
import { cn } from '../../utils/cn';

const C = (c: string) => `var(--color-${c})`;
type Cambiar = (f: (p: Parametros) => Parametros) => void;

export default function PanelTecnico({ p, calc, cambiar }: { p: Parametros; calc: Calculo; cambiar: Cambiar }) {
  const set = <K extends keyof Parametros>(k: K, v: Partial<Parametros[K]>) => cambiar(q => ({ ...q, [k]: { ...(q[k] as any), ...v } }));
  const solarDia = solarDelDia(p, 'soleado');
  const libre = Math.max(0, solarDia - p.solar.reserva);
  const elecMax = p.aero.termica / p.aero.cop;
  const kDep = kwhPorGrado(p.deposito.litros);
  const H = perdidas(p).total / 1000;
  const carga = H * (consignaDia(p) - p.clima.frio.min);

  // The other connection, to compare both side by side
  const otra = useMemo(() => {
    const q: Parametros = { ...p, configuracion: p.configuracion === 'serie' ? 'paralelo' : 'serie' };
    const dias = Object.fromEntries(TIPOS.map(t => [t.id, simularDia(q, t.id)])) as Record<TipoDia, ResultadoDia>;
    return { dias, tempo: temporada(q, dias) };
  }, [p]);
  const porConf = p.configuracion === 'paralelo' ? { paralelo: calc, serie: otra } : { serie: calc, paralelo: otra };

  return (
    <div className="space-y-5">
      <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
        <Tarjeta titulo="Sol fotovoltaico" icono={<Sun className="h-4 w-4 text-amber-500" />}>
          <Controles>
            <Deslizador tono="claro" etiqueta="Potencia pico instalada" valor={p.solar.pico} min={3} max={40} paso={0.5} unidad="kWp" onChange={v => set('solar', { pico: v })} />
            <Deslizador tono="claro" etiqueta="Potencia en las horas buenas de invierno" valor={p.solar.invierno} min={1} max={Math.max(2, p.solar.pico)} paso={0.5} unidad="kW" onChange={v => set('solar', { invierno: v })} />
            <Deslizador tono="claro" etiqueta="Horas equivalentes de sol en invierno" valor={p.solar.horas} min={1} max={7} paso={0.25} unidad="h" onChange={v => set('solar', { horas: v })} />
            <Deslizador tono="claro" etiqueta="Un día nublado produce" valor={p.solar.nublado} min={0} max={60} paso={1} unidad="%" onChange={v => set('solar', { nublado: v })} />
            <Deslizador tono="claro" etiqueta="Reserva para la casa y las baterías" valor={p.solar.reserva} min={0} max={40} paso={0.5} unidad="kWh/día" onChange={v => set('solar', { reserva: v })} />
          </Controles>
          <Flujo pasos={[
            { t: `${fmt(solarDia)} kWh`, s: 'sol de un día despejado', c: 'bg-amber-100 text-amber-800' },
            { t: `${fmt(libre)} kWh`, s: 'libres para calentar', c: 'bg-yellow-100 text-yellow-800' },
            { t: `${fmt(libre * p.aero.cop)} kWh`, s: `de calor con COP ${fmt(p.aero.cop, 1)}`, c: 'bg-emerald-100 text-emerald-800' },
          ]} />
        </Tarjeta>

        <Tarjeta titulo="Aerotermia" icono={<Fan className="h-4 w-4 text-emerald-600" />}>
          <Controles>
            <Deslizador tono="claro" etiqueta="Potencia térmica de la máquina" valor={p.aero.termica} min={3} max={30} paso={0.5} unidad="kW" onChange={v => set('aero', { termica: v })} />
            <Deslizador tono="claro" etiqueta="COP medio en invierno" valor={p.aero.cop} min={1.5} max={5} paso={0.1} unidad="" onChange={v => set('aero', { cop: v })} />
            <Deslizador tono="claro" etiqueta="Temperatura máxima del agua" valor={p.aero.tMax} min={40} max={70} paso={1} unidad="°C" onChange={v => set('aero', { tMax: v })} />
          </Controles>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Indicador tono="emerald" etiqueta="Consume como mucho" valor={elecMax} d={1} unidad="kW" nota="de electricidad solar" />
            <Indicador tono="slate" etiqueta="COP real del día de sol" valor={calc.dias.soleado.copMedio} d={1} nota="según aire y agua" />
          </div>
          <p className="mt-2 text-xs leading-snug text-slate-500">El COP sube con el aire templado y baja cuanto más caliente tiene que dejar el agua: cada 10 °C más de agua le quitan casi un 20 %.</p>
        </Tarjeta>

        <Tarjeta titulo="Depósito de inercia" icono={<Droplets className="h-4 w-4 text-sky-600" />}>
          <div className="flex gap-4">
            <Tanque litros={p.deposito.litros} p={p} />
            <Controles className="flex-1">
              <Deslizador tono="claro" etiqueta="Volumen" valor={p.deposito.litros} min={100} max={5000} paso={50} unidad="L" onChange={v => set('deposito', { litros: v })} />
              <Deslizador tono="claro" etiqueta="La leña lo carga hasta" valor={p.deposito.tParo} min={60} max={90} paso={1} unidad="°C" onChange={v => set('deposito', { tParo: v })} />
              <Deslizador tono="claro" etiqueta="Se enciende la leña por debajo de" valor={p.deposito.tArranque} min={30} max={70} paso={1} unidad="°C" onChange={v => set('deposito', { tArranque: v })} />
              <Deslizador tono="claro" etiqueta="Temperatura mínima útil" valor={p.deposito.tMinUtil} min={25} max={50} paso={1} unidad="°C" onChange={v => set('deposito', { tMinUtil: v })} />
            </Controles>
          </div>
          <div className="mt-3 space-y-2 text-xs">
            <Fila etiqueta="Guarda de la leña" valor={`${fmt(kDep * Math.max(0, p.deposito.tParo - p.deposito.tMinUtil))} kWh`} fr={kDep * (p.deposito.tParo - p.deposito.tMinUtil) / 80} color="bg-orange-500" />
            <Fila etiqueta="Guarda del sol" valor={`${fmt(kDep * Math.max(0, p.aero.tMax - p.deposito.tMinUtil))} kWh`} fr={kDep * (p.aero.tMax - p.deposito.tMinUtil) / 80} color="bg-emerald-500" />
            <Fila etiqueta="El sol libre de un día" valor={`${fmt(libre * p.aero.cop)} kWh`} fr={libre * p.aero.cop / 80} color="bg-amber-400" />
          </div>
        </Tarjeta>

        <Tarjeta titulo="Hidroestufa de leña" icono={<Flame className="h-4 w-4 text-orange-600" />}>
          <Controles>
            <Deslizador tono="claro" etiqueta="Potencia" valor={p.lena.potencia} min={6} max={45} paso={1} unidad="kW" onChange={v => set('lena', { potencia: v })} />
            <Deslizador tono="claro" etiqueta="Parte que va al agua" valor={p.lena.alAgua} min={40} max={95} paso={1} unidad="%" onChange={v => set('lena', { alAgua: v })} />
            <Deslizador tono="claro" etiqueta="Rendimiento" valor={p.lena.rendimiento} min={50} max={92} paso={1} unidad="%" onChange={v => set('lena', { rendimiento: v })} />
            <Deslizador tono="claro" etiqueta="Poder calorífico de la leña seca" valor={p.lena.pci} min={3} max={4.8} paso={0.1} unidad="kWh/kg" onChange={v => set('lena', { pci: v })} />
            <Deslizador tono="claro" etiqueta="Una carga dura al menos" valor={p.lena.minHoras} min={0.5} max={4} paso={0.25} unidad="h" onChange={v => set('lena', { minHoras: v })} />
          </Controles>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Indicador tono="orange" etiqueta="A tope quema" valor={p.lena.potencia / (p.lena.rendimiento / 100) / p.lena.pci} d={1} unidad="kg/h" />
            <Indicador tono="slate" etiqueta="Al agua / a la sala" valor={p.lena.potencia * p.lena.alAgua / 100} d={1} unidad={`/ ${fmt(p.lena.potencia * (1 - p.lena.alAgua / 100), 1)} kW`} />
          </div>
        </Tarjeta>

        <Tarjeta titulo="Horario y confort" icono={<Clock className="h-4 w-4" />}>
          <Controles>
            <Deslizador tono="claro" etiqueta="Temperatura deseada de día (todas las estancias)" valor={Math.round(consignaDia(p) * 2) / 2} min={15} max={24} paso={0.5} unidad="°C"
              onChange={v => cambiar(q => ({ ...q, radiadores: q.radiadores.map(r => ({ ...r, consigna: v })) }))} />
            <Deslizador tono="claro" etiqueta="Temperatura de noche" valor={p.confort.noche} min={10} max={22} paso={0.5} unidad="°C" onChange={v => set('confort', { noche: v })} />
            <Deslizador tono="claro" etiqueta="Horario de día: desde" valor={p.confort.desde} min={0} max={12} paso={0.5} unidad="h" onChange={v => set('confort', { desde: v })} />
            <Deslizador tono="claro" etiqueta="Horario de día: hasta" valor={p.confort.hasta} min={16} max={24} paso={0.5} unidad="h" onChange={v => set('confort', { hasta: v })} />
            <Deslizador tono="claro" etiqueta="Se puede encender la leña desde" valor={p.lena.desde} min={0} max={12} paso={0.5} unidad="h" onChange={v => set('lena', { desde: v })} />
            <Deslizador tono="claro" etiqueta="… y hasta" valor={p.lena.hasta} min={16} max={24} paso={0.5} unidad="h" onChange={v => set('lena', { hasta: v })} />
          </Controles>
        </Tarjeta>

        <Tarjeta titulo="Clima de un invierno en el campo de Madrid" icono={<CloudSnow className="h-4 w-4 text-sky-600" />}>
          <div className="space-y-4">
            {TIPOS.map(t => (
              <div key={t.id} className="rounded-2xl bg-slate-50 p-3">
                <div className="mb-1 text-sm font-black text-slate-800">{t.nombre}</div>
                <Controles>
                  <Deslizador tono="claro" etiqueta="Mínima (madrugada)" valor={p.clima[t.id].min} min={-15} max={12} paso={0.5} unidad="°C" onChange={v => cambiar(q => ({ ...q, clima: { ...q.clima, [t.id]: { ...q.clima[t.id], min: Math.min(v, q.clima[t.id].max) } } }))} />
                  <Deslizador tono="claro" etiqueta="Máxima (tarde)" valor={p.clima[t.id].max} min={-8} max={20} paso={0.5} unidad="°C" onChange={v => cambiar(q => ({ ...q, clima: { ...q.clima, [t.id]: { ...q.clima[t.id], max: Math.max(v, q.clima[t.id].min) } } }))} />
                  <Deslizador tono="claro" etiqueta="Parte de los días del invierno" valor={p.clima[t.id].dias} min={0} max={100} paso={1} unidad="%" onChange={v => cambiar(q => ({ ...q, clima: { ...q.clima, [t.id]: { ...q.clima[t.id], dias: v } } }))} />
                </Controles>
              </div>
            ))}
          </div>
        </Tarjeta>
      </div>

      {/* Parallel or series */}
      <Tarjeta titulo="¿En paralelo o en serie?" icono={<GitMerge className="h-4 w-4" />}
        accion={<Selector tamano="sm" valor={p.configuracion} onChange={v => cambiar(q => ({ ...q, configuracion: v }))} opciones={[{ id: 'paralelo', nombre: 'Paralelo' }, { id: 'serie', nombre: 'Serie' }]} />}>
        <div className="grid gap-4 md:grid-cols-2">
          {(['paralelo', 'serie'] as const).map(c => {
            const r = porConf[c];
            return (
              <button key={c} type="button" onClick={() => cambiar(q => ({ ...q, configuracion: c }))}
                className={cn('rounded-3xl border-2 p-4 text-left transition-all', p.configuracion === c ? 'border-emerald-500 bg-emerald-50/50 shadow' : 'border-slate-200 bg-white hover:border-slate-400')}>
                <MiniEsquema tipo={c} />
                <div className="mt-2 text-base font-black text-slate-900">{c === 'paralelo' ? 'En paralelo: el depósito lo recoge todo' : 'En serie: la aerotermia precalienta, la leña remata'}</div>
                <p className="mt-1 text-sm leading-snug text-slate-600">{c === 'paralelo'
                  ? 'Las dos fuentes cargan el depósito cada una por su lado y los radiadores beben de él. La leña quema a tope y su calor queda guardado; pero si la leña deja el depósito caliente, la aerotermia no tiene dónde meter el sol.'
                  : 'La aerotermia calienta el agua que vuelve fría de los radiadores (mejor COP) y la estufa sube la temperatura de ida solo cuando hace falta. Aprovecha más sol, pero la estufa sigue a la casa y quema más rato y más despacio.'}</p>
                <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                  <MiniDato t={`${fmt(r.tempo.lenaKg / 1000, 1)} t`} s="leña al año" />
                  <MiniDato t={`${fmt(r.tempo.lenaHoras)} h`} s="de estufa" />
                  <MiniDato t={`${fmt(r.tempo.calorUtilKwh ? r.tempo.aeroCalorKwh / r.tempo.calorUtilKwh * 100 : 0)} %`} s="calor del sol" />
                </div>
              </button>
            );
          })}
        </div>
      </Tarjeta>

      {/* Sizing */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Tarjeta titulo="Dimensionado: lo que pide la casa y lo que da cada equipo" icono={<Ruler className="h-4 w-4" />}>
          <BarrasApiladas unidad="kW" d={1} filas={[
            { nombre: `La casa en la noche más fría (${fmt(p.clima.frio.min)} °C)`, partes: [{ nombre: 'Pérdidas', valor: carga, color: C('rose-500') }] },
            { nombre: 'Hidroestufa', partes: [{ nombre: 'Al agua', valor: p.lena.potencia * p.lena.alAgua / 100, color: C('orange-500') }, { nombre: 'A la sala', valor: p.lena.potencia * (1 - p.lena.alAgua / 100), color: C('orange-300') }], referencia: carga },
            { nombre: 'Aerotermia', partes: [{ nombre: 'Térmica', valor: p.aero.termica, color: C('emerald-500') }], referencia: carga },
            { nombre: `Radiadores con agua a ${fmt(p.aero.tMax)} °C (solo sol)`, partes: [{ nombre: 'Radiadores', valor: p.radiadores.reduce((s, r) => s + r.potencia, 0) / 1000 * Math.pow(Math.max(0, p.aero.tMax - 5 - consignaDia(p)) / 50, 1.3), color: C('sky-500') }], referencia: carga },
            { nombre: `Radiadores con agua a ${fmt(p.deposito.tParo)} °C (leña)`, partes: [{ nombre: 'Radiadores', valor: p.radiadores.reduce((s, r) => s + r.potencia, 0) / 1000 * Math.pow(Math.max(0, p.deposito.tParo - 7 - consignaDia(p)) / 50, 1.3), color: C('rose-400') }], referencia: carga },
          ]} />
          <p className="mt-2 text-xs text-slate-500">La raya negra marca lo que pierde la casa en lo peor del invierno: cada equipo debería llegar a ella o pasarla.</p>
        </Tarjeta>
        <Tarjeta titulo="Balance de un día" icono={<Sun className="h-4 w-4" />}>
          <BarrasApiladas unidad="kWh" filas={TIPOS.map(t => ({
            nombre: t.nombre,
            partes: [
              { nombre: 'Sol a la casa y baterías', valor: Math.min(calc.dias[t.id].solarKwh, p.solar.reserva), color: C('yellow-300') },
              { nombre: 'Sol a la aerotermia', valor: calc.dias[t.id].aeroElecKwh, color: C('amber-500') },
              { nombre: 'Sol que sobra', valor: calc.dias[t.id].solarSobranteKwh, color: C('slate-300') },
            ],
            nota: `${fmt(calc.dias[t.id].solarKwh)} kWh solares → ${fmt(calc.dias[t.id].aeroCalorKwh)} kWh de calor`,
          }))} />
          <div className="mt-3 flex flex-wrap gap-3 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-yellow-300" />Casa y baterías</span>
            <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-amber-500" />Aerotermia</span>
            <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-slate-300" />Sobra</span>
          </div>
        </Tarjeta>
      </div>

      <Tarjeta titulo="Seguridad en una casa sin red" icono={<ShieldAlert className="h-4 w-4 text-rose-600" />}>
        <div className="grid gap-2 md:grid-cols-2">
          <Aviso tono="rose"><b>La bomba nunca se puede parar con fuego.</b> Las bombas de circulación y la centralita, a las baterías (con un pequeño SAI si hace falta). Si se va la corriente con la estufa encendida, el agua no circula y hierve.</Aviso>
          <Aviso tono="rose"><b>Válvula de descarga térmica y de seguridad.</b> La hidroestufa debe llevar serpentín de seguridad o válvula de descarga térmica, además de su válvula de seguridad de presión y vaso de expansión.</Aviso>
          <Aviso tono="amber"><b>Válvula anticondensación.</b> Que el agua no vuelva a la estufa por debajo de unos 55 °C: si no, condensa, se ensucia de alquitrán y rinde menos.</Aviso>
          <Aviso tono="amber"><b>Chimenea y aire.</b> Salida de humos de doble pared, limpieza cada año y aporte de aire para la combustión. Detector de monóxido de carbono en la sala.</Aviso>
        </div>
      </Tarjeta>
    </div>
  );
}

function Controles({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('space-y-3', className)}>{children}</div>;
}
function Flujo({ pasos }: { pasos: { t: string; s: string; c: string }[] }) {
  return (
    <div className="mt-4 flex items-stretch gap-1">
      {pasos.map((x, i) => (
        <div key={i} className="flex flex-1 items-center gap-1">
          <div className={cn('flex-1 rounded-2xl px-2 py-2 text-center', x.c)}><div className="text-base font-black">{x.t}</div><div className="text-[11px] leading-tight">{x.s}</div></div>
          {i < pasos.length - 1 && <span aria-hidden className="cr-flecha text-slate-400">→</span>}
        </div>
      ))}
    </div>
  );
}
function Fila({ etiqueta, valor, fr, color }: { etiqueta: string; valor: string; fr: number; color: string }) {
  return <div><div className="mb-0.5 flex justify-between"><span className="text-slate-600">{etiqueta}</span><b className="tabular-nums text-slate-900">{valor}</b></div><Barra fraccion={fr} className={color} /></div>;
}
function MiniDato({ t, s }: { t: string; s: string }) {
  return <div className="rounded-xl bg-white/80 px-1 py-1.5 ring-1 ring-slate-200"><div className="text-sm font-black text-slate-900">{t}</div><div className="text-[10px] text-slate-500">{s}</div></div>;
}

/** The tank, drawn to its volume, with the bands of temperature it uses. */
function Tanque({ litros, p }: { litros: number; p: Parametros }) {
  const alto = 70 + Math.min(110, Math.sqrt(litros) * 2.6);
  const ancho = 34 + Math.min(40, Math.sqrt(litros) * 0.9);
  return (
    <svg viewBox="0 0 90 200" className="h-48 w-20 shrink-0" aria-hidden>
      <defs>
        <linearGradient id="cr-tanque-t" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: colorTemp(p.deposito.tParo) }} />
          <stop offset="0.55" style={{ stopColor: colorTemp(p.aero.tMax) }} />
          <stop offset="1" style={{ stopColor: colorTemp(p.deposito.tMinUtil) }} />
        </linearGradient>
      </defs>
      <g style={{ transition: 'all 0.5s' }}>
        <rect x={45 - ancho / 2} y={195 - alto} width={ancho} height={alto} rx={ancho / 2.4} fill="url(#cr-tanque-t)" stroke="var(--color-slate-400)" strokeWidth={3} className="transition-all duration-500" />
      </g>
      <text x={45} y={190 - alto / 2} textAnchor="middle" fontSize={13} fontWeight={900} fill="white">{fmt(litros)}</text>
      <text x={45} y={204 - alto / 2} textAnchor="middle" fontSize={10} fontWeight={700} fill="white">litros</text>
    </svg>
  );
}

function MiniEsquema({ tipo }: { tipo: 'paralelo' | 'serie' }) {
  const caja = (x: number, y: number, t: string, c: string) => (
    <g transform={`translate(${x} ${y})`}><rect x={-34} y={-16} width={68} height={32} rx={9} fill={c} /><text y={5} textAnchor="middle" fontSize={11} fontWeight={800} fill="white">{t}</text></g>
  );
  const linea = (d: string, c: string) => <path d={d} fill="none" stroke={c} strokeWidth={4} strokeDasharray="8 6" className="cr-agua-flujo" strokeLinecap="round" />;
  return (
    <svg viewBox="0 0 320 110" className="h-auto w-full" aria-hidden>
      {tipo === 'paralelo' ? <>
        {linea('M74 30 H 130', C('emerald-500'))}{linea('M74 80 H 130', C('orange-500'))}{linea('M190 55 H 246', C('rose-500'))}
        {caja(40, 30, 'Aerotermia', C('emerald-600'))}{caja(40, 80, 'Leña', C('orange-600'))}
        <rect x={130} y={14} width={60} height={82} rx={24} fill={C('sky-600')} /><text x={160} y={59} textAnchor="middle" fontSize={11} fontWeight={800} fill="white">Depósito</text>
        {caja(282, 55, 'Radiadores', C('rose-600'))}
      </> : <>
        {linea('M56 55 H 92', C('emerald-500'))}{linea('M152 55 H 186', C('sky-500'))}{linea('M248 55 H 252', C('rose-500'))}
        {caja(30, 55, 'Retorno', C('slate-500'))}{caja(122, 55, 'Aerotermia', C('emerald-600'))}
        <rect x={186} y={30} width={44} height={50} rx={16} fill={C('sky-600')} /><text x={208} y={59} textAnchor="middle" fontSize={9} fontWeight={800} fill="white">Depósito</text>
        {linea('M230 55 H 250', C('orange-500'))}
        {caja(282, 55, 'Leña → rad.', C('orange-600'))}
      </>}
    </svg>
  );
}
