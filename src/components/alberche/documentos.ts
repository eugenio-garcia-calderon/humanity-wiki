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
    titulo: 'Normas Subsidiarias de Aldea del Fresno (1997)',
    porQue: 'Fijan qué se puede construir y hacer en cada clase de suelo no urbanizable del municipio.',
    publico: 'Leído el capítulo 10. Todo el suelo no urbanizable está protegido y el término entero está en la ZEPA. Vivienda ligada a una instalación: 120 m² como máximo, dos plantas, a 6 m de los linderos. Ocupación: 1 % de la parcela, más un 30 % al aire libre. En espacios forestales (clase II): parcela mínima de 30 ha y vivienda solo para guarda. Toda obra: licencia municipal y autorización previa de la Comunidad.',
    normas: ['nnss-zepa', 'nnss-edificacion', 'nnss-ocupacion', 'nnss-forestal'],
    pedir: { a: 'Ayuntamiento', que: 'Saber en qué clase de suelo (I a V) está cada parcela según el plano de clasificación.' },
    parcelas: [],
    defecto: { estado: 'recibido', enlace: '/alberche/documentos/normas-subsidiarias-aldea-del-fresno-1997-cap7-10.pdf', nota: 'Capítulos 7 a 10 adjuntos. Los planos están en Notion.' },
  },
  {
    id: 'regimen-suelo', grupo: 'Urbanismo y construcciones',
    titulo: 'Qué permite la Ley del Suelo de Madrid (art. 29)',
    porQue: 'Es la ley que dice qué se puede autorizar en suelo no urbanizable protegido, y se reformó en diciembre de 2024.',
    publico: 'Con protección sectorial (aquí Red Natura y monte) solo se autoriza lo que prevea esa legislación (art. 29.1); para la finca es el Plan de Gestión, que en zona B considera compatible el turismo rural en edificios rehabilitados sin aumentar volumen. Sin calificación urbanística: casetas de aperos de 15 m², plantar, vallar, sondeos y huertos (art. 29.4).',
    normas: ['suelo-29-arquitectos', 'suelo-29-1', 'suelo-29-3', 'suelo-29-4', 'plan-p202'],
    pedir: { a: 'Nuestro arquitecto', que: 'Confirmar que el apartado 29.3 e) y f) (turismo rural y rehabilitación) se puede usar aquí, o que hay que ir por el 29.1 y el Plan de Gestión.' },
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
    porQue: 'Hay 2.495 m² construidos (viviendas, naves y una pista, de 1950 a 1980). De si tienen licencia depende lo que se pueda rehabilitar.',
    publico: 'En zona B, rehabilitar, ampliar o mejorar edificios se puede autorizar caso a caso, y el turismo rural en edificios rehabilitados es compatible sin aumentar volumen. Las Normas remiten a su artículo 2.4 para los edificios existentes, que no está en los capítulos que tenemos.',
    normas: ['plan-p202', 'plan-p203', 'suelo-29-arquitectos'],
    pedir: { a: 'Ayuntamiento', que: 'Licencias o certificado de antigüedad de las construcciones de las parcelas 19-1, 19-2 y 19-28, y el artículo 2.4 de las Normas.' },
    parcelas: [P19_28, P19_2, P19_1],
    defecto: { estado: 'pendiente', enlace: NOTION + '3446b3cf48fe80d3ae05fea8fc07acae', nota: 'En Notion hay un resumen sobre construcciones cerca del río.' },
  },
  {
    id: 'informe-biodiversidad', grupo: 'Urbanismo y construcciones',
    titulo: 'Consulta previa de nuestro proyecto a Medio Ambiente',
    porQue: 'Cualquier plan o proyecto que pueda afectar a la ZEPA necesita informe ambiental, y los usos «valorables» del Plan de Gestión, autorización.',
    publico: 'Lo dicen las Normas (ZEPA) y el Plan de Gestión. El informe lo redacta el Área de Informes y Planificación y lo firma la D. G. de Biodiversidad (organigrama en Notion).',
    normas: ['nnss-zepa', 'plan-p203', 'forestal-39'],
    pedir: { a: 'Medio Ambiente (Comunidad de Madrid)', que: 'Presentar un anteproyecto (rehabilitación, agricultura sintrópica, visitas) y pedir una consulta previa.' },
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
    publico: 'Ley de Aguas: 5 m de servidumbre y 100 m de policía a cada lado del cauce. Normas: franja protegida de 25 m (cauce permanente) o 15 m (estacional) y vallas a 5 m. Plan de Gestión: fitosanitarios a más de 10 m del agua.',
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
