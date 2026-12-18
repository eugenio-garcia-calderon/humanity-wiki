// ============================================================================
// EL MAPA DE LA PSIQUE DE JUNG — content (2026-12-18, Eugenio)
// ============================================================================
// «El mapa mental de Jung… el self, el ego, la persona, el ánima, el animus, el inconsciente colectivo… un esquema
// animado donde al hacer hover se explica la conexión entre uno y otro… qué está dentro, qué está supervisando,
// cómo se conectan en diferentes órdenes de jerarquía y cómo nos sirve para navegar el mundo exterior y el
// mundo interior.»
//
// The model is the classic one of Jung's analytical psychology, drawn as nested spheres (the picture Jolande Jacobi
// made popular, and the shape of Jung's own mandalas): persona at the rim, consciousness with the ego, the personal
// unconscious with the shadow and the complexes, anima/animus at the threshold, the collective unconscious with the
// archetypes, and the Self at the deepest point — which is also the whole circle. The texts are ours, written from
// Jung's ideas; no quotation.
//
// 2026-12-18 12:38, Eugenio: «coloca el mundo exterior a la izquierda y coloca una esfera con una nariz y un ojo de
// perfil, que se entienda que es el ser humano, y coloca la persona como lo que el mundo exterior ve. Y luego coloca
// el resto de mecanismos ordenados de izquierda a derecha, desde el mundo exterior hasta el mundo interior, que está
// a la derecha del todo.» So the sphere is a head in profile looking left, at the outer world; its face is the
// persona; each inner sphere is shifted to the right of the one that holds it, so depth reads left to right; and
// the inner world is the starry night beyond the back of the head.
//
// 13:29, the same day: «Haz que la persona esté alineada en la misma línea horizontal entre el mundo exterior, el ego,
// el self y el mundo interior. Cambia self por ser… el círculo de la persona que lo has puesto en gris, ponlo en otro
// color… en vez de repetir [una figura] no solo en una esfera grande sino en una esfera pequeña… que sea estos que son
// grandes en vez de los pequeños. Y que el mundo exterior también sea como otro círculo que está separado que es
// grande. Y el mundo interior quítalo porque se entiende que es todo lo que está dentro de esa gran cabeza humana.»
// So each figure IS its sphere (no small circles any more): persona = the head, ego = consciousness, shadow and
// complexes = the two halves of the personal unconscious, anima/animus = the threshold, archetypes = the collective
// unconscious, the Ser (Jung's Self) = the golden core; the outer world is a big circle of its own, apart; and the
// inner world is no figure: it is everything inside the head. All names sit on one horizontal line.
//
// 13:55: «También divide el ánima y el ánimus en dos partes del mismo círculo. Y en cada parte indica lo que representa
// el ánima y lo que representa el ánimus.» So the threshold is cut in two like the personal unconscious: ánima above,
// ánimus below, each its own figure. They are one function seen from its two poles, so they share their connections:
// the connections name 'anima' and stand for the pair (`PAREJA`); in the drawing they meet at the line between them.

export type IdNodo =
  | 'exterior' | 'persona' | 'ego' | 'sombra' | 'complejos' | 'anima' | 'animus' | 'arquetipos' | 'self';
export type IdAnillo = 'persona' | 'consciencia' | 'personal' | 'umbral' | 'colectivo';

export interface Nodo {
  id: IdNodo;
  nombre: string;
  /** Other name, in small letters under the name. */
  alias?: string;
  lema: string;
  texto: string;
  ejemplo: string;
  /** The sphere that draws it (none for the outer world and the Ser, which have their own circles). */
  dentroDe?: IdAnillo;
}

export interface Anillo {
  id: IdAnillo;
  nombre: string;
  /** The circle that holds this sphere and everything inside it (the persona's is the head itself). */
  cx: number; r: number;
  texto: string;
}

export type TipoConexion = 'regula' | 'expresa' | 'adapta' | 'rechaza' | 'compensa' | 'proyecta' | 'puente' | 'nucleo' | 'sincronicidad';

export interface Conexion {
  de: IdNodo; a: IdNodo;
  tipo: TipoConexion;
  titulo: string;
  texto: string;
  /** Bend of the curve in the map, perpendicular to the line (+ right of the way from `de` to `a`). */
  curva?: number;
}

