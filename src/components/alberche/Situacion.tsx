// «Situación»: the dashboard of the Alberche estate (Eugenio, 2026-12-15: «haz un buen dashboard de la
// situación»). Three blocks: how far the documentation is, what the regulations already answer (each
// conclusion with its underlined source), and what is left to ask for, grouped by whom to ask.
import { ArrowRight, CircleCheck, CircleAlert, CircleX, Send } from 'lucide-react';
import { DOCUMENTOS, ORGANISMOS, type EstadoDoc } from './documentos';
import type { Notas } from './notas';
import { ChipNorma } from './Normativa';
import { colorDe } from './Documentacion';
import { NORMAS } from './normativa';
import { cn } from '../../utils/cn';

type Tono = 'si' | 'condicion' | 'no';
const TONOS: Record<Tono, { caja: string; icono: typeof CircleCheck; color: string; etiqueta: string }> = {
  si: { caja: 'border-emerald-200 bg-emerald-50', icono: CircleCheck, color: 'text-emerald-600', etiqueta: 'Se puede' },
  condicion: { caja: 'border-amber-200 bg-amber-50', icono: CircleAlert, color: 'text-amber-600', etiqueta: 'Con autorización o a confirmar' },
  no: { caja: 'border-rose-200 bg-rose-50', icono: CircleX, color: 'text-rose-600', etiqueta: 'Limitado' },
};

// What the regulations already say, in plain words. Each line is backed by the underlined captures it cites.
const CONCLUSIONES: { tono: Tono; titulo: string; texto: string; normas: string[] }[] = [
  { tono: 'condicion', titulo: 'Rehabilitar las casas para turismo rural',
    texto: 'El Plan de Gestión lo considera compatible en zona B si no se aumenta el volumen, y ampliar o mejorar se autoriza caso a caso. Falta confirmar con el arquitecto qué apartado del art. 29 de la Ley del Suelo se aplica y si las construcciones tienen licencia.',
    normas: ['plan-p202', 'plan-p203', 'suelo-29-arquitectos', 'suelo-29-1'] },
  { tono: 'no', titulo: 'Construir edificios nuevos',
    texto: 'En zona B (99 ha) las construcciones nuevas son incompatibles. En zona C caben edificaciones auxiliares. Las Normas limitan la ocupación al 1 % de la parcela y una vivienda aneja a 120 m².',
    normas: ['plan-p202', 'plan-p203', 'nnss-ocupacion', 'nnss-edificacion'] },
  { tono: 'si', titulo: 'Cultivar lo que ya es cultivo',
    texto: 'Plantar, poner huertos, vallar o hacer una caseta de aperos de 15 m² no necesita calificación urbanística. Las huertas de autoconsumo son compatibles en zona B.',
    normas: ['suelo-29-4', 'plan-p202'] },
  { tono: 'condicion', titulo: 'Pasar monte a cultivo y regar',
    texto: 'Se puede autorizar en montes no catalogados, con memoria y reforestando el doble o el cuádruple de lo que se reduce. En zona B el regadío nuevo solo por goteo y con autorización; en zona C es compatible.',
    normas: ['forestal-40', 'forestal-43', 'plan-p163', 'plan-p203'] },
  { tono: 'no', titulo: 'Todo el monte es monte preservado',
    texto: 'Por estar en una ZEPA, todo el terreno forestal de la finca es monte preservado, no solo el encinar del mapa. Cambiar su uso necesita autorización previa de Medio Ambiente.',
    normas: ['forestal-20', 'forestal-39'] },
  { tono: 'no', titulo: 'Lo quemado no cambia de uso en 30 años',
    texto: 'Unas 17 ha de la parcela 19-2 figuran como quemadas. Hay que saber de qué incendio y cuándo fue, y si los incendios de julio y agosto de 2026 en el municipio tocaron la finca.',
    normas: ['montes-50'] },
  { tono: 'condicion', titulo: 'Junto al río y los arroyos',
    texto: '5 m de servidumbre y 100 m de policía de la Confederación del Tajo; las Normas añaden una franja protegida de 25 m (o 15 m) y vallas a 5 m del cauce.',
    normas: ['aguas-6', 'nnss-cauces'] },
  { tono: 'no', titulo: 'El Cordel de las Merinas no es nuestro',
    texto: 'La vía pecuaria es dominio público de la Comunidad aunque cruce las parcelas 14-4 y 15-177: no se compra, ni se valla, ni se asfalta.',
    normas: ['vias-3', 'vias-43'] },
  { tono: 'condicion', titulo: 'Toda obra: dos permisos y un informe',
    texto: 'Licencia del Ayuntamiento, autorización previa de la Comunidad y, por estar en la ZEPA, informe de Medio Ambiente. Conviene presentar un anteproyecto como consulta previa.',
    normas: ['nnss-edificacion', 'nnss-zepa', 'forestal-39'] },
];

