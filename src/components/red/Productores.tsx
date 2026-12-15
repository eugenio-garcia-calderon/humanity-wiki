import { ArrowUpRight } from 'lucide-react';
import { CERRADOS, SOCIOS, TOTALES_CERRADOS, fmt, type Cerrado } from '../../data/redIntercambio';
import { cn } from '../../utils/cn';
import { miniatura } from '../../utils/miniatura';

// «Nuestros socios productores» and «Proyectos cerrados», fifth version (2026-12-15, Eugenio):
// «quítalo de las reseñas de Google de Comunidad Solar y simplemente pon los logos de Comunidad Solar, de Oasis del
// Jarama, de Ikigaya… proyectos cerrados, hazlo como si fuese un grid grande de todos los proyectos que se han cerrado
// ya, con toda la información de cada proyecto, como una galería».

export function NuestrosProductores() {
  return (
    <ul className="grid gap-3 sm:grid-cols-3">
      {SOCIOS.map(s => (
        <li key={s.nombre}>
          <a href={s.enlace} target="_blank" rel="noreferrer"
            className="group flex h-full flex-col items-center justify-center gap-3 rounded-3xl bg-white px-6 py-8 text-center transition-shadow hover:shadow-lg hover:shadow-slate-900/5">
            {s.logo
              ? <img src={s.logo} alt={s.nombre} className="h-12 w-auto max-w-[220px] object-contain" />
              : <span className="text-[28px] font-bold leading-none tracking-tight text-slate-950">{s.nombre}</span>}
            <span className="text-sm text-slate-500">{s.papel}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}

const TIPO_ESTILO: Record<Cerrado['tipo'], string> = {
  'Autoconsumo remoto': 'bg-amber-100 text-amber-900',
  'Comunidad energética': 'bg-sky-100 text-sky-900',
  'Préstamo social': 'bg-emerald-100 text-emerald-900',
};

function Ficha({ p }: { p: Cerrado }) {
  return (
    <li className="min-w-0">
      <a href={p.enlace} target="_blank" rel="noreferrer"
        className="group flex h-full flex-col overflow-hidden rounded-3xl bg-white shadow-sm shadow-slate-900/5 transition-shadow hover:shadow-xl hover:shadow-slate-900/10">
        <span className="relative block aspect-[4/3] overflow-hidden bg-slate-200">
          {p.imagen && <img src={miniatura(p.imagen, 400)} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04] motion-reduce:transition-none" />}
          <span className={cn('absolute left-3 top-3 rounded-full px-2.5 py-1 text-xs font-semibold', TIPO_ESTILO[p.tipo])}>{p.tipo}</span>
        </span>
        <span className="flex flex-1 flex-col px-5 pb-5 pt-4">
          <span className="flex items-start justify-between gap-2">
            <span className="text-[17px] font-semibold leading-snug text-slate-950">{p.nombre}</span>
            <ArrowUpRight aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-slate-400 group-hover:text-slate-950" />
          </span>
          <span className="mt-0.5 text-sm text-slate-500">{p.lugar}{p.anio ? ` · ${p.anio}` : ''}</span>
          <dl className="mt-4 grid grid-cols-3 gap-2 border-t border-slate-100 pt-4">
            {p.datos.map(([k, v]) => (
              <div key={k} className="min-w-0"><dt className="text-xs text-slate-500">{k}</dt><dd className="text-sm font-semibold tabular-nums text-slate-950">{v}</dd></div>
            ))}
          </dl>
          <span className="mt-auto pt-4 text-xs font-medium text-emerald-700">{p.estado}</span>
        </span>
      </a>
    </li>
  );
}

export function ProyectosCerrados() {
  const t = TOTALES_CERRADOS;
  const cifras: [string, string][] = [
    [`Más de ${fmt(t.millones)} millones de euros`, 'gestionados en comunidades energéticas y préstamos'],
    [`${t.megavatios} MW`, 'de energía renovable en comunidad'],
    [t.personas, 'personas y empresas participan'],
    [fmt(CERRADOS.length), 'proyectos cerrados'],
  ];
  return (
    <div>
      <div className="grid grid-cols-2 gap-x-6 gap-y-5 rounded-3xl bg-slate-950 p-6 text-white sm:p-8 lg:grid-cols-4">
        {cifras.map(([n, d]) => (
          <p key={d}><span className="block text-2xl font-bold leading-tight tracking-tight sm:text-3xl">{n}</span><span className="mt-1 block text-sm text-slate-400">{d}</span></p>
        ))}
        {t.estimado && <p className="col-span-full text-xs text-slate-500">La cifra en euros es una estimación hecha con el número de paneles vendidos en cada comunidad y su precio público.</p>}
      </div>
      <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
        {CERRADOS.map(p => <Ficha key={p.nombre} p={p} />)}
      </ul>
    </div>
  );
}
