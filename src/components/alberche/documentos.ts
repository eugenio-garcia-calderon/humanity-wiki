// What to gather before buying the Alberche estate (2026-12-13, rewritten 2026-12-15). Each document says
// what the public sources already answer (`publico`, with the underlined regulations of normativa.ts) and,
// when something still has to be asked for, to whom (`pedir`). Five of them are settled with public
// information alone; Eugenio asked for that: «ayúdalo al equipo a eliminar pendientes».
//
// It is a checklist to ask the right questions, not legal advice: where an answer depends on a file nobody
// has read yet, the text says «comprobar» or «pedir».
//
// `defecto` is the starting state when nobody has saved one.

export type EstadoDoc = 'pendiente' | 'pedido' | 'recibido' | 'revisado' | 'no_aplica';

export const ESTADOS: { id: EstadoDoc; nombre: string }[] = [
  { id: 'pendiente', nombre: 'Pendiente' },
  { id: 'pedido', nombre: 'Pedido' },
  { id: 'recibido', nombre: 'Recibido' },
  { id: 'revisado', nombre: 'Resuelto' },
  { id: 'no_aplica', nombre: 'No aplica' },
];

export type Grupo = 'Propiedad' | 'Urbanismo y construcciones' | 'Red Natura y monte' | 'Agua' | 'Campo, caza y vías';
export const GRUPOS: { id: Grupo; color: 'sky' | 'violet' | 'emerald' | 'cyan' | 'amber' }[] = [
  { id: 'Propiedad', color: 'sky' },
  { id: 'Urbanismo y construcciones', color: 'violet' },
  { id: 'Red Natura y monte', color: 'emerald' },
  { id: 'Agua', color: 'cyan' },
  { id: 'Campo, caza y vías', color: 'amber' },
];

/** Who has to be asked. The dashboard groups the pending requests by these. */
export type Organismo = 'Ayuntamiento' | 'Registro' | 'Notaría' | 'Confederación del Tajo' | 'Medio Ambiente (Comunidad de Madrid)'
  | 'Agricultura (Comunidad de Madrid)' | 'Los dueños' | 'Nuestro arquitecto';
export const ORGANISMOS: { id: Organismo; detalle: string }[] = [
  { id: 'Los dueños', detalle: 'Por escrito, antes de las arras' },
  { id: 'Ayuntamiento', detalle: 'Aldea del Fresno · Urbanismo y Tributos' },
  { id: 'Medio Ambiente (Comunidad de Madrid)', detalle: 'D. G. de Biodiversidad y Gestión Forestal' },
  { id: 'Confederación del Tajo', detalle: 'Comisaría de Aguas' },
  { id: 'Agricultura (Comunidad de Madrid)', detalle: 'Registro Vitícola y SIGPAC' },
  { id: 'Registro', detalle: 'Registro de la Propiedad (en línea)' },
  { id: 'Notaría', detalle: 'Al preparar la escritura' },
  { id: 'Nuestro arquitecto', detalle: 'Interpretación y visita técnica' },
];

export type DocCatalogo = {
  id: string;
  grupo: Grupo;
  titulo: string;
  porQue: string;
  /** What public sources already answer. */
  publico?: string;
  /** Underlined regulations (normativa.ts ids). */
  normas?: string[];
  /** What still has to be asked for, and to whom. Absent: settled with public information. */
  pedir?: { a: Organismo; que: string };
  /** Parcel references it concerns; empty = the whole estate. */
  parcelas: string[];
  defecto?: { estado: EstadoDoc; enlace?: string; nota?: string };
};

const NOTION = 'https://lighthumanity.notion.site/';
export const NOTION_RAIZ = NOTION + '3436b3cf48fe8054b182d1dbc43736e5';

const P19_28 = '28008A019000280000AQ', P19_2 = '28008A019000020000AT', P19_1 = '28008A019000010000AL';
const P16_1 = '28008A016000010000AB', P16_40 = '28008A016000400000AP', P16_2 = '28008A016000020000AY';
const P16_39 = '28008A016000390000AT', P14_4 = '28008A014000040000AJ', P15_177 = '28008A015001770000AZ';

