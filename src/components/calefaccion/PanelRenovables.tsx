import type { ReactNode } from 'react';
import { Leaf, ShieldCheck, Coins, TreePine, Sun, Flame, Users, TriangleAlert, Mountain } from 'lucide-react';
import { Tarjeta, Aviso } from './ui';
import { alternativas, costeRenovable, euros, fmt, type Economia, type Parametros } from './modelo';
import type { Calculo } from './estado';

const C = (c: string) => `var(--color-${c})`;

export default function PanelRenovables({ p, calc, eco }: { p: Parametros; calc: Calculo; eco: Economia }) {
  const calor = calc.tempo.calorUtilKwh;
  const alts = alternativas(eco, p);
  const gas = alts.find(a => a.id === 'gasoleo')!;
  const litros = calor / (10 * 0.88);
  const anual = costeRenovable(eco, calc.tempo);
  return (
    <div className="space-y-5">
      <div className="grid gap-4 lg:grid-cols-2">
        <Tarjeta titulo="El ciclo de la leña: el carbono da la vuelta" icono={<TreePine className="h-4 w-4 text-emerald-700" />}>
          <CicloCarbono />
          <p className="mt-2 text-sm leading-snug text-slate-600">El árbol toma CO₂ del aire para crecer; al quemar su leña, ese mismo CO₂ vuelve al aire, y los árboles que siguen creciendo lo recogen otra vez. Si se corta menos de lo que el bosque crece cada año, el ciclo se cierra. El gasóleo, en cambio, saca a la superficie carbono enterrado hace millones de años: cada litro suma CO₂ nuevo al aire.</p>
        </Tarjeta>
        <Tarjeta titulo="El sol, multiplicado por tres" icono={<Sun className="h-4 w-4 text-amber-500" />}>
          <Multiplicador cop={p.aero.cop} />
          <p className="mt-2 text-sm leading-snug text-slate-600">La aerotermia no «quema» la electricidad: la usa para mover calor que ya está en el aire, incluso a varios grados bajo cero. Con un COP de {fmt(p.aero.cop, 1)}, cada kWh solar se convierte en {fmt(p.aero.cop, 1)} kWh de calor. Y como la electricidad sale de nuestros paneles, ese calor no cuesta nada al usarlo.</p>
        </Tarjeta>
      </div>

      <Tarjeta titulo="Frente a la calefacción con combustibles fósiles" icono={<Leaf className="h-4 w-4 text-emerald-600" />}>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          <Ventaja icono={<Coins className="h-5 w-5" />} titulo="Coste estable y bajo" color="bg-amber-100 text-amber-800">
            Este invierno simulado pediría unos {fmt(litros)} litros de gasóleo, {euros(gas.euroKwh * calor)}, al precio que marque el mercado ese año. Con sol y leña propia, unos {euros(anual.total)} al año, y no dependen de ninguna guerra ni de ningún precio internacional.
          </Ventaja>
          <Ventaja icono={<ShieldCheck className="h-5 w-5" />} titulo="Autonomía" color="bg-sky-100 text-sky-800">
            Sin red eléctrica y sin camión cisterna: el combustible está en el bosque y en el tejado. Si un invierno no llega el gasóleo o se dispara su precio, la casa sigue caliente. El generador diésel queda para emergencias.
          </Ventaja>
          <Ventaja icono={<Leaf className="h-5 w-5" />} titulo="Sin CO₂ fósil" color="bg-emerald-100 text-emerald-800">
            Una caldera de gasóleo emitiría unas {fmt(gas.co2Kwh * calor / 1000, 1)} toneladas de CO₂ cada invierno para calentar esta casa. El sol no emite al funcionar y la leña de un bosque bien gestionado devuelve el carbono que tomó.
          </Ventaja>
          <Ventaja icono={<Mountain className="h-5 w-5" />} titulo="Un bosque más sano" color="bg-lime-100 text-lime-800">
            Sacar la leña muerta, aclarar y podar quita combustible al monte: menos riesgo de incendio y árboles que crecen mejor. La calefacción se convierte en una razón para cuidar el bosque.
          </Ventaja>
          <Ventaja icono={<Users className="h-5 w-5" />} titulo="Dinero que se queda" color="bg-violet-100 text-violet-800">
            España importa casi todo el petróleo y el gas que consume. Lo que se paga por la leña, el corte y el mantenimiento se queda en la comarca, en empleo local.
          </Ventaja>
          <Ventaja icono={<Flame className="h-5 w-5" />} titulo="Dos fuentes que se cubren" color="bg-orange-100 text-orange-800">
            El sol rinde en los días despejados, que en el campo de Madrid son los de heladas; la leña cubre los nublados y las noches. El depósito de inercia une a las dos y guarda su calor.
          </Ventaja>
        </div>
      </Tarjeta>

      <Tarjeta titulo="Lo que hay que hacer bien" icono={<TriangleAlert className="h-4 w-4 text-amber-600" />}>
        <div className="grid gap-2 md:grid-cols-2">
          <Aviso tono="amber"><b>Leña seca.</b> Cortada al menos un año antes, partida y a cubierto, con menos del 20 % de humedad. La leña verde da la mitad de calor, ensucia la chimenea y echa humo.</Aviso>
          <Aviso tono="amber"><b>Humo y partículas.</b> La combustión de leña emite partículas finas. Una estufa moderna (Ecodiseño), quemando a buena potencia y con un depósito que guarde el calor, emite mucho menos que una chimenea abierta o que una estufa quemando al ralentí.</Aviso>
          <Aviso tono="amber"><b>No cortar más de lo que crece.</b> Unas {fmt(calc.tempo.lenaKg / 1000, 1)} t al año. Conviene saber cuánta madera crece cada año en el bosque para no pasarse.</Aviso>
          <Aviso tono="amber"><b>Trabajo.</b> Cortar, partir, apilar y cargar la estufa son horas cada invierno. Aislar la casa es la forma de que sean menos.</Aviso>
        </div>
      </Tarjeta>
    </div>
  );
}

