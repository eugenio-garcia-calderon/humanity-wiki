import type { KeyboardEvent, ReactNode } from 'react';
import { colorTemp, fmt, horaTexto, type Parametros, type Paso, type TipoDia } from './modelo';

// ============================================================================
// THE ANIMATED DIAGRAM OF THE SYSTEM (2026-12-11)
// ============================================================================
// One SVG that draws the state of one moment of the simulated day: the sky and the sun (or the clouds,
// or the night), the solar field, the batteries, the heat pump with its fan, the buffer tank with its
// two layers of water coloured by temperature, the wood stove with flames and smoke, the radiators
// glowing by how much they give, the heat leaving through walls and roof, and the pipes with water
// flowing at a speed that follows the power. Two layouts: in parallel and in series.
//
// Colours: Tailwind palette variables and HSL computed from temperatures; never fixed hex values.
// Animations are CSS (keyframes in CalefaccionRenovable.tsx, prefixed «cr-»), so a paused clock still
// shows the water moving: the hour is the state, the motion is the flow.

export type Pieza = 'solar' | 'baterias' | 'aerotermia' | 'deposito' | 'estufa' | 'radiadores' | 'casa' | 'generador' | 'bosque';

type Props = {
  p: Parametros; paso: Paso; tipo: TipoDia; seleccion?: Pieza | null; onSeleccion?: (x: Pieza) => void;
};

const V = (c: string) => `var(--color-${c})`;

