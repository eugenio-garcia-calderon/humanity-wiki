import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { CloudSun, Flame, Lightbulb, Pause, Play, Snowflake, Sun, Cloud, Thermometer, Droplets, Zap, Gauge } from 'lucide-react';
import Esquema, { TEXTOS_PIEZA, type Pieza } from './Esquema';
import { GraficaDia, BarrasApiladas } from './Graficas';
import { Cifra, Indicador, Selector, Tarjeta, Aviso } from './ui';
import { DT, TIPOS, estancias, fmt, horaTexto, kwhPorGrado, perdidas, type Parametros, type ResultadoDia, type TipoDia } from './modelo';
import type { Calculo } from './estado';
import { cn } from '../../utils/cn';

export const ICONO_DIA: Record<TipoDia, typeof Sun> = { soleado: Sun, nublado: Cloud, frio: Snowflake };
const C = (c: string) => `var(--color-${c})`;

/** The hours when the stove burns, as spans for the charts. */
export function bandasLena(d: ResultadoDia) {
  const r: { desde: number; hasta: number; color: string; etiqueta?: string }[] = [];
  let ini: number | null = null;
  d.pasos.forEach((x, i) => {
    if (x.lena && ini == null) ini = x.hora;
    if ((!x.lena || i === d.pasos.length - 1) && ini != null) { r.push({ desde: ini, hasta: x.lena ? 24 : x.hora, color: C('orange-500'), etiqueta: 'Estufa encendida' }); ini = null; }
  });
  return r;
}