function Ventaja({ icono, titulo, color, children }: { icono: ReactNode; titulo: string; color: string; children: ReactNode }) {
  return (
    <div className="cr-aparecer rounded-3xl border border-slate-200 bg-white p-4">
      <div className={`mb-2 inline-grid h-10 w-10 place-items-center rounded-2xl ${color}`}>{icono}</div>
      <div className="text-base font-black text-slate-900">{titulo}</div>
      <p className="mt-1 text-sm leading-snug text-slate-600">{children}</p>
    </div>
  );
}

function CicloCarbono() {
  const r = 82;
  return (
    <svg viewBox="0 0 360 240" className="h-auto w-full" role="img" aria-label="Ciclo del carbono de la leña: árbol, leña, estufa, CO₂ y otra vez árbol">
      <rect width={360} height={240} rx={20} fill={C('emerald-50')} />
      <circle cx={180} cy={120} r={r} fill="none" stroke={C('emerald-200')} strokeWidth={10} />
      <circle cx={180} cy={120} r={r} fill="none" stroke={C('emerald-500')} strokeWidth={4} strokeDasharray="10 16" className="cr-agua-flujo" style={{ animationDuration: '2.4s' }} />
      {[0, 1, 2, 3, 4, 5].map(i => (
        <g key={i} className="cr-orbita" style={{ animationDelay: `${-i * 1.5}s`, transformOrigin: '180px 120px' }}>
          <circle cx={180} cy={120 - r} r={5} fill={C('slate-500')} />
        </g>
      ))}
      <g transform="translate(180 30)"><path d="M0 -14 L14 12 L-14 12Z" fill={C('emerald-700')} /><rect x={-3} y={12} width={6} height={8} fill={C('amber-800')} /></g>
      <text x={180} y={70} textAnchor="middle" fontSize={12} fontWeight={800} fill={C('emerald-900')}>El árbol crece</text>
      <g transform="translate(272 128)">{[[0, 0], [12, 0], [6, -10]].map(([x, y], i) => <g key={i}><circle cx={x} cy={y} r={6} fill={C('amber-800')} /><circle cx={x} cy={y} r={2.4} fill={C('amber-300')} /></g>)}</g>
      <text x={300} y={156} textAnchor="middle" fontSize={12} fontWeight={800} fill={C('amber-900')}>Leña seca</text>
      <g transform="translate(180 210)"><rect x={-16} y={-14} width={32} height={24} rx={4} fill={C('stone-800')} /><path d="M-6 6 C -8 -2, 0 -4, -2 -10 C 6 -4, 8 0, 6 6Z" fill={C('orange-500')} className="cr-llama" /></g>
      <text x={180} y={182} textAnchor="middle" fontSize={12} fontWeight={800} fill={C('orange-900')}>Calor en casa</text>
      <g transform="translate(70 120)"><circle r={18} fill={C('slate-200')} /><text y={5} textAnchor="middle" fontSize={12} fontWeight={900} fill={C('slate-700')}>CO₂</text></g>
      <text x={70} y={156} textAnchor="middle" fontSize={12} fontWeight={800} fill={C('slate-700')}>vuelve al aire</text>
    </svg>
  );
}

