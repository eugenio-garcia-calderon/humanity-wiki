import { useEffect, useRef } from 'react';
import { FlaskConical, LogOut, Wallet, X } from 'lucide-react';
import { PARTICIPACION, fmt, puntosDeExcedente } from '../../data/redIntercambio';
import { cn } from '../../utils/cn';
import type { Comun } from './Comprar';
import { ACTIVO_ESTILO, Accion, MEDIDA_ESTILO, euros } from './ui';

// Fifth version (2026-12-15, Eugenio: «lo del sistema de puntos, de momento quítalo también»): the wallet shows only
// the participations and what was paid for them, in euros. The points still exist on the server.
// The floating wallet, bottom right (Eugenio: «una cartera flotante abajo a la derecha, que pinchas y ves ahí todo lo
// que tienes… la suma de los puntos que tiene en total, pero también el desglose»), and above it the small pilot note
// («la web piloto en pruebas, ponlo como un mensaje flotando abajo a la derecha en pequeño»).

const TIPO: Record<string, string> = {
  regalo: 'Regalo de bienvenida', compra: 'Participación', compra_mercado: 'Compra en la red', venta: 'Venta',
  excedente: 'Excedente a puntos', intercambio: 'Cambio por puntos', comision: 'Comisión',
};

/** Points the wallet holds plus what its unused production is worth in points. */
export function totalCartera(c: Comun) {
  const yo = c.estado.yo;
  if (!yo) return { total: 0, enProduccion: 0 };
  const enProduccion = yo.existencias.reduce((s, e) => s + puntosDeExcedente(e.medida, e.cantidad, c.estado.ajustes), 0);
  return { total: yo.puntos + enProduccion, enProduccion };
}

export function CarteraFlotante({ c, abierta, setAbierta, salir }: { c: Comun; abierta: boolean; setAbierta: (v: boolean) => void; salir: () => void }) {
  const yo = c.estado.yo;
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!abierta) return;
    panel.current?.focus();
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setAbierta(false);
    window.addEventListener('keydown', esc); return () => window.removeEventListener('keydown', esc);
  }, [abierta, setAbierta]);
  const valorParticipaciones = yo?.participaciones.reduce((s, p) => s + (PARTICIPACION[p.id]?.euros ?? 0) * p.unidades, 0) ?? 0;

  return (
    <>
      <div className="fixed bottom-4 right-4 z-40 flex flex-col items-end gap-2 sm:bottom-6 sm:right-6">
        <p role="note" title="Web piloto en pruebas: la información que se ofrece es ilustrativa, no real." className="hidden items-center sm:flex gap-1.5 rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-semibold text-amber-900 ring-1 ring-amber-300">
          <FlaskConical aria-hidden className="h-3.5 w-3.5" />Web piloto en pruebas<span className="hidden sm:inline"> · información ilustrativa, no real</span>
        </p>
        <Accion tono="texto" aria-haspopup="dialog" aria-expanded={abierta} onClick={() => yo ? setAbierta(!abierta) : c.pedirCuenta()}
          className="gap-2.5 rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 py-1.5 pl-1.5 pr-4 text-white no-underline shadow-lg shadow-indigo-900/30 hover:text-white hover:brightness-110">
          <span aria-hidden className="grid h-9 w-9 place-items-center rounded-full bg-white/20"><Wallet className="h-5 w-5" /></span>
          {yo ? <span className="text-left leading-tight"><span className="block text-[11px] font-medium text-indigo-100">Mi cartera<span className="sm:hidden"> · piloto en pruebas</span></span><span className="block text-base font-bold tabular-nums">{euros(valorParticipaciones)}</span></span>
            : <span className="text-left leading-tight"><span className="block text-sm font-bold">Entrar</span><span className="block text-[11px] text-indigo-100">Tu cartera<span className="sm:hidden"> · piloto</span></span></span>}
        </Accion>
      </div>

      {abierta && yo && (
        <div className="fixed inset-0 z-50 flex items-end justify-end bg-slate-950/30 p-0 sm:p-6" onMouseDown={e => e.target === e.currentTarget && setAbierta(false)}>
          <div ref={panel} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="red-cartera-titulo"
            className="max-h-[calc(100dvh-3rem)] w-full overflow-y-auto rounded-t-3xl bg-slate-100 outline-none sm:w-[26rem] sm:rounded-3xl">
            <div className="rounded-b-3xl bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-500 px-5 pb-6 pt-4 text-white">
              <div className="flex items-center justify-between">
                <h2 id="red-cartera-titulo" className="text-sm font-semibold text-indigo-100">{yo.nombre ? `Cartera de ${yo.nombre.split(' ')[0]}` : 'Mi cartera'}</h2>
                <Accion tono="texto" aria-label="Cerrar" onClick={() => setAbierta(false)} className="text-white hover:text-white"><X className="h-5 w-5" /></Accion>
              </div>
              <p className="mt-3 text-sm text-white/75">En participaciones</p>
              <p className="mt-1 text-5xl font-bold tracking-tight tabular-nums">{euros(valorParticipaciones)}</p>
            </div>

            <div className="space-y-3 p-3">
              <div className="rounded-2xl bg-white p-4">
                <div className="flex items-baseline justify-between"><h3 className="text-sm font-semibold text-slate-950">Participaciones</h3><span className="text-sm font-semibold tabular-nums">{euros(valorParticipaciones)}</span></div>
                {yo.participaciones.length === 0 ? <p className="mt-2 text-sm text-slate-500">Ninguna todavía.</p> : (
                  <ul className="mt-2 space-y-2 text-sm">
                    {yo.participaciones.map(p => { const x = PARTICIPACION[p.id]; const e = ACTIVO_ESTILO[x.activo]; const I = x.produce ? MEDIDA_ESTILO[x.produce.medida].Icono : e.Icono; return (
                      <li key={p.id} className="flex items-center gap-2">
                        <span aria-hidden className={cn('grid h-7 w-7 place-items-center rounded-full', e.fondo, e.texto)}><I className="h-3.5 w-3.5" /></span>
                        <span className="min-w-0 flex-1 text-slate-700">{x.corto} <span className="text-slate-400">× {fmt(p.unidades)}</span></span>
                        <span className="tabular-nums text-slate-950">{euros(x.euros * p.unidades)}</span>
                      </li>); })}
                  </ul>
                )}
              </div>
              <div className="rounded-2xl bg-white p-4">
                <h3 className="text-sm font-semibold text-slate-950">Últimos movimientos</h3>
                <ul className="mt-2 space-y-1.5 text-sm">
                  {yo.movimientos.filter(m => m.tipo === 'compra' && m.euros != null).slice(0, 8).map((m, i) => (
                    <li key={i} className="flex items-center gap-2">
                      <span className="min-w-0 flex-1 truncate text-slate-700">{m.detalle || TIPO[m.tipo] || m.tipo}</span>
                      <span className="font-semibold tabular-nums text-slate-950">{euros(m.euros!)}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <p className="px-2 text-center text-xs text-slate-500">Pagos de prueba: no se ha cobrado nada.</p>
              <Accion tono="texto" onClick={salir} className="mx-auto flex text-slate-600"><LogOut aria-hidden className="h-4 w-4" />Salir de la cuenta</Accion>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
