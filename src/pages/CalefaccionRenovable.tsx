import { useEffect, useState } from 'react';
import { Activity, Calculator, Home, Landmark, Leaf, RotateCcw, Settings2, Share2, ShoppingCart, Check } from 'lucide-react';
import PanelSistema from '../components/calefaccion/PanelSistema';
import PanelTecnico from '../components/calefaccion/PanelTecnico';
import PanelCasa from '../components/calefaccion/PanelCasa';
import PanelEconomico from '../components/calefaccion/PanelEconomico';
import PanelCompras from '../components/calefaccion/PanelCompras';
import PanelFinanciacion from '../components/calefaccion/PanelFinanciacion';
import PanelRenovables from '../components/calefaccion/PanelRenovables';
import { Cifra } from '../components/calefaccion/ui';
import { enlaceCompartir, estadoInicial, useCalculo, useEstado } from '../components/calefaccion/estado';
import { costeRenovable, cuota, fmt, type Parametros, type TipoDia } from '../components/calefaccion/modelo';
import { cn } from '../utils/cn';

// ============================================================================
// CALEFACCIÓN RENOVABLE: SOL Y LEÑA (2026-12-11, Eugenio)
// ============================================================================
// «Sistema de aerotermia combinado con leña, depósito de inercia grande… lo quiero en un formato web en
// luzhumanidad.com… un proyecto dentro del área de innovación de energía que explique de forma gráfica y
// animada cómo funcionaría ese sistema cuando tenemos energía solar fotovoltaica… varias pestañas a nivel
// económico, técnico, gestión de compras… una parte financiera… hazlo de la manera más animada posible…
// luzhumanidad.com/energía/calefacción… y que se expliquen las ventajas con respecto a sistemas que dependen
// de combustibles fósiles.»
//
// The page of the project «Calefacción renovable: sol y leña» (`config.aplicacion` =
// 'calefaccion-renovable', migration 0258, slug `energia/calefaccion`), under the site bar
// (SubpaginaSitio, CON_BARRA). Everything is computed in the browser (components/calefaccion/modelo.ts)
// and kept in this browser and in a shareable link; nothing is stored on the server.
//
// components/calefaccion/:
//   modelo.ts        the simulation (house, sun, heat pump, tank, stove, radiators), budget, loan
//   estado.ts        the page state, saving and the shareable link
//   Esquema.tsx      the animated diagram · Graficas.tsx the charts · ui.tsx small shared pieces
//   Panel*.tsx       one per tab

type Pestana = 'sistema' | 'tecnico' | 'casa' | 'economico' | 'compras' | 'financiacion' | 'renovables';
const PESTANAS: { id: Pestana; nombre: string; Icono: typeof Activity }[] = [
  { id: 'sistema', nombre: 'Cómo funciona', Icono: Activity },
  { id: 'tecnico', nombre: 'Técnico', Icono: Settings2 },
  { id: 'casa', nombre: 'Casa y radiadores', Icono: Home },
  { id: 'economico', nombre: 'Presupuesto', Icono: Calculator },
  { id: 'compras', nombre: 'Compras', Icono: ShoppingCart },
  { id: 'financiacion', nombre: 'Financiación', Icono: Landmark },
  { id: 'renovables', nombre: 'Por qué renovables', Icono: Leaf },
];

