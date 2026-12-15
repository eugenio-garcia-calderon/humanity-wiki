// «Situación»: the dashboard of the Alberche estate (Eugenio, 2026-12-15: «haz un buen dashboard de la
// situación»). Three blocks: how far the documentation is, what the regulations already answer (each
// conclusion with its underlined source), and what is left to ask for, grouped by whom to ask.
import { ArrowRight, CircleCheck, CircleAlert, CircleX, HardHat, Send } from 'lucide-react';
import { CLASES_SUELO, PARCELAS, SUELO, type ClaseSuelo } from './datos';
import { COLOR_SUELO } from './colores';
import { ha } from './Ficha';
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
    texto: 'Desde el 4 de enero de 2027 la Ley LIDER permite autorizar la rehabilitación de edificios existentes para usos turísticos, culturales o dotacionales, aunque estén fuera de ordenación. El Plan de Gestión lo ve compatible en zona B sin aumentar volumen. Falta la ficha de cada edificio en el inventario municipal y la autorización excepcional del Ayuntamiento.',
    normas: ['lider-43', 'plan-p202', 'nnss-fuera-ordenacion', 'lider-44'] },
  { tono: 'no', titulo: 'Construir edificios nuevos',
    texto: 'En zona B (99 ha) las construcciones nuevas son incompatibles; en zona C caben edificaciones auxiliares. En la Clase V de las Normas (73 ha) la vivienda está prohibida, y la Ley LIDER solo admite vivienda aislada nueva en suelo rural no protegido. Ocupación máxima del 1 %.',
    normas: ['plan-p202', 'plan-p203', 'nnss-clase-v', 'lider-43', 'nnss-ocupacion'] },
  { tono: 'si', titulo: 'Cultivar lo que ya es cultivo',
    texto: 'La agricultura de secano y regadío es el uso propio de la Clase V, y caben construcciones de apoyo a la explotación. Plantar, poner huertos o vallar no necesita calificación; las huertas de autoconsumo son compatibles en zona B.',
    normas: ['nnss-clase-v', 'suelo-29-4', 'plan-p202'] },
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
    texto: '24 ha son Clase I.2 de cauces y riberas, casi la mitad de la 19-2. 5 m de servidumbre y 100 m de policía de la Confederación del Tajo; las Normas añaden una franja protegida de 25 m (o 15 m) y vallas a 5 m del cauce.',
    normas: ['aguas-6', 'nnss-cauces'] },
  { tono: 'no', titulo: 'El Cordel de las Merinas no es nuestro',
    texto: 'La vía pecuaria es dominio público de la Comunidad aunque cruce las parcelas 14-4 y 15-177: no se compra, ni se valla, ni se asfalta.',
    normas: ['vias-3', 'vias-43'] },
  { tono: 'condicion', titulo: 'Toda obra: autorización e informes',
    texto: 'Hasta el 3 de enero, licencia y autorización de la Comunidad; desde el 4 de enero de 2027, autorización excepcional del Ayuntamiento con un mes de información pública. Siempre, por estar en la ZEPA, informe de Medio Ambiente. Conviene presentar antes un anteproyecto como consulta previa.',
    normas: ['lider-44', 'nnss-edificacion', 'nnss-zepa', 'forestal-39'] },
];


