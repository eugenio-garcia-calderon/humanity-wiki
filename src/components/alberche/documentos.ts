// What to gather before buying the Alberche estate, worked out from what the public maps say about each
// parcel (datos.ts) and from the team's own legal folder in Notion (2026-12-13). Each entry says why it
// matters, who issues it and which parcels it concerns. It is a checklist to ask the right questions,
// not legal advice: the texts say «comprobar», «pedir», never «está prohibido» where that depends on a file
// nobody has read yet.
//
// `defecto` is the starting state when nobody has saved one: what the Notion folder already holds.

export type EstadoDoc = 'pendiente' | 'pedido' | 'recibido' | 'revisado' | 'no_aplica';

export const ESTADOS: { id: EstadoDoc; nombre: string }[] = [
  { id: 'pendiente', nombre: 'Pendiente' },
  { id: 'pedido', nombre: 'Pedido' },
  { id: 'recibido', nombre: 'Recibido' },
  { id: 'revisado', nombre: 'Revisado' },
  { id: 'no_aplica', nombre: 'No aplica' },
];

export type Grupo = 'Propiedad' | 'Urbanismo y construcciones' | 'Red Natura y monte' | 'Agua' | 'Campo, caza y vías' ;
export const GRUPOS: Grupo[] = ['Propiedad', 'Urbanismo y construcciones', 'Red Natura y monte', 'Agua', 'Campo, caza y vías'];

export type DocCatalogo = {
  id: string;
  grupo: Grupo;
  titulo: string;
  porQue: string;
  quien: string;
  /** Parcel references it concerns; empty = the whole estate. */
  parcelas: string[];
  defecto?: { estado: EstadoDoc; enlace?: string; nota?: string };
};

const NOTION = 'https://lighthumanity.notion.site/';
export const NOTION_RAIZ = NOTION + '3436b3cf48fe8054b182d1dbc43736e5';

// Parcels by reference, so the list below reads as what it is.
const P19_28 = '28008A019000280000AQ', P19_2 = '28008A019000020000AT', P19_1 = '28008A019000010000AL';
const P16_1 = '28008A016000010000AB', P16_40 = '28008A016000400000AP', P16_2 = '28008A016000020000AY';
const P16_39 = '28008A016000390000AT', P14_4 = '28008A014000040000AJ', P15_177 = '28008A015001770000AZ';

