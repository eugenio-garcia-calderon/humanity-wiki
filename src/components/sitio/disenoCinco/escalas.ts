// ============================================================================
// DISEÑO 5: THE SCALES AND WHAT EACH AREA OFFERS AT EACH ONE (2026-12-12, 22:08 and 22:12, Eugenio)
// ============================================================================
// «Todas las áreas de innovación… en una especie de mapa 3D… escalas… comunidad… entre 5 personas y 100 personas…
// pueblo… ciudad… país… continente… cuando se haga clic, por ejemplo en la energía… el sistema de energía solar,
// fotovoltaica, el sistema de las baterías, el sistema de calefacción, la biomasa, el generador de diésel… la
// herramienta de el diseñador de sol y leña… las personas que están asociadas… En el apartado pueblo… las comunidades
// energéticas… Villalvilla, Nuevo Baztán.» And at 22:12: the same themes repeat at every scale with different
// solutions («todos los caminos llevan a Roma»); a community has the basics of each area and goes up a scale only when
// the problem is bigger (health: harmony, practices and good food at home; infections, the town's health centre;
// surgery, the city's hospital); the solutions Luz & Humanidad is not working on yet are shown as pending «para que
// seamos conscientes de todavía el camino que nos queda por recorrer»; below the community, the family and the
// individual (where consciousness and the pyramid of love live).
//
// The community's services follow the association's «Modelo urbanístico orgánico» (page KWMUZGRQ7VHB14, lámina
// «Comunidad Circular Humana»): ~70 people, a social centre with assembly hall, dining room, common kitchen and
// library, and eight annexes (health and school, energy and mobility, food and workshop, IT and civil protection).
//
// What lives here: the words. Each solution names its 3D piece (`pieza`, a hotspot id in `Comunidad3D.tsx` /
// `Pueblo3D.tsx`) and, when the association works on it, a pattern for its project's title (`proyecto`). The project,
// its link, its picture and its people come from the tables; a solution whose pattern finds no project is shown as
// «Pendiente de trabajar», never as done.

export type IdArea = 'energia' | 'movilidad' | 'vivienda' | 'agricultura' | 'salud' | 'seguridad' | 'economia' | 'informatica' | 'politica' | 'conciencia' | 'relaciones';
export type IdEscala = 'individuo' | 'familia' | 'comunidad' | 'pueblo' | 'ciudad' | 'pais' | 'continente';
export type Escala3D = 'comunidad' | 'pueblo';
export type Solucion = { titulo: string; texto: string; pieza?: string; proyecto?: RegExp };
export type AreaEnEscala = { lema: string; soluciones: Solucion[]; subir?: string };

export const ESCALAS: Array<{ id: IdEscala; nombre: string; personas: string; mapa: boolean }> = [
  { id: 'individuo', nombre: 'Individuo', personas: '1 persona', mapa: false },
  { id: 'familia', nombre: 'Familia', personas: '≈ 10 personas', mapa: false },
  { id: 'comunidad', nombre: 'Comunidad', personas: '5 – 100 personas', mapa: true },
  { id: 'pueblo', nombre: 'Pueblo', personas: '≈ 700 – 5.000 personas', mapa: true },
  { id: 'ciudad', nombre: 'Ciudad', personas: 'Miles a millones', mapa: false },
  { id: 'pais', nombre: 'País', personas: 'Millones', mapa: false },
  { id: 'continente', nombre: 'Continente', personas: 'Cientos de millones', mapa: false },
];

export const ORDEN_AREAS: IdArea[] = ['energia', 'movilidad', 'vivienda', 'agricultura', 'salud', 'seguridad', 'economia', 'informatica', 'politica', 'conciencia', 'relaciones'];
export const NOMBRE_AREA: Record<IdArea, string> = {
  energia: 'Energía', movilidad: 'Movilidad', vivienda: 'Vivienda', agricultura: 'Agricultura', salud: 'Salud', seguridad: 'Seguridad',
  economia: 'Economía', informatica: 'Informática', politica: 'Política', conciencia: 'Conciencia', relaciones: 'Relaciones',
};