// Executive SWOT of the purchase (Eugenio, 2026-12-15: «haz como un poco de gráfico DAFO de las oportunidades y
// los desafíos para que sea un poco así como ejecutivo»). Each line rests on a conclusion of this page.
const DAFO: { id: 'F' | 'D' | 'O' | 'A'; titulo: string; caja: string; cabeza: string; puntos: string[] }[] = [
  { id: 'F', titulo: 'Fortalezas', caja: 'border-emerald-200 bg-emerald-50', cabeza: 'bg-emerald-600', puntos: [
    '119 ha en una sola finca, junto al río Alberche y con acceso por carretera.',
    '2.495 m² ya construidos: la base para rehabilitar sin levantar nada nuevo.',
    '73 ha de suelo de máxima calidad agrícola (Clase V): cultivar es su uso propio.',
    'Agua: río, tres arroyos y unas 12 ha que el Catastro da como regadío.',
    'Dehesa de encina y bosque de ribera: valor paisajístico y educativo.',
  ] },
  { id: 'D', titulo: 'Debilidades', caja: 'border-amber-200 bg-amber-50', cabeza: 'bg-amber-500', puntos: [
    'Vivienda nueva imposible: prohibida en Clase V y en suelo rural protegido.',
    'Construcción nueva incompatible en las 99 ha de zona B de Red Natura.',
    '24 ha de cauces y riberas, casi la mitad de la parcela 19-2, muy limitadas.',
    'Unas 17 ha figuran como quemadas: 30 años sin cambio de uso forestal.',
    'Edificios de 1950 a 1980 cuya legalidad está por comprobar.',
  ] },
  { id: 'O', titulo: 'Oportunidades', caja: 'border-sky-200 bg-sky-50', cabeza: 'bg-sky-600', puntos: [
    'Ley LIDER, el 4 de enero de 2027: rehabilitar para turismo, cultura o equipamientos aunque el edificio esté fuera de ordenación.',
    'La misma ley admite actividades docentes y divulgativas con alojamiento y el turismo rural en suelo protegido.',
    'El Plan de Gestión ve compatibles en zona B el turismo rural en edificios rehabilitados y los centros de educación ambiental.',
    'Agricultura sintrópica y riego por goteo encajan en la Clase V y son autorizables en zona B.',
    'A largo plazo, un plan municipal nuevo podría revisar la Clase V (Ley LIDER, DT 3.ª).',
  ] },
  { id: 'A', titulo: 'Amenazas', caja: 'border-rose-200 bg-rose-50', cabeza: 'bg-rose-600', puntos: [
    'Incendios: dos en el municipio en 2026; falta saber si tocaron la finca.',
    'Plazos: información pública, informe de Medio Ambiente y Confederación del Tajo antes de cada obra.',
    'Ley recién estrenada: si las Normas de 1997 prevalecen sobre la LIDER donde prohíben, lo dirán los primeros expedientes.',
    'Deslindes del río, los arroyos y el cordel pueden restar superficie útil.',
    'Reducir monte obliga a reforestar el doble o el cuádruple.',
  ] },
];

