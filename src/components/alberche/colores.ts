// Colours the map draws with. Leaflet takes colour strings, not Tailwind classes, so they live here in one
// place. The three zones copy the legend of the Comunidad de Madrid's viewer, so a screenshot of either
// reads the same.
import type { TipoPunto } from './notas';

export const COLOR_ZONA: Record<'A' | 'B' | 'C', { relleno: string; borde: string; nombre: string; texto: string }> = {
  A: { relleno: '#1fb386', borde: '#0f7a5a', nombre: 'Zona A · Conservación prioritaria', texto: 'Lo más protegido: los hábitats y especies de mayor valor; es donde más se limitan usos y obras.' },
  B: { relleno: '#9fe8c6', borde: '#3aa77a', nombre: 'Zona B · Protección y usos tradicionales', texto: 'Se mantienen la ganadería, la agricultura y el aprovechamiento del monte si son compatibles con la conservación.' },
  C: { relleno: '#f3b386', borde: '#c8773f', nombre: 'Zona C · Uso general', texto: 'Lo menos restrictivo dentro de Red Natura: cultivos, construcciones e infraestructuras ya existentes.' },
};

export const COLOR_PARCELA = '#fde047';
export const COLOR_PARCELA_ELEGIDA = '#f43f5e';

export const COLOR_PUNTO: Record<TipoPunto, string> = {
  edificio: '#a855f7',
  agua: '#0ea5e9',
  acceso: '#64748b',
  arbolado: '#16a34a',
  cultivo: '#ca8a04',
  riesgo: '#dc2626',
  idea: '#f97316',
  otro: '#334155',
};

/** Forest classes of datos.ts, as the panel names and paints them. */
export const FORESTAL: Record<string, { nombre: string; color: string }> = {
  encinar: { nombre: 'Encinar', color: '#166534' },
  encinar_ralo: { nombre: 'Encinar ralo con retamar', color: '#4d7c0f' },
  riberas: { nombre: 'Bosque de ribera (fresno)', color: '#0f766e' },
  chopera: { nombre: 'Chopera de producción', color: '#65a30d' },
  matorral: { nombre: 'Matorral y retamar sin arbolado', color: '#d9c27a' },
  herbaceo: { nombre: 'Pastizal sin arbolado', color: '#e7dfa8' },
  quemado: { nombre: 'Desarbolado tras incendio', color: '#7f1d1d' },
  no_forestal: { nombre: 'No forestal (cultivo, edificios)', color: '#cbd5e1' },
};

/** Urban-planning classes of datos.ts (NNSS 1997), as the panel paints them. */
export const COLOR_SUELO: Record<'I2' | 'II' | 'III' | 'V', string> = {
  V: '#d97706', I2: '#0ea5e9', II: '#15803d', III: '#84cc16',
};