export const DOCUMENTOS: DocCatalogo[] = [
  // ── Propiedad ────────────────────────────────────────────────────────────
  {
    id: 'nota-simple', grupo: 'Propiedad',
    titulo: 'Nota simple de cada finca registral',
    porQue: 'Dice quién es el dueño, qué cargas tiene (hipotecas, embargos, servidumbres) y qué superficie inscrita. Nueve parcelas catastrales pueden ser menos fincas registrales: hay que saber cuántas son y que estén todas.',
    quien: 'Registro de la Propiedad (se pide en línea en registradores.org)',
    parcelas: [],
    defecto: { estado: 'recibido', enlace: NOTION + '3446b3cf48fe80e29d53f5364c802e83', nota: 'Tres notas simples compartidas por los dueños. Falta comprobar que cubren las nueve parcelas.' },
  },
  {
    id: 'certificacion-catastral', grupo: 'Propiedad',
    titulo: 'Certificación catastral descriptiva y gráfica de las nueve parcelas',
    porQue: 'Superficie, cultivos y construcciones según el Catastro, con el plano. Es lo que hay que comparar con el Registro.',
    quien: 'Sede Electrónica del Catastro',
    parcelas: [],
    defecto: { estado: 'recibido', enlace: NOTION + '3446b3cf48fe80e29d53f5364c802e83', nota: 'Las nueve fichas están en Notion.' },
  },
  {
    id: 'registro-catastro', grupo: 'Propiedad',
    titulo: 'Coincidencia entre Registro y Catastro',
    porQue: 'Si la superficie o los linderos inscritos no coinciden con el plano catastral (119,2 ha), conviene que se corrija antes de escriturar, no después.',
    quien: 'Notaría y Registro',
    parcelas: [],
  },
  {
    id: 'arrendamientos', grupo: 'Propiedad',
    titulo: 'Arrendamientos y cesiones vigentes',
    porQue: 'La oferta pide la finca libre de arrendamientos. Hay viña, pasto y regadío: preguntar si alguien la cultiva o la pasta con contrato, aunque sea verbal.',
    quien: 'Los dueños, por escrito',
    parcelas: [],
  },
  {
    id: 'ibi', grupo: 'Propiedad',
    titulo: 'IBI rústico y deudas al corriente',
    porQue: 'Las deudas del impuesto siguen a la finca: un certificado de que no hay recibos pendientes.',
    quien: 'Ayuntamiento de Aldea del Fresno',
    parcelas: [],
  },

  // ── Urbanismo y construcciones ──────────────────────────────────────────
  {
    id: 'normas-urbanisticas', grupo: 'Urbanismo y construcciones',
    titulo: 'Normas urbanísticas de Aldea del Fresno y clasificación del suelo',
    porQue: 'Qué clase de suelo es cada parcela y qué usos admite. Las Normas Subsidiarias de 1997 y sus planos ya están en Notion; falta ver la ficha de cada parcela.',
    quien: 'Ayuntamiento de Aldea del Fresno',
    parcelas: [],
    defecto: { estado: 'recibido', enlace: NOTION + '34a6b3cf48fe807f9c63dc3537a2e03d', nota: 'Normas Subsidiarias de 1997, planos y capítulo 7 (normas de protección).' },
  },
  {
    id: 'certificado-urbanistico', grupo: 'Urbanismo y construcciones',
    titulo: 'Certificado o cédula urbanística de las parcelas',
    porQue: 'Lo que el Ayuntamiento firma sobre la clasificación y los usos permitidos. Es el papel que vale frente a un banco o un notario, no la lectura propia de las normas.',
    quien: 'Ayuntamiento de Aldea del Fresno',
    parcelas: [],
  },
  {
    id: 'construcciones', grupo: 'Urbanismo y construcciones',
    titulo: 'Situación legal de las construcciones',
    porQue: 'El Catastro da 2.495 m² construidos: viviendas, naves agrarias y una pista deportiva, de 1950 a 1980. Hay que saber si tienen licencia o si están en situación de tolerancia, porque de eso depende si se pueden rehabilitar. El Catastro y el Registro no dan legalidad urbanística.',
    quien: 'Ayuntamiento (licencias y certificado de antigüedad) y un técnico que las visite',
    parcelas: [P19_28, P19_2, P19_1],
    defecto: { estado: 'pendiente', enlace: NOTION + '3446b3cf48fe80d3ae05fea8fc07acae', nota: 'En Notion hay un resumen sobre construcciones cerca del río.' },
  },
  {
    id: 'informe-biodiversidad', grupo: 'Urbanismo y construcciones',
    titulo: 'Informe sectorial de biodiversidad para el proyecto',
    porQue: 'Cualquier obra o cambio de uso en suelo rústico protegido de Madrid pasa por este informe antes de la licencia. Conviene presentar el proyecto (agricultura sintrópica, rehabilitación) y preguntar antes de comprar.',
    quien: 'Dirección General de Biodiversidad y Gestión Forestal (Área de Informes y Planificación)',
    parcelas: [],
    defecto: { estado: 'pendiente', enlace: NOTION + '3526b3cf48fe806ca39fc789323c1bcf', nota: 'Organigrama de quién lo redacta y quién lo firma, en Notion.' },
  },

  // ── Red Natura y monte ───────────────────────────────────────────────────
  {
    id: 'plan-gestion', grupo: 'Red Natura y monte',
    titulo: 'Plan de Gestión de la ZEC «Cuencas de los ríos Alberche y Cofio» y la ZEPA «Encinares del río Alberche y río Cofio»',
    porQue: 'Las nueve parcelas están enteras dentro de la ZEC y de la ZEPA. El plan reparte el terreno en zonas: aquí casi todo es zona B (protección y usos tradicionales, 99 ha), 19 ha son zona C (uso general) y menos de 1 ha es zona A (conservación prioritaria, junto al río). Leer qué permite cada zona.',
    quien: 'Comunidad de Madrid (Decreto del Plan de Gestión, publicado en el BOCM)',
    parcelas: [],
  },
  {
    id: 'montes-preservados', grupo: 'Red Natura y monte',
    titulo: 'Montes preservados: qué se puede hacer en el encinar',
    porQue: 'Unas 18 ha son monte preservado según la Ley Forestal de Madrid (Ley 16/1995): el 96 % de la parcela 14-4 y el 71 % de la 15-177, y trozos de la 16-2 y la 16-39. En monte preservado los cambios de uso están muy limitados. Preguntar qué aprovechamientos y mejoras se admiten.',
    quien: 'Dirección General de Biodiversidad y Gestión Forestal',
    parcelas: [P14_4, P15_177, P16_2, P16_39],
  },
  {
    id: 'incendio', grupo: 'Red Natura y monte',
    titulo: 'El incendio: fecha, superficie y obligaciones',
    porQue: 'El mapa forestal marca unas 17 ha de la parcela 19-2 como «temporalmente desarbolado» tras un incendio. La Ley de Montes (Ley 43/2003) impide, con pocas excepciones, cambiar el uso forestal de un terreno quemado durante 30 años, y puede haber obligación de restaurarlo. Saber cuándo fue, si hay plan de restauración y quién lo paga.',
    quien: 'Comunidad de Madrid (Agentes Forestales y Gestión Forestal)',
    parcelas: [P19_2],
  },
  {
    id: 'terreno-forestal', grupo: 'Red Natura y monte',
    titulo: 'Terreno forestal: desbroces, cortas y cambios de cultivo',
    porQue: 'Buena parte de la finca es terreno forestal aunque no tenga árboles (matorral, retamar, pastizal). Ahí desbrozar, cortar o plantar otra cosa suele necesitar permiso. Las zonas que ya son cultivo (unas 36 ha) dan más libertad.',
    quien: 'Comunidad de Madrid (Gestión Forestal)',
    parcelas: [P19_2, P19_1, P16_40, P16_2, P16_39, P14_4, P15_177],
  },
  {
    id: 'habitats', grupo: 'Red Natura y monte',
    titulo: 'Hábitats de interés comunitario',
    porQue: 'Dehesa de encina (hábitat 6310) en casi toda la 14-4 y dos tercios de la 15-177, y bosques de ribera y fresnedas en la 19-2. Son lo que el plan de gestión protege: cualquier proyecto debe mantenerlos o mejorarlos.',
    quien: 'Comunidad de Madrid (inventario de hábitats)',
    parcelas: [P14_4, P15_177, P19_2],
  },

  // ── Agua ─────────────────────────────────────────────────────────────────
  {
    id: 'dph', grupo: 'Agua',
    titulo: 'Dominio público hidráulico del río Alberche y los arroyos',
    porQue: 'Por la finca pasan el arroyo de la Berciana o Valdeniebla, el barranco de Serrantes y el arroyo del Alto Peral, y la 19-2 y la 19-28 llegan al Alberche. El cauce es público aunque esté dentro de la finca; en 5 m a cada lado (servidumbre) y 100 m (policía) las obras necesitan autorización. Pedir si hay deslinde y qué construcciones quedan dentro.',
    quien: 'Confederación Hidrográfica del Tajo',
    parcelas: [P19_28, P19_2, P16_1, P16_40, P16_2, P16_39, P14_4],
    defecto: { estado: 'pendiente', enlace: NOTION + '3446b3cf48fe80d3ae05fea8fc07acae', nota: 'Resumen sobre construcciones en el dominio público hidráulico, en Notion.' },
  },
  {
    id: 'derechos-agua', grupo: 'Agua',
    titulo: 'Derechos de agua: pozos y concesiones de riego',
    porQue: 'El Catastro da casi 12 ha de regadío en la 19-1 y la 19-2. Regar exige un derecho inscrito; sin él, el regadío es solo una palabra en una ficha. Pedir la inscripción en el Registro de Aguas o el Catálogo de aguas privadas, y ver los pozos.',
    quien: 'Confederación Hidrográfica del Tajo (Registro de Aguas)',
    parcelas: [P19_1, P19_2],
  },

  // ── Campo, caza y vías ───────────────────────────────────────────────────
  {
    id: 'via-pecuaria', grupo: 'Campo, caza y vías',
    titulo: 'Cordel de las Merinas (vía pecuaria)',
    porQue: 'El cordel toca las parcelas 14-4 y 15-177. Una vía pecuaria es pública, no se puede vallar ni ocupar, y un cordel puede medir hasta 37,5 m de ancho. Pedir si está deslindado y por dónde pasa exactamente.',
    quien: 'Comunidad de Madrid (Área de Vías Pecuarias)',
    parcelas: [P14_4, P15_177],
  },
  {
    id: 'coto', grupo: 'Campo, caza y vías',
    titulo: 'Coto de caza M-10254 «Alberche»',
    porQue: 'Las nueve parcelas están dentro de este coto de caza menor. Saber quién es el titular, si hay un contrato de arrendamiento de la caza y cuándo vence.',
    quien: 'Los dueños y la Comunidad de Madrid (registro de cotos)',
    parcelas: [],
  },
  {
    id: 'vina', grupo: 'Campo, caza y vías',
    titulo: 'Viñedo: registro vitícola y autorizaciones de plantación',
    porQue: 'El Catastro da unas 35 ha de viña de secano. Plantar o replantar viña necesita autorización, y la que ya está inscrita en el Registro Vitícola vale dinero. Comprobar qué hay plantado de verdad y qué está inscrito.',
    quien: 'Comunidad de Madrid (Registro Vitícola)',
    parcelas: [P19_2, P19_1, P16_1, P16_40, P16_2, P16_39],
  },
  {
    id: 'pac', grupo: 'Campo, caza y vías',
    titulo: 'SIGPAC y ayudas de la PAC',
    porQue: 'Los recintos SIGPAC dicen qué uso agrícola reconoce la administración, y si los dueños cobran ayudas de la PAC hay derechos que se pueden transmitir con la finca.',
    quien: 'Los dueños (su última declaración de la PAC) y el visor SIGPAC',
    parcelas: [],
  },
];
