import { useState } from 'react';
import { ChevronDown, LayoutGrid, Minus, Plus, ShieldCheck } from 'lucide-react';
import { ACTIVOS, MEDIDA, PARTICIPACIONES, PROVEEDOR, fmt, rendimiento, type Activo, type Participacion } from '../../data/redIntercambio';
import { cn } from '../../utils/cn';
import { comprar, type Estado } from './api';
import { ACTIVO_ESTILO, Accion, Aviso, EnlaceLuz, Insignia, MEDIDA_ESTILO, euros } from './ui';

// «Comprar»: participations in production communities, one per kind, priced in euros (Eugenio: «dejemos solo aquí
// participación en comunidades de producción. Y pones ahí los iconos de todo lo que podemos producir. Alimento,
// vivienda, energía, transporte»). Each row opens to show what it produces, who backs it, and the purchase.

export type Comun = { estado: Estado; recargar: () => Promise<void>; pedirCuenta: () => void; abrirCartera: () => void };

function Proveedores({ p }: { p: Participacion }) {
  return (
    <ul className="space-y-1.5">
      {p.proveedores.map(id => {
        const v = PROVEEDOR[id];
        return (
          <li key={id} className="text-sm text-slate-700">
            <span className="inline-flex items-center gap-1">
              <ShieldCheck aria-hidden className={cn('h-4 w-4', v.garante ? 'text-emerald-600' : 'text-slate-400')} />
              Garantizado por {v.pagina ? <EnlaceLuz ruta={v.pagina}>{v.nombre}</EnlaceLuz> : <span className="font-medium text-slate-900">{v.nombre}</span>}
            </span>
            <span className="block pl-5 text-xs text-slate-500">{v.lugar}{v.lugar ? ' · ' : ''}{v.garante ? <>responsable: {v.garante.pagina ? <EnlaceLuz ruta={v.garante.pagina}>{v.garante.nombre}</EnlaceLuz> : v.garante.nombre}</> : 'persona responsable por confirmar'}</span>
          </li>
        );
      })}
    </ul>
  );
}

function Fila({ p, c }: { p: Participacion; c: Comun }) {
  const [abierto, setAbierto] = useState(false);
  const [n, setN] = useState(1);
  const [ocupado, setOcupado] = useState(false);
  const [msg, setMsg] = useState<{ t: string; bien: boolean } | null>(null);
  const r = rendimiento(p, c.estado.ajustes);
  const m = MEDIDA[p.produce.medida];
  const tengo = c.estado.yo?.participaciones.find(x => x.id === p.id)?.unidades ?? 0;

  const pulsar = async () => {
    if (!c.estado.yo) return c.pedirCuenta();
    setOcupado(true); setMsg(null);
    const res = await comprar(p.id, n);
    setOcupado(false);
    if (!res.ok) return setMsg({ t: res.error, bien: false });
    setMsg({ t: `Hecho. Ya tienes ${fmt(p.produce.cantidad * n)} ${m.corta} de su primer año en tu cartera.`, bien: true });
    await c.recargar();
  };

  return (
    <li className="rounded-3xl bg-white">
      <Accion tono="texto" aria-expanded={abierto} onClick={() => setAbierto(!abierto)}
        className="flex w-full items-center justify-start gap-3 rounded-3xl px-4 py-3.5 text-left text-slate-950 hover:text-slate-950 sm:px-5">
        <Insignia activo={p.activo} Icono={MEDIDA_ESTILO[p.produce.medida].Icono} />
        <span className="min-w-0 flex-1">
                    <span className="block text-[15px] font-semibold leading-snug"><span className="sm:hidden">{p.corto}</span><span className="hidden sm:inline">{p.nombre}</span>
            {tengo > 0 && <span className="ml-2 whitespace-nowrap rounded-full bg-violet-50 px-2 py-0.5 align-middle text-[11px] font-semibold text-violet-700">tienes {fmt(tengo)}</span>}</span>
          <span className="line-clamp-2 block text-[13px] font-normal text-slate-500">{p.unidad} · {fmt(p.produce.cantidad)} {m.corta}/año</span>
        </span>
        <span className="text-right">
          <span className="block text-[15px] font-bold tabular-nums">{euros(p.euros)}</span>
          <span className="block whitespace-nowrap text-[12px] font-medium text-slate-500 tabular-nums" title="Valor de lo que produce al año, a precios de hoy"><span className="hidden sm:inline">produce </span>≈ {euros(r.euros)}/año</span>
        </span>
        <ChevronDown aria-hidden className={cn('ml-1 h-5 w-5 shrink-0 text-slate-400 transition-transform', abierto && 'rotate-180')} />
      </Accion>
      {abierto && (
        <div className="grid gap-5 border-t border-slate-100 px-4 pb-5 pt-4 sm:grid-cols-[minmax(0,1fr)_17rem] sm:px-5">
          <div className="space-y-3 text-sm leading-relaxed text-slate-700">
            <p>{p.descripcion} {p.uso}</p>
            <p>Su producción vale unos <strong className="text-slate-950">{euros(r.euros)} al año</strong> a precios de hoy. Lo que no uses lo puedes cambiar por puntos en <strong className="text-slate-950">Vender</strong>.</p>
            <div><p className="mb-1 font-semibold text-slate-950">Quién lo produce y lo garantiza</p><Proveedores p={p} /></div>
          </div>
          <div className="self-start rounded-2xl bg-slate-50 p-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-slate-600">Participaciones</span>
              <span className="inline-flex items-center gap-1 rounded-full bg-white p-1">
                <Accion tono="suave" aria-label="Una menos" onClick={() => setN(Math.max(1, n - 1))} className="h-8 w-8 p-0"><Minus className="h-4 w-4" /></Accion>
                <span className="w-7 text-center font-semibold tabular-nums" aria-live="polite">{n}</span>
                <Accion tono="suave" aria-label="Una más" onClick={() => setN(Math.min(20, n + 1))} className="h-8 w-8 p-0"><Plus className="h-4 w-4" /></Accion>
              </span>
            </div>
            <p className="mt-3 flex items-baseline justify-between"><span className="text-sm text-slate-600">Total</span><span className="text-2xl font-bold tabular-nums text-slate-950">{euros(p.euros * n)}</span></p>
            <Accion onClick={pulsar} disabled={ocupado} className="mt-3 w-full">{c.estado.yo ? 'Comprar' : 'Entrar para comprar'}</Accion>
            <p className="mt-2 text-center text-xs text-slate-500">Pago de prueba: no se cobra nada.</p>
            <Aviso texto={msg?.t ?? null} bien={msg?.bien} />
          </div>
        </div>
      )}
    </li>
  );
}