function Multiplicador({ cop }: { cop: number }) {
  const n = Math.max(1, Math.round(cop));
  return (
    <svg viewBox="0 0 360 200" className="h-auto w-full" role="img" aria-label={`Un kWh solar se convierte en ${fmt(cop, 1)} kWh de calor`}>
      <rect width={360} height={200} rx={20} fill={C('amber-50')} />
      <g transform="translate(50 100)"><circle r={26} fill={C('yellow-300')} /><g className="cr-rayos">{Array.from({ length: 10 }, (_, i) => <line key={i} x1={0} y1={-32} x2={0} y2={-42} stroke={C('amber-400')} strokeWidth={4} strokeLinecap="round" transform={`rotate(${i * 36})`} />)}</g></g>
      <text x={50} y={168} textAnchor="middle" fontSize={13} fontWeight={900} fill={C('amber-900')}>1 kWh</text>
      <path d="M90 100 H 150" stroke={C('yellow-500')} strokeWidth={5} strokeDasharray="8 7" className="cr-electricidad" />
      <g transform="translate(180 100)"><rect x={-30} y={-26} width={60} height={52} rx={8} fill="white" stroke={C('slate-400')} strokeWidth={2} /><circle r={15} fill={C('slate-200')} />
        <g className="cr-ventilador">{[0, 120, 240].map(a => <path key={a} d="M0 0 C 4 -4, 11 -6, 13 -1 C 9 2, 4 1, 0 0Z" fill={C('slate-600')} transform={`rotate(${a})`} />)}</g></g>
      <text x={180} y={150} textAnchor="middle" fontSize={11} fontWeight={800} fill={C('slate-600')}>+ {fmt(cop - 1, 1)} kWh del aire</text>
      {Array.from({ length: 3 }, (_, i) => <path key={i} d={`M${150 + i * 22} 40 q 6 8 0 16`} stroke={C('sky-400')} strokeWidth={2.5} fill="none" className="cr-calor" style={{ animationDelay: `${i * 0.3}s` }} />)}
      <path d="M215 100 H 262" stroke={C('orange-500')} strokeWidth={5} strokeDasharray="8 7" className="cr-agua-flujo" />
      <g transform="translate(300 100)">{Array.from({ length: n }, (_, i) => <rect key={i} x={-26 + i * (52 / n)} y={-20} width={52 / n - 4} height={40} rx={3} fill={C('orange-400')} className="cr-latido" style={{ animationDelay: `${i * 0.2}s` }} />)}</g>
      <text x={300} y={168} textAnchor="middle" fontSize={13} fontWeight={900} fill={C('orange-900')}>{fmt(cop, 1)} kWh de calor</text>
    </svg>
  );
}