export default function CalefaccionRenovable() {
  const [estado, setEstado] = useEstado();
  const calc = useCalculo(estado);
  const [pestana, setPestana] = useState<Pestana>(() => {
    const q = typeof window === 'undefined' ? '' : new URLSearchParams(window.location.search).get('pestana') || '';
    return (PESTANAS.some(x => x.id === q) ? q : 'sistema') as Pestana;
  });
  const [tipo, setTipo] = useState<TipoDia>('soleado');
  const [copiado, setCopiado] = useState(false);
  const cambiar = (f: (p: Parametros) => Parametros) => setEstado(e => ({ ...e, p: f(e.p) }));

  useEffect(() => {
    const u = new URL(window.location.href);
    if (pestana === 'sistema') u.searchParams.delete('pestana'); else u.searchParams.set('pestana', pestana);
    window.history.replaceState(window.history.state, '', u.pathname + u.search + u.hash);
  }, [pestana]);

  const anual = costeRenovable(estado.eco, calc.tempo);
  const cuotaMes = cuota(Math.max(0, calc.aFinanciar - estado.fin.entrada - estado.fin.subvencion), estado.fin.interes, estado.fin.anos);
  const pctSol = calc.tempo.calorUtilKwh ? calc.tempo.aeroCalorKwh / calc.tempo.calorUtilKwh * 100 : 0;

  const compartir = async () => {
    const url = enlaceCompartir(estado);
    try { await navigator.clipboard.writeText(url); setCopiado(true); setTimeout(() => setCopiado(false), 2200); }
    catch { window.prompt('Copia este enlace:', url); }
  };

  return (
    <div className="cr-raiz min-h-screen bg-slate-50 text-slate-900">
      <style>{ESTILOS}</style>
      {/* Header */}
      <header className="relative overflow-hidden bg-gradient-to-br from-slate-950 via-slate-900 to-orange-950 text-white">
        <Fondo />
        <div className="relative mx-auto max-w-7xl px-4 pb-6 pt-8 sm:px-6 sm:pt-10">
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-widest text-orange-200/90">
            <span>Innovación en Energía</span><span aria-hidden>·</span><span>Luz &amp; Humanidad</span>
          </div>
          <h1 className="mt-2 max-w-4xl text-3xl font-black leading-[1.05] tracking-tight sm:text-5xl">
            Calefacción renovable: <span className="bg-gradient-to-r from-amber-300 via-orange-300 to-rose-300 bg-clip-text text-transparent">sol y leña</span>
          </h1>
          <p className="mt-3 max-w-3xl text-base leading-relaxed text-slate-300 sm:text-lg">
            Aerotermia movida por paneles solares, una hidroestufa con la leña de nuestro bosque y un depósito de inercia que guarda el calor de los dos. Una casa en el campo de Madrid, sin red eléctrica y sin gasóleo. Cambia cualquier cifra y mira cómo se mueve todo.
          </p>
          <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Cabecera etiqueta="Leña al año" valor={calc.tempo.lenaKg / 1000} d={1} unidad="t" />
            <Cabecera etiqueta="Calor que pone el sol" valor={pctSol} unidad="%" />
            <Cabecera etiqueta="Inversión" valor={calc.inversion} unidad="€" />
            <Cabecera etiqueta={`Cuota a ${fmt(estado.fin.anos)} años`} valor={cuotaMes} unidad="€/mes" nota={`uso: ${fmt(anual.total)} €/año`} />
          </div>
        </div>
      </header>

      {/* Tabs */}
      <nav className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur" aria-label="Pestañas">
        <div className="mx-auto flex max-w-7xl items-center gap-2 px-2 sm:px-4">
          <div role="tablist" className="flex min-w-0 flex-1 gap-1 overflow-x-auto py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {PESTANAS.map(({ id, nombre, Icono }) => (
              <button key={id} type="button" role="tab" aria-selected={pestana === id} onClick={() => setPestana(id)}
                className={cn('inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-2 text-sm font-bold transition-all',
                  pestana === id ? 'bg-slate-900 text-white shadow' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900')}>
                <Icono className="h-4 w-4" />{nombre}
              </button>
            ))}
          </div>
          <button type="button" onClick={compartir} title="Copiar un enlace con este diseño" aria-label="Compartir este diseño"
            className="inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-2 text-sm font-bold text-slate-600 hover:bg-slate-100">
            {copiado ? <Check className="h-4 w-4 text-emerald-600" /> : <Share2 className="h-4 w-4" />}<span className="hidden md:inline">{copiado ? 'Enlace copiado' : 'Compartir'}</span>
          </button>
          <button type="button" title="Volver a los valores de partida" aria-label="Restablecer"
            onClick={() => { if (window.confirm('¿Volver al diseño de partida? Se pierden los cambios de esta página en este navegador.')) setEstado(estadoInicial()); }}
            className="inline-flex shrink-0 items-center rounded-full p-2 text-slate-500 hover:bg-slate-100"><RotateCcw className="h-4 w-4" /></button>
        </div>
      </nav>

      <main className="mx-auto max-w-7xl px-3 py-5 sm:px-6 sm:py-8">
        <div key={pestana} className="cr-aparecer">
          {pestana === 'sistema' && <PanelSistema p={estado.p} calc={calc} tipo={tipo} setTipo={setTipo} cambiar={cambiar} />}
          {pestana === 'tecnico' && <PanelTecnico p={estado.p} calc={calc} cambiar={cambiar} />}
          {pestana === 'casa' && <PanelCasa p={estado.p} calc={calc} cambiar={cambiar} eco={estado.eco} />}
          {pestana === 'economico' && <PanelEconomico p={estado.p} calc={calc} setAjustes={f => setEstado(e => ({ ...e, ajustes: f(e.ajustes) }))} eco={estado.eco} setEco={f => setEstado(e => ({ ...e, eco: f(e.eco) }))} />}
          {pestana === 'compras' && <PanelCompras lineas={calc.lineas} compras={estado.compras} setCompras={f => setEstado(e => ({ ...e, compras: f(e.compras) }))} />}
          {pestana === 'financiacion' && <PanelFinanciacion p={estado.p} calc={calc} ajustes={estado.ajustes} setAjustes={f => setEstado(e => ({ ...e, ajustes: f(e.ajustes) }))}
            fin={estado.fin} setFin={f => setEstado(e => ({ ...e, fin: f(e.fin) }))} eco={estado.eco} />}
          {pestana === 'renovables' && <PanelRenovables p={estado.p} calc={calc} eco={estado.eco} />}
        </div>
        <footer className="mt-10 border-t border-slate-200 pt-5 text-xs leading-relaxed text-slate-500">
          <p><b className="text-slate-700">Cómo se calcula.</b> Una simulación de un día de invierno cada diez minutos: la casa como un solo volumen con sus pérdidas y su inercia, el sol como una campana entre el amanecer y el anochecer, la aerotermia con un COP que depende del aire y del agua, el depósito en dos capas, los radiadores según la norma EN 442 y la estufa con un control que deja trabajar primero al sol. Cada tipo de día se repite tres veces para que se asiente. Son órdenes de magnitud para decidir, no un proyecto de instalación: antes de comprar, que un instalador haga el cálculo de cargas de la casa.</p>
          <p className="mt-2">Tu diseño se guarda en este navegador. «Compartir» copia un enlace que lo lleva dentro.</p>
        </footer>
      </main>
    </div>
  );
}

