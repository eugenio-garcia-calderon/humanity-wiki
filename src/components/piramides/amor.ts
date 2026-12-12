// The content of «La pirámide del amor» (2026-12-12, Eugenio). Everything here
// is the default: the page shows `config.piramide` of its page when Eugenio has
// edited it (EditorPiramide), completed with these values.
//
// The model is Eugenio's: two blocks of four steps — criticism, acceptance,
// understanding, love — first towards oneself, then towards one's neighbour
// («prójimo»), and curved arrows that say what it takes to climb. (2026-12-12,
// 22:15, Eugenio: «antes de poder amar a alguien, tienes que no solo aceptarle,
// sino entenderle… cambia cuestionamiento por crítica… donde pone otro, pon
// prójimo, para que sea un poco más formal».) Drawn as a mirror (his reference, the «escalera de
// la consciencia»): self-love below, love for others above, and both «love»
// steps meeting at the waist, because «para amar al prójimo tienes que amarte a
// ti mismo, y para amarte a ti mismo tienes que amar al prójimo».
//
// The six questions («Ser consciente de quién, cómo, cuándo, dónde, con quién y
// para qué eres») hang from self-understanding since the understanding step
// exists: they are questions to understand oneself, not to criticise oneself.
// They are his too, with his own lines;
// their answers, lists and questions were written to complete them, drawing on
// philosophy, contemplative traditions and science, for him to review.
import { aclarar, fusionar, limpiarColores, pintarEscalera, PALETAS, type Colores, type Tramo } from './colores';

export type Bloque = 'propio' | 'projimo';

export interface Escalon {
  nombre: string;
  lema: string;
  texto: string;
  frases: string[];
  consejo: string;
}

export interface Paso { ingredientes: string[]; texto: string }

export interface Consciencia {
  numero: string;
  titulo: string;
  lema: string;
  texto: string;
  listaTitulo: string;
  lista: { nombre: string; texto: string }[];
  preguntas: { pregunta: string; respuesta: string }[];
}

export interface ContenidoAmor {
  titulo: string;
  subtitulo: string;
  intro: string;
  bloques: { propio: { nombre: string; texto: string }; projimo: { nombre: string; texto: string } };
  /** 0–3 self-love (criticism, acceptance, understanding, love), 4–7 love for one's neighbour (same order). */
  escalones: Escalon[];
  /** One per arrow of FORMA_PASOS, in the same order. */
  pasos: Paso[];
  /** The two arrows at the waist, between self-love and love for others. */
  centro: { subir: string; bajar: string; texto: string };
  seis: { titulo: string; intro: string; preguntas: Consciencia[] };
  colores: Colores;
}

/** The three kinds of climb, each with its accent colour (index into `colores.acentos`). */
export type TipoPaso = 'compasion' | 'entender' | 'admirar';
export const ACENTO_DE: Record<TipoPaso, number> = { compasion: 0, admirar: 1, entender: 3 };
/** Which way each arrow climbs, on which side and of which kind. Structure, not content: not editable. */
export const FORMA_PASOS: { desde: number; hasta: number; lado: 'izq' | 'der'; tipo: TipoPaso }[] = [
  { desde: 0, hasta: 1, lado: 'izq', tipo: 'compasion' },
  { desde: 1, hasta: 2, lado: 'der', tipo: 'entender' },
  { desde: 2, hasta: 3, lado: 'izq', tipo: 'admirar' },
  { desde: 4, hasta: 5, lado: 'izq', tipo: 'compasion' },
  { desde: 5, hasta: 6, lado: 'der', tipo: 'entender' },
  { desde: 6, hasta: 7, lado: 'izq', tipo: 'admirar' },
];
export const POR_BLOQUE = 4;
export const bloqueDe = (i: number): Bloque => (i < POR_BLOQUE ? 'propio' : 'projimo');
/** The «love» steps, which meet at the waist. */
export const AMOR_PROPIO = 3, AMOR_PROJIMO = 7;
/** The step that opens the six questions. */
export const ENTENDIMIENTO_PROPIO = 2;
/** The step drawn in each row, bottom to top: the mirror. */
export const ORDEN_FILAS = [0, 1, 2, 3, 7, 6, 5, 4];
/** What each accent colour paints. Indices 0–2 kept from the six-step version, so saved colours keep their meaning. */
export const ACENTOS_AMOR = ['Flechas de compasión', 'Flechas de admiración y reconocimiento', 'El corazón y las flechas del centro', 'Flechas del entendimiento'];