export default function Esquema({ p, paso, tipo, seleccion, onSeleccion }: Props) {
  const h = paso.hora;
  const { amanecer, anochecer } = p.solar;
  const deDia = h > amanecer - 0.4 && h < anochecer + 0.4;
  const alturaSol = Math.max(0, Math.sin(Math.PI * (h - amanecer) / (anochecer - amanecer)));
  const nublado = tipo !== 'soleado';
  // The sky: deep night → dawn → day; grey on cloudy days
  const luz = deDia ? Math.min(1, alturaSol * 1.6 + 0.15) : 0;
  const cielo1 = nublado ? `hsl(215 ${10 + 12 * luz}% ${14 + 58 * luz}%)` : `hsl(${215 - 10 * luz} ${45 + 35 * luz}% ${12 + 66 * luz}%)`;
  const cielo2 = nublado ? `hsl(215 10% ${20 + 60 * luz}%)` : `hsl(200 ${45 + 30 * luz}% ${18 + 66 * luz}%)`;
  // Dawn and dusk: an orange glow on the horizon that fades as the sun climbs
  const alba = deDia && !nublado ? Math.max(0, 1 - alturaSol * 2.2) : 0;
  const solX = 70 + (Math.max(amanecer, Math.min(anochecer, h)) - amanecer) / (anochecer - amanecer) * 400;
  const solY = 230 - 175 * alturaSol;

  const lenaKw = paso.lenaAgua + paso.lenaSala;
  const encendida = paso.lena;
  const bomba = paso.aeroCalor > 0.05;
  const radKw = paso.radiadores;
  const serie = p.configuracion === 'serie';
  const n = Math.min(12, p.radiadores.length);
  const potRad = p.radiadores.reduce((s, r) => s + r.potencia, 0) / 1000;
  const brillo = potRad > 0 ? Math.min(1, radKw / potRad) : 0;
  const tCasaColor = `hsl(${Math.max(10, Math.min(210, 210 - (paso.tCasa - 12) * 18))} 70% 96%)`;
  const perdidaRel = Math.min(1, paso.perdidas / 12);

  const flujo = (kw: number, base = 1.6) => kw > 0.05 ? { animationDuration: `${Math.max(0.35, base * 6 / (2 + kw))}s` } : { animationPlayState: 'paused' as const, opacity: 0.35 };
  const sel = (x: Pieza) => ({
    role: 'button' as const, tabIndex: 0, 'aria-label': ETIQUETAS[x], style: { cursor: 'pointer' },
    onClick: () => onSeleccion?.(x), onKeyDown: (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSeleccion?.(x); } },
    className: seleccion === x ? 'cr-seleccion' : 'cr-pieza',
  });

  // Radiator positions: two rows inside the house
  const posRad = Array.from({ length: n }, (_, i) => {
    const fila = i < Math.ceil(n / 2) ? 0 : 1;
    const enFila = fila === 0 ? Math.ceil(n / 2) : n - Math.ceil(n / 2);
    const k = fila === 0 ? i : i - Math.ceil(n / 2);
    return { x: 800 + (k + 0.5) * (250 / Math.max(1, enFila)) - 17, y: fila === 0 ? 288 : 408 };
  });
  const tImp = paso.tImpulsion;
  const tRet = Math.max(paso.tCasa + 3, tImp - 10);

  return (
    <svg viewBox="0 0 1100 600" className="block h-auto w-full select-none" role="img"
      aria-label={`Esquema de la calefacción a las ${horaTexto(h)}: casa a ${fmt(paso.tCasa, 1)} grados, fuera ${fmt(paso.tExt, 1)}, depósito a ${fmt(paso.tArriba)} grados${encendida ? ', estufa encendida' : ''}${bomba ? ', aerotermia funcionando' : ''}.`}>
      <defs>
        <linearGradient id="cr-cielo" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: cielo1, transition: 'stop-color 0.6s' }} />
          <stop offset="0.55" style={{ stopColor: alba > 0 ? `color-mix(in oklab, ${cielo2}, hsl(32 85% 72%) ${(alba * 35).toFixed(0)}%)` : cielo2, transition: 'stop-color 0.6s' }} />
          <stop offset="1" style={{ stopColor: alba > 0 ? `color-mix(in oklab, ${cielo2}, hsl(28 90% 66%) ${(alba * 80).toFixed(0)}%)` : cielo2, transition: 'stop-color 0.6s' }} />
        </linearGradient>
        <linearGradient id="cr-agua" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: colorTemp(paso.tArriba), transition: 'stop-color 0.4s' }} />
          <stop offset="0.5" style={{ stopColor: colorTemp((paso.tArriba + paso.tAbajo) / 2), transition: 'stop-color 0.4s' }} />
          <stop offset="1" style={{ stopColor: colorTemp(paso.tAbajo), transition: 'stop-color 0.4s' }} />
        </linearGradient>
        <radialGradient id="cr-sol">
          <stop offset="0" style={{ stopColor: V('yellow-200') }} />
          <stop offset="0.55" style={{ stopColor: V('amber-300') }} />
          <stop offset="1" style={{ stopColor: V('amber-400'), stopOpacity: 0 }} />
        </radialGradient>
        <radialGradient id="cr-fuego" cx="0.5" cy="0.9" r="0.8">
          <stop offset="0" style={{ stopColor: V('yellow-200') }} />
          <stop offset="0.45" style={{ stopColor: V('orange-400') }} />
          <stop offset="1" style={{ stopColor: V('red-600') }} />
        </radialGradient>
        <linearGradient id="cr-panel" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" style={{ stopColor: V('indigo-900') }} />
          <stop offset="1" style={{ stopColor: V('sky-800') }} />
        </linearGradient>
        <filter id="cr-brillo" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6" /></filter>
      </defs>

      {/* Sky, stars or sun, clouds */}
      <rect x={0} y={0} width={1100} height={600} fill="url(#cr-cielo)" />
      {!deDia && Array.from({ length: 26 }, (_, i) => (
        <circle key={i} cx={(i * 137) % 1080 + 10} cy={(i * 53) % 190 + 12} r={i % 3 === 0 ? 1.6 : 1} fill="white" className="cr-estrella" style={{ animationDelay: `${(i % 7) * 0.4}s` }} />
      ))}
      {!deDia && <g transform="translate(140 80)"><circle r={22} fill={V('slate-100')} /><circle r={20} cx={9} cy={-5} fill={cielo1} /></g>}
      {deDia && (
        <g transform={`translate(${solX} ${solY})`} style={{ transition: 'transform 0.5s linear' }} opacity={nublado ? 0.35 : 1}>
          <circle r={58} fill="url(#cr-sol)" />
          <g className="cr-rayos">{Array.from({ length: 12 }, (_, i) => <line key={i} x1={0} y1={-34} x2={0} y2={-48} stroke={V('amber-300')} strokeWidth={4} strokeLinecap="round" transform={`rotate(${i * 30})`} />)}</g>
          <circle r={24} fill={V('yellow-300')} />
        </g>
      )}
      {nublado && (
        <g opacity={deDia ? 0.95 : 0.5}>
          <Nube x={140} y={70} e={1.3} /><Nube x={390} y={52} e={1} retraso={3} /><Nube x={640} y={40} e={1.15} retraso={6} /><Nube x={900} y={62} e={0.9} retraso={1.5} />
          {tipo === 'frio' && Array.from({ length: 18 }, (_, i) => <circle key={i} cx={(i * 61) % 1080 + 20} cy={0} r={2.2} fill="white" className="cr-copo" style={{ animationDelay: `${(i % 9) * 0.55}s`, animationDuration: `${4 + (i % 4)}s` }} />)}
        </g>
      )}

      {/* Ground and forest */}
      <path d="M0 470 Q 300 455 600 470 T 1100 468 V600 H0Z" fill={tipo === 'frio' ? V('slate-200') : V('lime-800')} opacity={tipo === 'frio' ? 1 : 0.9} />
      <path d="M0 500 Q 400 488 800 505 T 1100 500 V600 H0Z" fill={tipo === 'frio' ? V('slate-100') : V('lime-700')} opacity={0.85} />
      <g {...sel('bosque')}>
        {[[20, 470, 1], [62, 476, 1.25], [108, 468, 0.9], [150, 480, 1.1], [30, 520, 1.2], [96, 530, 1], [168, 528, 1.3]].map(([x, y, e], i) => (
          <g key={i} transform={`translate(${x} ${y}) scale(${e})`}>
            <g className="cr-arbol" style={{ animationDelay: `${i * 0.3}s` }}>
              <rect x={-3} y={-8} width={6} height={14} fill={V('amber-900')} />
              <path d="M0 -62 L18 -22 L9 -22 L22 -6 L-22 -6 L-9 -22 L-18 -22Z" fill={tipo === 'frio' ? V('emerald-900') : V('emerald-800')} />
            </g>
          </g>
        ))}
        <text x={100} y={585} textAnchor="middle" fontSize={15} fontWeight={800} fill="white">Nuestro bosque</text>
      </g>

      {/* Solar field */}
      <g {...sel('solar')}>
        {[0, 1, 2].map(i => (
          <g key={i} transform={`translate(${230 + i * 78} ${300})`}>
            <line x1={18} y1={22} x2={18} y2={60} stroke={V('slate-500')} strokeWidth={4} />
            <line x1={52} y1={10} x2={52} y2={60} stroke={V('slate-500')} strokeWidth={4} />
            <path d="M0 30 L70 0 L72 14 L2 44Z" fill="url(#cr-panel)" stroke={V('slate-300')} strokeWidth={1.5} />
            <path d="M0 30 L70 0 L72 14 L2 44Z" fill={V('sky-300')} opacity={Math.min(0.75, paso.solar / Math.max(1, p.solar.invierno) * 0.8)} className="cr-reflejo" />
          </g>
        ))}
        <Etiqueta x={320} y={268} t={`Solar ${fmt(p.solar.pico)} kWp`} s={`ahora ${fmt(paso.solar, 1)} kW`} />
      </g>

      {/* Batteries and the house's electricity */}
      <g {...sel('baterias')}>
        <rect x={262} y={410} width={66} height={56} rx={8} fill={V('slate-700')} />
        {[0, 1, 2].map(i => <rect key={i} x={272 + i * 16} y={420} width={10} height={36} rx={2} fill={paso.reservaUsada > 0 ? V('emerald-400') : V('emerald-700')} className={paso.reservaUsada > 0 ? 'cr-carga' : undefined} style={{ animationDelay: `${i * 0.25}s` }} />)}
      </g>
      {/* Electric lines: panels → batteries → heat pump */}
      <path d="M345 360 V 400 H 300 V 410" fill="none" stroke={V('yellow-400')} strokeWidth={4} strokeDasharray="8 8" className="cr-electricidad" style={flujo(paso.solar)} />
      <path d="M328 440 H 380" fill="none" stroke={V('yellow-400')} strokeWidth={4} strokeDasharray="8 8" className="cr-electricidad" style={flujo(paso.aeroElec)} />

      {/* Diesel generator: resting */}
      <g {...sel('generador')}>
        <rect x={186} y={420} width={58} height={44} rx={6} fill={V('slate-400')} />
        <rect x={194} y={428} width={22} height={14} rx={2} fill={V('slate-600')} />
        <text x={215} y={482} textAnchor="middle" fontSize={11} fontWeight={700} fill={V('slate-100')}>diésel, parado</text>
      </g>

      {/* Heat pump outdoor unit */}
      <g {...sel('aerotermia')}>
        <rect x={380} y={408} width={92} height={62} rx={8} fill={V('slate-100')} stroke={V('slate-400')} strokeWidth={2} />
        <circle cx={412} cy={439} r={22} fill={V('slate-300')} />
        <g transform="translate(412 439)">
          <g className="cr-ventilador" style={bomba ? { animationDuration: `${Math.max(0.25, 1.6 - paso.aeroElec / 4)}s` } : { animationPlayState: 'paused' }}>
            {[0, 120, 240].map(a => <path key={a} d="M0 0 C 6 -6, 16 -8, 18 -2 C 12 2, 6 2, 0 0Z" fill={V('slate-600')} transform={`rotate(${a})`} />)}
          </g>
          <circle r={3.5} fill={V('slate-700')} />
        </g>
        <rect x={442} y={420} width={22} height={6} rx={2} fill={bomba ? V('emerald-500') : V('slate-400')} />
        <text x={453} y={448} textAnchor="middle" fontSize={11} fontWeight={800} fill={V('slate-700')}>COP</text>
        <text x={453} y={462} textAnchor="middle" fontSize={12} fontWeight={900} fill={bomba ? V('emerald-700') : V('slate-400')}>{bomba ? fmt(paso.copEf, 1) : '—'}</text>
        {bomba && Array.from({ length: 3 }, (_, i) => <path key={i} d="M372 430 q -8 6 0 12 q 8 6 0 12" fill="none" stroke={V('sky-300')} strokeWidth={2} className="cr-aire" style={{ animationDelay: `${i * 0.4}s` }} />)}
      </g>

      {/* The house */}
      <g {...sel('casa')}>
        <path d="M490 470 V 230 L 790 92 L 1088 230 V 470Z" fill={tCasaColor} stroke={V('stone-500')} strokeWidth={5} style={{ transition: 'fill 0.6s' }} />
        <path d="M470 236 L 790 80 L 1100 236" fill="none" stroke={V('red-800')} strokeWidth={14} strokeLinecap="round" strokeLinejoin="round" />
        <line x1={760} y1={250} x2={760} y2={470} stroke={V('stone-300')} strokeWidth={3} />
        <line x1={760} y1={360} x2={1088} y2={360} stroke={V('stone-300')} strokeWidth={3} />
      </g>
      {/* Heat escaping */}
      {[[480, 300, 180], [480, 410, 180], [1098, 300, 0], [1098, 410, 0], [640, 150, -115], [940, 150, -65]].map(([x, y, a], i) => (
        <g key={i} transform={`translate(${x} ${y}) rotate(${a})`} opacity={0.25 + 0.75 * perdidaRel}>
          <path d="M0 0 H 26 M 18 -7 L 27 0 L 18 7" fill="none" stroke={V('rose-500')} strokeWidth={2 + 4 * perdidaRel} strokeLinecap="round" strokeLinejoin="round" className="cr-perdida" style={{ animationDelay: `${i * 0.2}s` }} />
        </g>
      ))}
      <Etiqueta x={930} y={208} t={`Casa ${fmt(paso.tCasa, 1)} °C`} s={`quiere ${fmt(paso.consigna, 1)} · pierde ${fmt(paso.perdidas, 1)} kW`} grande />

      {/* Pipes. Parallel: heat pump → tank bottom; stove ↔ tank top; tank top → radiators → tank bottom.
          Series: radiators' return → heat pump → tank bottom; tank top → stove → radiators. */}
      {(() => {
        const ida = colorTemp(tImp), vuelta = colorTemp(tRet);
        const tubo = (d: string, color: string, kw: number, key: string) => (
          <g key={key}>
            <path d={d} fill="none" stroke={V('slate-500')} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" opacity={0.35} />
            <path d={d} fill="none" stroke={color} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" strokeDasharray="10 9" className="cr-agua-flujo" style={{ ...flujo(kw), transition: 'stroke 0.4s' }} />
          </g>
        );
        const radIda = 'M 600 300 H 640 V 262 H 1075';
        const radVuelta = 'M 1075 455 H 640 V 430 H 600';
        if (!serie) return <>
          {tubo('M 472 452 H 530 V 425 H 545', colorTemp(Math.min(p.aero.tMax, paso.tAbajo + 5)), paso.aeroCalor, 'a1')}
          {tubo('M 545 440 H 515 V 462 H 472', colorTemp(paso.tAbajo), paso.aeroCalor, 'a2')}
          {tubo('M 600 280 H 640 V 228 H 690 V 360', colorTemp(Math.max(paso.tArriba, encendida ? 75 : 0)), paso.lenaAgua, 'l1')}
          {tubo('M 705 360 V 240 H 650 V 410 H 600', colorTemp(paso.tAbajo), paso.lenaAgua, 'l2')}
          {tubo(radIda, ida, radKw, 'r1')}
          {tubo(radVuelta, vuelta, radKw, 'r2')}
        </>;
        return <>
          {tubo('M 472 452 H 530 V 425 H 545', colorTemp(Math.min(p.aero.tMax, tRet + 6)), paso.aeroCalor, 'a1')}
          {tubo('M 1075 455 H 515 V 462 H 472', vuelta, radKw + paso.aeroCalor, 'a2')}
          {tubo('M 600 300 H 680 V 360', colorTemp(paso.tArriba), radKw, 's1')}
          {tubo('M 715 360 V 262 H 1075', ida, radKw, 's2')}
        </>;
      })()}

      {/* Buffer tank */}
      <g {...sel('deposito')}>
        <rect x={540} y={246} width={64} height={214} rx={30} fill={V('slate-300')} />
        <rect x={546} y={252} width={52} height={202} rx={25} fill="url(#cr-agua)" />
        <rect x={546} y={252} width={52} height={202} rx={25} fill="none" stroke="white" strokeOpacity={0.5} strokeWidth={2} />
        <line x1={548} y1={353} x2={596} y2={353} stroke="white" strokeOpacity={0.5} strokeDasharray="3 4" />
        <text x={572} y={300} textAnchor="middle" fontSize={15} fontWeight={900} fill="white">{fmt(paso.tArriba)}°</text>
        <text x={572} y={410} textAnchor="middle" fontSize={15} fontWeight={900} fill="white">{fmt(paso.tAbajo)}°</text>
        <Etiqueta x={572} y={232} t={`Depósito ${fmt(p.deposito.litros)} L`} s="" />
      </g>

      {/* Wood hydro-stove with flue */}
      <g {...sel('estufa')}>
        <rect x={680} y={115} width={22} height={150} fill={V('slate-500')} />
        <rect x={676} y={102} width={30} height={14} rx={3} fill={V('slate-600')} />
        {encendida && Array.from({ length: 4 }, (_, i) => <circle key={i} cx={691} cy={96} r={9 + i * 3} fill={V('slate-300')} className="cr-humo" style={{ animationDelay: `${i * 0.7}s` }} />)}
        <rect x={662} y={355} width={64} height={100} rx={8} fill={V('stone-800')} />
        <rect x={672} y={372} width={44} height={44} rx={5} fill={encendida ? V('stone-900') : V('stone-700')} />
        {encendida && <g style={{ transformOrigin: '694px 414px', transform: `scale(${0.6 + 0.4 * Math.min(1, lenaKw / p.lena.potencia)})` }}>
          <ellipse cx={694} cy={406} rx={20} ry={14} fill="url(#cr-fuego)" filter="url(#cr-brillo)" opacity={0.9} />
          <path d="M682 414 C 680 400, 690 396, 688 384 C 696 392, 700 398, 698 404 C 702 400, 704 396, 703 390 C 710 400, 710 412, 706 414Z" fill="url(#cr-fuego)" className="cr-llama" />
          <path d="M688 414 C 688 406, 694 402, 694 396 C 698 402, 700 408, 698 414Z" fill={V('yellow-200')} className="cr-llama" style={{ animationDelay: '0.2s' }} />
        </g>}
        <rect x={668} y={425} width={52} height={6} rx={2} fill={V('stone-600')} />
        {encendida && Array.from({ length: 3 }, (_, i) => <path key={i} d={`M${740 + i * 8} 400 q 6 -8 0 -16 q -6 -8 0 -16`} fill="none" stroke={V('orange-400')} strokeWidth={2.5} strokeLinecap="round" className="cr-calor" style={{ animationDelay: `${i * 0.35}s` }} />)}
        <Etiqueta x={694} y={490} t={encendida ? `Leña: ${fmt(lenaKw, 1)} kW` : 'Leña: apagada'} s={`${fmt(p.lena.potencia)} kW · hidroestufa`} />
      </g>
      {/* Wood pile next to the house */}
      <g transform="translate(1010 500)">
        {[[0, 0], [16, 0], [32, 0], [8, -12], [24, -12], [16, -24]].map(([x, y], i) => <g key={i}><circle cx={x} cy={y} r={7} fill={V('amber-800')} /><circle cx={x} cy={y} r={3} fill={V('amber-300')} /></g>)}
      </g>

      {/* Radiators */}
      <g {...sel('radiadores')}>
        {posRad.map((r, i) => (
          <g key={i} transform={`translate(${r.x} ${r.y})`}>
            <rect x={-4} y={-4} width={42} height={38} rx={6} fill={colorTemp(tImp)} opacity={0.15 + 0.55 * brillo} filter="url(#cr-brillo)" style={{ transition: 'opacity 0.5s, fill 0.5s' }} />
            {Array.from({ length: 6 }, (_, k) => <rect key={k} x={k * 6} y={0} width={4.5} height={30} rx={2} fill={brillo > 0.02 ? colorTemp(tImp - 8) : V('slate-300')} style={{ transition: 'fill 0.5s' }} />)}
            {brillo > 0.05 && [0, 1].map(k => <path key={k} d={`M${10 + k * 14} -6 q 4 -6 0 -12 q -4 -6 0 -12`} fill="none" stroke={V('orange-300')} strokeWidth={2} strokeLinecap="round" className="cr-calor" style={{ animationDelay: `${(i + k) * 0.25}s`, opacity: brillo }} />)}
          </g>
        ))}
        <Etiqueta x={925} y={350} t={`${p.radiadores.length} radiadores · ${fmt(radKw, 1)} kW`} s={`agua a ${fmt(tImp)} °C`} />
      </g>

      {/* Outside thermometer and clock */}
      <g transform="translate(24 24)">
        <rect width={190} height={64} rx={16} fill="white" opacity={0.88} />
        <text x={16} y={28} fontSize={22} fontWeight={900} fill={V('slate-900')} className="tabular-nums">{horaTexto(h)}</text>
        <text x={16} y={50} fontSize={13} fontWeight={700} fill={V('slate-600')}>Fuera {fmt(paso.tExt, 1)} °C</text>
        <circle cx={160} cy={32} r={16} fill={deDia ? (nublado ? V('slate-300') : V('amber-300')) : V('indigo-300')} />
      </g>
    </svg>
  );
}