export const TIPOS: Record<TipoConexion, { nombre: string; color: string; guion?: string }> = {
  regula: { nombre: 'Supervisa y ordena', color: '#fcd34d' },
  expresa: { nombre: 'Se expresa a través de', color: '#fdba74' },
  adapta: { nombre: 'Media con un mundo', color: '#cbd5e1' },
  rechaza: { nombre: 'Rechaza y esconde', color: '#a78bfa', guion: '2 7' },
  compensa: { nombre: 'Compensa', color: '#c4b5fd', guion: '10 8' },
  proyecta: { nombre: 'Proyecta fuera', color: '#fb7185', guion: '4 6' },
  puente: { nombre: 'Hace de puente', color: '#f9a8d4' },
  nucleo: { nombre: 'Es el núcleo de', color: '#818cf8' },
  sincronicidad: { nombre: 'Sincronicidad', color: '#5eead4', guion: '1 9' },
};

export const ANILLOS: Anillo[] = [
  {
    id: 'persona', nombre: 'Persona', cx: 560, r: 450,
    texto: 'La cara: lo que el mundo exterior ve de nosotros. Es el borde donde lo de dentro se encuentra con lo de fuera.',
  },
  {
    id: 'consciencia', nombre: 'Consciencia', cx: 610, r: 395,
    texto: 'Todo lo que sé que pienso, siento, percibo e intuyo. Es la parte pequeña e iluminada de la psique, como la punta de un iceberg, y su centro es el ego.',
  },
  {
    id: 'personal', nombre: 'Inconsciente personal', cx: 670, r: 330,
    texto: 'Lo que fue mío y ya no recuerdo, lo que reprimí y lo que aún no ha llegado a la consciencia. Aquí viven la sombra y los complejos. Es biográfico: cada uno tiene el suyo.',
  },
  {
    id: 'umbral', nombre: 'El umbral', cx: 730, r: 260,
    texto: 'El umbral entre lo personal y lo colectivo. Lo guardan el ánima y el ánimus, las figuras que conducen hacia lo más hondo.',
  },
  {
    id: 'colectivo', nombre: 'Inconsciente colectivo', cx: 790, r: 195,
    texto: 'El fondo que compartimos todos los seres humanos, heredado como heredamos la forma del cuerpo. No contiene recuerdos, sino formas: los arquetipos, que aparecen igual en los mitos, los cuentos y los sueños de todas las culturas.',
  },
];

