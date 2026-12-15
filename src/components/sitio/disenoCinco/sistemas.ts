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
// its components instead of the other areas, its flows run between them, and the panel becomes a menu. Coordinates are
// those of the pieces in `Escenas.tsx` (x, z on the ground).

import type { IdArea, IdEscala } from './escalas';

export type TipoFlujo = 'electricidad' | 'calor' | 'lena' | 'respaldo';
export const FLUJOS: Record<TipoFlujo, { nombre: string; color: string; texto: string }> = {
  electricidad: { nombre: 'Electricidad', color: '#f5c400', texto: 'De las placas a las baterías y de ahí a las casas.' },
  calor: { nombre: 'Calor', color: '#ef6c3a', texto: 'Agua caliente de la caldera a las casas.' },
  lena: { nombre: 'Leña', color: '#8b5e3c', texto: 'La poda del bosque, a la caldera.' },
  respaldo: { nombre: 'Respaldo', color: '#8f97a3', texto: 'El generador, solo si todo lo demás falla.' },
};

export type Sistema = {
  /** Where the camera looks and where it stands (before the portrait correction). */
  enfoque: { mirar: [number, number, number]; desde: [number, number, number] };
  /** The names on the map, one per piece: what you need to have. */
  componentes: Array<{ pieza: string; nombre: string }>;
  /** From a point to a point, or to every copy of the previous scale round the map (`'hogares'`: since 2026-12-15 at
   *  13:34 the aldea's homes are its hogares, standing round it at their real size, `munecas.tsx`). */
  flujos: Array<{ de: [number, number]; a: [number, number] | 'hogares'; tipo: TipoFlujo }>;
  /** Suppliers of the Red de Intercambio (`src/data/redIntercambio.ts`, `PROVEEDORES`) for this system. */
  proveedores: string[];
};

const ALDEA = {
  fotovoltaica: [-17, -6], baterias: [-8.5, -8], generador: [-20, 4], biomasa: [-13, 5], calefaccion: [6.6, -1.5],
  bosque: [14, -18], casa: [0, 0],
} as const satisfies Record<string, [number, number]>;
const p = (k: keyof typeof ALDEA) => ALDEA[k] as unknown as [number, number];

export const SISTEMAS: Partial<Record<IdEscala, Partial<Record<IdArea, Sistema>>>> = {
  aldea: {
    energia: {
      // From the south-west, a little closer: the solar field, the batteries, the biomass and the generator in front.
      enfoque: { mirar: [-6, 1, -3], desde: [-58, 50, 62] },
      componentes: [
        { pieza: 'fotovoltaica', nombre: 'Paneles solares' },
        { pieza: 'baterias', nombre: 'Baterías' },
        { pieza: 'generador', nombre: 'Generador de respaldo' },
        { pieza: 'biomasa', nombre: 'Caldera de biomasa' },
        { pieza: 'calefaccion', nombre: 'Calefacción: sol y leña' },
        { pieza: 'bosque', nombre: 'Leña del bosque' },
      ],
      flujos: [
        { de: p('fotovoltaica'), a: p('baterias'), tipo: 'electricidad' },
        { de: p('baterias'), a: p('casa'), tipo: 'electricidad' },
        { de: p('baterias'), a: 'hogares', tipo: 'electricidad' },
        { de: p('generador'), a: p('baterias'), tipo: 'respaldo' },
        { de: p('bosque'), a: p('biomasa'), tipo: 'lena' },
        { de: p('biomasa'), a: 'hogares', tipo: 'calor' },
        { de: p('biomasa'), a: p('casa'), tipo: 'calor' },
        { de: p('calefaccion'), a: p('casa'), tipo: 'calor' },
      ],
      proveedores: ['comunidad-solar'],
    },
  },
};

export const sistemaDe = (escala: IdEscala, area: IdArea | null) => (area ? SISTEMAS[escala]?.[area] || null : null);