function Cabecera({ etiqueta, valor, unidad, d = 0, nota }: { etiqueta: string; valor: number; unidad: string; d?: number; nota?: string }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/5 px-3 py-2 backdrop-blur">
      <div className="text-[11px] font-bold uppercase tracking-wide text-slate-400">{etiqueta}</div>
      <div className="text-xl font-black sm:text-2xl"><Cifra valor={valor} d={d} /> <span className="text-sm font-bold text-slate-400">{unidad}</span></div>
      {nota && <div className="text-[11px] text-slate-400">{nota}</div>}
    </div>
  );
}

/** The header's moving background: a sun and embers rising. */
function Fondo() {
  return (
    <svg aria-hidden className="pointer-events-none absolute inset-0 h-full w-full" preserveAspectRatio="xMidYMid slice" viewBox="0 0 1200 400">
      <g transform="translate(1040 90)" opacity={0.5}>
        <circle r={120} fill="var(--color-amber-400)" opacity={0.12} />
        <circle r={60} fill="var(--color-amber-300)" opacity={0.25} />
        <g className="cr-rayos">{Array.from({ length: 16 }, (_, i) => <line key={i} x1={0} y1={-72} x2={0} y2={-100} stroke="var(--color-amber-300)" strokeWidth={5} strokeLinecap="round" opacity={0.5} transform={`rotate(${i * 22.5})`} />)}</g>
      </g>
      {Array.from({ length: 22 }, (_, i) => (
        <circle key={i} cx={(i * 97) % 1200} cy={420} r={1.5 + (i % 4)} fill={i % 3 ? 'var(--color-orange-400)' : 'var(--color-amber-300)'} className="cr-ascua" style={{ animationDelay: `${(i * 0.73) % 8}s`, animationDuration: `${7 + (i % 5)}s` }} />
      ))}
    </svg>
  );
}