export const NODOS: Nodo[] = [
  {
    id: 'exterior', nombre: 'Mundo exterior', lema: 'Lo que está fuera de mí',
    texto: 'Las personas, la sociedad, el trabajo, la naturaleza. La psique lo toca a través de la persona, y a veces lo ve teñido de lo que proyecta en él.',
    ejemplo: 'Una reunión de trabajo, una cena familiar, la calle.',
  },
  {
    id: 'persona', nombre: 'Persona', alias: 'la máscara', dentroDe: 'persona',
    lema: 'Cómo me muestro',
    texto: 'La máscara del teatro griego: el papel con el que nos presentamos al mundo, y lo único que el mundo exterior ve de nosotros. Es necesaria para convivir. El problema llega cuando uno se identifica con ella y olvida quién la lleva puesta.',
    ejemplo: 'La seriedad de la médica en la consulta, la simpatía del vendedor, la imagen en las redes.',
  },
  {
    id: 'ego', nombre: 'Ego', alias: 'el yo', dentroDe: 'consciencia',
    lema: 'El centro de la consciencia',
    texto: 'Lo que llamo «yo»: quien recuerda, decide y se siente continuo a lo largo de la vida. Ilumina una parte pequeña de la psique y a menudo cree que es toda.',
    ejemplo: '«Yo he decidido cambiar de trabajo.»',
  },
  {
    id: 'sombra', nombre: 'Sombra', dentroDe: 'personal',
    lema: 'Lo que no quiero ver de mí',
    texto: 'Todo lo que el ego no acepta como propio: defectos, impulsos y también talentos que no se dejaron vivir. No desaparece por ignorarla: actúa a nuestras espaldas y se ve fuera, en los demás. Integrarla devuelve energía y humildad.',
    ejemplo: 'Lo que más te irrita de otra persona suele hablar de ti.',
  },
  {
    id: 'complejos', nombre: 'Complejos', dentroDe: 'personal',
    lema: 'Nudos con vida propia',
    texto: 'Racimos de recuerdos, imágenes y emociones agrupados alrededor de una herida o una experiencia fuerte. Tienen energía propia: cuando se activan, toman el mando y reaccionamos de más. Jung los descubrió midiendo los titubeos en su test de asociación de palabras.',
    ejemplo: 'Un comentario sin importancia sobre tu trabajo y, de pronto, te sientes como a los diez años.',
  },
  {
    id: 'anima', nombre: 'Ánima', alias: 'lo femenino interior', dentroDe: 'umbral',
    lema: 'Sentir, intuir, imaginar',
    texto: 'La imagen interior de lo femenino. Jung la describió en el hombre, y hoy se entiende como una parte de cualquier persona: el sentimiento, la intuición, la receptividad, la imaginación, la relación con la vida emocional. Inspira y seduce; en su forma inmadura trae caprichos y cambios de humor, y en la madura, alma y profundidad. Junto con el ánimus guía hacia dentro: es para el mundo interior lo que la persona es para el exterior.',
    ejemplo: 'La musa de un artista, la mujer misteriosa que aparece en los sueños, una nostalgia que no se sabe de qué es.',
  },
  {
    id: 'animus', nombre: 'Ánimus', alias: 'lo masculino interior', dentroDe: 'umbral',
    lema: 'Pensar, decidir, actuar',
    texto: 'La imagen interior de lo masculino. Jung lo describió en la mujer, y hoy se entiende como una parte de cualquier persona: la razón, la palabra, el juicio, la iniciativa, el sentido. En su forma inmadura es una voz que opina y juzga sin piedad; en la madura da firmeza, claridad y capacidad de actuar. Junto con el ánima guía hacia dentro.',
    ejemplo: 'La voz interior que dice «tienes que…», el héroe o el sabio de los sueños, la fuerza para defender una idea propia.',
  },
  {
    id: 'arquetipos', nombre: 'Arquetipos', dentroDe: 'colectivo',
    lema: 'Las formas que compartimos',
    texto: 'Patrones universales de imagen y conducta: la Gran Madre, el Padre, el Héroe, el Niño, el Viejo Sabio, el Embaucador. No se ven directamente: se reconocen en los símbolos que producen, en los mitos de todos los pueblos y en nuestros sueños.',
    ejemplo: 'El viaje del héroe, igual en la Odisea, en un cuento infantil y en una película de hoy.',
  },
  {
    id: 'self', nombre: 'Ser', alias: 'el Self o sí-mismo de Jung',
    lema: 'El centro y la totalidad',
    texto: 'El centro de la psique entera y, a la vez, su totalidad: el círculo y su centro. Ordena, regula y empuja a cada persona a llegar a ser quien es. Se expresa en símbolos de unidad, como el mandala, la piedra o el niño divino.',
    ejemplo: 'La sensación de que tu vida tiene un sentido que no has elegido tú del todo.',
  },
];

/**
 * The archetypes drawn as stars in the collective unconscious, each with its own card (14:05, Eugenio: «permite que
 * los arquetipos se pueda pinchar en ellos o hacer hover y ver la información»). `a` is the star's angle around the
 * sphere's centre.
 */
export interface Arquetipo { nombre: string; a: number; lema: string; texto: string; ejemplo: string }
export const ARQUETIPOS: Arquetipo[] = [
  { nombre: 'Gran Madre', a: -125, lema: 'Lo que nutre y lo que retiene',
    texto: 'La fuerza que da vida, alimenta y protege; y, en su cara oscura, la que retiene y no deja marchar. Aparece como la tierra, el mar, la diosa, la abuela sabia o la bruja de los cuentos.',
    ejemplo: 'La Madre Tierra, Deméter, la Virgen; también el hogar del que cuesta irse.' },
  { nombre: 'Héroe', a: -90, lema: 'Salir, atreverse, volver cambiado',
    texto: 'El impulso de dejar lo conocido, enfrentarse a la prueba y volver transformado. Es el ego que crece y se atreve. Su peligro es creerse invencible.',
    ejemplo: 'Ulises, Hércules, el viaje del héroe de tantas películas, o cualquiera que empieza un camino difícil.' },
  { nombre: 'Viejo Sabio', a: -55, lema: 'El guía que aparece cuando no sabemos',
    texto: 'El consejo, el conocimiento y el sentido que llegan cuando estamos perdidos. Jung tuvo el suyo en sus sueños y visiones, un anciano al que llamó Filemón.',
    ejemplo: 'Merlín, el maestro, el abuelo que dice la frase justa en el momento justo.' },
  { nombre: 'Embaucador', a: 55, lema: 'El que rompe las reglas',
    texto: 'El bromista que engaña, desordena y se ríe de lo sagrado. Trae el caos que obliga a cambiar y desinfla lo que se toma demasiado en serio.',
    ejemplo: 'Hermes, Loki, el coyote de los cuentos, el bufón de la corte.' },
  { nombre: 'Niño', a: 90, lema: 'Lo que está naciendo',
    texto: 'El comienzo, la inocencia y lo posible: el futuro que aún no tiene forma. Cuando aparece en un sueño, suele anunciar que algo nuevo está naciendo dentro.',
    ejemplo: 'El niño divino de los mitos, el recién nacido de un sueño, un proyecto que empieza.' },
  { nombre: 'Padre', a: 125, lema: 'El orden y el límite',
    texto: 'La ley, la protección, la autoridad y el sentido del deber. En su cara oscura es el tirano que no deja crecer.',
    ejemplo: 'Zeus, el rey, el juez, la voz interior que marca los límites.' },
];