export const DOCUMENTOS: DocCatalogo[] = [
  // ── Propiedad ────────────────────────────────────────────────────────────
  {
    id: 'nota-simple', grupo: 'Propiedad',
    titulo: 'Nota simple de cada finca registral',
    porQue: 'Dice quién es el dueño, qué cargas tiene y qué superficie está inscrita. Nueve parcelas catastrales pueden ser menos fincas registrales.',
    pedir: { a: 'Registro', que: 'Comprobar que las tres notas simples cubren las nueve parcelas; pedir las que falten.' },
    parcelas: [],
    defecto: { estado: 'recibido', enlace: NOTION + '3446b3cf48fe80e29d53f5364c802e83', nota: 'Tres notas simples compartidas por los dueños.' },
  },
  {
    id: 'certificacion-catastral', grupo: 'Propiedad',
    titulo: 'Datos catastrales de las nueve parcelas',
    porQue: 'Superficie, cultivos y construcciones según el Catastro. Es lo que hay que comparar con el Registro.',
    publico: 'Ya leídos del Catastro y volcados en el mapa y en la tabla: 119,2 ha, cultivos de cada subparcela y 2.495 m² construidos. Las fichas en PDF están en Notion.',
    parcelas: [],
    defecto: { estado: 'revisado', enlace: NOTION + '3446b3cf48fe80e29d53f5364c802e83' },
  },
  {
    id: 'registro-catastro', grupo: 'Propiedad',
    titulo: 'Coincidencia entre Registro y Catastro',
    porQue: 'Si la superficie o los linderos inscritos no coinciden con el plano catastral, conviene corregirlo antes de escriturar.',
    publico: 'El Catastro da 119,2 ha en nueve parcelas.',
    pedir: { a: 'Notaría', que: 'Comparar las notas simples con el Catastro y, si no coinciden, pedir la coordinación.' },
    parcelas: [],
  },
  {
    id: 'arrendamientos', grupo: 'Propiedad',
    titulo: 'Arrendamientos y cesiones vigentes',
    porQue: 'La oferta pide la finca libre de arrendamientos. Hay viña, pasto y regadío: alguien podría cultivarla o pastarla con un contrato, aunque sea verbal.',
    pedir: { a: 'Los dueños', que: 'Declaración por escrito de que no hay arrendamientos ni cesiones, o copia de los que haya.' },
    parcelas: [],
  },
  {
    id: 'ibi', grupo: 'Propiedad',
    titulo: 'IBI rústico y deudas al corriente',
    porQue: 'Las deudas del impuesto siguen a la finca.',
    pedir: { a: 'Ayuntamiento', que: 'Certificado de estar al corriente del IBI de las nueve parcelas (o los últimos recibos, a los dueños).' },
    parcelas: [],
  },

  // ── Urbanismo y construcciones ──────────────────────────────────────────
  {
    id: 'normas-urbanisticas', grupo: 'Urbanismo y construcciones',
    titulo: 'Normas Subsidiarias de Aldea del Fresno (1997) y clase de suelo',
    porQue: 'Fijan qué se puede construir y hacer en cada clase de suelo no urbanizable del municipio. Siguen vigentes con la Ley LIDER.',
    publico: 'Leídas enteras (capítulos 1 a 10) y cruzadas con el visor oficial de planeamiento de la Comunidad. La finca no tiene suelo común: 73 ha son Clase V de interés edafológico (agricultura, sin vivienda), 24 ha Clase I.2 de cauces y riberas (la mitad de la 19-2), 17 ha Clase II forestal y 4 ha Clase III forestal y paisajística. Ocupación máxima del 1 %, vivienda aneja de 120 m² solo donde la clase la admite, dos plantas, a 6 m de los linderos; toda obra con licencia y autorización de la Comunidad.',
    normas: ['sit-clase', 'nnss-clase-v', 'nnss-cauces', 'nnss-forestal', 'nnss-clase-iii', 'nnss-edificacion', 'nnss-ocupacion'],
    parcelas: [],
    defecto: { estado: 'revisado', enlace: '/alberche/documentos/normas-subsidiarias-aldea-del-fresno-1997-cap1-6.pdf', nota: 'Capítulos 1 a 6 y 7 a 10 adjuntos; clase de cada parcela en su ficha del mapa.' },
  },

  {
    id: 'regimen-suelo', grupo: 'Urbanismo y construcciones',
    titulo: 'Qué permite la ley autonómica: Ley 9/2001 y, desde enero, Ley LIDER',
    porQue: 'La Ley 10/2026 (LIDER), publicada el 4 de diciembre de 2026, sustituye el 4 de enero de 2027 a la Ley del Suelo de 2001 que estudiaron los arquitectos.',
    publico: 'Con la Ley LIDER el suelo no urbanizable de protección pasa a ser suelo rural protegido, y en él se pueden autorizar usos excepcionales: turismo rural, actividades docentes y divulgativas con alojamiento y rehabilitación de edificios existentes para usos turísticos, culturales, dotacionales o residenciales, aunque estén fuera de ordenación, salvo prohibición sectorial expresa. Se tramitan con una autorización excepcional del Ayuntamiento (un mes de información pública, vecinos, informes y procedimiento ambiental). La vivienda nueva aislada solo cabe en suelo rural no protegido.',
    normas: ['lider-43', 'lider-44', 'lider-dt3', 'suelo-29-arquitectos'],
    pedir: { a: 'Nuestro arquitecto', que: 'Confirmar qué usos del art. 43 de la Ley LIDER encajan, y si la prohibición de vivienda de la Clase V de las Normas limita la rehabilitación con destino residencial.' },
    parcelas: [],
  },

  {
    id: 'certificado-urbanistico', grupo: 'Urbanismo y construcciones',
    titulo: 'Certificado urbanístico de las parcelas',
    porQue: 'Lo que el Ayuntamiento firma sobre clasificación y usos. Es el papel que vale ante un banco o un notario.',
    pedir: { a: 'Ayuntamiento', que: 'Certificado de clasificación y calificación urbanística de las nueve parcelas.' },
    parcelas: [],
  },
  {
    id: 'construcciones', grupo: 'Urbanismo y construcciones',
    titulo: 'Situación legal de las construcciones',
    porQue: 'Hay 2.495 m² construidos (viviendas, naves y una pista, de 1950 a 1980). De si tienen licencia o están fuera de ordenación depende lo que se pueda hacer.',
    publico: 'Las Normas: un edificio fuera de ordenación solo admite seguridad, conservación y consolidación según su ficha del Inventario de Instalaciones en Suelo No Urbanizable, nunca ampliar ni poner baños de vivienda en un edificio que no lo es. La Ley LIDER abre desde enero de 2027 su rehabilitación para usos turísticos, culturales o dotacionales aunque estén fuera de ordenación. El Plan de Gestión lo ve compatible en zona B sin aumentar volumen.',
    normas: ['nnss-fuera-ordenacion', 'lider-43', 'plan-p202', 'plan-p203'],
    pedir: { a: 'Ayuntamiento', que: 'La ficha de cada construcción en el Inventario de Instalaciones en Suelo No Urbanizable de las Normas, y licencias o certificado de antigüedad de las parcelas 19-1, 19-2 y 19-28.' },
    parcelas: [P19_28, P19_2, P19_1],
    defecto: { estado: 'pendiente', enlace: NOTION + '3446b3cf48fe80d3ae05fea8fc07acae', nota: 'En Notion hay un resumen sobre construcciones cerca del río.' },
  },

  {
    id: 'informe-biodiversidad', grupo: 'Urbanismo y construcciones',
    titulo: 'Consulta previa de nuestro proyecto a Medio Ambiente',
    porQue: 'Cualquier plan o proyecto que pueda afectar a la ZEPA necesita informe ambiental, y los usos «valorables» del Plan de Gestión, autorización.',
    publico: 'Lo dicen las Normas (ZEPA) y el Plan de Gestión. El informe lo redacta el Área de Informes y Planificación y lo firma la D. G. de Biodiversidad (organigrama en Notion).',
    normas: ['nnss-zepa', 'plan-p203', 'forestal-39'],
    pedir: { a: 'Medio Ambiente (Comunidad de Madrid)', que: 'Presentar un anteproyecto (rehabilitación, agricultura sintrópica, visitas) y pedir una consulta previa, antes de la autorización excepcional del Ayuntamiento.' },
    parcelas: [],
    defecto: { estado: 'pendiente', enlace: NOTION + '3526b3cf48fe806ca39fc789323c1bcf' },
  },

  // ── Red Natura y monte ───────────────────────────────────────────────────
  {
    id: 'plan-gestion', grupo: 'Red Natura y monte',
    titulo: 'Plan de Gestión de la ZEC y la ZEPA del Alberche y el Cofio',
    porQue: 'Las nueve parcelas están enteras dentro de la ZEC y de la ZEPA. El plan dice qué se puede hacer en cada zona.',
    publico: 'Leído: 99 ha en zona B (usos tradicionales), 19 ha en zona C (uso general) y menos de 1 ha en zona A. En B son compatibles el turismo rural en edificios rehabilitados, los centros de educación ambiental y las huertas de autoconsumo; se autorizan caso a caso la rehabilitación y ampliación, el riego por goteo y los cambios de uso. En C, además, edificaciones auxiliares y regadíos nuevos.',
    normas: ['plan-p202', 'plan-p203', 'plan-p163'],
    parcelas: [],
    defecto: { estado: 'revisado' },
  },
  {
    id: 'montes-preservados', grupo: 'Red Natura y monte',
    titulo: 'Montes preservados',
    porQue: 'En monte preservado los cambios de uso están muy limitados.',
    publico: 'Según la Ley Forestal, todos los montes dentro de una ZEPA son montes preservados: toda la parte forestal de la finca lo es, no solo las 18 ha de encinar del mapa. Cambiar su uso necesita autorización previa, y si se reduce hay que reforestar el doble (o el cuádruple si es arbolado denso).',
    normas: ['forestal-20', 'forestal-39', 'forestal-43'],
    parcelas: [P14_4, P15_177, P16_2, P16_39],
    defecto: { estado: 'revisado' },
  },
  {
    id: 'incendio', grupo: 'Red Natura y monte',
    titulo: 'El incendio: fecha, perímetro y obligaciones',
    porQue: 'El mapa forestal marca unas 17 ha de la parcela 19-2 como desarbolado tras incendio.',
    publico: 'La Ley de Montes prohíbe cambiar el uso forestal de un terreno quemado durante al menos 30 años. En 2026 hubo dos incendios en el municipio: el de julio, que entró desde Villa del Prado, y el de agosto, de unas 330 ha.',
    normas: ['montes-50'],
    pedir: { a: 'Medio Ambiente (Comunidad de Madrid)', que: 'Perímetro y fecha de los incendios que tocaron la finca y si hay plan de restauración (y preguntar también a los dueños).' },
    parcelas: [P19_2],
  },
  {
    id: 'terreno-forestal', grupo: 'Red Natura y monte',
    titulo: 'Terreno forestal: pasar a cultivo',
    porQue: 'Buena parte de la finca es terreno forestal aunque no tenga árboles.',
    publico: 'En montes no catalogados se puede autorizar pasar de forestal a agrícola, valorando suelo, pendiente y valor ecológico. El Plan de Gestión exige autorización expresa para roturar. Plantar en lo que ya es cultivo no necesita calificación urbanística.',
    normas: ['forestal-40', 'plan-p163', 'suelo-29-4'],
    parcelas: [P19_2, P19_1, P16_40, P16_2, P16_39, P14_4, P15_177],
    defecto: { estado: 'revisado', nota: 'La autorización se pedirá con el proyecto, en la consulta a Medio Ambiente.' },
  },
  {
    id: 'habitats', grupo: 'Red Natura y monte',
    titulo: 'Hábitats de interés comunitario',
    porQue: 'Son lo que el Plan de Gestión protege.',
    publico: 'Dehesa de encina (6310) en casi toda la 14-4 y dos tercios de la 15-177; bosques de ribera y fresnedas en la 19-2. Cualquier proyecto debe mantenerlos.',
    parcelas: [P14_4, P15_177, P19_2],
    defecto: { estado: 'revisado' },
  },

  // ── Agua ─────────────────────────────────────────────────────────────────
  {
    id: 'dph', grupo: 'Agua',
    titulo: 'Río Alberche y arroyos: dominio público',
    porQue: 'Por la finca pasan tres arroyos y la 19-2 y la 19-28 llegan al Alberche.',
    publico: 'Ley de Aguas: 5 m de servidumbre y 100 m de policía a cada lado del cauce. Normas: 24 ha de la finca son Clase I.2 de cauces y riberas (casi la mitad de la 19-2), con franja protegida de 25 m (cauce permanente) o 15 m (estacional) y vallas a 5 m. Plan de Gestión: fitosanitarios a más de 10 m del agua.',
    normas: ['aguas-6', 'nnss-cauces', 'nnss-vias', 'plan-p163'],
    pedir: { a: 'Confederación del Tajo', que: 'Si hay deslinde y qué construcciones quedan en la zona de policía.' },
    parcelas: [P19_28, P19_2, P16_1, P16_40, P16_2, P16_39, P14_4],
    defecto: { estado: 'pendiente', enlace: NOTION + '3446b3cf48fe80d3ae05fea8fc07acae' },
  },
  {
    id: 'derechos-agua', grupo: 'Agua',
    titulo: 'Derechos de agua: pozos y riego',
    porQue: 'El Catastro da casi 12 ha de regadío en la 19-1 y la 19-2. Regar exige un derecho inscrito.',
    publico: 'En zona B el regadío nuevo es incompatible salvo por goteo, que se puede autorizar. En zona C es compatible.',
    normas: ['plan-p202', 'plan-p203'],
    pedir: { a: 'Confederación del Tajo', que: 'Inscripción de los pozos en el Registro de Aguas o el Catálogo de aguas privadas (y los títulos, a los dueños).' },
    parcelas: [P19_1, P19_2],
  },

  // ── Campo, caza y vías ───────────────────────────────────────────────────
  {
    id: 'via-pecuaria', grupo: 'Campo, caza y vías',
    titulo: 'Cordel de las Merinas',
    porQue: 'El cordel toca las parcelas 14-4 y 15-177.',
    publico: 'Es dominio público de la Comunidad, puede medir hasta 37,5 m de ancho y en él se prohíben caza, vertidos y asfaltado. No se puede vallar ni ocupar.',
    normas: ['vias-3', 'vias-43', 'nnss-vias'],
    pedir: { a: 'Medio Ambiente (Comunidad de Madrid)', que: 'Si está deslindado y cuál es su anchura y trazado exactos (Área de Vías Pecuarias).' },
    parcelas: [P14_4, P15_177],
  },
  {
    id: 'coto', grupo: 'Campo, caza y vías',
    titulo: 'Coto de caza M-10254 «Alberche»',
    porQue: 'Las nueve parcelas están dentro de este coto de caza menor.',
    pedir: { a: 'Los dueños', que: 'Quién es el titular del coto, si hay contrato de caza y cuándo vence.' },
    parcelas: [],
  },
  {
    id: 'vina', grupo: 'Campo, caza y vías',
    titulo: 'Viñedo: registro vitícola',
    porQue: 'El Catastro da unas 35 ha de viña de secano. Plantar o replantar viña necesita autorización.',
    pedir: { a: 'Agricultura (Comunidad de Madrid)', que: 'Qué viña está inscrita en el Registro Vitícola (y lo que hay plantado de verdad, en la visita).' },
    parcelas: [P19_2, P19_1, P16_1, P16_40, P16_2, P16_39],
  },
  {
    id: 'pac', grupo: 'Campo, caza y vías',
    titulo: 'SIGPAC y ayudas de la PAC',
    porQue: 'Si los dueños cobran ayudas de la PAC, hay derechos que se pueden transmitir con la finca.',
    pedir: { a: 'Los dueños', que: 'Su última declaración de la PAC y los derechos de pago que tengan.' },
    parcelas: [],
  },
];

/** The phases a document goes through, and how many of them are done in a given state. */
export function fases(d: DocCatalogo, estado: EstadoDoc): { nombre: string; hecha: boolean }[] {
  const nombres = [...(d.publico ? ['Lo público'] : []), ...(d.pedir ? ['Pedido', 'Recibido'] : []), 'Resuelto'];
  const rango = { pendiente: 0, pedido: 1, recibido: 2, revisado: 99, no_aplica: 99 }[estado];
  return nombres.map((nombre, i) => {
    if (nombre === 'Lo público') return { nombre, hecha: true };
    const k = d.publico ? i : i + 1; // position counted from «Pedido» = 1
    return { nombre, hecha: nombre === 'Resuelto' ? rango >= 99 : k <= rango };
  });
}