const SEIS: Consciencia[] = [
  {
    numero: '1º', titulo: 'Quién eres',
    lema: 'Aceptar y amar tu condición de ser humano consciente, integrar tu alma en este universo.',
    texto: 'La pregunta más antigua de la filosofía. En el templo de Delfos estaba escrito «conócete a ti mismo», y casi todas las tradiciones responden algo parecido: no eres una sola cosa, sino muchos niveles a la vez, cada uno contenido en el siguiente.',
    listaTitulo: 'Los niveles de lo que eres',
    lista: [
      { nombre: 'Cosmos', texto: 'Eres el cosmos que lo contiene todo.' },
      { nombre: 'Partículas', texto: 'Eres las partículas que conectan todo el cosmos.' },
      { nombre: 'Átomos', texto: 'Eres los átomos que conectan todas tus partículas.' },
      { nombre: 'Moléculas', texto: 'Eres las moléculas que conectan todos tus átomos.' },
      { nombre: 'Células', texto: 'Eres las células que conectan todas tus moléculas.' },
      { nombre: 'Órganos', texto: 'Eres los órganos que conectan todas tus células.' },
      { nombre: 'Cuerpo', texto: 'Eres el cuerpo que conecta todos tus órganos.' },
      { nombre: 'Alma', texto: 'Eres el alma que, de forma consciente, conecta todo tu cuerpo.' },
      { nombre: 'Espíritu', texto: 'Eres el espíritu que conecta todas las almas.' },
      { nombre: 'Energía', texto: 'Eres la energía que conecta todos los espíritus.' },
      { nombre: 'Universo', texto: 'Eres el universo que conecta todas las energías.' },
      { nombre: 'Cosmos', texto: 'Eres el cosmos que conecta todos los universos.' },
    ],
    preguntas: [
      { pregunta: '¿Soy mi cuerpo?', respuesta: 'Tu cuerpo cambia sin parar: muchas de tus células se renuevan y los átomos que te forman se intercambian con el aire, el agua y la comida. Lo que permanece es la forma, el patrón que se mantiene mientras la materia pasa, como el río de Heráclito, que sigue siendo el mismo río con agua distinta.' },
      { pregunta: '¿Soy mis pensamientos?', respuesta: 'El budismo, el yoga y el estoicismo coinciden en algo que puedes comprobar: puedes observar tus pensamientos, así que no eres solo ellos. Eres también quien los observa. A esa conciencia testigo muchas tradiciones la llaman alma.' },
      { pregunta: '¿Estoy separado del resto?', respuesta: 'El carbono, el oxígeno y el hierro de tu cuerpo se formaron dentro de estrellas que murieron antes de que existiera el Sol. El budismo lo llama interdependencia: nada existe por sí solo. Eres una parte del cosmos que se ha vuelto consciente de sí misma.' },
      { pregunta: '¿Merezco amor por ser quien soy?', respuesta: 'Sí, y no por lo que haces, sino por lo que eres. El psicólogo Carl Rogers vio que las personas solo cambian de verdad cuando se sienten aceptadas sin condiciones. Por eso esta pregunta es la base de la pirámide: sin ese sí, todo lo demás se construye sobre la duda.' },
    ],
  },
  {
    numero: '2º', titulo: 'Cómo eres',
    lema: 'Ser consciente de cómo funciona el cosmos: estudiar los sistemas y las fuerzas naturales presentes en todos los niveles del cosmos.',
    texto: 'Si «quién eres» son tus niveles, «cómo eres» son las leyes que los mueven. Las mismas pautas se repiten en el átomo, en el cuerpo, en una comunidad y en una galaxia: conocerlas es conocerte.',
    listaTitulo: 'Principios del universo y del ser humano',
    lista: [
      { nombre: 'Las cuatro fuerzas', texto: 'Gravedad, electromagnetismo y las fuerzas nuclear fuerte y débil. Todo lo que existe, también tu cuerpo, se sostiene en ellas.' },
      { nombre: 'Energía', texto: 'No se crea ni se destruye: se transforma. La energía que te mueve vino del Sol a través de las plantas.' },
      { nombre: 'Entropía y vida', texto: 'El universo tiende al desorden, y la vida es un orden que se mantiene tomando energía. Vivir es sostener una forma contra la corriente.' },
      { nombre: 'Evolución', texto: 'Lo vivo cambia y se adapta. Eres el último eslabón de una cadena que no se ha roto en 3.800 millones de años.' },
      { nombre: 'Equilibrio', texto: 'El cuerpo busca siempre su equilibrio (homeostasis); también la mente, las comunidades y los ecosistemas.' },
      { nombre: 'Interdependencia', texto: 'Cada parte depende de las demás. Lo enseñan la ecología y el budismo, cada uno con su lenguaje.' },
      { nombre: 'Correspondencia', texto: '«Como es arriba, es abajo», decía la tradición hermética: las mismas pautas se repiten a todas las escalas, como en los fractales.' },
      { nombre: 'Vibración y ritmo', texto: 'Nada está quieto: todo oscila, del átomo al latido, de las mareas a las estaciones.' },
      { nombre: 'Causa y efecto', texto: 'Cada acto tiene consecuencias. La física lo mide; muchas tradiciones lo llaman karma.' },
      { nombre: 'Plasticidad', texto: 'El cerebro cambia con lo que haces, sientes y piensas. Siempre puedes transformarte.' },
      { nombre: 'Vínculo', texto: 'El ser humano es un animal social: el aislamiento enferma y el vínculo cura.' },
    ],
    preguntas: [
      { pregunta: '¿Por qué actúo como actúo?', respuesta: 'Por tres capas a la vez: lo que heredaste (genes y temperamento), lo que aprendiste (familia, cultura, experiencias) y lo que eliges ahora. Las dos primeras te explican; la tercera es tu libertad. Una idea atribuida a Viktor Frankl lo resume: entre lo que te pasa y lo que respondes hay un espacio, y en ese espacio estás tú.' },
      { pregunta: '¿Puedo cambiar mi forma de ser?', respuesta: 'Sí, despacio. Aristóteles enseñaba que el carácter se forma con hábitos: nos volvemos justos haciendo actos justos. La neurociencia lo confirma: lo que repites cambia tu cerebro.' },
      { pregunta: '¿Qué leyes compartimos el universo y yo?', respuesta: 'Todas. Tu cuerpo conserva la energía como una estrella, mantiene su orden como cualquier ser vivo y sigue el ritmo de la Tierra: tu reloj interno se ajusta al día y a la noche. No estás fuera de la naturaleza: eres la naturaleza funcionando.' },
      { pregunta: '¿Cómo encaja mi conciencia en esas leyes?', respuesta: 'Es la gran pregunta abierta. La ciencia todavía no sabe cómo la materia produce la experiencia: el filósofo David Chalmers lo llamó «el problema difícil de la conciencia». Jacobo Grinberg propuso una respuesta, la teoría sintérgica, en otro proyecto de esta misma área.' },
    ],
  },
  {
    numero: '3º', titulo: 'Cuándo eres',
    lema: 'Sé consciente de tu historia, accede a tu memoria.',
    texto: 'Eres el presente de una historia de 13.800 millones de años. Todo lo que pasó antes está en ti de algún modo: los átomos del principio, las estrellas que los forjaron, la vida que los organizó y las personas que te precedieron.',
    listaTitulo: 'Tu historia, desde el principio',
    lista: [
      { nombre: 'Hace 13.800 millones de años', texto: 'El Big Bang: nacen el espacio, el tiempo y la energía.' },
      { nombre: 'Hace unos 13.600 millones', texto: 'Las primeras estrellas y galaxias. Dentro de ellas se forjan los átomos de tu cuerpo.' },
      { nombre: 'Hace 4.600 millones', texto: 'Nace el Sol, y poco después la Tierra.' },
      { nombre: 'Hace unos 3.800 millones', texto: 'La primera vida.' },
      { nombre: 'Hace unos 2.400 millones', texto: 'Las cianobacterias llenan de oxígeno el aire que hoy respiras.' },
      { nombre: 'Hace unos 540 millones', texto: 'La explosión del Cámbrico: aparecen casi todos los grandes grupos de animales.' },
      { nombre: 'Hace 66 millones', texto: 'Un asteroide acaba con los dinosaurios y los mamíferos se expanden.' },
      { nombre: 'Hace unos 7 millones', texto: 'Nuestro linaje se separa del de los chimpancés.' },
      { nombre: 'Hace unos 300.000 años', texto: 'Aparece el Homo sapiens en África.' },
      { nombre: 'Hace unos 12.000 años', texto: 'La agricultura y los primeros pueblos.' },
      { nombre: 'Hace unos 5.000 años', texto: 'La escritura: empieza la historia escrita.' },
      { nombre: 'Tu nacimiento', texto: 'Tu propia historia, y la de todos los antepasados que la hicieron posible.' },
      { nombre: 'Ahora', texto: 'El único momento en el que puedes actuar.' },
    ],
    preguntas: [
      { pregunta: '¿Cuánto tiempo llevo existiendo?', respuesta: 'Como persona, tus años. Como materia, 13.800 millones: el hidrógeno de tu cuerpo se formó en los primeros minutos del universo. Como vida, 3.800 millones de años sin interrupción: todos tus antepasados, sin excepción, vivieron lo bastante para dar vida a otro.' },
      { pregunta: '¿Y si la historia del universo fuera un año?', respuesta: 'Es el «calendario cósmico» de Carl Sagan. El Big Bang sería el 1 de enero; el Sol nacería a principios de septiembre, y nuestra especie aparecería en los últimos minutos del 31 de diciembre. Toda la historia escrita cabría en sus últimos once segundos.' },
      { pregunta: '¿Qué es mi memoria?', respuesta: 'Tienes varias a la vez: la tuya, la de tu familia (lo que se cuenta y lo que se calla), la de tu cultura y la que llevan tus genes. Acceder a tu memoria es conocer esas historias, porque explican mucho de lo que eres hoy.' },
      { pregunta: '¿Solo existe el presente?', respuesta: 'Para muchas tradiciones contemplativas, el pasado vive como recuerdo y el futuro como imaginación; lo único que se vive es el ahora. Conocer tu historia no es vivir en el pasado: es entender de dónde viene lo que eres, para elegir mejor ahora.' },
    ],
  },
  {
    numero: '4º', titulo: 'Dónde eres',
    lema: 'Dónde te ubicas en este plano de realidad.',
    texto: 'Estás en un punto concreto, y ese punto está dentro de otro más grande, y ese dentro de otro. Escribir tu dirección completa es ubicarte en el cosmos.',
    listaTitulo: 'Tu dirección en el cosmos',
    lista: [
      { nombre: 'Universo observable', texto: 'Unos 93.000 millones de años luz de un extremo a otro.' },
      { nombre: 'Supercúmulo de Laniakea', texto: 'Unas cien mil galaxias que caen juntas hacia un mismo centro.' },
      { nombre: 'Grupo Local', texto: 'Más de cincuenta galaxias, entre ellas Andrómeda.' },
      { nombre: 'Vía Láctea', texto: 'Entre 100.000 y 400.000 millones de estrellas.' },
      { nombre: 'Brazo de Orión', texto: 'A unos 26.000 años luz del centro de la galaxia.' },
      { nombre: 'Sistema solar', texto: 'Una estrella y ocho planetas.' },
      { nombre: 'La Tierra', texto: 'El tercer planeta, a 150 millones de kilómetros del Sol.' },
      { nombre: 'Tu continente y tu país', texto: 'Su paisaje, su clima y su historia.' },
      { nombre: 'Tu región y tu pueblo o ciudad', texto: 'Su agua, su tierra, su gente.' },
      { nombre: 'Tu casa', texto: 'El lugar que cuidas y que te cuida.' },
      { nombre: 'Tu cuerpo, aquí y ahora', texto: 'El único lugar desde el que vives todo lo demás.' },
    ],
    preguntas: [
      { pregunta: '¿Me estoy moviendo ahora mismo?', respuesta: 'Aunque estés quieto: la Tierra gira a unos 1.600 km/h en el ecuador, viaja alrededor del Sol a unos 107.000 km/h, y el Sol da la vuelta a la galaxia a unos 800.000 km/h. Nunca has estado dos veces en el mismo lugar del universo.' },
      { pregunta: '¿Por qué importa dónde vivo?', respuesta: 'Porque el lugar te forma: su clima, su lengua, su comida, su paisaje y su gente están en tu manera de ser. Y porque es lo que puedes cuidar con tus manos: cuidar tu lugar es cuidar de ti.' },
      { pregunta: '¿Qué se ve desde lejos?', respuesta: 'En 1990, la sonda Voyager 1 fotografió la Tierra desde unos 6.000 millones de kilómetros: un punto azul pálido, más pequeño que un píxel. Carl Sagan escribió que ahí está todo lo que hemos amado y todas nuestras guerras. Verlo da humildad, y ganas de cuidarlo.' },
      { pregunta: '¿Dónde estoy por dentro?', respuesta: 'Las tradiciones contemplativas hablan de otro lugar: el centro de uno mismo. Saber dónde estás es también darte cuenta de si estás aquí, o en tus preocupaciones, en el pasado o en el futuro.' },
    ],
  },
  {
    numero: '5º', titulo: 'Con quién eres',
    lema: 'Las conexiones que te rodean.',
    texto: 'Nadie es solo. En el sur de África lo llaman ubuntu, «soy porque somos». Cada persona es un nudo en una red de relaciones que va desde su familia hasta el universo.',
    listaTitulo: 'Tus círculos',
    lista: [
      { nombre: 'Especie', texto: 'Más de 8.000 millones de seres humanos que comparten contigo casi todo su ADN.' },
      { nombre: 'Familia', texto: 'La de sangre y la elegida: donde aprendiste a amar.' },
      { nombre: 'Comunidad', texto: 'Las personas con las que compartes tu día a día.' },
      { nombre: 'Región', texto: 'La tierra, el agua y la gente de tu entorno.' },
      { nombre: 'Planeta', texto: 'Un solo hogar para todos.' },
      { nombre: 'Seres vivos', texto: 'Plantas, animales, hongos y microbios: tu cuerpo lleva tantas bacterias como células propias.' },
      { nombre: 'Sistema estelar', texto: 'El Sol, que te da la energía de cada día.' },
      { nombre: 'Galaxia', texto: 'Las estrellas que forjaron tu materia.' },
      { nombre: 'Grupo', texto: 'Las galaxias vecinas, que viajan con la nuestra.' },
      { nombre: 'Universo', texto: 'Todo lo que existe, de lo que formas parte.' },
    ],
    preguntas: [
      { pregunta: '¿Quiénes son los míos?', respuesta: 'Empieza por la familia, pero no tiene por qué acabar ahí. Las tradiciones éticas proponen ensanchar el círculo: de la familia a la comunidad, de la comunidad a la humanidad y de la humanidad a todos los seres vivos. El filósofo Peter Singer lo llamó «el círculo en expansión».' },
      { pregunta: '¿Por qué necesito a los demás?', respuesta: 'Porque somos seres de vínculo. El Estudio de Harvard sobre el Desarrollo Adulto sigue a cientos de personas desde 1938, y su conclusión más clara es que la calidad de nuestras relaciones predice la salud y la felicidad mejor que el dinero o la fama.' },
      { pregunta: '¿Qué les debo a quienes vinieron antes y a quienes vendrán?', respuesta: 'Los pueblos haudenosaunee (iroqueses) piden pensar cada decisión pensando en la séptima generación. Recibiste un mundo de tus antepasados y lo entregarás a quienes aún no han nacido: también ellos son los tuyos.' },
      { pregunta: '¿Estoy conectado con lo que no es humano?', respuesta: 'En cada respiración: buena parte del oxígeno que respiras lo produce el plancton del mar, y tu digestión depende de billones de microbios. Tu cuerpo es una comunidad de seres vivos.' },
    ],
  },
  {
    numero: '6º', titulo: 'Para qué eres',
    lema: 'Propósito vital: amar la expansión de la vida y reducir la aniquilación de la vida.',
    texto: 'La pregunta que da sentido a las otras cinco. Hay un propósito común que todos podemos compartir, cuidar y expandir la vida, y uno propio que cada persona descubre a su manera.',
    listaTitulo: 'Un propósito común y uno propio',
    lista: [
      { nombre: 'Amar la expansión de la vida', texto: 'Cuidar, crear, enseñar, sembrar, sanar: todo lo que hace que haya más vida y mejor.' },
      { nombre: 'Reducir la aniquilación de la vida', texto: 'Evitar el daño, la violencia y la destrucción de las personas y de los ecosistemas.' },
      { nombre: 'Tu propósito propio', texto: 'Donde se juntan lo que amas, lo que sabes hacer, lo que el mundo necesita y lo que puede sostenerte (el ikigai, tal como se ha popularizado).' },
    ],
    preguntas: [
      { pregunta: '¿Tiene sentido mi vida?', respuesta: 'Viktor Frankl, que sobrevivió a los campos de concentración, vio que el sentido no se recibe: se encuentra. Propuso tres caminos para encontrarlo: lo que creas o das al mundo, lo que amas y vives, y la actitud con la que afrontas lo que no puedes cambiar.' },
      { pregunta: '¿Cuál es mi propósito?', respuesta: 'Nadie puede decírtelo desde fuera, pero hay pistas: qué te hace perder la noción del tiempo, qué injusticia no soportas, qué te piden los demás que hagas. El propósito no se encuentra de una vez: se va revelando al vivir.' },
      { pregunta: '¿Por qué amar la vida?', respuesta: 'Albert Schweitzer lo resumió en una frase: «Soy vida que quiere vivir, en medio de vida que quiere vivir». Toda la vida comparte ese impulso; reconocerlo en los demás es la raíz de la ética.' },
      { pregunta: '¿Qué tiene que ver el propósito con el amor?', respuesta: 'Todo: es la pirámide entera. Quien se ama puede amar al prójimo, y quien ama al prójimo ama la vida que hay en él. Amar la expansión de la vida es el amor llevado a su escala más grande.' },
    ],
  },
];