export const CONEXIONES: Conexion[] = [
  { de: 'self', a: 'ego', tipo: 'regula', titulo: 'El eje ego–Ser', curva: 330,
    texto: 'El ego nace del Ser como una isla emerge del mar. El Ser es el centro de la psique entera; el ego, solo el de la consciencia. Cuando el ego se cree el centro, se infla; cuando escucha al Ser, en sueños, intuiciones y síntomas, la vida se ordena.' },
  { de: 'self', a: 'arquetipos', tipo: 'regula', titulo: 'El arquetipo central', curva: 70,
    texto: 'El Ser es el arquetipo de la totalidad y del orden: los demás arquetipos giran a su alrededor. Por eso sus símbolos son círculos, cuadrados y mandalas.' },
  { de: 'ego', a: 'persona', tipo: 'expresa', titulo: 'La máscara', curva: 40,
    texto: 'Para salir al mundo, el ego se pone una persona adecuada a cada lugar. Es una herramienta, no una identidad: el ego sano puede quitársela.' },
  { de: 'persona', a: 'exterior', tipo: 'adapta', titulo: 'Adaptarse al mundo', curva: -170,
    texto: 'La persona es un compromiso entre lo que uno es y lo que la sociedad espera: modales, oficio, imagen. Es la piel con la que tocamos el mundo exterior.' },
  { de: 'ego', a: 'sombra', tipo: 'rechaza', titulo: 'Lo que no quiero ser', curva: -30,
    texto: 'Todo lo que el ego no acepta de sí cae a la sombra. Integrarla, reconocerla como propia sin actuarla, es la primera tarea del camino hacia dentro.' },
  { de: 'persona', a: 'sombra', tipo: 'compensa', titulo: 'Luz y sombra', curva: -80,
    texto: 'Cuanto más brillante y rígida es la máscara, más densa es la sombra que deja detrás. Lo que la persona esconde se acumula al otro lado.' },
  { de: 'sombra', a: 'exterior', tipo: 'proyecta', titulo: 'Proyección', curva: 250,
    texto: 'Lo que no vemos en nosotros lo vemos fuera: el defecto que más nos irrita en otro suele ser un retrato de nuestra sombra. Retirar las proyecciones devuelve al mundo su forma real.' },
  { de: 'complejos', a: 'ego', tipo: 'compensa', titulo: 'Cuando un complejo toma el mando', curva: -30,
    texto: 'Un complejo activado desplaza al ego: hablamos y actuamos desde él. No tenemos complejos, decía Jung: los complejos nos tienen a nosotros. Hacerlos conscientes les quita ese poder.' },
  { de: 'arquetipos', a: 'complejos', tipo: 'nucleo', titulo: 'El núcleo de cada complejo', curva: -60,
    texto: 'Detrás de cada complejo personal late un arquetipo: el complejo materno se organiza alrededor de la Gran Madre; el de autoridad, alrededor del Padre. La biografía viste lo que es universal.' },
  { de: 'arquetipos', a: 'sombra', tipo: 'nucleo', titulo: 'La sombra también es colectiva', curva: 60,
    texto: 'Además de la sombra de cada uno hay una sombra arquetípica: lo que una época o un pueblo entero no quiere ver de sí, y que acaba proyectando en un enemigo.' },
  { de: 'sombra', a: 'anima', tipo: 'puente', titulo: 'Después de la sombra', curva: 20,
    texto: 'Quien ha mirado su sombra encuentra detrás una figura más honda: el ánima o el ánimus. La sombra se parece a uno; el ánima o el ánimus, al otro polo.' },
  { de: 'anima', a: 'arquetipos', tipo: 'puente', titulo: 'Guía de las profundidades', curva: 50,
    texto: 'El ánima y el ánimus hacen de puente entre el ego y el inconsciente colectivo. Jung los llamó psicopompos: guías de almas, como Hermes o Beatriz en Dante.' },
  { de: 'anima', a: 'exterior', tipo: 'proyecta', titulo: 'Enamorarse', curva: 380,
    texto: 'Cuando el ánima o el ánimus se proyectan en alguien de fuera, nos enamoramos de una imagen interior. Reconocerla como propia es lo que permite amar a la persona real.' },
  { de: 'arquetipos', a: 'ego', tipo: 'compensa', titulo: 'Sueños y símbolos', curva: -260,
    texto: 'El inconsciente equilibra lo que la consciencia exagera: a quien se cree demasiado alto, el sueño lo pone abajo; a quien se desprecia, le muestra su valor. Los sueños son cartas del fondo al ego.' },
  { de: 'self', a: 'exterior', tipo: 'sincronicidad', titulo: 'Sincronicidad', curva: 760,
    texto: 'A veces el mundo de fuera responde a lo de dentro: coincidencias cargadas de sentido que ninguna causa une. Jung vio en ellas la señal de que psique y materia son dos caras de una misma realidad.' },
];