export function Comprar({ c }: { c: Comun }) {
  const [activo, setActivo] = useState<Activo | null>(null);
  const lista = PARTICIPACIONES.filter(p => !activo || p.activo === activo);
  return (
    <>
      <div className="-mx-3 mb-3 flex gap-2 overflow-x-auto px-3 pb-1 sm:mx-0 sm:grid sm:grid-cols-5 sm:px-0" role="group" aria-label="Lo que producimos">
        <Accion tono="texto" aria-pressed={!activo} onClick={() => setActivo(null)}
          className={cn('shrink-0 rounded-full bg-white px-4 py-2 text-[13px] text-slate-800 hover:text-slate-950 sm:flex-col sm:gap-1.5 sm:rounded-2xl sm:py-3', !activo && 'bg-violet-50 text-violet-800 ring-2 ring-violet-600')}>
          <span aria-hidden className="hidden h-11 w-11 place-items-center rounded-full bg-slate-100 text-slate-700 sm:grid"><LayoutGrid className="h-5 w-5" /></span>Todas
        </Accion>
        {ACTIVOS.map(a => {
          const e = ACTIVO_ESTILO[a.id]; const on = activo === a.id;
          return (
            <Accion key={a.id} tono="texto" aria-pressed={on} onClick={() => setActivo(on ? null : a.id)}
              className={cn('shrink-0 gap-2 rounded-full bg-white py-1.5 pl-1.5 pr-4 text-[13px] text-slate-800 hover:text-slate-950 sm:flex-col sm:gap-1.5 sm:rounded-2xl sm:px-1 sm:py-3', on && 'bg-violet-50 text-violet-800 ring-2 ring-violet-600')}>
              <span aria-hidden className={cn('grid h-7 w-7 place-items-center rounded-full sm:h-11 sm:w-11', e.fondo, e.texto)}><e.Icono className="h-4 w-4 sm:h-5 sm:w-5" /></span>
              {a.nombre}
            </Accion>
          );
        })}
      </div>
      <ul className="space-y-2">{lista.map(p => <Fila key={p.id} p={p} c={c} />)}</ul>
    </>
  );
}