const ESTILOS = `
.cr-raiz .cr-electricidad, .cr-raiz .cr-agua-flujo { animation: cr-fluir 1.2s linear infinite; }
@keyframes cr-fluir { to { stroke-dashoffset: -38; } }
.cr-raiz .cr-ventilador { animation: cr-girar 0.6s linear infinite; transform-origin: 0 0; }
.cr-raiz .cr-rayos { animation: cr-girar 30s linear infinite; transform-origin: 0 0; }
@keyframes cr-girar { to { transform: rotate(360deg); } }
.cr-raiz .cr-orbita { animation: cr-girar 9s linear infinite; }
.cr-raiz .cr-llama { animation: cr-llama 0.45s ease-in-out infinite alternate; transform-box: fill-box; transform-origin: 50% 100%; }
@keyframes cr-llama { from { transform: scaleY(0.82) skewX(-4deg); } to { transform: scaleY(1.12) skewX(4deg); } }
.cr-raiz .cr-humo { animation: cr-humo 3s ease-out infinite; transform-box: fill-box; transform-origin: center; }
@keyframes cr-humo { 0% { transform: translate(0, 0) scale(0.4); opacity: 0.75; } 100% { transform: translate(34px, -80px) scale(1.7); opacity: 0; } }
.cr-raiz .cr-calor { animation: cr-subir 1.6s ease-out infinite; }
@keyframes cr-subir { 0% { transform: translateY(6px); opacity: 0; } 40% { opacity: 0.95; } 100% { transform: translateY(-16px); opacity: 0; } }
.cr-raiz .cr-perdida { animation: cr-perdida 1.8s ease-in-out infinite; }
@keyframes cr-perdida { 0% { transform: translateX(-4px); opacity: 0.15; } 50% { opacity: 1; } 100% { transform: translateX(12px); opacity: 0; } }
.cr-raiz .cr-aire { animation: cr-aire 1.2s linear infinite; }
@keyframes cr-aire { from { transform: translateX(0); opacity: 0.9; } to { transform: translateX(-24px); opacity: 0; } }
.cr-raiz .cr-nube { animation: cr-nube 16s ease-in-out infinite alternate; }
@keyframes cr-nube { from { transform: translateX(-16px); } to { transform: translateX(16px); } }
.cr-raiz .cr-copo { animation: cr-copo 5s linear infinite; }
@keyframes cr-copo { from { transform: translate(0, -10px); } to { transform: translate(18px, 610px); } }
.cr-raiz .cr-estrella { animation: cr-titilar 2.4s ease-in-out infinite alternate; }
.cr-raiz .cr-carga { animation: cr-titilar 0.9s ease-in-out infinite alternate; }
@keyframes cr-titilar { from { opacity: 0.3; } to { opacity: 1; } }
.cr-raiz .cr-arbol { animation: cr-mecer 5s ease-in-out infinite alternate; transform-box: fill-box; transform-origin: 50% 100%; }
@keyframes cr-mecer { from { transform: rotate(-1.5deg); } to { transform: rotate(1.5deg); } }
.cr-raiz .cr-latido { animation: cr-latido 1.4s ease-in-out infinite; transform-box: fill-box; transform-origin: center; }
@keyframes cr-latido { 0%, 100% { opacity: 0.65; } 50% { opacity: 1; } }
.cr-raiz .cr-ascua { animation: cr-ascua 8s linear infinite; }
@keyframes cr-ascua { 0% { transform: translateY(0); opacity: 0; } 10% { opacity: 0.9; } 100% { transform: translate(-40px, -460px); opacity: 0; } }
.cr-raiz .cr-trazo { stroke-dasharray: 1; stroke-dashoffset: 0; animation: cr-dibujar 1.1s ease-out; }
@keyframes cr-dibujar { from { stroke-dashoffset: 1; } }
.cr-raiz .cr-aparecer { animation: cr-aparecer 0.45s ease-out both; }
@keyframes cr-aparecer { from { opacity: 0; transform: translateY(10px); } }
.cr-raiz .cr-crecer { animation: cr-crecer 0.9s ease-out both; transform-origin: left center; }
@keyframes cr-crecer { from { transform: scaleX(0); } }
.cr-raiz .cr-flecha { animation: cr-flecha 1.2s ease-in-out infinite; display: inline-block; }
@keyframes cr-flecha { 50% { transform: translateX(3px); } }
.cr-raiz .cr-pieza { transition: filter 0.2s; outline: none; }
.cr-raiz .cr-pieza:hover, .cr-raiz .cr-pieza:focus-visible { filter: brightness(1.08) drop-shadow(0 0 6px rgb(255 255 255 / 0.6)); }
.cr-raiz .cr-seleccion { filter: drop-shadow(0 0 8px var(--color-emerald-300)) drop-shadow(0 0 2px var(--color-emerald-500)); outline: none; }
@media (prefers-reduced-motion: reduce) {
  .cr-raiz *, .cr-raiz *::before, .cr-raiz *::after { animation-duration: 0.001s !important; animation-iteration-count: 1 !important; }
}
`;
