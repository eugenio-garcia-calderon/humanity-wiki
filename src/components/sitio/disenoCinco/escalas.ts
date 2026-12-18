// ============================================================================
// DISEÑO 5: THE SCALES AND WHAT EACH AREA OFFERS AT EACH ONE (2026-12-12, Eugenio)
// ============================================================================
// 22:08 and 22:12: «Todas las áreas de innovación… en una especie de mapa 3D… escalas… comunidad… entre 5 personas y
// 100 personas… pueblo… ciudad… país… continente… cuando se haga clic, por ejemplo en la energía… el sistema de
// energía solar, fotovoltaica, el sistema de las baterías, el sistema de calefacción, la biomasa, el generador de
// diésel… la herramienta de el diseñador de sol y leña… las personas que están asociadas… En el apartado pueblo… las
// comunidades energéticas… Villalvilla, Nuevo Baztán.» The same themes repeat at every scale with different solutions
// («todos los caminos llevan a Roma»); a small scale has the basics of each area and goes up only when the problem is
// bigger (health: harmony, practices and good food at home; infections, the town's health centre; surgery, the city's
// hospital); what Luz & Humanidad is not working on yet is shown as pending «para que seamos conscientes de todavía el
// camino que nos queda por recorrer»; below the community, the family and the individual (consciousness, the pyramid
// of love).
// 22:49: «en vez de comunidad llámalo aldea a esa escala… mete la escala también de planeta… desarrolla en 3D la
// ciudad, país, continente, familia e individuo» → eight scales, every one with its own map.
// 2026-12-15: «En vez de familia, llámalo hogar… Ponlo hogar en todos lados» → the scale is «Hogar» (id `hogar`).
//
// The aldea's services follow the association's «Modelo urbanístico orgánico» (page KWMUZGRQ7VHB14, lámina
// «Comunidad Circular Humana»): ~70 people, a social centre with assembly hall, dining room, common kitchen and
// library, and eight annexes (health and school, energy and mobility, food and workshop, IT and civil protection).
//
// What lives here: the words. Each solution names its 3D piece (`pieza`, a hotspot id in `Escenas.tsx` /
// `Escenas2.tsx`) and, when the association works on it, a pattern for its project's title (`proyecto`). The project,
// its link, its picture and its people come from the tables; a solution whose pattern finds no project is shown as
// «Pendiente de trabajar», never as done.

export type IdArea = 'energia' | 'movilidad' | 'vivienda' | 'agricultura' | 'salud' | 'seguridad' | 'economia' | 'informatica' | 'educacion' | 'politica' | 'conciencia' | 'relaciones';
export type IdEscala = 'individuo' | 'hogar' | 'aldea' | 'pueblo' | 'ciudad' | 'pais' | 'continente' | 'planeta';
export type Solucion = { titulo: string; texto: string; pieza?: string; proyecto?: RegExp };
/** `ancla`: the piece the area's name stands on, when the first solution's piece is a poor spot (hidden, crowded). */
export type AreaEnEscala = { lema: string; soluciones: Solucion[]; subir?: string; ancla?: string };

export const ESCALAS: Array<{ id: IdEscala; nombre: string; personas: string; de: string; titulo: string; texto: string }> = [
  { id: 'individuo', nombre: 'Individuo', personas: '1 persona', de: 'una persona',
    titulo: 'Donde empieza todo', texto: 'La conciencia de cada persona, su salud y cómo se relaciona con los demás.' },
  { id: 'hogar', nombre: 'Hogar', personas: '2 – 10 personas', de: 'un hogar',
    titulo: 'El nido', texto: 'La casa, su energía, su huerto y los cuidados de cada día.' },
  { id: 'aldea', nombre: 'Aldea', personas: '5 – 100 personas', de: 'una aldea',
    titulo: 'Lo básico, resuelto entre vecinos', texto: 'Personas que producen su energía, su comida y sus cuidados, y solo suben a la escala siguiente cuando de verdad lo necesitan.' },
  { id: 'pueblo', nombre: 'Pueblo', personas: '700 – 5.000 personas', de: 'un pueblo',
    titulo: 'Lo que comparte un pueblo', texto: 'Diez aldeas forman un pueblo: aquí está lo que una aldea sola no resuelve.' },
  { id: 'ciudad', nombre: 'Ciudad', personas: 'Miles a millones', de: 'una ciudad',
    titulo: 'Lo que necesita a muchos', texto: 'El hospital, la universidad, el tren: servicios que solo se sostienen entre muchos.' },
  { id: 'pais', nombre: 'País', personas: 'Millones', de: 'un país',
    titulo: 'Las reglas del juego', texto: 'Las leyes, la economía pública, la red eléctrica y la seguridad de todos.' },
  { id: 'continente', nombre: 'Continente', personas: 'Cientos de millones', de: 'un continente',
    titulo: 'Lo que ningún país resuelve solo', texto: 'Redes de energía y de trenes, la paz y el intercambio entre culturas.' },
  { id: 'planeta', nombre: 'Planeta', personas: '8.000 millones', de: 'el planeta',
    titulo: 'Una sola humanidad', texto: 'El clima, los océanos, los bosques y el conocimiento de todos.' },
];
export const NOMBRE_ESCALA = Object.fromEntries(ESCALAS.map(e => [e.id, e.nombre])) as Record<IdEscala, string>;

export const ORDEN_AREAS: IdArea[] = ['energia', 'movilidad', 'vivienda', 'agricultura', 'salud', 'seguridad', 'economia', 'informatica', 'educacion', 'politica', 'conciencia', 'relaciones'];
export const NOMBRE_AREA: Record<IdArea, string> = {
  energia: 'Energía', movilidad: 'Movilidad', vivienda: 'Vivienda', agricultura: 'Agricultura', salud: 'Salud', seguridad: 'Seguridad',
  economia: 'Economía', informatica: 'Informática', educacion: 'Educación', politica: 'Política', conciencia: 'Conciencia', relaciones: 'Relaciones',
};

// Patterns for the association's projects, shared by several scales.
const P = {
  instalador: /instalador|tienda solar|optimizaci/i, baterias: /bater[ií]as de segunda/i, calefaccion: /calefacci/i,
  velomovil: /aerorider|velom/i, aeromovil: /^aerom/i, aptera: /aptera/i, urbanismo: /urban[ií]stico/i, minimas: /m[ií]nimas/i,
  fabrica: /f[aá]brica/i, sintropica: /sintr/i, medicina: /medicina/i, planificador: /planificador/i, inversion: /solar ?crowd|inversi[oó]n/i,
  wiki: /humanity\.?wiki/i, circular: /comunidad circular|democracia/i, escalera: /escalera/i, conciencia: /estudio sobre la conciencia/i,
  cnv: /comunicaci[oó]n no violenta/i, piramide: /pir[aá]mide del amor/i, festival: /festival/i, retos: /retos sociales/i,
  economiaPublica: /econom[ií]a p[uú]blica/i, democraciaOrg: /democracia org/i, desmantelamiento: /desmantelamiento/i,
  geometria: /geometr[ií]a pol/i, comunidadEnergetica: /^comunidad (villalbilla|nuevo|solar)/i, comercializadora: /comercializadora/i,
  hidro: /hidroel/i, triciclo: /triciclo/i, barco: /barco solar/i,
  // 2026-12-15: the knowledge per scale and area is this project of the area Educación, at every scale.
  red: /conocimiento ordenado/i,
  // 2026-12-18: Fairphone and Framework, devices their users repair and upgrade by parts, in Informática at every scale.
  reparables: /^(fairphone|framework)\b/i,
  // 2026-12-15 (11:43): «haz que la red de intercambio esté en todas las escalas, dentro del área de economía».
  intercambio: /red de intercambio/i,
};

