// The content of «La escalera de la consciencia» (2026-12-12): Eugenio's own
// diagram (2022–2025), transcribed as he drew it. Fifteen steps climbed from the
// senses to transformation, each with what it starts from (left), its name
// (centre) and what it reveals (right), the question that opens it, the virtue
// that lifts you to the next one, the four stages on the right (Pasado,
// Presente, Potenciales, Espíritu) and the five foundations below. Defaults: the
// page shows `config.piramide` of its page when he has edited it.
import { fusionar, limpiarColores, pintarEscalera, PALETAS, type Colores } from './colores';

export interface EscalonConsciencia {
  izquierda: string;
  nombre: string;
  derecha: string;
  /** The question written above the step; empty if none. */
  pregunta: string;
}

export interface ContenidoConsciencia {
  titulo: string;
  subtitulo: string;
  intro: string;
  /** From the bottom (0, Sentidos) to the top (14, Transformación). */
  escalones: EscalonConsciencia[];
  /** The virtue that lifts from step i to step i + 1 (14 of them). */
  flechas: string[];
  /** The stages on the right; `desde`/`hasta` are step numbers counted from 1 at the bottom. */
  grupos: { nombre: string; subtitulo: string; desde: number; hasta: number }[];
  /** The foundations under the stair, top to bottom. */
  base: string[];
  firma: string;
  colores: Colores;
}

const E = (izquierda: string, nombre: string, derecha: string, pregunta = ''): EscalonConsciencia => ({ izquierda, nombre, derecha, pregunta });

export const CONSCIENCIA_POR_DEFECTO: ContenidoConsciencia = {
  titulo: 'La escalera de la consciencia',
  subtitulo: 'Innovación en conciencia · Creado por Luz & Humanidad',
  intro: 'Quince escalones, de los sentidos a la transformación. Cada uno parte de algo (a la izquierda) y revela algo (a la derecha), se abre con una pregunta y se sube con una virtud. Abajo, lo que somos por el pasado; en medio, lo que decidimos en el presente y nuestros potenciales; arriba, el espíritu.',
  escalones: [
    E('Datos', 'Sentidos', 'Revelan la realidad', '¿Qué siento?'),
    E('Información', 'Estudios', 'Muestran el orden', '¿Cómo es la realidad?'),
    E('Apuntes', 'Conocimiento', 'Revelan las conexiones', '¿Cómo funciona?'),
    E('Sabiduría', 'Principios', 'Revela el cómo', '¿Cuál es mi verdad?'),
    E('Decisión', 'Hábitos', 'Revelan el carácter', '¿Qué debo hacer?'),
    E('Plan', 'Estrategia', 'Marcan el camino', '¿Cómo puedo llegar?'),
    E('Objetivo', 'Mapa', 'Indican la dirección', '¿A dónde quiero llegar?'),
    E('Energía', 'Abundancia', 'Revela el poder', '¿A dónde quiero llegar?'),
    E('Unión', 'Responsabilidad', 'Revela el amor'),
    E('Ser', 'Sentir', 'Revela el servicio'),
    E('Universo', 'Misión', 'Revela la justicia'),
    E('Vida', 'Amor', 'Revela el significado'),
    E('Sacrificio', 'Acción', 'Revela el resultado'),
    E('Paz', 'Perdón', 'Revela la creación'),
    E('Tiempo', 'Transformación', 'Revela la evolución'),
  ],
  flechas: ['Contexto', 'Significado', 'Experiencia', 'Propósito', 'Consciencia', 'Fe', 'Compasión', 'Agradecimiento',
    'Agradecimiento', 'Equilibrio', 'Existencia', 'Fuerza', 'Misericordia', 'Esperanza'],
  grupos: [
    { nombre: 'Pasado', subtitulo: 'Ego. Identidad. Persona', desde: 1, hasta: 4 },
    { nombre: 'Presente', subtitulo: 'Consciente que toma decisiones lenta', desde: 5, hasta: 5 },
    { nombre: 'Potenciales', subtitulo: '', desde: 6, hasta: 7 },
    { nombre: 'Espíritu', subtitulo: '', desde: 8, hasta: 13 },
  ],
  base: ['Vibración', 'Tiempo', 'Energía', 'Materia', 'Espacio'],
  firma: '2022-2025 · Eugenio',
  colores: {
    encendido: true,
    escalones: pintarEscalera(PALETAS[0].paradas, Array.from({ length: 15 }, (_, i) => i)),
    acentos: ['#f5c25b', '#cbd5e1'],
  },
};

/** What each accent colour paints. */
export const ACENTOS_CONSCIENCIA = ['Flechas y virtudes', 'Etapas de la derecha y base'];

const VARIABLES = new Set(['grupos', 'base']);

export function limpiarConsciencia(guardado: any): ContenidoConsciencia {
  const c = fusionar(CONSCIENCIA_POR_DEFECTO, guardado, VARIABLES);
  c.grupos = c.grupos.map(g => ({
    ...g,
    desde: Math.max(1, Math.min(15, Math.round(g.desde))),
    hasta: Math.max(1, Math.min(15, Math.round(Math.max(g.desde, g.hasta)))),
  }));
  c.colores = limpiarColores(guardado?.colores, CONSCIENCIA_POR_DEFECTO.colores);
  return c;
}