export const AMOR_POR_DEFECTO: ContenidoAmor = {
  titulo: 'La pirámide del amor',
  subtitulo: 'Innovación en conciencia · Creado por Luz & Humanidad',
  // 2026-12-12, Eugenio: «quita la explicación… como la pirámide de Maslow… ese párrafo que está arriba».
  intro: '',
  bloques: {
    propio: { nombre: 'Amor propio', texto: 'La mitad de abajo: la relación con uno mismo.' },
    projimo: { nombre: 'Amor al prójimo', texto: 'La mitad de arriba: la relación con el prójimo.' },
  },
  escalones: [
    {
      nombre: 'Crítica propia', lema: 'Critico mi forma de ser',
      texto: 'El escalón más oscuro: uno se juzga con dureza y pone en duda su propia forma de ser humano.',
      frases: ['¿Estoy obrando bien o mal?', '¿Soy merecedor de amor?', 'No soy suficiente.'], consejo: '',
    },
    {
      nombre: 'Aceptación propia', lema: 'Acepto mi forma de ser',
      texto: 'Uno reconoce y acepta su forma de ser humano, tal como es. Ya no se critica: se acepta.',
      frases: ['Soy así, y está bien.', 'Mis errores no me quitan valor.'], consejo: '',
    },
    {
      nombre: 'Entendimiento propio', lema: 'Entiendo por qué soy como soy',
      texto: 'No basta con aceptarse: hay que entenderse. Uno conoce su historia y entiende de dónde viene su forma de ser. Para eso sirven las seis preguntas: quién, cómo, cuándo, dónde, con quién y para qué soy.',
      frases: ['Entiendo de dónde vengo.', 'Mi historia explica quién soy.'], consejo: '',
    },
    {
      nombre: 'Amor propio', lema: 'Amo y celebro mi forma de ser',
      texto: 'Uno ama su forma de ser, la celebra y la manifiesta en su máximo potencial. Desde aquí se puede amar al prójimo.',
      frases: ['Celebro quién soy.', 'Doy lo mejor de mí.'], consejo: '',
    },
    {
      nombre: 'Crítica del prójimo', lema: 'Critico la forma de ser del prójimo',
      texto: 'Aparecen la crítica y los juicios hacia el prójimo: si ha obrado bien o mal, si es como debería ser.',
      frases: ['¿Ha obrado bien o mal?', 'No debería ser así.'],
      consejo: 'El bien y el mal son relativos: lo que a uno le parece mal, para otra persona, con otra historia, tiene sentido.',
    },
    {
      nombre: 'Aceptación del prójimo', lema: 'Acepto la forma de ser del prójimo',
      texto: 'Uno reconoce y acepta la forma de ser del prójimo, aunque sea distinta de la suya. Ya no la critica: la acepta.',
      frases: ['Es así, y está bien.', 'No tiene que ser como yo.'], consejo: '',
    },
    {
      nombre: 'Entendimiento del prójimo', lema: 'Entiendo por qué el prójimo es como es',
      texto: 'Antes de poder amar a alguien, no basta con aceptarle: hay que entenderle. Uno conoce la historia del prójimo y comprende por qué es como es.',
      frases: ['Conozco su historia.', 'Entiendo por qué es así.'], consejo: '',
    },
    {
      nombre: 'Amor al prójimo', lema: 'Amo y celebro la forma de ser del prójimo',
      texto: 'Uno ama la forma de ser del prójimo, la celebra y le ayuda a manifestarla en su máximo potencial.',
      frases: ['Celebro quién eres.', 'Quiero verte dar lo mejor de ti.'], consejo: '',
    },
  ],
  pasos: [
    { ingredientes: ['Compasión'], texto: 'Para pasar de la crítica a la aceptación de uno mismo: mirarse con compasión, sin castigarse.' },
    { ingredientes: ['Escucharse', 'Conocer tu historia'], texto: 'Para pasar de la aceptación al entendimiento propio: escucharse y conocer la propia historia, de dónde viene uno y por qué es como es.' },
    { ingredientes: ['Admiración', 'Reconocimiento'], texto: 'Para pasar del entendimiento al amor propio: reconocer lo valioso de la propia forma de ser y admirarlo.' },
    { ingredientes: ['Compasión'], texto: 'Para pasar de la crítica a la aceptación del prójimo: mirarle con compasión, porque el bien y el mal son relativos.' },
    { ingredientes: ['Escuchar', 'Conocer su historia'], texto: 'Para pasar de la aceptación al entendimiento del prójimo: escucharle y conocer su historia, porque antes de amar a alguien hay que entenderle.' },
    { ingredientes: ['Admiración', 'Reconocimiento'], texto: 'Para pasar del entendimiento al amor al prójimo: reconocer lo valioso de su forma de ser y admirarlo.' },
  ],
  centro: {
    subir: 'Para amar al prójimo, ámate a ti mismo',
    bajar: 'Para amarte a ti mismo, ama al prójimo',
    texto: 'Los dos amores se encuentran en el centro y se alimentan el uno al otro: para amar al prójimo tienes que amarte a ti mismo, y para amarte a ti mismo tienes que amar al prójimo.',
  },
  seis: {
    titulo: 'Las seis preguntas del entendimiento propio',
    intro: 'Para entenderte, pregúntate en serio quién eres. Pincha una para abrirla.',
    preguntas: SEIS,
  },
  colores: {
    encendido: true,
    // «Un escalón por debajo… más oscuro, que es la crítica»: both criticism steps darker than the ladder.
    escalones: oscurecerCriticas(pintarEscalera(PALETAS[1].paradas, ORDEN_FILAS)),
    acentos: ['#7fe3c4', '#f5c25b', '#ffd6e7', '#b9b4ff'],
  },
};