const ETIQUETAS: Record<Pieza, string> = {
  solar: 'Paneles solares', baterias: 'Baterías', aerotermia: 'Aerotermia', deposito: 'Depósito de inercia', estufa: 'Hidroestufa de leña',
  radiadores: 'Radiadores', casa: 'La casa', generador: 'Generador diésel', bosque: 'El bosque',
};

function Etiqueta({ x, y, t, s, grande }: { x: number; y: number; t: string; s?: string; grande?: boolean }) {
  const ancho = Math.max(t.length, (s || '').length * 0.85) * (grande ? 9.6 : 7.6) + 22;
  return (
    <g transform={`translate(${x} ${y})`} pointerEvents="none">
      <rect x={-ancho / 2} y={-17} width={ancho} height={s ? 40 : 24} rx={10} fill="white" opacity={0.92} />
      <text y={0} textAnchor="middle" fontSize={grande ? 17 : 13} fontWeight={900} fill={V('slate-900')}>{t}</text>
      {s && <text y={16} textAnchor="middle" fontSize={11} fontWeight={600} fill={V('slate-600')}>{s}</text>}
    </g>
  );
}

function Nube({ x, y, e = 1, retraso = 0 }: { x: number; y: number; e?: number; retraso?: number }): ReactNode {
  return (
    <g transform={`translate(${x} ${y}) scale(${e})`}>
      <g className="cr-nube" style={{ animationDelay: `-${retraso}s` }}>
        <ellipse cx={0} cy={0} rx={56} ry={22} fill={V('slate-200')} />
        <ellipse cx={-22} cy={-12} rx={26} ry={20} fill={V('slate-100')} />
        <ellipse cx={18} cy={-18} rx={30} ry={24} fill={V('slate-50')} />
      </g>
    </g>
  );
}

