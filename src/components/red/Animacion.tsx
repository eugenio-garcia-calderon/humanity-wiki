import { PARTICIPACION } from '../../data/redIntercambio';
import { miniatura } from '../../utils/miniatura';

// «Cómo funciona», third version (2026-12-15, Eugenio: «la animación de cómo funciona es terrible. Yo me imaginaba algo
// más sofisticado y no tan cutre. Pon más imágenes reales y hazlo más sencillo»). Three real photographs, one per step,
// each with one sentence. The only motion is a slow zoom on hover, and none with reduced motion.

const PASOS = [
  { foto: PARTICIPACION.energia.imagen, titulo: 'Participas en una comunidad', texto: 'Desde 100 €, en una comunidad que produce energía, alimentos, vivienda o movilidad, o que presta a proyectos sociales.' },
  { foto: PARTICIPACION.vivienda.imagen, titulo: 'Usas lo que produce', texto: 'Su energía entra en tu factura de la luz a 0 €; su aceite, en tu cocina; sus noches, en tus vacaciones.' },
  { foto: '/uploads/2026/11/notas/27-luz-de-guajira/0a5a0e3e80be.jpg', titulo: 'Sabes quién lo cuida', texto: 'Cada comunidad la desarrolla y la gestiona un socio productor, con nombre y cara, al que puedes visitar.' },
];

export function ComoFunciona() {
  return (
    <ol className="grid gap-4 md:grid-cols-3">
      {PASOS.map((p, i) => (
        <li key={p.titulo} className="group relative overflow-hidden rounded-3xl bg-slate-900">
          <img src={miniatura(p.foto, 400)} alt="" loading="lazy" decoding="async"
            className="aspect-[3/2] w-full object-cover opacity-90 transition-transform duration-700 group-hover:scale-105 motion-reduce:transition-none" />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/30 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-5 text-white sm:p-6">
            <span className="grid h-8 w-8 place-items-center rounded-full bg-white text-sm font-bold text-slate-950 tabular-nums">{i + 1}</span>
            <p className="mt-3 text-xl font-semibold leading-tight">{p.titulo}</p>
            <p className="mt-1.5 text-sm leading-relaxed text-white/85">{p.texto}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