// The architect's notes after visiting the estate (passed on by Eugenio, 2026-12-15), checked one by one against
// the Normas, the official viewer, the Plan de Gestión and the Ley LIDER. Eugenio: «no tomes la palabra del
// arquitecto como sagrada». The architect is not named: the page is public.
type Veredicto = 'coincide' | 'matiz' | 'corregir';
const ARQUITECTO: { v: Veredicto; dice: string; cotejo: string; normas?: string[] }[] = [
  { v: 'coincide', dice: 'Consultar las Normas Subsidiarias y el visor de planeamiento de la Comunidad.',
    cotejo: 'Hecho: Normas leídas enteras y clase de cada parcela sacada del visor oficial.', normas: ['sit-clase'] },
  { v: 'corregir', dice: 'En el municipio suele haber suelo no urbanizable común.',
    cotejo: 'En Aldea del Fresno todo el suelo no urbanizable de las Normas es protegido (clases I a V). La finca: Clase V, I.2, II y III; nada común.', normas: ['sit-clase'] },
  { v: 'matiz', dice: 'Clasificaciones relevantes: forestal y edafológico.',
    cotejo: 'Correcto, pero faltan 24 ha de cauces y riberas (Clase I.2), la Red Natura con su Plan de Gestión y el monte preservado.', normas: ['nnss-cauces', 'plan-p202', 'forestal-20'] },
  { v: 'matiz', dice: 'Casi todo lo que no sea agrícola o forestal necesita calificación urbanística (Ley 9/2001).',
    cotejo: 'Cierto hasta el 3 de enero. El 4 de enero de 2027 la Ley LIDER deroga la Ley 9/2001 y la calificación pasa a ser una autorización excepcional municipal.', normas: ['lider-44'] },
  { v: 'corregir', dice: 'La reforestación necesita calificación urbanística.',
    cotejo: 'Plantar no la necesitaba (art. 29.4) y el uso forestal es propio de la Clase V. Lo que sí hace falta es autorización forestal si cambia el uso, como él mismo dice después.', normas: ['suelo-29-4', 'nnss-clase-v', 'forestal-39'] },
  { v: 'coincide', dice: 'La educación ambiental es un uso dotacional que hay que justificar.',
    cotejo: 'Y tiene encaje: equipamiento colectivo en Clase V, educación medioambiental en Clase III, centro de educación ambiental compatible en zona B y actividad docente con alojamiento en la Ley LIDER.', normas: ['nnss-clase-v', 'plan-p202', 'lider-43'] },
  { v: 'corregir', dice: 'Parámetros orientativos: 1 % de ocupación, una planta de 3 a 4 m, retranqueo de 5 m.',
    cotejo: 'El 1 % es correcto. Las Normas permiten dos plantas y 6,5 m, y el retranqueo a linderos es de 6 m.', normas: ['nnss-ocupacion', 'nnss-edificacion'] },
  { v: 'matiz', dice: 'La vivienda está muy restringida.',
    cotejo: 'Más que eso: en Clase V está prohibida y en Clase II solo para el guarda forestal. Las casas de la 19-28 están en Clase V y I.2.', normas: ['nnss-clase-v', 'nnss-forestal'] },
  { v: 'coincide', dice: 'Puede existir un inventario municipal de construcciones existentes.',
    cotejo: 'Existe: las Normas remiten al Inventario de Instalaciones en Suelo No Urbanizable, con un plano de localización. Hay que pedir la ficha de cada edificio.', normas: ['nnss-fuera-ordenacion'] },
  { v: 'matiz', dice: 'Fuera de ordenación: conservar y reparar sí, ampliar no.',
    cotejo: 'Coincide con el art. 2.4.3, que además prohíbe poner baños de vivienda en edificios que no lo son. Pero la Ley LIDER permite rehabilitarlos para nuevos usos aunque estén fuera de ordenación.', normas: ['nnss-fuera-ordenacion', 'lider-43'] },
  { v: 'corregir', dice: 'Futuro: revisión de la ley en 2026, más flexible.',
    cotejo: 'Ya no es futuro: la Ley 10/2026 (LIDER) se publicó el 4 de diciembre y entra en vigor el 4 de enero de 2027. El suelo protegido sigue protegido.', normas: ['lider-dt3'] },
];
const VEREDICTO: Record<Veredicto, { nombre: string; icono: typeof CircleCheck; color: string }> = {
  coincide: { nombre: 'Coincide', icono: CircleCheck, color: 'text-emerald-600' },
  matiz: { nombre: 'Con matices', icono: CircleAlert, color: 'text-amber-600' },
  corregir: { nombre: 'A corregir', icono: CircleX, color: 'text-rose-600' },
};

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

  const suelo = (Object.keys(CLASES_SUELO) as ClaseSuelo[]).map(k => ({
    k, m2: PARCELAS.reduce((t, p) => t + p.superficie * (SUELO[p.ref]?.[k] || 0) / 100, 0),
  })).filter(x => x.m2 > 0);
  const totalM2 = PARCELAS.reduce((t, p) => t + p.superficie, 0);

  return (
    <div className="space-y-6">
      {/* SWOT */}
      <section>
        <h2 className="mb-2 text-base font-black text-slate-900">DAFO de la compra</h2>
        <div className="grid gap-3 md:grid-cols-2">
          {DAFO.map(d => (
            <article key={d.id} className={cn('overflow-hidden rounded-2xl border', d.caja)}>
              <div className="flex items-center gap-2 px-4 pt-3">
                <span className={cn('flex h-7 w-7 items-center justify-center rounded-lg text-sm font-black text-white', d.cabeza)}>{d.id}</span>
                <h3 className="font-black text-slate-900">{d.titulo}</h3>
              </div>
              <ul className="space-y-1.5 px-4 pb-4 pt-2 text-[13px] leading-snug text-slate-800">
                {d.puntos.map(x => <li key={x} className="flex gap-2"><span className={cn('mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full', d.cabeza)} />{x}</li>)}
              </ul>
            </article>
          ))}
        </div>
      </section>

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
          <p className="mt-3 text-sm text-slate-600">Normas Subsidiarias de 1997 y visor de planeamiento, Ley LIDER (en vigor el 4 de enero de 2027), Plan de Gestión de la ZEC y ZEPA, Ley del Suelo de 2001, Ley Forestal, Ley de Montes, Ley de Aguas y Ley de Vías Pecuarias.</p>
          <button type="button" onClick={() => onIr('normativa')} className="mt-2 inline-flex items-center gap-1 text-sm font-bold text-yellow-800 hover:underline">
            Ver la normativa subrayada <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </section>

      {/* Soil classes */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
        <div className="flex flex-wrap items-baseline gap-x-3">
          <h2 className="text-base font-black text-slate-900">Clase de suelo según las Normas de 1997</h2>
          <span className="text-sm text-slate-500">Visor de planeamiento de la Comunidad de Madrid, cruzado con cada parcela</span>
        </div>
        <div className="mt-3 flex h-5 overflow-hidden rounded-full" role="img" aria-label={suelo.map(x => `${CLASES_SUELO[x.k].nombre}: ${ha(x.m2, 0)} ha`).join(', ')}>
          {suelo.map(x => <div key={x.k} style={{ width: `${(x.m2 / totalM2) * 100}%`, background: COLOR_SUELO[x.k] }} />)}
        </div>
        <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {suelo.map(x => (
            <button key={x.k} type="button" onClick={() => onVerNorma(CLASES_SUELO[x.k].norma)} className="rounded-xl bg-slate-50 p-3 text-left hover:bg-slate-100">
              <div className="flex items-baseline gap-2"><span className="h-3 w-3 rounded-sm" style={{ background: COLOR_SUELO[x.k] }} /><span className="text-xl font-black tabular-nums text-slate-900">{ha(x.m2, 0)} ha</span></div>
              <div className="text-xs font-black text-slate-700">{CLASES_SUELO[x.k].nombre}</div>
              <p className="mt-1 text-[12px] leading-snug text-slate-600">{CLASES_SUELO[x.k].texto}</p>
            </button>
          ))}
        </div>
        <p className="mt-2 text-xs text-slate-500">La clase de cada parcela está en su ficha del mapa, y en el mapa como capa «Clases de suelo».</p>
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

      {/* The architect's notes, checked */}
      <section>
        <div className="mb-2 flex flex-wrap items-center gap-x-4 gap-y-1">
          <h2 className="flex items-center gap-2 text-base font-black text-slate-900"><HardHat className="h-5 w-5 text-slate-500" />Notas del arquitecto, cotejadas</h2>
          {(Object.keys(VEREDICTO) as Veredicto[]).map(v => {
            const V = VEREDICTO[v];
            return <span key={v} className="inline-flex items-center gap-1 text-xs font-bold text-slate-600"><V.icono className={cn('h-3.5 w-3.5', V.color)} />{V.nombre} ({ARQUITECTO.filter(x => x.v === v).length})</span>;
          })}
        </div>
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          {ARQUITECTO.map((x, i) => {
            const V = VEREDICTO[x.v];
            return (
              <div key={i} className="grid gap-2 border-b border-slate-100 p-3 last:border-0 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] sm:gap-4 sm:p-4">
                <p className="flex gap-2 text-[13px] leading-snug text-slate-500"><V.icono className={cn('mt-0.5 h-4 w-4 shrink-0', V.color)} /><span>«{x.dice}»</span></p>
                <div>
                  <p className="text-[13px] leading-snug text-slate-800">{x.cotejo}</p>
                  {x.normas && <div className="mt-1.5 flex flex-wrap gap-1">{x.normas.map(id => <ChipNorma key={id} id={id} onVer={onVerNorma} />)}</div>}
                </div>
              </div>
            );
          })}
        </div>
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
