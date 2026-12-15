// ============================================================================
// DISEÑO 5: AN AREA AS A SYSTEM, AT ONE SCALE (2026-12-15, 11:39, Eugenio)
// ============================================================================
// «Cuando se pincha en energía, la vista de la aldea se gire para que se vea mejor lo de la energía y que se amplíe un
// poquito, aunque se sigan viendo otras historias, y que aparezcan todos los flujos de energía y los componentes dentro
// de energía. Ya no se ve salud, economía, relaciones, sino que pinchas en energía y te dice a nivel de aldea lo que
// tienes que tener: los paneles solares, la batería, el generador, la biomasa, la leña… en el menú derecho te dice
// aprendizajes… sistemas… proveedores… personas… proyectos, vídeos, contenido… Esto tendrá que aplicar al resto también
// de áreas, pero empieza con energía.»
//
// An area with an entry here opens in «system mode»: the camera turns and comes closer to its pieces, the map names
// its components instead of the other areas, its flows run between them, and the panel becomes a circular diagram
// (`PanelSistema`). Ground positions are those of the pieces in `Escenas.tsx` (x, z).

import { CONTENIDO, ESCALAS, type IdArea, type IdEscala } from './escalas';

export type TipoFlujo = 'electricidad' | 'calor' | 'lena' | 'respaldo';
export const FLUJOS: Record<TipoFlujo, { nombre: string; color: string; texto: string }> = {
  electricidad: { nombre: 'Electricidad', color: '#f5c400', texto: 'De las placas a las baterías y de ahí a las casas.' },
  calor: { nombre: 'Calor', color: '#ef6c3a', texto: 'Agua caliente de la caldera a las casas.' },
  lena: { nombre: 'Leña', color: '#8b5e3c', texto: 'La poda del bosque, a la caldera.' },
  respaldo: { nombre: 'Respaldo', color: '#8f97a3', texto: 'El generador, solo si todo lo demás falla.' },
};

export type Sistema = {
  /** Where the camera looks and where it stands (before the portrait correction); without it, the map frames the
   *  components itself. */
  enfoque?: { mirar: [number, number, number]; desde: [number, number, number] };
  /** The middle of the circle: what receives («La aldea · 7 hogares y centro social»). */
  centro: { titulo: string; sub: string[] };
  /** What you need to have, one per piece of the map, with what it is (shown when it is chosen, 2026-12-15, 13:39:
   *  «si pincho en leña del bosque, me tiene que aparecer en la ventana lateral información sobre la leña del
   *  bosque»). The texts repeat no figure that the site does not already give in the area's solutions. */
  componentes: Array<{ pieza: string; nombre: string; corto: string; texto: string }>;
  // In the panel's circle they go round in this order: pieces joined by a flow are put next to each other.
  /** Where a component with no piece on the map, and each place that receives, stands on the ground (x, z); a piece
   *  that is on the map is found where it is drawn. */
  lugares: Record<string, { en: [number, number]; nombre: string }>;
  /** From piece to piece; `'hogares'` is every copy of the previous scale round the map (since 2026-12-15 at 13:34
   *  the aldea's homes are its hogares, standing round it at their real size, `munecas.tsx`). */
  flujos: Array<{ de: string; a: string; tipo: TipoFlujo }>;
  /** Suppliers of the Red de Intercambio (`src/data/redIntercambio.ts`, `PROVEEDORES`) for this system. */
  proveedores: string[];
};

