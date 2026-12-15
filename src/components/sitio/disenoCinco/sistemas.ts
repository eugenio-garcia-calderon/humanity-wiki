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
  /** Where each piece, and each place that receives, stands on the ground (x, z). */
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
