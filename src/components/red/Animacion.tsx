import { useEffect, useState } from 'react';
import { ArrowRight, Coins, Egg, FileText, Home, Leaf, Sun, UserRound, Zap } from 'lucide-react';
import { MEDIDAS, fmt, puntosDeExcedente, type Ajustes } from '../../data/redIntercambio';
import { cn } from '../../utils/cn';
import { Accion, MEDIDA_ESTILO, ACTIVO_ESTILO } from './ui';

// «Cómo funciona», as a short animated story (Eugenio, 2026-12-15: «una persona compra una participación de energía.
// Y con eso puede consumir kilovatios hora en su factura de luz a 0 euros. Luego, si tiene excedentes, esos excedentes
// se le colocan en forma de puntos y puede intercambiarlos también por huevos, por aceite, por vivienda»).
// Four scenes that advance on their own every few seconds; each step can be chosen by hand. With reduced motion
// nothing moves on its own and nothing slides.

const DURACION = 3600;

function Ficha({ children, className, retraso = 0 }: { children: React.ReactNode; className?: string; retraso?: number }) {
  return <div className={cn('red-entra flex items-center gap-2 rounded-2xl bg-white px-3 py-2 text-sm font-semibold text-slate-900 shadow-md shadow-slate-900/10', className)}
    style={{ animationDelay: `${retraso}ms` }}>{children}</div>;
}
function Circulo({ children, className, retraso = 0 }: { children: React.ReactNode; className?: string; retraso?: number }) {
  return <div className={cn('red-entra grid h-16 w-16 place-items-center rounded-full sm:h-20 sm:w-20', className)} style={{ animationDelay: `${retraso}ms` }}>{children}</div>;
}
const Flecha = ({ retraso = 0 }: { retraso?: number }) => <ArrowRight aria-hidden className="red-entra h-6 w-6 shrink-0 text-white/70" style={{ animationDelay: `${retraso}ms` }} />;