const VARIABLES = new Set(['frases', 'ingredientes', 'lista', 'preguntas']);

/** The two criticism steps, a shade darker than the rest of the ladder. */
export function oscurecerCriticas(t: Tramo[]): Tramo[] {
  return t.map((x, i) => (i % POR_BLOQUE === 0 ? { abajo: aclarar(x.abajo, -0.45), arriba: aclarar(x.arriba, -0.4) } : x));
}

/** What the page shows: what was saved, completed with the defaults. */
export function limpiarAmor(guardado: any): ContenidoAmor {
  // Content saved with the six-step pyramid (before 2026-12-12 22:15) would land on the wrong steps, index by
  // index: its steps, arrows and step colours are dropped. Nothing had been saved when the steps changed.
  if (guardado && Array.isArray(guardado.escalones) && guardado.escalones.length === 6) {
    guardado = { ...guardado, escalones: undefined, pasos: undefined,
      colores: guardado.colores ? { ...guardado.colores, escalones: undefined } : undefined };
  }
  const c = fusionar(AMOR_POR_DEFECTO, guardado, VARIABLES);
  // The six questions are a fixed list of six; `preguntas` inside each one may grow.
  c.seis.preguntas = AMOR_POR_DEFECTO.seis.preguntas.map((d, i) =>
    fusionar(d, Array.isArray(guardado?.seis?.preguntas) ? guardado.seis.preguntas[i] : undefined, VARIABLES));
  c.colores = limpiarColores(guardado?.colores, AMOR_POR_DEFECTO.colores);
  return c;
}