/** The figures that share the connections of another: the ánimus those of the ánima (they name the pair). */
export const PAREJA: Partial<Record<IdNodo, IdNodo>> = { animus: 'anima' };
/** Where the connections of a pair meet, in the map: the line between its two halves. */
export const ANCLA_MAPA: Partial<Record<IdNodo, { x: number; y: number }>> = { anima: { x: 533, y: 500 } };

/** Who supervises whom: the hierarchy view. Every pair is also a connection above. */
export const PADRE: Partial<Record<IdNodo, IdNodo>> = {
  ego: 'self', arquetipos: 'self',
  persona: 'ego',
  sombra: 'arquetipos', complejos: 'arquetipos', anima: 'arquetipos', animus: 'arquetipos',
  exterior: 'persona',
};
export const NIVEL: Record<IdNodo, number> = {
  self: 1, ego: 2, arquetipos: 2, persona: 3, sombra: 3, complejos: 3, anima: 3, animus: 3, exterior: 4,
};
export const NIVELES = ['', 'La totalidad', 'Los dos centros', 'Las figuras', 'El mundo'];

/**
 * Where each figure writes its name: in the map, on one horizontal line through the middle of its sphere's visible
 * band (shadow and complexes, the two halves of one band, above and below it); and in the hierarchy, a tree.
 */
export const POS_MAPA: Record<IdNodo, { x: number; y: number }> = {
  exterior: { x: -110, y: 500 },
  persona: { x: 163, y: 500 },
  ego: { x: 278, y: 500 },
  sombra: { x: 405, y: 425 },
  complejos: { x: 405, y: 575 },
  anima: { x: 533, y: 428 },
  animus: { x: 533, y: 572 },
  arquetipos: { x: 686, y: 500 },
  self: { x: 862, y: 500 },
};
// The tree keeps the same direction: the outer world's side (ego, persona) on the left, the depths on the right.
export const POS_JERARQUIA: Record<IdNodo, { x: number; y: number }> = {
  self: { x: 600, y: 40 },
  ego: { x: 260, y: 300 },
  arquetipos: { x: 840, y: 300 },
  persona: { x: 260, y: 590 },
  complejos: { x: 545, y: 590 },
  sombra: { x: 715, y: 590 },
  anima: { x: 880, y: 590 },
  animus: { x: 1050, y: 590 },
  exterior: { x: 260, y: 880 },
};

export interface Paso { nodos: IdNodo[]; conexiones: number[]; titulo: string; texto: string }
export interface Recorrido { id: 'fuera' | 'dentro'; nombre: string; lema: string; pasos: Paso[] }