export function ComoFunciona({ ajustes }: { ajustes: Ajustes }) {
  const [paso, setPaso] = useState(0);
  const [quieto, setQuieto] = useState(false);
  const [sinMovimiento, setSinMovimiento] = useState(false);
  useEffect(() => {
    const m = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    setSinMovimiento(!!m?.matches);
  }, []);
  useEffect(() => {
    if (quieto || sinMovimiento) return;
    const t = window.setTimeout(() => setPaso(p => (p + 1) % 4), DURACION);
    return () => window.clearTimeout(t);
  }, [paso, quieto, sinMovimiento]);

  const sobra = 300;
  const puntosSobra = puntosDeExcedente('kwh', sobra, ajustes);
  const pasos = [
    { t: 'Compras una participación', d: 'Por ejemplo, 1 kW de placas solares de una comunidad de autoconsumo remoto, por 1.000 €.' },
    { t: 'Tu factura de la luz, a 0 €', d: 'Sus 1.500 kWh al año entran en tu factura: esa energía no la pagas.' },
    { t: 'Lo que te sobra, en puntos', d: `Si te sobran ${fmt(sobra)} kWh, la red te los cambia por ${fmt(puntosSobra, puntosSobra % 1 ? 2 : 0)} puntos.` },
    { t: 'Tus puntos, por lo que necesites', d: 'Cambias los puntos por huevos, aceite, noches en una ecoaldea o kilómetros en coche.' },
  ];

  return (
    <div className="overflow-hidden rounded-3xl bg-white" onMouseEnter={() => setQuieto(true)} onMouseLeave={() => setQuieto(false)}>
      <style>{`
        @keyframes red-entra { from { opacity: 0; transform: translateY(10px) scale(.96) } to { opacity: 1; transform: none } }
        .red-entra { animation: red-entra .5s cubic-bezier(.2,.8,.2,1) both }
        @keyframes red-barra { from { transform: scaleX(0) } to { transform: scaleX(1) } }
        @media (prefers-reduced-motion: reduce) { .red-entra { animation: none } }
      `}</style>
      {/* The stage: one scene at a time, re-mounted on every step so its entrances play again. */}
      <div aria-hidden className="relative grid h-48 place-items-center bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-500 px-4 sm:h-44">
        <div key={paso} className="flex items-center gap-3 sm:gap-5">
          {paso === 0 && <>
            <Circulo className="bg-white/15 text-white"><UserRound className="h-8 w-8 sm:h-10 sm:w-10" /></Circulo>
            <Flecha retraso={150} />
            <Ficha retraso={300}>1.000 €</Ficha>
            <Flecha retraso={450} />
            <Circulo className="bg-amber-300 text-amber-900" retraso={600}><Sun className="h-8 w-8 sm:h-10 sm:w-10" /></Circulo>
          </>}
          {paso === 1 && <>
            <Circulo className="bg-amber-300 text-amber-900"><Zap className="h-8 w-8 sm:h-10 sm:w-10" /></Circulo>
            <Flecha retraso={150} />
            <Circulo className="bg-white/15 text-white" retraso={300}><Home className="h-8 w-8 sm:h-10 sm:w-10" /></Circulo>
            <Flecha retraso={450} />
            <Ficha retraso={600} className="flex-col items-start gap-0 px-4 py-3">
              <span className="flex items-center gap-1.5 text-xs font-medium text-slate-500"><FileText className="h-3.5 w-3.5" />Factura de la luz</span>
              <span className="text-2xl font-bold tabular-nums text-emerald-600">0,00 €</span>
            </Ficha>
          </>}
          {paso === 2 && <>
            <Ficha><Zap className="h-4 w-4 text-amber-600" />+{fmt(sobra)} kWh</Ficha>
            <Flecha retraso={200} />
            <Circulo className="bg-white text-indigo-700" retraso={400}><Coins className="h-8 w-8 sm:h-10 sm:w-10" /></Circulo>
            <Ficha retraso={650} className="text-indigo-700">+{fmt(puntosSobra, puntosSobra % 1 ? 2 : 0)} puntos</Ficha>
          </>}
          {paso === 3 && <>
            <Circulo className="bg-white text-indigo-700"><Coins className="h-8 w-8 sm:h-10 sm:w-10" /></Circulo>
            <Flecha retraso={150} />
            <div className="grid gap-2">
              <Ficha retraso={300}><Egg className="h-4 w-4 text-lime-700" />Huevos</Ficha>
              <Ficha retraso={450}><Leaf className="h-4 w-4 text-lime-700" />Aceite</Ficha>
              <Ficha retraso={600}><Home className="h-4 w-4 text-rose-600" />Noches en ecoaldea</Ficha>
            </div>
          </>}
        </div>
        {/* Progress of the current scene */}
        {!quieto && !sinMovimiento && <div key={`b${paso}`} className="absolute inset-x-0 bottom-0 h-1 origin-left bg-white/60" style={{ animation: `red-barra ${DURACION}ms linear both` }} />}
      </div>
      <ol className="flex snap-x gap-1 overflow-x-auto p-2 sm:grid sm:grid-cols-4">
        {pasos.map((p, i) => (
          <li key={p.t} className="w-[78%] shrink-0 snap-start sm:w-auto">
            <Accion tono="texto" onClick={() => { setPaso(i); setQuieto(true); }} aria-current={paso === i ? 'step' : undefined}
              className={cn('flex h-full w-full flex-col items-start justify-start gap-1 rounded-2xl p-3 text-left', paso === i ? 'bg-slate-100 text-slate-950' : 'text-slate-700 hover:bg-slate-50 hover:text-slate-950')}>
              <span className="flex items-center gap-2 text-sm font-semibold"><span className={cn('grid h-5 w-5 place-items-center rounded-full text-[11px] tabular-nums', paso === i ? 'bg-slate-950 text-white' : 'bg-slate-200 text-slate-600')}>{i + 1}</span>{p.t}</span>
              <span className="text-[13px] font-normal leading-snug">{p.d}</span>
            </Accion>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** What goes through the network today: every standard measure, as chips. */
export function LoQueEntra() {
  return (
    <ul className="flex flex-wrap gap-2" aria-label="Lo que entra hoy en la red">
      {MEDIDAS.map(m => {
        const e = MEDIDA_ESTILO[m.id]; const c = ACTIVO_ESTILO[e.activo];
        return (
          <li key={m.id} className="inline-flex items-center gap-2 rounded-full bg-white py-1.5 pl-1.5 pr-3 text-sm text-slate-800">
            <span aria-hidden className={cn('grid h-7 w-7 place-items-center rounded-full', c.fondo, c.texto)}><e.Icono className="h-4 w-4" /></span>{m.nombre}
          </li>
        );
      })}
    </ul>
  );
}