export const SISTEMAS: Partial<Record<IdEscala, Partial<Record<IdArea, Sistema>>>> = {
  aldea: {
    energia: {
      // From the south-west, a little closer: the solar field, the batteries, the biomass and the generator in front.
      enfoque: { mirar: [-6, 1, -3], desde: [-70, 62, 78] },
      centro: { titulo: 'La aldea', sub: ['7 hogares', 'y centro social'] },
      componentes: [
        { pieza: 'fotovoltaica', nombre: 'Paneles solares', corto: 'Paneles',
          texto: 'Placas en la cubierta del almacén y en el suelo: unos 120 kWp para 70 personas. De día dan la electricidad de la aldea, y lo que sobra carga las baterías.' },
        { pieza: 'baterias', nombre: 'Baterías', corto: 'Baterías',
          texto: 'Unos 300 kWh con baterías de segunda vida, que ya sirvieron en coches eléctricos. Guardan el sol del día para la noche y los días nublados, y reparten la electricidad a los hogares.' },
        { pieza: 'generador', nombre: 'Generador de respaldo', corto: 'Generador',
          texto: 'Un generador diésel solo para emergencias: arranca cuando, tras varios días sin sol, las baterías se quedan sin carga, y las vuelve a cargar.' },
        { pieza: 'biomasa', nombre: 'Caldera de biomasa', corto: 'Caldera',
          texto: 'Quema la poda y la leña del propio bosque y calienta agua que llega por tuberías a los hogares y al centro social.' },
        { pieza: 'bosque', nombre: 'Leña del bosque', corto: 'Leña',
          texto: 'La poda del bosque comestible y del monte cercano es el combustible de la caldera: se corta lo que el bosque repone, y la leña se deja secar antes de quemarla.' },
        { pieza: 'calefaccion', nombre: 'Calefacción: sol y leña', corto: 'Calefacción',
          texto: 'Aerotermia con el sol del día y leña para el invierno en el centro social, diseñada con la herramienta de Calefacción renovable.' },
      ],
      lugares: {
        fotovoltaica: { en: [-17, -6], nombre: 'Paneles solares' }, baterias: { en: [-8.5, -8], nombre: 'Baterías' },
        generador: { en: [-20, 4], nombre: 'Generador de respaldo' }, biomasa: { en: [-13, 5], nombre: 'Caldera de biomasa' },
        calefaccion: { en: [6.6, -1.5], nombre: 'Calefacción: sol y leña' }, bosque: { en: [14, -18], nombre: 'Leña del bosque' },
        casa: { en: [0, 0], nombre: 'Centro social' }, hogares: { en: [0, 0], nombre: 'Los siete hogares' },
      },
      flujos: [
        { de: 'fotovoltaica', a: 'baterias', tipo: 'electricidad' },
        { de: 'baterias', a: 'casa', tipo: 'electricidad' },
        { de: 'baterias', a: 'hogares', tipo: 'electricidad' },
        { de: 'generador', a: 'baterias', tipo: 'respaldo' },
        { de: 'bosque', a: 'biomasa', tipo: 'lena' },
        { de: 'biomasa', a: 'hogares', tipo: 'calor' },
        { de: 'biomasa', a: 'casa', tipo: 'calor' },
        { de: 'calefaccion', a: 'casa', tipo: 'calor' },
      ],
      proveedores: ['comunidad-solar'],
    },
  },

  // 2026-12-15, 17:17, Eugenio: «para pueblo… las comunidades energéticas y los coeficientes de reparto. Y para
  // ciudad… el autoconsumo remoto. Y para hogar… la instalación de placas solares… para país… el autoconsumo remoto y
  // mix energético conectado a red e intercambio de diferentes fuentes… continente… interconexiones… planeta…
  // conexiones intercontinentales y apoyo al acceso universal a la energía… los proyectos internacionales. Y a nivel
  // individuo… los sistemas de energía portátiles, sencillos.» A component with no piece on the map lives only in the
  // circle; `lugares` says where its flows start or end on the ground. `hogares` is the ring of copies round the map.
  individuo: {
    energia: {
      centro: { titulo: 'La persona', sub: ['su luz, su móvil', 'y su ordenador'] },
      componentes: [
        { pieza: 'mochila', nombre: 'Panel plegable', corto: 'Panel plegable',
          texto: 'Un panel solar que se despliega al sol en la mochila, en la ventana o en la terraza: la energía que cabe en una mano.' },
        { pieza: 'bateriaPortatil', nombre: 'Batería portátil', corto: 'Batería',
          texto: 'Una batería pequeña, o una estación de energía, que guarda lo que da el panel para usarlo de noche.' },
        { pieza: 'luzSolar', nombre: 'Luz solar', corto: 'Luz',
          texto: 'Una lámpara o una linterna recargable: la luz de la noche sin enchufe.' },
        { pieza: 'portatil', nombre: 'Móvil y ordenador', corto: 'Móvil y ordenador',
          texto: 'Lo que más energía pide a una persona fuera de casa: se cargan con la batería.' },
        { pieza: 'bici', nombre: 'Velomóvil', corto: 'Velomóvil',
          texto: 'Moverse con las piernas y, si tiene asistencia, con una batería pequeña que también se carga al sol.' },
        { pieza: 'saberSolar', nombre: 'Saber instalar placas', corto: 'Saber instalar',
          texto: 'Aprender a montar una instalación solar con las propias manos: el primer paso de todas las demás escalas.' },
      ],
      lugares: {
        bateriaPortatil: { en: [7.2, 0], nombre: 'Batería portátil' }, luzSolar: { en: [7.2, 0], nombre: 'Luz solar' },
        persona: { en: [0, 0], nombre: 'La persona' },
      },
      flujos: [
        { de: 'mochila', a: 'bateriaPortatil', tipo: 'electricidad' },
        { de: 'bateriaPortatil', a: 'luzSolar', tipo: 'electricidad' },
        { de: 'bateriaPortatil', a: 'portatil', tipo: 'electricidad' },
        { de: 'bateriaPortatil', a: 'bici', tipo: 'electricidad' },
      ],
      proveedores: ['comunidad-solar'],
    },
  },
  hogar: {
    energia: {
      centro: { titulo: 'La casa', sub: ['la familia', 'y lo que consume'] },
      componentes: [
        { pieza: 'pergolaSolar', nombre: 'Placas en el tejado y la pérgola', corto: 'Placas',
          texto: 'Paneles en el tejado y en una pérgola de la terraza: de día dan la electricidad de la casa.' },
        { pieza: 'inversor', nombre: 'Inversor', corto: 'Inversor',
          texto: 'Convierte la corriente continua de las placas en la de los enchufes, y decide si va a la casa, a la batería o a la red.' },
        { pieza: 'bateriaCasa', nombre: 'Batería doméstica', corto: 'Batería',
          texto: 'Guarda el sol del día para la noche, con baterías de segunda vida.' },
        { pieza: 'contador', nombre: 'Contador y red', corto: 'Red',
          texto: 'Lo que sobra sale a la red y se compensa en la factura; lo que falta, entra de ella.' },
        { pieza: 'estufa', nombre: 'Calefacción: sol y leña', corto: 'Calefacción',
          texto: 'Aerotermia que funciona con la electricidad de las placas, y leña para los días más fríos del invierno.' },
        { pieza: 'cocheFam', nombre: 'Coche compartido', corto: 'Coche',
          texto: 'Si es eléctrico, se carga de día con el sol de las placas.' },
      ],
      lugares: {
        inversor: { en: [0, -2], nombre: 'Inversor' }, contador: { en: [-4, -9], nombre: 'Contador y red' },
        casa: { en: [0, -2], nombre: 'La casa' },
      },
      flujos: [
        { de: 'pergolaSolar', a: 'inversor', tipo: 'electricidad' },
        { de: 'inversor', a: 'casa', tipo: 'electricidad' },
        { de: 'inversor', a: 'bateriaCasa', tipo: 'electricidad' },
        { de: 'bateriaCasa', a: 'casa', tipo: 'electricidad' },
        { de: 'inversor', a: 'contador', tipo: 'electricidad' },
        { de: 'contador', a: 'casa', tipo: 'respaldo' },
        { de: 'inversor', a: 'estufa', tipo: 'electricidad' },
        { de: 'inversor', a: 'cocheFam', tipo: 'electricidad' },
      ],
      proveedores: ['comunidad-solar'],
    },
  },
  pueblo: {
    energia: {
      centro: { titulo: 'Los vecinos', sub: ['de las diez aldeas'] },
      componentes: [
        { pieza: 'tejados', nombre: 'Placas en los tejados', corto: 'Tejados',
          texto: 'Placas en los tejados de las aldeas y de los edificios públicos, de todos los vecinos que se apuntan.' },
        { pieza: 'ayuntamiento', nombre: 'Comunidad energética', corto: 'Comunidad energética',
          texto: 'Vecinos, comercios y el ayuntamiento se asocian para ser dueños de las placas y decidir entre todos cómo se reparte lo que dan.' },
        { pieza: 'reparto', nombre: 'Coeficientes de reparto', corto: 'Coeficientes de reparto',
          texto: 'Cada vecino recibe un porcentaje de lo que producen las placas, fijo o distinto hora a hora, según el acuerdo que firman todos: eso son los coeficientes de reparto. Lo suyo llega por la red y se descuenta de su factura.' },
        { pieza: 'bateriaPueblo', nombre: 'Batería del pueblo', corto: 'Batería',
          texto: 'Un almacenamiento común que guarda el sol para la noche.' },
        { pieza: 'rio', nombre: 'Minihidráulica', corto: 'Minihidráulica',
          texto: 'Recuperar el salto de agua del río: energía también de noche y en invierno.' },
        { pieza: 'aparcamiento', nombre: 'Carga de coches', corto: 'Carga',
          texto: 'Los puntos de carga del aparcamiento usan el sol de la comunidad.' },
      ],
      lugares: {
        reparto: { en: [0, -16], nombre: 'Coeficientes de reparto' },
        hogares: { en: [0, 0], nombre: 'Los vecinos de las aldeas' },
      },
      flujos: [
        { de: 'tejados', a: 'reparto', tipo: 'electricidad' },
        { de: 'rio', a: 'reparto', tipo: 'electricidad' },
        { de: 'reparto', a: 'bateriaPueblo', tipo: 'electricidad' },
        { de: 'reparto', a: 'hogares', tipo: 'electricidad' },
        { de: 'bateriaPueblo', a: 'hogares', tipo: 'electricidad' },
        { de: 'reparto', a: 'aparcamiento', tipo: 'electricidad' },
      ],
      proveedores: ['comunidad-solar'],
    },
  },
  ciudad: {
    energia: {
      centro: { titulo: 'Los barrios', sub: ['de la ciudad'] },
      componentes: [
        { pieza: 'eolica', nombre: 'Sol y viento en las afueras', corto: 'Afueras',
          texto: 'Parques solares y eólicos en los cerros y en terrenos que no sirven para cultivar, de los propios vecinos.' },
        { pieza: 'redCiudad', nombre: 'La red de distribución', corto: 'Red',
          texto: 'Las líneas de siempre llevan la energía hasta cada casa: no hace falta tender un cable propio.' },
        { pieza: 'autoconsumoRemoto', nombre: 'Autoconsumo remoto', corto: 'Autoconsumo remoto',
          texto: 'La energía de un tejado o de un parque cercano se reparte, a través de la red, entre vecinos que no tienen placas en su casa: cada uno recibe su parte en la factura.' },
        { pieza: 'datos', nombre: 'Centro de datos verde', corto: 'Centro de datos',
          texto: 'Consume mucho y a todas horas: compra la energía de los vecinos, y su calor sobrante puede calentar edificios.' },
        { pieza: 'redCalor', nombre: 'Red de calor urbana', corto: 'Red de calor',
          texto: 'Una central que calienta barrios enteros con biomasa y sol.' },
        { pieza: 'rehabilitacion', nombre: 'Edificios rehabilitados', corto: 'Rehabilitar',
          texto: 'Aislar y renovar los edificios para que gasten menos: la energía más barata es la que no hace falta.' },
      ],
      lugares: {
        redCiudad: { en: [-36, -29], nombre: 'La red de distribución' },
        hogares: { en: [0, 0], nombre: 'Los barrios' },
      },
      flujos: [
        { de: 'eolica', a: 'redCiudad', tipo: 'electricidad' },
        { de: 'redCiudad', a: 'hogares', tipo: 'electricidad' },
        { de: 'redCiudad', a: 'datos', tipo: 'electricidad' },
        { de: 'datos', a: 'redCalor', tipo: 'calor' },
        { de: 'redCalor', a: 'hogares', tipo: 'calor' },
        { de: 'redCiudad', a: 'rehabilitacion', tipo: 'electricidad' },
      ],
      proveedores: ['comunidad-solar'],
    },
  },
  pais: {
    energia: {
      centro: { titulo: 'El país', sub: ['sus ciudades', 'y su campo'] },
      componentes: [
        { pieza: 'plantaSolar', nombre: 'Solar', corto: 'Solar',
          texto: 'Grandes plantas en el sur y en tierras sin cultivo, y placas en millones de tejados.' },
        { pieza: 'eolicaPais', nombre: 'Eólica', corto: 'Eólica',
          texto: 'Molinos en los cerros y en la costa: el viento sopla también de noche y en invierno.' },
        { pieza: 'presa', nombre: 'Hidráulica y bombeo', corto: 'Hidráulica',
          texto: 'El agua de los ríos y los embalses de bombeo, que suben agua cuando sobra sol y la dejan caer cuando falta.' },
        { pieza: 'redElectrica', nombre: 'Red eléctrica nacional', corto: 'Red',
          texto: 'Las líneas que llevan la energía de donde sobra a donde falta y juntan todas las fuentes en un solo mix.' },
        { pieza: 'intercambio', nombre: 'Intercambio de fuentes', corto: 'Intercambio',
          texto: 'Cuando no hay sol, el viento y el agua toman el relevo; cuando sobra, se guarda o se lleva a otra región.' },
        { pieza: 'autoconsumoPais', nombre: 'Autoconsumo remoto', corto: 'Autoconsumo remoto',
          texto: 'Vecinos, cooperativas y empresas son dueños de una parte de una instalación y reciben su energía a través de la red.' },
      ],
      lugares: {
        eolicaPais: { en: [-100, -30], nombre: 'Eólica' },
        hogares: { en: [0, 0], nombre: 'Las ciudades' },
      },
      flujos: [
        { de: 'plantaSolar', a: 'redElectrica', tipo: 'electricidad' },
        { de: 'eolicaPais', a: 'redElectrica', tipo: 'electricidad' },
        { de: 'presa', a: 'redElectrica', tipo: 'electricidad' },
        { de: 'redElectrica', a: 'hogares', tipo: 'electricidad' },
      ],
      proveedores: ['comunidad-solar'],
    },
  },
  continente: {
    energia: {
      centro: { titulo: 'Los países', sub: ['del continente'] },
      componentes: [
        { pieza: 'eolicaMar', nombre: 'Eólica marina', corto: 'Eólica marina',
          texto: 'Parques en el mar del norte, donde el viento es fuerte y constante.' },
        { pieza: 'solarSur', nombre: 'Sol del sur', corto: 'Sol del sur',
          texto: 'Grandes plantas solares en los países del sur, donde el sol da más.' },
        { pieza: 'superred', nombre: 'Superred eléctrica', corto: 'Superred',
          texto: 'Líneas de alta tensión, muchas de corriente continua, que unen los países y llevan la energía a miles de kilómetros.' },
        { pieza: 'interconexiones', nombre: 'Interconexiones', corto: 'Interconexiones',
          texto: 'Los enlaces entre las redes de dos países vecinos: cuantos más hay, más se comparte lo que sobra y menos se desperdicia.' },
        { pieza: 'almacenCont', nombre: 'Almacenar a gran escala', corto: 'Almacenar',
          texto: 'Embalses de bombeo en las montañas y grandes baterías que guardan la energía de todo el continente.' },
      ],
      lugares: {
        solarSur: { en: [10, 150], nombre: 'Sol del sur' }, almacenCont: { en: [-40, 26], nombre: 'Almacenar a gran escala' },
        hogares: { en: [0, 0], nombre: 'Los países' },
      },
      flujos: [
        { de: 'eolicaMar', a: 'superred', tipo: 'electricidad' },
        { de: 'solarSur', a: 'superred', tipo: 'electricidad' },
        { de: 'superred', a: 'hogares', tipo: 'electricidad' },
        { de: 'almacenCont', a: 'superred', tipo: 'respaldo' },
      ],
      proveedores: [],
    },
  },
  planeta: {
    energia: {
      centro: { titulo: 'La humanidad', sub: ['todas las personas', 'y todos los pueblos'] },
      componentes: [
        { pieza: 'solarPlaneta', nombre: 'Sol, viento y agua', corto: 'Renovables',
          texto: 'Sol en los desiertos, viento en el mar, agua en las montañas: un planeta que vive del sol.' },
        { pieza: 'cablesIntercont', nombre: 'Conexiones intercontinentales', corto: 'Conexiones',
          texto: 'Cables submarinos de alta tensión entre continentes y husos horarios: cuando en uno es de noche, en otro brilla el sol.' },
        { pieza: 'minirredes', nombre: 'Minirredes solares', corto: 'Minirredes',
          texto: 'En los pueblos a los que nunca llegó la red: placas, baterías y una pequeña red local que da luz a casas, escuelas y centros de salud.' },
        { pieza: 'accesoUniversal', nombre: 'Acceso universal a la energía', corto: 'Acceso universal',
          texto: 'Que nadie se quede sin luz: el objetivo 7 de Naciones Unidas pide energía asequible, segura y limpia para todos en 2030. En 2024 todavía vivían sin electricidad 655 millones de personas, la mayoría en el África subsahariana (Tracking SDG 7, 2026).' },
        { pieza: 'proyectosInt', nombre: 'Proyectos internacionales', corto: 'Proyectos internacionales',
          texto: 'Mission 300, del Banco Mundial y el Banco Africano de Desarrollo, quiere llevar electricidad a 300 millones de personas en África para 2030, y en junio de 2026 ya había conectado a más de 50 millones. Con ellos trabajan Sustainable Energy for All (SEforALL) y la Agencia Internacional de las Energías Renovables (IRENA).' },
      ],
      lugares: { humanidad: { en: [0, 0], nombre: 'La humanidad' } },
      flujos: [
        { de: 'solarPlaneta', a: 'cablesIntercont', tipo: 'electricidad' },
        { de: 'cablesIntercont', a: 'humanidad', tipo: 'electricidad' },
        { de: 'solarPlaneta', a: 'minirredes', tipo: 'electricidad' },
        { de: 'minirredes', a: 'humanidad', tipo: 'electricidad' },
      ],
      proveedores: [],
    },
  },
};