const c = (de: IdNodo, a: IdNodo) => {
  const i = CONEXIONES.findIndex(x => x.de === de && x.a === a);
  if (i < 0) throw new Error(`Falta la conexión ${de} → ${a}`);
  return i;
};

export const RECORRIDOS: Recorrido[] = [
  {
    id: 'fuera', nombre: 'Navegar hacia fuera', lema: 'Cómo la psique sale al mundo exterior',
    pasos: [
      { nodos: ['self'], conexiones: [], titulo: 'Desde la totalidad',
        texto: 'Todo empieza en el Ser: la totalidad que eres, antes de cualquier papel.' },
      { nodos: ['self', 'ego'], conexiones: [c('self', 'ego')], titulo: 'Un centro para actuar',
        texto: 'Del Ser nace el ego, el centro de la consciencia, que recuerda, decide y elige el rumbo.' },
      { nodos: ['ego', 'persona'], conexiones: [c('ego', 'persona')], titulo: 'La máscara adecuada',
        texto: 'Para salir al mundo, el ego se pone la persona que pide cada lugar: no la misma en una entrevista que en casa.' },
      { nodos: ['persona', 'exterior'], conexiones: [c('persona', 'exterior')], titulo: 'El contacto',
        texto: 'La persona toca el mundo exterior: el trabajo, la familia, la sociedad. Sirve mientras uno recuerde que la lleva puesta.' },
      { nodos: ['sombra', 'exterior'], conexiones: [c('sombra', 'exterior')], titulo: 'Lo que veo fuera',
        texto: 'Cuidado con lo que más te molesta fuera: lo que no reconoces en ti lo verás en otros. Es la sombra, proyectada.' },
      { nodos: ['anima', 'animus', 'exterior'], conexiones: [c('anima', 'exterior')], titulo: 'A quién amo',
        texto: 'Al enamorarte, ves en el otro tu imagen interior. El amor maduro empieza cuando se distingue a la persona real de la imagen.' },
      { nodos: ['self', 'exterior'], conexiones: [c('self', 'exterior')], titulo: 'Cuando el mundo responde',
        texto: 'Y a veces el mundo contesta a lo de dentro con una coincidencia llena de sentido: la sincronicidad.' },
    ],
  },
  {
    id: 'dentro', nombre: 'Navegar hacia dentro', lema: 'El camino de individuación: llegar a ser quien eres',
    pasos: [
      { nodos: ['persona', 'ego'], conexiones: [c('ego', 'persona')], titulo: 'Quitarse la máscara',
        texto: 'El primer paso es darse cuenta de que uno no es su papel: la persona es un traje, no la piel.' },
      { nodos: ['ego', 'sombra', 'persona'], conexiones: [c('ego', 'sombra'), c('persona', 'sombra')], titulo: 'El encuentro con la sombra',
        texto: 'Detrás de la máscara está lo que rechacé de mí. Mirarlo sin huir y sin actuarlo es el trabajo más difícil y el más liberador.' },
      { nodos: ['complejos', 'ego'], conexiones: [c('complejos', 'ego')], titulo: 'Ver qué me posee',
        texto: 'Los complejos se reconocen por las reacciones desproporcionadas. Hacerlos conscientes es recuperar el mando.' },
      { nodos: ['sombra', 'anima', 'animus'], conexiones: [c('sombra', 'anima')], titulo: 'El otro polo',
        texto: 'Tras la sombra aparece el ánima o el ánimus: la parte complementaria de uno mismo, que se encuentra en sueños, en el arte y en el amor.' },
      { nodos: ['anima', 'animus', 'arquetipos'], conexiones: [c('anima', 'arquetipos')], titulo: 'Hacia lo colectivo',
        texto: 'El ánima o el ánimus guían hasta el fondo común: los arquetipos, las grandes figuras que viven en todos los mitos.' },
      { nodos: ['arquetipos', 'self'], conexiones: [c('self', 'arquetipos')], titulo: 'El encuentro con el Ser',
        texto: 'En el centro de todo está el Ser, la totalidad. Jung llamó individuación a este camino: llegar a ser quien uno es, entero.' },
      { nodos: ['self', 'ego'], conexiones: [c('self', 'ego')], titulo: 'El ego al servicio',
        texto: 'El ego no desaparece: deja de creerse el centro y aprende a servir al Ser. Es el eje ego–Ser, y desde ahí se vuelve a salir al mundo.' },
    ],
  },
];