export default function PanelSistema({ p, calc, tipo, setTipo, cambiar }: {
  p: Parametros; calc: Calculo; tipo: TipoDia; setTipo: (t: TipoDia) => void; cambiar: (f: (p: Parametros) => Parametros) => void;
}) {
  const dia = calc.dias[tipo];
  const [hora, setHora] = useState(13);
  const [play, setPlay] = useState(true);
  const [pieza, setPieza] = useState<Pieza | null>(null);
  const ultimo = useRef<number | null>(null);
  const contenedor = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);

  // Pause the clock while the diagram is off screen or the tab is hidden: nobody is watching.
  useEffect(() => {
    const el = contenedor.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const o = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.05 });
    o.observe(el);
    return () => o.disconnect();
  }, []);
  useEffect(() => {
    if (!play || !visible) { ultimo.current = null; return; }
    let id = 0;
    const paso = (t: number) => {
      if (ultimo.current != null) setHora(h => (h + (t - ultimo.current!) / 1000 * 1.25) % 24); // one hour every 0.8 s
      ultimo.current = t;
      id = requestAnimationFrame(paso);
    };
    id = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(id);
  }, [play, visible]);

  const idx = Math.min(dia.pasos.length - 1, Math.floor(hora / DT));
  const x = dia.pasos[idx];
  const horas = dia.pasos.map(s => s.hora);
  const bandas = useMemo(() => bandasLena(dia), [dia]);
  const consejos = useMemo(() => diagnostico(p, calc), [p, calc]);
  const t = calc.tempo;

  return (
    <div className="space-y-5">
      {/* Controls */}
      <div className="flex flex-wrap items-center gap-2">
        <Selector valor={tipo} onChange={setTipo} opciones={TIPOS.map(d => { const I = ICONO_DIA[d.id]; return { id: d.id, nombre: <><I className="h-4 w-4" />{d.corto}</> }; })} />
        <Selector valor={p.configuracion} onChange={v => cambiar(q => ({ ...q, configuracion: v }))}
          opciones={[{ id: 'paralelo', nombre: 'En paralelo' }, { id: 'serie', nombre: 'En serie' }]} />
        <div className="ml-auto flex items-center gap-2">
          <button type="button" onClick={() => setPlay(v => !v)} aria-label={play ? 'Pausar el día' : 'Reproducir el día'}
            className="grid h-10 w-10 place-items-center rounded-full bg-slate-900 text-white shadow hover:bg-slate-700">
            {play ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          </button>
          <span className="w-14 font-mono text-lg font-black tabular-nums text-slate-900">{horaTexto(hora)}</span>
        </div>
      </div>
      <input type="range" min={0} max={23.99} step={DT} value={hora} aria-label="Hora del día"
        onChange={e => { setPlay(false); setHora(Number(e.target.value)); }} className="w-full cursor-pointer accent-orange-500" />

      {/* The diagram */}
      {/* On a phone the drawing keeps a readable size and scrolls sideways. */}
      <div ref={contenedor} className="overflow-x-auto rounded-3xl border border-slate-200 bg-slate-900 shadow-lg">
        <div className="min-w-[620px]"><Esquema p={p} paso={x} tipo={tipo} seleccion={pieza} onSeleccion={k => setPieza(v => v === k ? null : k)} /></div>
      </div>
      {pieza ? (
        <Aviso tono="sky" icono={<Lightbulb className="h-4 w-4" />}>
          <b>{TEXTOS_PIEZA[pieza].titulo}.</b> {TEXTOS_PIEZA[pieza].texto}
        </Aviso>
      ) : (
        <p className="text-center text-xs text-slate-500">Pulsa cualquier pieza del dibujo para ver cómo funciona. Arrastra la barra para moverte por el día.</p>
      )}

      {/* This moment */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
        <Momento icono={<Sun className="h-4 w-4" />} etiqueta="Sol" valor={x.solar} unidad="kW" color="text-amber-600" />
        <Momento icono={<Zap className="h-4 w-4" />} etiqueta="A la aerotermia" valor={x.aeroElec} unidad="kW" color="text-yellow-600" />
        <Momento icono={<Gauge className="h-4 w-4" />} etiqueta={`Calor del sol${x.aeroCalor > 0.05 ? ` · COP ${fmt(x.copEf, 1)}` : ''}`} valor={x.aeroCalor} unidad="kW" color="text-emerald-600" />
        <Momento icono={<Flame className="h-4 w-4" />} etiqueta="Calor de la leña" valor={x.lenaAgua + x.lenaSala} unidad="kW" color="text-orange-600" />
        <Momento icono={<Droplets className="h-4 w-4" />} etiqueta="Depósito arriba / abajo" valor={x.tArriba} d={0} unidad={`/ ${fmt(x.tAbajo)} °C`} color="text-rose-600" />
        <Momento icono={<Thermometer className="h-4 w-4" />} etiqueta={`Casa (quiere ${fmt(x.consigna, 1)})`} valor={x.tCasa} d={1} unidad="°C" color="text-violet-600" />
        <Momento icono={<CloudSun className="h-4 w-4" />} etiqueta="Fuera" valor={x.tExt} d={1} unidad="°C" color="text-sky-600" />
      </div>

      {/* The day */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Tarjeta titulo="Temperaturas del día" icono={<Thermometer className="h-4 w-4" />}>
          <GraficaDia horas={horas} unidad="°C" marcador={hora} bandas={bandas} onHora={h => { setPlay(false); setHora(h); }}
            series={[
              { nombre: 'Depósito arriba', valores: dia.pasos.map(s => s.tArriba), color: C('rose-500') },
              { nombre: 'Depósito abajo', valores: dia.pasos.map(s => s.tAbajo), color: C('sky-500') },
              { nombre: 'Casa', valores: dia.pasos.map(s => s.tCasa), color: C('violet-600'), ancho: 3.2 },
              { nombre: 'Consigna', valores: dia.pasos.map(s => s.consigna), color: C('violet-300'), discontinua: true },
              { nombre: 'Fuera', valores: dia.pasos.map(s => s.tExt), color: C('slate-500') },
            ]} />
        </Tarjeta>
        <Tarjeta titulo="Potencias del día" icono={<Zap className="h-4 w-4" />}>
          <GraficaDia horas={horas} unidad="kW" marcador={hora} bandas={bandas} onHora={h => { setPlay(false); setHora(h); }}
            series={[
              { nombre: 'Sol', valores: dia.pasos.map(s => s.solar), color: C('amber-400'), area: true },
              { nombre: 'Calor del sol (aerotermia)', valores: dia.pasos.map(s => s.aeroCalor), color: C('emerald-500'), area: true },
              { nombre: 'Calor de la leña', valores: dia.pasos.map(s => s.lenaAgua + s.lenaSala), color: C('orange-500'), area: true },
              { nombre: 'Radiadores', valores: dia.pasos.map(s => s.radiadores), color: C('rose-500') },
              { nombre: 'Pérdidas de la casa', valores: dia.pasos.map(s => s.perdidas), color: C('slate-500'), discontinua: true },
            ]} />
        </Tarjeta>
      </div>

      <div className="grid grid-cols-2 gap-2 md:grid-cols-3 xl:grid-cols-6">
        <Indicador tono="orange" etiqueta="Estufa encendida" valor={dia.lenaHoras} d={1} unidad="h" nota={`${fmt(dia.encendidos)} encendido${dia.encendidos === 1 ? '' : 's'}`} />
        <Indicador tono="amber" etiqueta="Leña quemada" valor={dia.lenaKg} unidad="kg" nota={`${fmt(dia.lenaCalorKwh)} kWh de calor`} />
        <Indicador tono="emerald" etiqueta="Calor del sol" valor={dia.aeroCalorKwh} unidad="kWh" nota={`con ${fmt(dia.aeroElecKwh, 1)} kWh eléctricos${dia.copMedio ? ` · COP ${fmt(dia.copMedio, 1)}` : ''}`} />
        <Indicador tono="slate" etiqueta="Sol que sobra" valor={dia.solarSobranteKwh} d={1} unidad="kWh" nota="no cabía en el depósito" />
        <Indicador tono="violet" etiqueta="Casa: mín. / media" valor={dia.tMin} d={1} unidad={`/ ${fmt(dia.tMedia, 1)} °C`} nota={`${fmt(dia.horasFrio, 1)} h más de 1 °C por debajo`} />
        <Indicador tono="sky" etiqueta="El sol cubre" valor={dia.cubreSol * 100} unidad="%" nota="del calor de este día" />
      </div>

      {/* Three days side by side, and the season */}
      <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
        <Tarjeta titulo="De dónde sale el calor, cada tipo de día" icono={<Flame className="h-4 w-4" />}>
          <BarrasApiladas unidad="kWh" filas={TIPOS.map(d => ({
            nombre: <button type="button" onClick={() => setTipo(d.id)} className={cn('hover:underline', tipo === d.id && 'text-orange-700')}>{d.nombre}</button>,
            partes: [
              { nombre: 'Sol (aerotermia)', valor: calc.dias[d.id].aeroCalorKwh, color: C('emerald-500') },
              { nombre: 'Leña', valor: calc.dias[d.id].lenaCalorKwh, color: C('orange-500') },
            ],
            nota: `${fmt(calc.dias[d.id].lenaHoras, 1)} h de estufa · ${fmt(calc.dias[d.id].lenaKg)} kg de leña · casa entre ${fmt(calc.dias[d.id].tMin, 1)} y ${fmt(calc.dias[d.id].tMax, 1)} °C`,
          }))} />
          <div className="mt-3 flex flex-wrap gap-3 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />Sol, con la aerotermia</span>
            <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-orange-500" />Leña del bosque</span>
          </div>
        </Tarjeta>
        <Tarjeta titulo={`Un invierno entero (${t.dias} días)`} icono={<Snowflake className="h-4 w-4" />}>
          <div className="grid grid-cols-2 gap-2">
            <Indicador tono="amber" etiqueta="Leña" valor={t.lenaKg / 1000} d={1} unidad="t" nota={`unos ${fmt(t.lenaKg / 450)} estéreos de leña seca`} />
            <Indicador tono="orange" etiqueta="Horas de estufa" valor={t.lenaHoras} unidad="h" nota={`${fmt(t.lenaHoras / t.dias, 1)} h al día de media`} />
            <Indicador tono="emerald" etiqueta="Calor del sol" valor={t.aeroCalorKwh} unidad="kWh" nota={`${fmt(t.calorUtilKwh ? t.aeroCalorKwh / t.calorUtilKwh * 100 : 0)} % del total`} />
            <Indicador tono="slate" etiqueta="Calor total" valor={t.calorUtilKwh} unidad="kWh" nota={`gasóleo equivalente: ${fmt(t.calorUtilKwh / 8.8)} L`} />
          </div>
          <p className="mt-2 text-xs text-slate-500">Mezcla de días: {TIPOS.map(d => `${fmt(p.clima[d.id].dias)} % ${d.corto.toLowerCase()}`).join(', ')}. Se cambia en la pestaña Técnico.</p>
        </Tarjeta>
      </div>

      {consejos.length > 0 && (
        <Tarjeta titulo="Lo que dice la simulación" icono={<Lightbulb className="h-4 w-4" />}>
          <ul className="space-y-2">
            {consejos.map((c, i) => (
              <li key={i} className={cn('flex gap-2 rounded-2xl px-3 py-2 text-sm leading-snug', c.tono === 'bien' ? 'bg-emerald-50 text-emerald-900' : c.tono === 'aviso' ? 'bg-amber-50 text-amber-900' : 'bg-sky-50 text-sky-900')}>
                <span aria-hidden className="mt-0.5">{c.tono === 'bien' ? '✓' : c.tono === 'aviso' ? '!' : '→'}</span><span>{c.texto}</span>
              </li>
            ))}
          </ul>
        </Tarjeta>
      )}
    </div>
  );
}

function Momento({ icono, etiqueta, valor, unidad, color, d = 1 }: { icono: ReactNode; etiqueta: string; valor: number; unidad: string; color: string; d?: number }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white px-3 py-2">
      <div className={cn('flex items-center gap-1 text-[11px] font-bold', color)}>{icono}<span className="truncate text-slate-500">{etiqueta}</span></div>
      <div className="text-lg font-black text-slate-900"><Cifra valor={valor} d={d} /> <span className="text-xs font-bold text-slate-500">{unidad}</span></div>
    </div>
  );
}

export type Consejo = { tono: 'bien' | 'aviso' | 'idea'; texto: string };

/** What the simulation teaches about this design, in plain words. */
export function diagnostico(p: Parametros, calc: Calculo): Consejo[] {
  const r: Consejo[] = [];
  const sol = calc.dias.soleado, nub = calc.dias.nublado, frio = calc.dias.frio;
  const utilPorLitro = kwhPorGrado(1) * Math.max(5, p.deposito.tParo - p.deposito.tMinUtil);
  // The night
  const noche = (d: ResultadoDia) => d.pasos.filter(x => x.hora >= p.lena.hasta || x.hora < p.solar.amanecer + 2)
    .reduce((s, x) => s + Math.max(0, x.perdidas - x.ganancias) * DT, 0);
  const pideNoche = noche(nub);
  const guarda = p.deposito.litros * utilPorLitro;
  if (pideNoche > guarda * 1.1) {
    const litros = Math.ceil(pideNoche / utilPorLitro / 100) * 100;
    r.push({ tono: 'aviso', texto: `La noche de un día nublado pide unos ${fmt(pideNoche)} kWh y el depósito de ${fmt(p.deposito.litros)} L guarda ${fmt(guarda)} kWh útiles (de ${fmt(p.deposito.tParo)} a ${fmt(p.deposito.tMinUtil)} °C). Por eso la casa se enfría de madrugada${sol.tMin < p.confort.noche - 0.5 ? ` (hasta ${fmt(Math.min(sol.tMin, nub.tMin), 1)} °C)` : ''}. Con unos ${fmt(litros)} L pasaría la noche sin volver a encender, o mejorando el aislamiento.` });
  }
  if (p.deposito.litros < 40 * p.lena.potencia) {
    r.push({ tono: 'idea', texto: `Para una estufa de ${fmt(p.lena.potencia)} kW se suele recomendar un depósito de ${fmt(Math.round(40 * p.lena.potencia / 100) * 100)}–${fmt(Math.round(50 * p.lena.potencia / 100) * 100)} L (40–50 L por kW): así una carga completa de leña cabe entera, la estufa quema a tope (más limpia) y se enciende menos veces.` });
  }
  if (sol.solarSobranteKwh > 2) {
    r.push({ tono: 'idea', texto: `Un día de sol sobran ${fmt(sol.solarSobranteKwh, 1)} kWh eléctricos que la aerotermia convertiría en unos ${fmt(sol.solarSobranteKwh * Math.max(2, sol.copMedio || p.aero.cop))} kWh de calor: el depósito ya está a ${fmt(p.aero.tMax)} °C abajo o la casa no pide más. Un depósito mayor${p.configuracion === 'paralelo' ? ', la conexión en serie' : ''} o subir la temperatura máxima de la aerotermia los aprovecharía.` });
  } else if (sol.aeroCalorKwh > 5) {
    r.push({ tono: 'bien', texto: `Un día de sol la aerotermia aprovecha casi todo el sol disponible: ${fmt(sol.aeroCalorKwh)} kWh de calor con ${fmt(sol.aeroElecKwh, 1)} kWh eléctricos.` });
  }
  const est = estancias(p, p.clima.frio.min);
  const corto = est.filter(e => e.estado === 'corto'), conLena = est.filter(e => e.estado === 'lena');
  if (conLena.length + corto.length > 0) {
    r.push({ tono: 'idea', texto: `En la noche más fría (${fmt(p.clima.frio.min)} °C), con agua a ${fmt(p.aero.tMax)} °C solo de la aerotermia, ${conLena.length + corto.length} de ${est.length} radiadores se quedan cortos: necesitan el agua más caliente de la leña${corto.length ? `, y ${corto.length} (${corto.map(e => e.estancia).slice(0, 3).join(', ')}) no llegan ni con ella` : ''}. Radiadores más grandes o aislar dejarían trabajar más a la aerotermia.` });
  }
  const H = perdidas(p).total / 1000;
  const carga = H * (consignaMax(p) - p.clima.frio.min);
  if (p.lena.potencia * 0.95 < carga) r.push({ tono: 'aviso', texto: `En la ola de frío la casa pierde hasta ${fmt(carga, 1)} kW y la estufa da ${fmt(p.lena.potencia)} kW: no llega sola. Aislar o una estufa mayor.` });
  if (p.aero.termica > carga * 1.6) r.push({ tono: 'idea', texto: `La aerotermia de ${fmt(p.aero.termica)} kW es grande para esta casa (pierde ${fmt(carga, 1)} kW en lo peor). Una más pequeña costaría menos, aunque una grande aprovecha mejor un mediodía de sol corto.` });
  const elecMax = p.aero.termica / p.aero.cop;
  const libreMax = p.solar.invierno * (1 - Math.min(1, p.solar.reserva / Math.max(1, p.solar.invierno * p.solar.horas)));
  if (elecMax < libreMax * 0.8) r.push({ tono: 'idea', texto: `Al mediodía quedan unos ${fmt(libreMax, 1)} kW de sol libres y la aerotermia solo consume ${fmt(elecMax, 1)} kW: una máquina algo mayor aprovecharía ese pico.` });
  if (frio.horasFrio > 1.5) r.push({ tono: 'aviso', texto: `En la ola de frío la casa pasa ${fmt(frio.horasFrio, 1)} h más de un grado por debajo de lo que quieres. Alargar el horario de la estufa, un depósito mayor o aislar lo arreglan.` });
  if (calc.tempo.calorUtilKwh > 0) {
    const pct = calc.tempo.aeroCalorKwh / calc.tempo.calorUtilKwh * 100;
    r.push({ tono: 'bien', texto: `En todo el invierno el sol pone el ${fmt(pct)} % del calor y la leña el resto: unas ${fmt(calc.tempo.lenaKg / 1000, 1)} toneladas. Ni una gota de gasóleo: el generador diésel no se toca para calentar la casa.` });
  }
  r.push({ tono: 'aviso', texto: 'Sin red eléctrica, las bombas de circulación y la centralita deben ir a las baterías, y la hidroestufa debe tener válvula de descarga térmica: si con la estufa encendida se para la bomba, el agua puede hervir.' });
  return r;
}

function consignaMax(p: Parametros) {
  const m2 = p.radiadores.reduce((s, r) => s + r.m2, 0) || 1;
  return p.radiadores.reduce((s, r) => s + r.consigna * r.m2, 0) / m2;
}