export const sistemaDe = (escala: IdEscala, area: IdArea | null) => (area ? SISTEMAS[escala]?.[area] || null : null);

/** Any area at any scale as a system (2026-12-15, 17:17, Eugenio: «haz lo mismo que has hecho con energía… para el
 *  resto de áreas»): its components are its solutions that stand on the map, with their own title and text; no flows
 *  until someone draws them in `SISTEMAS`. `donde` reads where a piece stands on the map (x, z), or null. */
export function derivarSistema(escala: IdEscala, area: IdArea, donde: (pieza: string) => [number, number] | null): Sistema | null {
  const def = ESCALAS.find(e => e.id === escala)!;
  const vistas = new Set<string>();
  const componentes = CONTENIDO[escala][area].soluciones.flatMap(s => {
    if (!s.pieza || vistas.has(s.pieza) || !donde(s.pieza)) return [];
    vistas.add(s.pieza);
    return [{ pieza: s.pieza, nombre: s.titulo, corto: s.titulo, texto: s.texto }];
  });
  if (!componentes.length) return null;
  return {
    centro: { titulo: def.nombre, sub: [def.personas] },
    componentes,
    lugares: Object.fromEntries(componentes.map(c => [c.pieza, { en: donde(c.pieza)!, nombre: c.nombre }])),
    flujos: [],
    proveedores: area === 'energia' ? ['comunidad-solar'] : [],
  };
}