export const TEXTOS_PIEZA: Record<Pieza, { titulo: string; texto: string }> = {
  solar: { titulo: 'Los paneles solares', texto: 'En invierno, un día despejado, la instalación de 15 kWp da unos 8 kW en las horas centrales: unos 32 kWh al día. La casa y las baterías se llevan su parte y el resto mueve la aerotermia, que lo multiplica por su COP. En un día nublado la producción cae a una fracción.' },
  baterias: { titulo: 'Baterías y consumo de la casa', texto: 'Sin conexión a la red, lo primero es la casa: luces, nevera, bombas de circulación y la carga de las baterías para la noche. Esa «reserva» se descuenta del sol antes de dar nada a la aerotermia. Las bombas de circulación deben colgar de las baterías: si se paran con la estufa encendida, el agua puede hervir.' },
  aerotermia: { titulo: 'La aerotermia', texto: 'Una bomba de calor aire-agua: con 1 kWh de electricidad saca del aire 2 o 3 más y entrega unos 3 kWh de calor (COP 3). Rinde mejor cuanto más templado está el aire y más fría está el agua que calienta: por eso calienta la parte baja del depósito y no pasa de unos 55 °C.' },
  deposito: { titulo: 'El depósito de inercia', texto: 'Una «batería de agua caliente»: guarda el calor del sol del mediodía y el de una carga de leña para usarlo después. Cada 100 litros guardan 1,16 kWh por grado. Se dibuja en dos mitades porque el agua caliente se queda arriba (de ahí salen los radiadores) y la fría abajo (ahí trabaja la aerotermia).' },
  estufa: { titulo: 'La hidroestufa de leña', texto: 'Quema la leña del bosque y manda la mayor parte del calor al agua y el resto a la sala donde está. Arranca cuando el depósito baja de su temperatura de arranque y el sol no va a llegar a tiempo, y por la tarde carga el depósito para la noche. Funciona mejor quemando a tope y guardando el calor que quemando despacio.' },
  radiadores: { titulo: 'Los radiadores', texto: 'Su potencia «nominal» es con el agua a 70 °C de media. Con agua a 50 °C dan más o menos la mitad (norma EN 442). Por eso la aerotermia sola calienta bien la casa en días suaves, y en los días fríos hace falta el agua más caliente de la leña o radiadores más grandes.' },
  casa: { titulo: 'La casa', texto: 'Pierde calor por muros, tejado, ventanas, suelo y corrientes de aire, tanto más cuanto más frío hace fuera. Su masa guarda algo de calor (inercia): con poca inercia la temperatura sube y baja rápido. En la pestaña «Casa y radiadores» se puede mejorar el aislamiento y ver cuánta leña ahorra.' },
  generador: { titulo: 'El generador diésel', texto: 'Respaldo para emergencias: largas rachas sin sol con las baterías vacías. Con este sistema el calor no depende de él: la leña y el sol cubren la calefacción, y el generador solo protege la electricidad de la casa.' },
  bosque: { titulo: 'El bosque', texto: 'La biomasa es el combustible propio: leña cortada, partida y secada al menos un año (menos del 20 % de humedad). Cortar sin pasar de lo que el bosque crece cada año lo mantiene sano y lo limpia de combustible, lo que ayuda a prevenir incendios.' },
};