export const CONTENIDO: Record<Escala3D, Record<IdArea, AreaEnEscala>> = {
  comunidad: {
    energia: {
      lema: 'Una comunidad que produce, guarda y reparte su propia energía, sin depender de la red.',
      soluciones: [
        { titulo: 'Campo solar fotovoltaico', texto: 'Placas en la cubierta del almacén y en el suelo (unos 120 kWp para 70 personas).', pieza: 'fotovoltaica', proyecto: /instalador|tienda solar|optimizaci/i },
        { titulo: 'Baterías', texto: 'Unos 300 kWh para la noche y los días nublados, con baterías de segunda vida.', pieza: 'baterias', proyecto: /bater[ií]as de segunda/i },
        { titulo: 'Calefacción: sol y leña', texto: 'Aerotermia con el sol del día y leña para el invierno, diseñada con su herramienta.', pieza: 'calefaccion', proyecto: /calefacci/i },
        { titulo: 'Biomasa', texto: 'Caldera que quema la poda y la leña del propio bosque.', pieza: 'biomasa', proyecto: /sol y le/i },
        { titulo: 'Generador de respaldo', texto: 'Un generador diésel solo para emergencias, cuando todo lo demás falla.', pieza: 'generador' },
      ],
      subir: 'Compartir la energía que sobra con otras comunidades: la comunidad energética del pueblo.',
    },
    movilidad: {
      lema: 'Moverse con muy poca energía, compartiendo vehículos según el viaje.',
      soluciones: [
        { titulo: 'Cuadriciclo ligero tipo bici', texto: 'Velomóviles para el día a día: pedaleo asistido, carenado y casi sin consumo.', pieza: 'velomovil', proyecto: /aerorider|velom/i },
        { titulo: 'Cuadriciclo ligero L6e', texto: 'El aeromóvil: ultraligero, aerodinámico y solar, para ir al pueblo.', pieza: 'aeromovil', proyecto: /^aerom/i },
        { titulo: 'Coches eléctricos compartidos', texto: 'Unos 8 para 70 personas, que se reservan y se cargan con el sol.', pieza: 'flota', proyecto: /aptera/i },
        { titulo: 'Vehículo lanzadera', texto: 'Una lanzadera que une la comunidad con el pueblo varias veces al día.', pieza: 'lanzadera' },
        { titulo: 'Vehículo pesado compartido', texto: 'Furgoneta de carga o tractor para la obra y la cosecha.', pieza: 'pesado' },
      ],
      subir: 'Viajes largos: el autobús y el tren desde el pueblo.',
    },
    vivienda: {
      lema: 'Casas sanas y baratas de construir, para vivir juntos sin perder la intimidad.',
      soluciones: [
        { titulo: 'Los nidos', texto: 'Viviendas para una o dos personas rodeadas de frutales; siete familias forman la comunidad.', pieza: 'nidos', proyecto: /urban[ií]stico/i },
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
        { titulo: 'Plan económico del proyecto', texto: 'Las cuentas de la comunidad, abiertas, con su herramienta gratuita.', pieza: 'tienda', proyecto: /planificador/i },
        { titulo: 'Préstamos entre personas', texto: 'Financiar la energía, la vivienda y la movilidad entre muchos.', pieza: 'tienda', proyecto: /solar ?crowd|inversi[oó]n/i },
        { titulo: 'Tienda y trueque', texto: 'Lo que sobra de la huerta y del taller, a disposición de todos.', pieza: 'tienda' },
        { titulo: 'Taller común', texto: 'Carpintería, metal y reparación: arreglar antes que comprar.', pieza: 'taller' },
      ],
    },
    informatica: {
      lema: 'Conectados al mundo y al conocimiento abierto, también en medio del campo.',
      soluciones: [
        { titulo: 'Nodo de red', texto: 'Antena comunitaria y un servidor local.', pieza: 'antena' },
        { titulo: 'Impresión 3D', texto: 'Fabricar piezas y repuestos en casa.', pieza: 'taller' },
        { titulo: 'Conocimiento abierto', texto: 'humanity.wiki: lo que se aprende aquí, para cualquier comunidad.', pieza: 'antena', proyecto: /humanity\.?wiki/i },
      ],
    },
    politica: {
      lema: 'Decidir juntos, en círculo, buscando el acuerdo de todos.',
      soluciones: [
        { titulo: 'Asamblea en círculo', texto: 'Gobernanza por consenso, donde todos se ven la cara.', pieza: 'asamblea', proyecto: /comunidad circular|democracia/i },
      ],
      subir: 'Lo que afecta a varias comunidades: el ayuntamiento del pueblo.',
    },
    conciencia: {
      lema: 'Aprender y crecer como personas: la escuela, el silencio y el arte.',
      soluciones: [
        { titulo: 'Escuela multiedad', texto: 'De 0 a 12 años, aprendiendo de la vida de la comunidad.', pieza: 'escuela' },
        { titulo: 'Espacio de conciencia', texto: 'Un domo para meditar, estudiar la conciencia y crear.', pieza: 'domo', proyecto: /estudio sobre la conciencia|escalera/i },
        { titulo: 'Biblioteca', texto: 'En el centro social, abierta a todos.', pieza: 'casa' },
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
        { titulo: 'Autobús eléctrico', texto: 'Una línea que une el pueblo con las comunidades y los pueblos de alrededor.', pieza: 'autobus' },
        { titulo: 'Reparto en triciclo solar', texto: 'El último kilómetro sin ruido ni humo.', pieza: 'triciclo', proyecto: /triciclo/i },
        { titulo: 'Barco solar', texto: 'Por el río, sin combustible.', pieza: 'rio', proyecto: /barco solar/i },
        { titulo: 'Aparcamiento y carga', texto: 'Coches fuera del centro y cargadores con energía del pueblo.', pieza: 'aparcamiento' },
      ],
      subir: 'Viajes largos: tren y autobús desde la ciudad.',
    },
    vivienda: {
      lema: 'Diez comunidades forman el pueblo: barrios que crecen hacia dentro.',
      soluciones: [
        { titulo: 'Barrio orgánico', texto: 'Calles para caminar, casas agrupadas en comunidades y huertos entre ellas.', pieza: 'barrio', proyecto: /urban[ií]stico/i },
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
      lema: 'Lo que la comunidad no resuelve: diagnóstico, infecciones y tratamientos.',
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
    conciencia: {
      lema: 'Cultura y aprendizaje para crecer como personas.',
      soluciones: [
        { titulo: 'Centro cultural y festival', texto: 'Talleres, música y el festival de arte.', pieza: 'cultura', proyecto: /festival/i },
        { titulo: 'Escuela del pueblo', texto: 'Secundaria y oficios, conectada con las comunidades.', pieza: 'escuela' },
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
};

/** What is already known for the scales without a map yet (2026-12-12, Eugenio: «la parte individual… ahí está la parte
 *  de la consciencia. Y la parte de relaciones, ahí hemos hecho… la pirámide del amor»). */
export const SIN_MAPA: Partial<Record<IdEscala, Array<{ area: IdArea; titulo: string; proyecto?: RegExp }>>> = {
  individuo: [
    { area: 'conciencia', titulo: 'La escalera de la consciencia', proyecto: /escalera/i },
    { area: 'conciencia', titulo: 'Estudio sobre la conciencia', proyecto: /estudio sobre la conciencia/i },
    { area: 'relaciones', titulo: 'La pirámide del amor', proyecto: /pir[aá]mide del amor/i },
    { area: 'salud', titulo: 'Armonía personal y buena nutrición' },
    { area: 'movilidad', titulo: 'Vehículo personal ultraligero', proyecto: /aerorider|velom/i },
  ],
  familia: [
    { area: 'vivienda', titulo: 'El nido y su taller', proyecto: /urban[ií]stico/i },
    { area: 'energia', titulo: 'Autoconsumo de una casa con sol y leña', proyecto: /calefacci/i },
  ],
  ciudad: [
    { area: 'salud', titulo: 'Hospital: operaciones y especialidades' },
    { area: 'movilidad', titulo: 'Transporte público entre pueblos' },
  ],
  pais: [
    { area: 'seguridad', titulo: 'Desmantelamiento militar progresivo', proyecto: /desmantelamiento/i },
    { area: 'economia', titulo: 'Economía pública optimizada', proyecto: /econom[ií]a p[uú]blica/i },
    { area: 'politica', titulo: 'Geometría política', proyecto: /geometr[ií]a pol/i },
  ],
};

/** Which area a 3D piece belongs to at a scale: the first area with a solution on it. */
export function areaDePieza(escala: Escala3D, pieza: string): IdArea | null {
  for (const a of ORDEN_AREAS) if (CONTENIDO[escala][a].soluciones.some(s => s.pieza === pieza)) return a;
  return null;
}