const RESUELTO: EstadoDoc[] = ['revisado', 'no_aplica'];

export default function Situacion({ notas, onVerNorma, onIr }: {
  notas: Notas; onVerNorma: (id: string) => void; onIr: (p: 'documentos' | 'normativa') => void;
}) {
  const estado = (id: string): EstadoDoc => notas.documentos[id]?.estado || 'pendiente';
  const cuenta = (es: EstadoDoc[]) => DOCUMENTOS.filter(d => es.includes(estado(d.id))).length;
  const partes = [
    { n: cuenta(RESUELTO), nombre: 'Resueltos', color: 'bg-emerald-500', texto: 'text-emerald-700' },
    { n: cuenta(['recibido']), nombre: 'Recibidos, por revisar', color: 'bg-sky-500', texto: 'text-sky-700' },
    { n: cuenta(['pedido']), nombre: 'Pedidos', color: 'bg-amber-400', texto: 'text-amber-700' },
    { n: cuenta(['pendiente']), nombre: 'Por pedir', color: 'bg-slate-300', texto: 'text-slate-600' },
  ];
  const total = DOCUMENTOS.length;
  const conPublico = DOCUMENTOS.filter(d => d.publico).length;

  const porPedir = ORGANISMOS.map(o => ({
    ...o,
    docs: DOCUMENTOS.filter(d => d.pedir?.a === o.id && !RESUELTO.includes(estado(d.id))),
  })).filter(o => o.docs.length);

  return (
    <div className="space-y-6">
      {/* How far we are */}
      <section className="grid gap-3 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
          <div className="flex flex-wrap items-baseline gap-x-3">
            <h2 className="text-base font-black text-slate-900">Documentación</h2>
            <span className="text-sm text-slate-500">{partes[0].n} de {total} resueltos</span>
          </div>
          <div className="mt-3 flex h-4 overflow-hidden rounded-full bg-slate-100" role="img" aria-label={partes.map(p => `${p.nombre}: ${p.n}`).join(', ')}>
            {partes.map(p => p.n > 0 && <div key={p.nombre} className={p.color} style={{ width: `${(p.n / total) * 100}%` }} />)}
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {partes.map(p => (
              <div key={p.nombre} className="rounded-xl bg-slate-50 px-3 py-2">
                <div className={cn('text-2xl font-black tabular-nums', p.texto)}>{p.n}</div>
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600"><span className={cn('h-2 w-2 rounded-full', p.color)} />{p.nombre}</div>
              </div>
            ))}
          </div>
          <button type="button" onClick={() => onIr('documentos')} className="mt-3 inline-flex items-center gap-1 text-sm font-bold text-emerald-700 hover:underline">
            Ver las tarjetas de documentación <ArrowRight className="h-4 w-4" />
          </button>
        </div>
        <div className="rounded-2xl border border-yellow-200 bg-gradient-to-br from-yellow-50 to-white p-4 sm:p-5">
          <h2 className="text-base font-black text-slate-900">Investigado en fuentes públicas</h2>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <div className="rounded-xl bg-white/80 px-3 py-2"><div className="text-2xl font-black tabular-nums text-yellow-700">{NORMAS.length}</div><div className="text-[11px] font-bold text-slate-600">fragmentos de norma subrayados</div></div>
            <div className="rounded-xl bg-white/80 px-3 py-2"><div className="text-2xl font-black tabular-nums text-emerald-700">{conPublico}</div><div className="text-[11px] font-bold text-slate-600">documentos con respuesta pública</div></div>
          </div>
          <p className="mt-3 text-sm text-slate-600">Normas Subsidiarias de 1997, Plan de Gestión de la ZEC y ZEPA, Ley del Suelo con la reforma de 2024, Ley Forestal, Ley de Montes, Ley de Aguas y Ley de Vías Pecuarias.</p>
          <button type="button" onClick={() => onIr('normativa')} className="mt-2 inline-flex items-center gap-1 text-sm font-bold text-yellow-800 hover:underline">
            Ver la normativa subrayada <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </section>

      {/* What we already know */}
      <section>
        <div className="mb-2 flex flex-wrap items-center gap-x-4 gap-y-1">
          <h2 className="text-base font-black text-slate-900">Lo que ya sabemos</h2>
          {(Object.keys(TONOS) as Tono[]).map(t => {
            const T = TONOS[t];
            return <span key={t} className="inline-flex items-center gap-1 text-xs font-bold text-slate-600"><T.icono className={cn('h-3.5 w-3.5', T.color)} />{T.etiqueta}</span>;
          })}
        </div>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {CONCLUSIONES.map(c => {
            const T = TONOS[c.tono];
            return (
              <article key={c.titulo} className={cn('rounded-2xl border p-4', T.caja)}>
                <h3 className="flex items-start gap-2 text-[15px] font-black leading-snug text-slate-900"><T.icono className={cn('mt-0.5 h-5 w-5 shrink-0', T.color)} />{c.titulo}</h3>
                <p className="mt-1.5 text-[13px] leading-relaxed text-slate-700">{c.texto}</p>
                <div className="mt-2 flex flex-wrap gap-1">{c.normas.map(id => <ChipNorma key={id} id={id} onVer={onVerNorma} />)}</div>
              </article>
            );
          })}
        </div>
        <p className="mt-2 text-xs text-slate-500">Lectura de la normativa para saber qué preguntar. No sustituye al informe del arquitecto ni al de un abogado.</p>
      </section>

      {/* What is left, by whom to ask */}
      <section>
        <h2 className="mb-2 text-base font-black text-slate-900">Qué falta y a quién pedirlo</h2>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {porPedir.map(o => (
            <article key={o.id} className="rounded-2xl border border-slate-200 bg-white p-4">
              <div className="flex items-start gap-2">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-700"><Send className="h-4 w-4" /></span>
                <div className="min-w-0 flex-1">
                  <h3 className="font-black leading-tight text-slate-900">{o.id}</h3>
                  <div className="text-xs text-slate-500">{o.detalle}</div>
                </div>
                <span className="rounded-full bg-slate-900 px-2 py-0.5 text-xs font-black text-white">{o.docs.length}</span>
              </div>
              <ul className="mt-3 space-y-2">
                {o.docs.map(d => {
                  const c = colorDe(d.grupo);
                  const e = estado(d.id);
                  return (
                    <li key={d.id} className="flex gap-2 text-[13px] leading-snug">
                      <span className={cn('mt-1 h-2 w-2 shrink-0 rounded-full', c.banda)} />
                      <span className="flex-1 text-slate-700">{d.pedir!.que}
                        {e !== 'pendiente' && <b className={cn('ml-1 text-[11px]', e === 'pedido' ? 'text-amber-700' : 'text-sky-700')}>({e === 'pedido' ? 'pedido' : 'recibido'})</b>}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