export const CONTENIDO: Record<IdEscala, Record<IdArea, AreaEnEscala>> = {
  individuo: {
    energia: {
      lema: 'La energía que cabe en una mochila, y saber producirla.',
      soluciones: [
        { titulo: 'Energía en la mochila', texto: 'Un panel plegable y una batería pequeña para la luz, el móvil y el ordenador.', pieza: 'mochila' },
        { titulo: 'Saber instalar placas', texto: 'Aprender a montar una instalación solar con las propias manos.', pieza: 'mochila', proyecto: P.instalador },
      ],
      subir: 'La calefacción y el tejado solar se comparten en el hogar.',
    },
    movilidad: {
      lema: 'Moverse por uno mismo, con casi nada de energía.',
      soluciones: [
        { titulo: 'Vehículo personal ultraligero', texto: 'Un velomóvil: pedaleo asistido, carenado, para ir lejos sin gastar.', pieza: 'bici', proyecto: P.velomovil },
        { titulo: 'Caminar y pedalear', texto: 'La forma más sana de moverse cerca de casa.', pieza: 'bici' },
      ],
    },
    vivienda: {
      lema: 'Un espacio propio, pequeño y sano.',
      soluciones: [
        { titulo: 'Vivienda mínima viable', texto: 'Una tiny house: pequeña, cuadrada, bien aislada y muy luminosa, con una pared de cristal y su terraza.', pieza: 'refugio', proyecto: P.minimas },
      ],
    },
    agricultura: {
      lema: 'Cultivar algo, aunque sea en una maceta.',
      soluciones: [
        { titulo: 'Germinados y aromáticas', texto: 'Brotes, hierbas y algo de verdura en el balcón o la ventana.', pieza: 'maceta' },
      ],
      subir: 'El huerto de verdad se cuida en el hogar y en la aldea.',
    },
    salud: {
      lema: 'La base de la salud: armonía, movimiento, descanso y buena comida.',
      soluciones: [
        { titulo: 'Armonía personal', texto: 'Respirar, moverse, dormir bien: las prácticas que sostienen la salud.', pieza: 'esterilla' },
        { titulo: 'Buena nutrición', texto: 'Comida de verdad, fresca y variada: la primera medicina.', pieza: 'esterilla' },
        { titulo: 'Conocimiento médico abierto', texto: 'Entender el propio cuerpo con información fiable y al alcance de todos.', pieza: 'esterilla', proyecto: P.medicina },
      ],
      subir: 'Cuando hace falta ayuda: el hogar y la consulta de la aldea.',
    },
    seguridad: {
      lema: 'Saber cuidarse y cuidar a otros en una urgencia.',
      soluciones: [
        { titulo: 'Primeros auxilios', texto: 'Saber qué hacer ante una herida, un desmayo o un atragantamiento.', pieza: 'botiquin' },
        { titulo: 'Autoprotección', texto: 'Conocer los riesgos del lugar donde se vive y cómo actuar.', pieza: 'botiquin' },
      ],
    },
    economia: {
      lema: 'Unas cuentas personales claras y el dinero al servicio de lo que importa.',
      soluciones: [
        { titulo: 'Red de Intercambio', texto: 'Participaciones en la energía, el aceite o la vivienda de la red, y lo que produces convertido en puntos respaldados.', pieza: 'hucha', proyecto: P.intercambio },
        { titulo: 'Las cuentas claras', texto: 'Saber lo que entra, lo que sale y lo que se puede ahorrar.', pieza: 'hucha', proyecto: P.planificador },
        { titulo: 'Invertir en lo que importa', texto: 'Poner los ahorros en energía limpia y vivienda, entre muchos.', pieza: 'hucha', proyecto: P.inversion },
      ],
    },
    informatica: {
      lema: 'Aprender de todo, sin vender los propios datos.',
      soluciones: [
        { titulo: 'Conocimiento abierto', texto: 'humanity.wiki: todo lo que aprendemos, al alcance de cualquiera.', pieza: 'portatil', proyecto: P.wiki },
        { titulo: 'Privacidad digital', texto: 'Herramientas libres y hábitos para cuidar los propios datos.', pieza: 'portatil' },
        { titulo: 'Móvil y portátil reparables', texto: 'Cambiar la batería o la pantalla uno mismo, y mejorar el ordenador por piezas.', pieza: 'portatil', proyecto: P.reparables },
      ],
    },
    politica: {
      lema: 'Entender la política para decidir mejor.',
      soluciones: [
        { titulo: 'Geometría política', texto: 'Ver dónde está cada uno y dónde están los partidos, tema a tema.', pieza: 'urna', proyecto: P.geometria },
        { titulo: 'Votar informado', texto: 'Comparar propuestas con datos, no con eslóganes.', pieza: 'urna' },
      ],
    },
    educacion: {
      lema: 'Aprender a aprender, toda la vida.',
      soluciones: [
        { titulo: 'Red de Conocimiento Ordenado', texto: 'Lo que hay que saber de cada área para decidir bien, en tres niveles: lo esencial, lo profundo y la maestría.', pieza: 'libros', proyecto: P.red },
        { titulo: 'Aprender a aprender', texto: 'Curiosidad, hábitos de estudio y un rato al día para aprender algo nuevo.', pieza: 'libros' },
      ],
      subir: 'Aprender con otros empieza en casa: el hogar.',
    },
    conciencia: {
      lema: 'Conocerse y crecer: aquí empieza todo lo demás.',
      soluciones: [
        { titulo: 'La escalera de la consciencia', texto: 'Los escalones del desarrollo de la conciencia, uno a uno.', pieza: 'persona', proyecto: P.escalera },
        { titulo: 'Estudio sobre la conciencia', texto: 'Lo que sabemos de la conciencia, de la ciencia a la experiencia.', pieza: 'persona', proyecto: P.conciencia },
        { titulo: 'Meditación', texto: 'Unos minutos de silencio al día.', pieza: 'persona' },
      ],
    },
    relaciones: {
      lema: 'Amarse a uno mismo para poder amar a los demás.',
      soluciones: [
        { titulo: 'La pirámide del amor', texto: 'Del amor propio al amor por todos, escalón a escalón.', pieza: 'corazon', proyecto: P.piramide },
        { titulo: 'Comunicación no violenta', texto: 'Decir lo que se siente y se necesita sin herir.', pieza: 'corazon', proyecto: P.cnv },
      ],
    },
  },
  hogar: {
    energia: {
      ancla: 'pergolaSolar',
      lema: 'Una casa que se calienta y se ilumina con el sol y la leña.',
      soluciones: [
        { titulo: 'Calefacción: sol y leña', texto: 'Aerotermia con el sol del día y leña para el invierno, diseñada con su herramienta.', pieza: 'estufa', proyecto: P.calefaccion },
        { titulo: 'Placas en el tejado', texto: 'Autoconsumo para la casa, con una pérgola solar en la terraza.', pieza: 'pergolaSolar', proyecto: P.instalador },
        { titulo: 'Batería doméstica', texto: 'Guardar el sol del día para la noche, con baterías de segunda vida.', pieza: 'bateriaCasa', proyecto: P.baterias },
      ],
      subir: 'Compartir lo que sobra con los vecinos: la energía de la aldea.',
    },
    movilidad: {
      lema: 'Un vehículo para cada viaje, sin un coche por persona.',
      soluciones: [
        { titulo: 'Velomóvil del hogar', texto: 'Para el colegio, la compra y el pueblo de al lado.', pieza: 'velomovilFam', proyecto: P.velomovil },
        { titulo: 'Coche eléctrico compartido', texto: 'Uno para varios hogares, cargado con el sol de casa.', pieza: 'cocheFam', proyecto: P.aptera },
      ],
    },
    vivienda: {
      lema: 'Una casa sana, barata de construir y pensada para crecer.',
      soluciones: [
        { titulo: 'El nido y su taller', texto: 'La vivienda de cada hogar en el modelo urbanístico orgánico.', pieza: 'casaFamilia', proyecto: P.urbanismo },
        { titulo: 'Casa de madera prefabricada', texto: 'Hecha en taller y montada en días.', pieza: 'casaFamilia', proyecto: P.fabrica },
      ],
    },
    agricultura: {
      lema: 'Parte de la comida, a unos pasos de la cocina.',
      soluciones: [
        { titulo: 'Huerto del hogar', texto: 'Bancales, compost y semillas propias.', pieza: 'huertoFam' },
        { titulo: 'Frutales y gallinas', texto: 'Unos árboles y un gallinero que cierran el ciclo.', pieza: 'huertoFam', proyecto: P.sintropica },
      ],
    },
    salud: {
      lema: 'Cuidarse en casa: cocinar bien y saber de remedios.',
      soluciones: [
        { titulo: 'Cocina sana', texto: 'Pan, verdura y legumbre hechos en casa.', pieza: 'horno' },
        { titulo: 'Cuidados en casa', texto: 'Botiquín, remedios sencillos y saber cuándo pedir ayuda.', pieza: 'horno' },
      ],
      subir: 'Lo que no se cura en casa: la consulta de la aldea.',
    },
    seguridad: {
      lema: 'Una casa preparada para una emergencia.',
      soluciones: [
        { titulo: 'Agua de lluvia y extintor', texto: 'Un depósito siempre lleno y un extintor a mano.', pieza: 'deposito' },
        { titulo: 'Plan de emergencia del hogar', texto: 'Saber qué hacer y dónde encontrarse si algo pasa.', pieza: 'deposito' },
      ],
    },
    economia: {
      lema: 'Las cuentas de casa claras, y reparar antes que comprar.',
      soluciones: [
        { titulo: 'Red de Intercambio', texto: 'La energía y la comida del hogar en participaciones, y lo que sobra en casa convertido en puntos.', pieza: 'tallerFam', proyecto: P.intercambio },
        { titulo: 'Presupuesto del hogar', texto: 'Ingresos, gastos y proyectos del hogar, con su herramienta.', pieza: 'tallerFam', proyecto: P.planificador },
        { titulo: 'Taller para reparar', texto: 'Herramientas para arreglar y fabricar en casa.', pieza: 'tallerFam' },
      ],
    },
    informatica: {
      lema: 'Conectados, con los datos del hogar guardados en casa.',
      soluciones: [
        { titulo: 'Conexión y servidor en casa', texto: 'Internet por antena y las fotos y documentos en un servidor propio.', pieza: 'antenaFam' },
        { titulo: 'Conocimiento abierto', texto: 'humanity.wiki para aprender juntos en el hogar.', pieza: 'antenaFam', proyecto: P.wiki },
        { titulo: 'Aparatos que se arreglan en casa', texto: 'Móviles y portátiles que se abren con un destornillador, en vez de tirarlos.', pieza: 'tallerFam', proyecto: P.reparables },
      ],
    },
    politica: {
      lema: 'Decidir juntos lo que afecta a todos en casa.',
      soluciones: [
        { titulo: 'Consejo del hogar', texto: 'Un rato a la semana para hablar y decidir, también con los pequeños.', pieza: 'hogueraFam' },
      ],
    },
    educacion: {
      lema: 'Aprender en casa: libros, juego y naturaleza.',
      soluciones: [
        { titulo: 'Red de Conocimiento Ordenado', texto: 'Lo esencial de cada área para las decisiones de casa: la energía, la salud, las cuentas.', pieza: 'estudio', proyecto: P.red },
        { titulo: 'Aprender en casa', texto: 'Libros, juego y naturaleza.', pieza: 'estudio' },
      ],
      subir: 'Aprender con otros niños: la escuela de la aldea.',
    },
    conciencia: {
      lema: 'Crecer juntos: padres que aprenden y niños que juegan.',
      soluciones: [
        { titulo: 'Crianza consciente', texto: 'Acompañar sin gritos ni castigos.', pieza: 'columpio' },
      ],
    },
    relaciones: {
      lema: 'La mesa: el lugar donde se encuentra todo el hogar.',
      soluciones: [
        { titulo: 'Comunicación no violenta en el hogar', texto: 'Hablar de lo difícil sin romper la relación.', pieza: 'mesa', proyecto: P.cnv },
        { titulo: 'La pirámide del amor', texto: 'Cuidar el amor de la pareja y el de los hijos.', pieza: 'mesa', proyecto: P.piramide },
        { titulo: 'Comer juntos', texto: 'Al menos una comida al día, todos a la mesa.', pieza: 'mesa' },
      ],
    },
  },
  aldea: {
    energia: {
      lema: 'Una aldea que produce, guarda y reparte su propia energía, sin depender de la red.',
      soluciones: [
        { titulo: 'Campo solar fotovoltaico', texto: 'Placas en la cubierta del almacén y en el suelo (unos 120 kWp para 70 personas).', pieza: 'fotovoltaica', proyecto: /instalador|tienda solar|optimizaci/i },
        { titulo: 'Baterías', texto: 'Unos 300 kWh para la noche y los días nublados, con baterías de segunda vida.', pieza: 'baterias', proyecto: /bater[ií]as de segunda/i },
        { titulo: 'Calefacción: sol y leña', texto: 'Aerotermia con el sol del día y leña para el invierno, diseñada con su herramienta.', pieza: 'calefaccion', proyecto: /calefacci/i },
        { titulo: 'Biomasa', texto: 'Caldera que quema la poda y la leña del propio bosque.', pieza: 'biomasa', proyecto: /sol y le/i },
        { titulo: 'Generador de respaldo', texto: 'Un generador diésel solo para emergencias, cuando todo lo demás falla.', pieza: 'generador' },
      ],
      subir: 'Compartir la energía que sobra con otras aldeas: la comunidad energética del pueblo.',
    },
    movilidad: {
      lema: 'Moverse con muy poca energía, compartiendo vehículos según el viaje.',
      soluciones: [
        { titulo: 'Cuadriciclo ligero tipo bici', texto: 'Velomóviles para el día a día: pedaleo asistido, carenado y casi sin consumo.', pieza: 'velomovil', proyecto: /aerorider|velom/i },
        { titulo: 'Cuadriciclo ligero L6e', texto: 'El aeromóvil: ultraligero, aerodinámico y solar, para ir al pueblo.', pieza: 'aeromovil', proyecto: /^aerom/i },
        { titulo: 'Coches eléctricos compartidos', texto: 'Unos 8 para 70 personas, que se reservan y se cargan con el sol.', pieza: 'flota', proyecto: /aptera/i },
        { titulo: 'Vehículo lanzadera', texto: 'Una lanzadera que une la aldea con el pueblo varias veces al día.', pieza: 'lanzadera' },
        { titulo: 'Vehículo pesado compartido', texto: 'Furgoneta de carga o tractor para la obra y la cosecha.', pieza: 'pesado' },
      ],
      subir: 'Viajes largos: el autobús y el tren desde el pueblo.',
    },
    vivienda: {
      lema: 'Casas sanas y baratas de construir, para vivir juntos sin perder la intimidad.',
      soluciones: [
        { titulo: 'Los nidos', texto: 'Viviendas para una o dos personas rodeadas de frutales; siete hogares forman la aldea.', pieza: 'nidos', proyecto: /urban[ií]stico/i },
        { titulo: 'Centro social', texto: 'Sala de asambleas, comedor, cocina común y biblioteca en el centro.', pieza: 'casa', proyecto: /urban[ií]stico/i },
        { titulo: 'Viviendas mínimas viables', texto: 'Módulos pequeños para empezar y crecer poco a poco.', pieza: 'nidos', proyecto: /m[ií]nimas/i },
        { titulo: 'Fábrica de casas ecológicas', texto: 'Casas de madera prefabricadas en taller y montadas en días.', pieza: 'nidos', proyecto: /f[aá]brica/i },
      ],
    },
    agricultura: {
      lema: 'Alimento cerca de casa, cultivado regenerando la tierra en lugar de agotarla.',
      soluciones: [
        { titulo: 'Bosque comestible', texto: 'Olivos, almendros, frutales y vid en capas (unas 1,5 ha), como un bosque que da de comer.', pieza: 'bosque', proyecto: /sintr/i },
        { titulo: 'Invernadero', texto: 'Túnel para el semillero y la huerta de invierno.', pieza: 'invernadero' },
        { titulo: 'Huerta, compost y gallinero', texto: 'Bancales, compost y gallinas que cierran el ciclo de la materia.', pieza: 'huerta' },
        { titulo: 'Despensa y conservas', texto: 'Guardar la cosecha para todo el año.', pieza: 'casa' },
      ],
    },
    salud: {
      lema: 'La base de la salud en casa: armonía, buenas prácticas y buena comida. Lo complejo, en la escala de arriba.',
      soluciones: [
        { titulo: 'Armonía y prácticas', texto: 'Conocer las técnicas y las prácticas que mantienen la salud, compartidas entre todos.', pieza: 'consulta', proyecto: /medicina/i },
        { titulo: 'Buena nutrición', texto: 'Comer lo que da el bosque y la huerta: la primera medicina.', pieza: 'bosque' },
        { titulo: 'Consulta de enfermería y fisioterapia', texto: 'Un espacio pequeño para cuidar lo cotidiano.', pieza: 'consulta' },
        { titulo: 'Primeros auxilios', texto: 'Botiquín y personas formadas para una urgencia.', pieza: 'consulta' },
        { titulo: 'Agua potable', texto: 'Depósito elevado con filtrado, del pozo y de la lluvia.', pieza: 'agua' },
      ],
      subir: 'Infecciones y diagnósticos: el centro de salud del pueblo. Operaciones: el hospital de la ciudad.',
    },
    seguridad: {
      lema: 'Cuidarse entre vecinos: prevenir el fuego y actuar juntos ante una emergencia.',
      soluciones: [
        { titulo: 'Protección civil', texto: 'Un plan de autoprotección y personas formadas.', pieza: 'vigia' },
        { titulo: 'Prevención de incendios', texto: 'Vigía, franja limpia alrededor y agua siempre a mano.', pieza: 'vigia' },
        { titulo: 'Cercado y accesos', texto: 'Límites claros y caminos por los que entren las emergencias.', pieza: 'cercado' },
      ],
      subir: 'Grandes emergencias: la protección civil y los bomberos del pueblo.',
    },
    economia: {
      lema: 'Una economía pequeña y clara: lo que entra, lo que sale y lo que se comparte.',
      soluciones: [
        { titulo: 'Red de Intercambio', texto: 'Lo que produce la aldea —energía, aceite, huevos— se intercambia en puntos respaldados con otras aldeas.', pieza: 'tienda', proyecto: P.intercambio },
        { titulo: 'Plan económico del proyecto', texto: 'Las cuentas de la aldea, abiertas, con su herramienta gratuita.', pieza: 'tienda', proyecto: /planificador/i },
        { titulo: 'Préstamos entre personas', texto: 'Financiar la energía, la vivienda y la movilidad entre muchos.', pieza: 'tienda', proyecto: /solar ?crowd|inversi[oó]n/i },
        { titulo: 'Tienda y trueque', texto: 'Lo que sobra de la huerta y del taller, a disposición de todos.', pieza: 'tienda' },
        { titulo: 'Taller común', texto: 'Carpintería, metal y reparación: arreglar antes que comprar.', pieza: 'taller' },
      ],
    },
    informatica: {
      lema: 'Conectados al mundo y al conocimiento abierto, también en medio del campo.',
      soluciones: [
        { titulo: 'Nodo de red', texto: 'Antena comunitaria y un servidor local.', pieza: 'antena' },
        { titulo: 'Taller de reparación', texto: 'Arreglar y mejorar los móviles y portátiles de la aldea, con piezas de recambio.', pieza: 'taller', proyecto: P.reparables },
        { titulo: 'Impresión 3D', texto: 'Fabricar piezas y repuestos en casa.', pieza: 'taller' },
        { titulo: 'Conocimiento abierto', texto: 'humanity.wiki: lo que se aprende aquí, para cualquier aldea.', pieza: 'antena', proyecto: /humanity\.?wiki/i },
      ],
    },
    politica: {
      lema: 'Decidir juntos, en círculo, buscando el acuerdo de todos.',
      soluciones: [
        { titulo: 'Asamblea en círculo', texto: 'Gobernanza por consenso, donde todos se ven la cara.', pieza: 'asamblea', proyecto: /comunidad circular|democracia/i },
      ],
      subir: 'Lo que afecta a varias aldeas: el ayuntamiento del pueblo.',
    },
    educacion: {
      lema: 'Aprender de la vida de la aldea, y saber lo necesario para decidir juntos.',
      soluciones: [
        { titulo: 'Red de Conocimiento Ordenado', texto: 'Lo esencial, lo profundo y la maestría de cada área a escala de aldea, para decidir bien en la asamblea. Ya están Energía y Política.', pieza: 'escuela', proyecto: P.red },
        { titulo: 'Escuela multiedad', texto: 'De 0 a 12 años, aprendiendo de la vida de la aldea.', pieza: 'escuela' },
        { titulo: 'Biblioteca', texto: 'En el centro social, abierta a todos.', pieza: 'casa' },
      ],
      subir: 'Secundaria y oficios: la escuela del pueblo.',
    },
    conciencia: {
      lema: 'Crecer como personas: el silencio, el estudio de la conciencia y el arte.',
      soluciones: [
        { titulo: 'Espacio de conciencia', texto: 'Un domo para meditar, estudiar la conciencia y crear.', pieza: 'domo', proyecto: /estudio sobre la conciencia|escalera/i },
      ],
    },
    relaciones: {
      lema: 'Relaciones cuidadas: hablar, escuchar y celebrar juntos.',
      soluciones: [
        { titulo: 'El fuego del encuentro', texto: 'La hoguera y la mesa grande: comidas, conversaciones y fiestas.', pieza: 'hoguera' },
        { titulo: 'Comunicación no violenta', texto: 'Herramientas para hablar de lo difícil sin romper la relación.', pieza: 'hoguera', proyecto: /comunicaci[oó]n no violenta/i },
        { titulo: 'La pirámide del amor', texto: 'Cuidar el amor propio y el de los demás, escalón a escalón.', pieza: 'hoguera', proyecto: /pir[aá]mide del amor/i },
      ],
    },
  },
  pueblo: {
    energia: {
      lema: 'Vecinos que comparten el sol de sus tejados: la energía del pueblo, del pueblo.',
      soluciones: [
        { titulo: 'Comunidades energéticas', texto: 'Placas en los tejados, repartidas entre los vecinos (Villalbilla, Nuevo Baztán…).', pieza: 'tejados', proyecto: /^comunidad (villalbilla|nuevo|solar)/i },
        { titulo: 'Comercializadora', texto: 'Autoconsumo remoto: la energía viaja de un tejado a otro por la red.', pieza: 'tejados', proyecto: /comercializadora/i },
        { titulo: 'Minihidráulica', texto: 'Recuperar el salto de agua del río para el pueblo.', pieza: 'rio', proyecto: /hidroel/i },
        { titulo: 'Batería del pueblo', texto: 'Un almacenamiento común que guarda el sol para la noche.', pieza: 'bateriaPueblo' },
      ],
      subir: 'Red y grandes plantas: la escala de la ciudad y el país.',
    },
    movilidad: {
      lema: 'Transporte compartido y eléctrico para ir al trabajo, a la escuela y al mercado.',
      soluciones: [
        { titulo: 'Autobús eléctrico', texto: 'Una línea que une el pueblo con las aldeas y los pueblos de alrededor.', pieza: 'autobus' },
        { titulo: 'Reparto en triciclo solar', texto: 'El último kilómetro sin ruido ni humo.', pieza: 'triciclo', proyecto: /triciclo/i },
        { titulo: 'Barco solar', texto: 'Por el río, sin combustible.', pieza: 'rio', proyecto: /barco solar/i },
        { titulo: 'Aparcamiento y carga', texto: 'Coches fuera del centro y cargadores con energía del pueblo.', pieza: 'aparcamiento' },
      ],
      subir: 'Viajes largos: tren y autobús desde la ciudad.',
    },
    vivienda: {
      lema: 'Diez aldeas forman el pueblo: barrios que crecen hacia dentro.',
      soluciones: [
        { titulo: 'Barrio orgánico', texto: 'Calles para caminar, casas agrupadas en aldeas y huertos entre ellas.', pieza: 'barrio', proyecto: /urban[ií]stico/i },
        { titulo: 'Fábrica de casas ecológicas', texto: 'El taller que construye las casas de la comarca.', pieza: 'fabrica', proyecto: /f[aá]brica/i },
      ],
    },
    agricultura: {
      lema: 'Alimento de la comarca: huertos comunitarios, cooperativas y campos regenerados.',
      soluciones: [
        { titulo: 'Campos en sintropía', texto: 'Olivar, almendro y viña regenerando el suelo.', pieza: 'campos', proyecto: /sintr/i },
        { titulo: 'Huertos comunitarios', texto: 'Parcelas para quien quiera cultivar, con agua y semillas compartidas.', pieza: 'huertos' },
        { titulo: 'Cooperativa y obrador', texto: 'Transformar y vender juntos lo que se cultiva.', pieza: 'mercado' },
      ],
    },
    salud: {
      lema: 'Lo que la aldea no resuelve: diagnóstico, infecciones y tratamientos.',
      soluciones: [
        { titulo: 'Centro de salud', texto: 'Médicos y enfermería para infecciones, análisis y seguimiento.', pieza: 'centroSalud' },
        { titulo: 'Conocimiento médico abierto', texto: 'Todo lo que se sabe de la salud, unido y al alcance de todos.', pieza: 'centroSalud', proyecto: /medicina/i },
      ],
      subir: 'Operaciones y especialidades: el hospital de la ciudad.',
    },
    seguridad: {
      lema: 'Protección civil de vecinos, preparada para el fuego y las inundaciones.',
      soluciones: [
        { titulo: 'Protección civil y bomberos', texto: 'Voluntarios formados, material y un plan para cada emergencia.', pieza: 'bomberos' },
      ],
    },
    economia: {
      lema: 'Comercio local y cuentas públicas claras.',
      soluciones: [
        { titulo: 'Red de Intercambio', texto: 'Un mercado de participaciones entre las aldeas y los comercios del pueblo.', pieza: 'mercado', proyecto: P.intercambio },
        { titulo: 'Mercado local', texto: 'Productores de la comarca vendiendo directamente.', pieza: 'mercado' },
        { titulo: 'Economía pública optimizada', texto: 'Presupuestos abiertos y un impuesto sencillo.', pieza: 'ayuntamiento', proyecto: /econom[ií]a p[uú]blica/i },
        { titulo: 'Inversión colectiva', texto: 'Los vecinos financian la energía y la vivienda del pueblo.', pieza: 'mercado', proyecto: /solar ?crowd|inversi[oó]n/i },
      ],
    },
    informatica: {
      lema: 'Una red del pueblo y conocimiento abierto para todos.',
      soluciones: [
        { titulo: 'Red comunitaria', texto: 'Internet de los vecinos y para los vecinos.', pieza: 'torre' },
        { titulo: 'Conocimiento abierto', texto: 'humanity.wiki, la plataforma donde el pueblo comparte lo que sabe.', pieza: 'torre', proyecto: /humanity\.?wiki/i },
        { titulo: 'Punto de reparación', texto: 'Un puesto en el mercado para arreglar aparatos, y piezas de recambio para todos.', pieza: 'mercado', proyecto: P.reparables },
      ],
    },
    politica: {
      lema: 'Un ayuntamiento abierto, donde los vecinos deciden.',
      soluciones: [
        { titulo: 'Ayuntamiento abierto', texto: 'Democracia directa y cuentas públicas a la vista.', pieza: 'ayuntamiento', proyecto: /democracia org/i },
        { titulo: 'Mapas de los retos sociales', texto: 'Los problemas del pueblo, en un mapa, para decidir qué va primero.', pieza: 'ayuntamiento', proyecto: /retos sociales/i },
      ],
      subir: 'Leyes y servicios grandes: la ciudad, el país.',
    },
    educacion: {
      lema: 'Una escuela que une a las aldeas, y el saber de cada oficio.',
      soluciones: [
        { titulo: 'Red de Conocimiento Ordenado', texto: 'Lo que hay que saber de cada área a escala de pueblo: la comunidad energética, el ayuntamiento, el centro de salud.', pieza: 'escuela', proyecto: P.red },
        { titulo: 'Escuela del pueblo', texto: 'Secundaria y oficios, conectada con las aldeas.', pieza: 'escuela' },
      ],
      subir: 'La universidad, en la ciudad.',
    },
    conciencia: {
      lema: 'Cultura y arte para crecer como personas.',
      soluciones: [
        { titulo: 'Centro cultural y festival', texto: 'Talleres, música y el festival de arte.', pieza: 'cultura', proyecto: /festival/i },
      ],
    },
    relaciones: {
      lema: 'La plaza: el lugar donde el pueblo se encuentra.',
      soluciones: [
        { titulo: 'La plaza y la fuente', texto: 'Bancos, sombra y fiestas: el corazón del pueblo.', pieza: 'plaza' },
        { titulo: 'Comunicación no violenta', texto: 'Mediación vecinal para los conflictos.', pieza: 'plaza', proyecto: /comunicaci[oó]n no violenta/i },
      ],
    },
  },
  ciudad: {
    energia: {
      lema: 'Una ciudad que produce su energía en los tejados y en las afueras.',
      soluciones: [
        { titulo: 'Eólica y solar en las afueras', texto: 'Parques en los cerros y en los terrenos que no sirven para cultivar.', pieza: 'eolica' },
        { titulo: 'Comercializadora ciudadana', texto: 'La energía de los vecinos, vendida por los vecinos.', pieza: 'eolica', proyecto: P.comercializadora },
        { titulo: 'Red de calor urbana', texto: 'Una central que calienta barrios enteros con biomasa y sol.', pieza: 'redCalor' },
      ],
      subir: 'La red eléctrica y las grandes plantas: el país.',
    },
    movilidad: {
      lema: 'Una ciudad para caminar, con transporte público eléctrico.',
      soluciones: [
        { titulo: 'Tranvía eléctrico', texto: 'Una línea que une los barrios sin humo ni ruido.', pieza: 'tranvia' },
        { titulo: 'Tren entre ciudades', texto: 'La estación en el centro, para no necesitar coche.', pieza: 'estacion' },
        { titulo: 'Reparto en triciclo solar', texto: 'El último kilómetro sin furgonetas.', pieza: 'reparto', proyecto: P.triciclo },
      ],
    },
    vivienda: {
      lema: 'Barrios verdes donde se vive cerca de todo.',
      soluciones: [
        { titulo: 'Barrios verdes', texto: 'Manzanas con patios, cubiertas vegetales y todo a quince minutos.', pieza: 'barrios', proyecto: P.urbanismo },
        { titulo: 'Rehabilitar lo construido', texto: 'Aislar y renovar edificios en lugar de levantar nuevos.', pieza: 'rehabilitacion' },
      ],
    },
    agricultura: {
      lema: 'Comida de la comarca, cultivada también dentro de la ciudad.',
      soluciones: [
        { titulo: 'Huertos en las azoteas', texto: 'Las cubiertas planas, convertidas en huertos.', pieza: 'azoteas' },
        { titulo: 'Mercado de la comarca', texto: 'Los productores de alrededor, vendiendo en el centro.', pieza: 'mercadoCiudad' },
      ],
    },
    salud: {
      lema: 'Lo que el pueblo no resuelve: operaciones y especialidades.',
      soluciones: [
        { titulo: 'Hospital', texto: 'Quirófanos, especialistas y urgencias para toda la comarca.', pieza: 'hospital' },
        { titulo: 'Conocimiento médico abierto', texto: 'Todo lo que se sabe de la salud, unido y compartido.', pieza: 'hospital', proyecto: P.medicina },
      ],
    },
    seguridad: {
      lema: 'Emergencias rápidas y una ciudad que se cuida.',
      soluciones: [
        { titulo: 'Bomberos y emergencias', texto: 'Parques de bomberos y una central que coordina.', pieza: 'bomberosCiudad' },
      ],
    },
    economia: {
      lema: 'Dinero de la ciudad para la ciudad.',
      soluciones: [
        { titulo: 'Red de Intercambio', texto: 'Los vecinos invierten en la producción de la red y la intercambian en puntos.', pieza: 'bancoCiudad', proyecto: P.intercambio },
        { titulo: 'Banca ética y cooperativas', texto: 'Ahorros que financian empresas y viviendas del lugar.', pieza: 'bancoCiudad' },
        { titulo: 'Inversión colectiva', texto: 'Los vecinos financian la energía y la vivienda de su ciudad.', pieza: 'bancoCiudad', proyecto: P.inversion },
      ],
    },
    informatica: {
      lema: 'Datos de la ciudad, abiertos y guardados con energía limpia.',
      soluciones: [
        { titulo: 'Centro de datos verde', texto: 'Servidores públicos que aprovechan su calor para calentar casas.', pieza: 'datos' },
        { titulo: 'Conocimiento abierto', texto: 'humanity.wiki, con los datos y los proyectos de la ciudad.', pieza: 'datos', proyecto: P.wiki },
        { titulo: 'Equipos reparables en las aulas', texto: 'Colegios y universidades compran ordenadores que se arreglan y se mejoran por piezas.', pieza: 'universidad', proyecto: P.reparables },
      ],
    },
    politica: {
      lema: 'Un ayuntamiento donde los vecinos deciden.',
      soluciones: [
        { titulo: 'Presupuestos participativos', texto: 'Los barrios proponen y votan en qué se gasta.', pieza: 'ayuntamientoCiudad' },
        { titulo: 'Mapas de los retos sociales', texto: 'Los problemas de la ciudad, en un mapa, para decidir qué va primero.', pieza: 'ayuntamientoCiudad', proyecto: P.retos },
      ],
    },
    educacion: {
      lema: 'Aprender toda la vida, a cualquier edad.',
      soluciones: [
        { titulo: 'Red de Conocimiento Ordenado', texto: 'Lo esencial y lo profundo de cada área a escala de ciudad: de los niveles de hospital a la red de calor.', pieza: 'universidad', proyecto: P.red },
        { titulo: 'Universidad abierta', texto: 'Saber para quien quiera aprender, a cualquier edad.', pieza: 'universidad' },
      ],
    },
    conciencia: {
      lema: 'Museos, teatro y arte para toda la ciudad.',
      soluciones: [
        { titulo: 'Festival de arte', texto: 'Arte para la humanidad, en la calle.', pieza: 'teatro', proyecto: P.festival },
      ],
    },
    relaciones: {
      lema: 'Parques y plazas para encontrarse.',
      soluciones: [
        { titulo: 'El parque central', texto: 'Sombra, agua y espacio para estar juntos.', pieza: 'parque' },
        { titulo: 'Mediación vecinal', texto: 'Comunicación no violenta para los conflictos del barrio.', pieza: 'parque', proyecto: P.cnv },
      ],
    },
  },
  pais: {
    energia: {
      lema: 'Un país que vive del sol, del viento y del agua.',
      soluciones: [
        { titulo: 'Grandes plantas solares', texto: 'En el sur y en tierras sin cultivo.', pieza: 'plantaSolar' },
        { titulo: 'Hidroeléctrica', texto: 'El agua de los ríos guarda energía para cuando no hay sol.', pieza: 'presa', proyecto: P.hidro },
        { titulo: 'Red eléctrica nacional', texto: 'Las líneas que llevan la energía de donde sobra a donde falta.', pieza: 'redElectrica' },
      ],
      subir: 'Compartir energía entre países: la superred del continente.',
    },
    movilidad: {
      lema: 'Trenes y barcos limpios en lugar de coches y aviones.',
      soluciones: [
        { titulo: 'Tren de alta velocidad', texto: 'Las ciudades unidas en pocas horas, con electricidad.', pieza: 'trenPais' },
        { titulo: 'Barcos solares', texto: 'Por ríos y costas, sin combustible.', pieza: 'puerto', proyecto: P.barco },
      ],
    },
    vivienda: {
      lema: 'Ciudades vivas y un campo que se vuelve a poblar.',
      soluciones: [
        { titulo: 'Repoblar el campo', texto: 'Aldeas nuevas con el modelo urbanístico orgánico.', pieza: 'aldeasPais', proyecto: P.urbanismo },
        { titulo: 'Vivienda asequible', texto: 'Casas prefabricadas, sanas y baratas para todos.', pieza: 'capital', proyecto: P.fabrica },
      ],
    },
    agricultura: {
      lema: 'Campos que regeneran el suelo y bosques que vuelven.',
      soluciones: [
        { titulo: 'Agricultura regenerativa', texto: 'Olivar, almendro y viña en sintropía, a gran escala.', pieza: 'camposPais', proyecto: P.sintropica },
        { titulo: 'Bosques', texto: 'Recuperar los montes quemados y abandonados.', pieza: 'bosquesPais' },
      ],
    },
    salud: {
      lema: 'Sanidad pública para todos.',
      soluciones: [
        { titulo: 'Sanidad pública', texto: 'Hospitales de referencia e investigación.', pieza: 'hospitalPais' },
        { titulo: 'Conocimiento médico abierto', texto: 'El saber médico del país, unido y accesible.', pieza: 'hospitalPais', proyecto: P.medicina },
      ],
    },
    seguridad: {
      lema: 'Seguridad sin ejércitos: protección civil y paz.',
      soluciones: [
        { titulo: 'Desmantelamiento militar progresivo', texto: 'Convertir cuarteles y presupuesto militar en protección civil y cuidados.', pieza: 'baseMilitar', proyecto: P.desmantelamiento },
        { titulo: 'Protección civil nacional', texto: 'Preparados para incendios, inundaciones y terremotos.', pieza: 'baseMilitar' },
      ],
    },
    economia: {
      lema: 'Una economía pública optimizada, sencilla y justa.',
      soluciones: [
        { titulo: 'Red de Intercambio', texto: 'Participaciones respaldadas por producción real, en todo el territorio.', pieza: 'hacienda', proyecto: P.intercambio },
        { titulo: 'Economía pública optimizada', texto: 'Presupuestos abiertos y servicios públicos eficientes.', pieza: 'hacienda', proyecto: P.economiaPublica },
        { titulo: 'Impuesto único', texto: 'Un sistema fiscal sencillo que todos entiendan.', pieza: 'hacienda' },
      ],
    },
    informatica: {
      lema: 'Conectividad para todo el territorio, y datos públicos abiertos.',
      soluciones: [
        { titulo: 'Fibra y datos abiertos', texto: 'Internet en cada aldea y los datos del Estado a la vista.', pieza: 'redDatos' },
        { titulo: 'Derecho a reparar', texto: 'Que el fabricante repare a un precio razonable y venda las piezas, y que el Estado compre aparatos que duran.', pieza: 'parlamento', proyecto: P.reparables },
      ],
    },
    politica: {
      lema: 'Un parlamento que escucha y una democracia mejor organizada.',
      soluciones: [
        { titulo: 'Geometría política', texto: 'Las posiciones de los partidos, tema a tema, para votar sabiendo.', pieza: 'parlamento', proyecto: P.geometria },
        { titulo: 'Democracia organizada', texto: 'Más participación, mejores reglas.', pieza: 'parlamento', proyecto: P.democraciaOrg },
      ],
    },
    educacion: {
      lema: 'Educación pública que forma personas, no solo trabajadores.',
      soluciones: [
        { titulo: 'Red de Conocimiento Ordenado', texto: 'Cómo funciona un país en cada área —su economía, su energía, sus leyes—, con España como ejemplo: su historia y sus retos.', pieza: 'universidadPais', proyecto: P.red },
        { titulo: 'Educación pública', texto: 'Escuelas y universidades al servicio de la vida.', pieza: 'universidadPais' },
      ],
    },
    conciencia: {
      lema: 'Un país que cuida la vida interior de su gente.',
      soluciones: [
        { titulo: 'Espacios de silencio', texto: 'Lugares públicos para el silencio, la meditación y la naturaleza.', pieza: 'domoPais' },
      ],
    },
    relaciones: {
      lema: 'Una cultura común que une a gente distinta.',
      soluciones: [
        { titulo: 'Cultura y fiestas', texto: 'Festivales y encuentros que reúnen a todo el país.', pieza: 'fiesta', proyecto: P.festival },
      ],
    },
  },
  continente: {
    energia: {
      lema: 'Una superred que lleva el sol del sur y el viento del norte a todos.',
      soluciones: [
        { titulo: 'Superred eléctrica', texto: 'Líneas de alta tensión que unen los países.', pieza: 'superred' },
        { titulo: 'Eólica marina', texto: 'Parques en el mar del norte.', pieza: 'eolicaMar' },
      ],
      subir: 'Energía para todo el planeta: el sol no se pone en ningún sitio a la vez.',
    },
    movilidad: {
      lema: 'Trenes nocturnos y barcos de vela en lugar de aviones.',
      soluciones: [
        { titulo: 'Tren continental', texto: 'Una red de trenes rápidos y nocturnos entre capitales.', pieza: 'trenCont' },
        { titulo: 'Barcos de carga a vela', texto: 'Mercancías por mar con el viento.', pieza: 'barcosCont' },
      ],
    },
    vivienda: {
      lema: 'Capitales conectadas, cada una con su carácter.',
      soluciones: [
        { titulo: 'Capitales verdes', texto: 'Ciudades que aprenden unas de otras.', pieza: 'capitales' },
      ],
    },
    agricultura: {
      lema: 'Los graneros del continente, regenerados.',
      soluciones: [
        { titulo: 'Graneros regenerativos', texto: 'Las grandes llanuras cultivadas sin agotar el suelo.', pieza: 'graneros' },
      ],
    },
    salud: {
      lema: 'Investigar juntos para curar antes.',
      soluciones: [
        { titulo: 'Investigación médica compartida', texto: 'Laboratorios que comparten lo que descubren.', pieza: 'investigacion' },
      ],
    },
    seguridad: {
      lema: 'La paz entre países, para siempre.',
      soluciones: [
        { titulo: 'Paz y desarme', texto: 'Tratados para reducir ejércitos poco a poco, país a país.', pieza: 'paz', proyecto: P.desmantelamiento },
      ],
    },
    economia: {
      lema: 'Un mercado común justo.',
      soluciones: [
        { titulo: 'Red de Intercambio', texto: 'Intercambio entre comunidades de distintos países, con una misma medida de valor.', pieza: 'mercadoComun', proyecto: P.intercambio },
        { titulo: 'Mercado común justo', texto: 'Comercio entre países con las mismas reglas para todos.', pieza: 'mercadoComun' },
      ],
    },
    informatica: {
      lema: 'Una red de datos pública y libre.',
      soluciones: [
        { titulo: 'Cables y nube pública', texto: 'Infraestructura digital común, sin depender de unos pocos.', pieza: 'cables' },
        { titulo: 'Derecho a reparar europeo', texto: 'Desde julio de 2026 la ley europea obliga a reparar los móviles a un precio razonable.', pieza: 'mercadoComun', proyecto: P.reparables },
      ],
    },
    politica: {
      lema: 'Un parlamento de todos los pueblos del continente.',
      soluciones: [
        { titulo: 'Parlamento continental', texto: 'Decisiones comunes, votadas por todos.', pieza: 'parlamentoCont' },
      ],
    },
    educacion: {
      lema: 'Estudiar en otros países para entenderse.',
      soluciones: [
        { titulo: 'Red de Conocimiento Ordenado', texto: 'Lo que ningún país resuelve solo, explicado área por área: la superred, el tren, la paz.', pieza: 'intercambio', proyecto: P.red },
        { titulo: 'Intercambio de estudiantes', texto: 'Estudiar un tiempo en otro país.', pieza: 'intercambio' },
      ],
    },
    conciencia: {
      lema: 'Conocer otras culturas para entenderse.',
      soluciones: [
        { titulo: 'Diálogo entre tradiciones', texto: 'Las tradiciones de sabiduría del continente, en diálogo.', pieza: 'domoCont' },
      ],
    },
    relaciones: {
      lema: 'Encuentros entre culturas.',
      soluciones: [
        { titulo: 'Festivales entre culturas', texto: 'Música, arte y comida de todos los pueblos.', pieza: 'encuentro', proyecto: P.festival },
      ],
    },
  },
  planeta: {
    energia: {
      lema: 'Un planeta que vive del sol.',
      soluciones: [
        { titulo: 'Energía 100 % renovable', texto: 'Sol en los desiertos, viento en el mar, agua en las montañas.', pieza: 'solarPlaneta' },
      ],
    },
    movilidad: {
      lema: 'Viajar y comerciar entre continentes sin quemar el planeta.',
      soluciones: [
        { titulo: 'Transporte limpio entre continentes', texto: 'Barcos de vela y solares, trenes transcontinentales.', pieza: 'barcoVela' },
      ],
    },
    vivienda: {
      lema: 'Ciudades que caben en el planeta.',
      soluciones: [
        { titulo: 'Ciudades sostenibles', texto: 'Que consuman lo que la Tierra puede reponer.', pieza: 'ciudadesPlaneta' },
      ],
    },
    agricultura: {
      lema: 'Bosques y océanos vivos.',
      soluciones: [
        { titulo: 'Reforestar el planeta', texto: 'Devolver los bosques a donde estaban.', pieza: 'selvas' },
        { titulo: 'Océanos vivos', texto: 'Pesca que respeta los ciclos y mares protegidos.', pieza: 'oceanos' },
      ],
    },
    salud: {
      lema: 'Salud para todos, en todas partes.',
      soluciones: [
        { titulo: 'Salud global', texto: 'Vacunas, agua potable y medicina al alcance de cada persona.', pieza: 'saludGlobal' },
      ],
    },
    seguridad: {
      lema: 'Un planeta sin armas nucleares.',
      soluciones: [
        { titulo: 'Desarme nuclear', texto: 'Desmantelar todas las cabezas nucleares del mundo.', pieza: 'desarme', proyecto: P.desmantelamiento },
      ],
    },
    economia: {
      lema: 'Un comercio que no empobrece a nadie.',
      soluciones: [
        { titulo: 'Red de Intercambio', texto: 'Una medida de valor respaldada por lo que la gente produce, en cualquier lugar.', pieza: 'comercio', proyecto: P.intercambio },
        { titulo: 'Comercio justo', texto: 'Precios que pagan el trabajo y cuidan la tierra.', pieza: 'comercio' },
      ],
    },
    informatica: {
      lema: 'El conocimiento de la humanidad, abierto para todos.',
      soluciones: [
        { titulo: 'Conocimiento abierto', texto: 'humanity.wiki: los retos del planeta y sus soluciones, en un solo lugar.', pieza: 'satelites', proyecto: P.wiki },
        { titulo: 'Electrónica justa y duradera', texto: 'Minerales sin conflicto y aparatos que duran el doble: menos basura electrónica.', pieza: 'comercio', proyecto: P.reparables },
      ],
    },
    politica: {
      lema: 'Decidir juntos lo que es de todos: el aire, el mar, el clima.',
      soluciones: [
        { titulo: 'Gobernanza global', texto: 'Acuerdos que se cumplen para los bienes comunes.', pieza: 'naciones' },
      ],
    },
    educacion: {
      lema: 'Todo lo que sabe la humanidad, ordenado y al alcance de todos.',
      soluciones: [
        { titulo: 'Red de Conocimiento Ordenado', texto: 'El clima, los océanos, la paz: lo que hay que saber a escala de planeta, en tres niveles.', pieza: 'bibliotecaPlaneta', proyecto: P.red },
      ],
    },
    conciencia: {
      lema: 'Sabernos parte de un solo planeta.',
      soluciones: [
        { titulo: 'Conciencia planetaria', texto: 'Mirar la Tierra desde fuera y sentirla como casa.', pieza: 'concienciaPlaneta' },
      ],
    },
    relaciones: {
      lema: 'Una sola humanidad.',
      soluciones: [
        { titulo: 'Una sola humanidad', texto: 'Ocho mil millones de personas, un solo hogar.', pieza: 'humanidad' },
      ],
    },
  },
};

/** Every area a piece serves at a scale (the centro social serves housing, food and culture). */
export function areasDePieza(escala: IdEscala, pieza: string): IdArea[] {
  return ORDEN_AREAS.filter(a => CONTENIDO[escala][a].soluciones.some(s => s.pieza === pieza));
}
