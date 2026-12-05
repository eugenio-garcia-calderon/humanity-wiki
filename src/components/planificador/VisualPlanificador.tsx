// The planner's picture (2026-12-05): its card on the home page (Diseño 1, `herramientas.tsx`) and its landing page.
// Three assets on the left — land, a building, a hostel — feed a chart that grows year after year, and the figures an
// investor reads on the right. Same 320×128 frame as the other tools' pictures.
export default function VisualPlanificador({ className = 'h-full w-full' }: { className?: string }) {
  const barras = [
    { x: 150, i: 14, g: 22 }, { x: 172, i: 30, g: 26 }, { x: 194, i: 46, g: 30 }, { x: 216, i: 58, g: 33 }, { x: 238, i: 66, g: 35 },
  ];
  return (
    <svg viewBox="0 0 320 128" className={className} role="img" aria-label="Activos que alimentan un gráfico de ingresos y beneficio que crece año a año">
      <defs>
        <linearGradient id="vp-cielo" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#ecfeff" /><stop offset="1" stopColor="#ffffff" /></linearGradient>
      </defs>
      <rect width="320" height="128" fill="url(#vp-cielo)" />
      {/* the assets */}
      <g transform="translate(14 22)">
        <rect width="104" height="86" rx="10" fill="#fff" stroke="#e2e8f0" />
        <text x="10" y="16" fontSize="8" fontWeight="700" fill="#64748b" letterSpacing=".08em">ACTIVOS</text>
        {/* land */}
        <path d="M10 66 Q30 54 50 62 T94 58 L94 76 L10 76 Z" fill="#bbf7d0" />
        {/* building */}
        <rect x="18" y="36" width="22" height="26" rx="2" fill="#cbd5e1" /><path d="M15 38 L29 27 L43 38 Z" fill="#94a3b8" />
        <rect x="23" y="44" width="5" height="5" fill="#fff" /><rect x="31" y="44" width="5" height="5" fill="#fff" /><rect x="27" y="53" width="6" height="9" fill="#fff" />
        {/* hostel */}
        <rect x="52" y="30" width="36" height="32" rx="2" fill="#fde68a" /><path d="M49 32 L70 20 L91 32 Z" fill="#f59e0b" />
        {[0, 1, 2].map(c => [0, 1].map(f => <rect key={`${c}${f}`} x={57 + c * 10} y={37 + f * 10} width="6" height="6" fill="#fff" />))}
        <text x="70" y="84" fontSize="7" textAnchor="middle" fill="#475569">30.000 € acceso</text>
      </g>
      {/* the flow */}
      <path d="M122 65 H142" stroke="#94a3b8" strokeWidth="2" markerEnd="url(#vp-flecha)" />
      <defs><marker id="vp-flecha" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0 0 L6 3 L0 6 Z" fill="#94a3b8" /></marker></defs>
      {/* the chart */}
      <g>
        <line x1="146" y1="104" x2="262" y2="104" stroke="#cbd5e1" />
        {barras.map(b => (
          <g key={b.x}>
            <rect x={b.x} y={104 - b.i} width="8" height={b.i} rx="2" fill="#257de0" />
            <rect x={b.x + 9} y={104 - b.g} width="8" height={b.g} rx="2" fill="#f47230" />
          </g>
        ))}
        <polyline points="158,100 180,98 202,88 224,79 246,73" fill="none" stroke="#00b894" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        {[[158, 100], [180, 98], [202, 88], [224, 79], [246, 73]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="2.8" fill="#00b894" stroke="#fff" strokeWidth="1.5" />)}
      </g>
      {/* the figures */}
      <g transform="translate(268 26)">
        <text x="0" y="0" fontSize="7" fontWeight="700" fill="#64748b" letterSpacing=".06em">TIR</text>
        <text x="0" y="13" fontSize="13" fontWeight="800" fill="#0f172a">11,4 %</text>
        <text x="0" y="32" fontSize="7" fontWeight="700" fill="#64748b" letterSpacing=".06em">RECUPERA</text>
        <text x="0" y="45" fontSize="13" fontWeight="800" fill="#0f172a">año 6</text>
        <text x="0" y="64" fontSize="7" fontWeight="700" fill="#64748b" letterSpacing=".06em">FIRMA</text>
        <path d="M0 76 q6 -10 12 -2 t12 -3 t10 2" fill="none" stroke="#0f172a" strokeWidth="1.6" strokeLinecap="round" />
      </g>
    </svg>
  );
}
