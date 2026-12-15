import { ExternalLink, Star } from 'lucide-react';
import { HISTORICOS_DESTACADOS, PRESTAMOS_CERRADOS, SOCIOS, enlacePrestamo, fmt } from '../../data/redIntercambio';
import { euros } from './ui';

// «Nuestros productores» and the track record (2026-12-15, Eugenio): «un banner de nuestros socios productores que
// desarrollan los proyectos comunitarios y los cuidan y los gestionan, y ahí que aparezca todas las estrellas positivas
// que tiene Comunidad Solar en Google… proyectos históricos… para que la gente vea que hay un track record».
// The rating is the one Google Maps showed on the date written next to it; it does not update by itself.

function Estrellas({ n }: { n: number }) {
  return (
    <span className="inline-flex" aria-hidden>
      {[0, 1, 2, 3, 4].map(i => (
        <Star key={i} className="h-5 w-5 text-amber-400" fill="currentColor" style={{ clipPath: n - i >= 1 ? undefined : `inset(0 ${100 - Math.max(0, n - i) * 100}% 0 0)` }} />
      ))}
    </span>
  );
}

export function NuestrosProductores() {
  const [principal, ...otros] = SOCIOS;
  const v = principal.valoracion!;
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <div className="rounded-3xl bg-slate-950 p-6 text-white sm:p-8">
        <p className="text-sm font-medium text-slate-400">Socio productor</p>
        <p className="mt-1 text-3xl font-bold tracking-tight">{principal.nombre}</p>
        <p className="mt-2 text-[15px] leading-relaxed text-slate-300">{principal.papel}</p>
        <a href={v.enlace} target="_blank" rel="noreferrer" className="mt-6 inline-flex flex-wrap items-center gap-3 rounded-2xl bg-white/10 px-4 py-3 hover:bg-white/15">
          <span className="text-4xl font-bold tabular-nums">{fmt(v.estrellas, 1)}</span>
          <span><Estrellas n={v.estrellas} /><span className="block text-sm text-slate-300">{fmt(v.resenas)} reseñas en {v.fuente}</span></span>
          <ExternalLink aria-hidden className="h-4 w-4 text-slate-400" />
        </a>
        <p className="mt-2 text-xs text-slate-500">Consultado el {v.fecha}.</p>
      </div>
      <ul className="grid gap-3 sm:grid-cols-2">
        {otros.map(s => (
          <li key={s.nombre}>
            <a href={s.enlace} target="_blank" rel="noreferrer" className="flex h-full flex-col rounded-3xl bg-white p-5 hover:shadow-lg hover:shadow-slate-900/5">
              <span className="flex items-center justify-between gap-2 text-[17px] font-semibold text-slate-950">{s.nombre}<ExternalLink aria-hidden className="h-4 w-4 text-slate-400" /></span>
              <span className="mt-1 text-sm text-slate-600">{s.papel}</span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function ProyectosCerrados() {
  const total = PRESTAMOS_CERRADOS.reduce((s, p) => s + p.euros, 0);
  const personas = PRESTAMOS_CERRADOS.reduce((s, p) => s + (p.inversores ?? 0), 0);
  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2">
        {HISTORICOS_DESTACADOS.map(h => (
          <a key={h.nombre} href={h.enlace} target="_blank" rel="noreferrer" className="group overflow-hidden rounded-3xl bg-white hover:shadow-xl hover:shadow-slate-900/10">
            <div className="grid sm:grid-cols-[2fr_3fr]">
              {h.imagen && <img src={h.imagen} alt="" loading="lazy" className="h-48 w-full object-cover sm:h-full" />}
              <div className="p-5">
                <p className="text-xs font-medium text-slate-500">{h.anio} · {h.lugar}</p>
                <p className="mt-1 text-lg font-semibold leading-snug text-slate-950">{h.nombre}</p>
                <p className="mt-2 text-2xl font-bold tabular-nums text-emerald-700">{h.cifra}</p>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{h.detalle}</p>
                <p className="mt-3 text-xs text-slate-500">Con {h.por} · cerrado</p>
              </div>
            </div>
          </a>
        ))}
      </div>
      <div className="rounded-3xl bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[15px] font-semibold text-slate-950">Préstamos financiados en SolarCrowd</p>
            <p className="text-sm text-slate-500">{PRESTAMOS_CERRADOS.length} proyectos al 100 %, desde 2021</p>
          </div>
          <div className="flex gap-6 text-right">
            <p><span className="block text-2xl font-bold tabular-nums text-slate-950">{euros(total)}</span><span className="text-xs text-slate-500">prestados</span></p>
            <p><span className="block text-2xl font-bold tabular-nums text-slate-950">{fmt(personas)}</span><span className="text-xs text-slate-500">aportaciones de personas</span></p>
          </div>
        </div>
        <ul className="mt-4 grid gap-x-6 sm:grid-cols-2 xl:grid-cols-3">
          {PRESTAMOS_CERRADOS.map(p => (
            <li key={p.nombre} className="border-t border-slate-100">
              <a href={enlacePrestamo(p.nombre)} target="_blank" rel="noreferrer" className="flex items-center gap-3 py-2.5 text-sm hover:text-indigo-700">
                <span className="min-w-0 flex-1"><span className="block truncate font-medium text-slate-900">{p.nombre}</span><span className="block truncate text-xs text-slate-500">{p.lugar}{p.anio ? ` · ${p.anio}` : ''}</span></span>
                <span className="text-right tabular-nums"><span className="block font-semibold text-slate-950">{euros(p.euros)}</span>{p.interes ? <span className="block text-xs text-slate-500">{fmt(p.interes, p.interes % 1 ? 1 : 0)} % anual</span> : null}</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
