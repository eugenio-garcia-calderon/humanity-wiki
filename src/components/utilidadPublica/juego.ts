// The game layer of «La gincana de María Roca» (2026-12-15): phases, levels and the comic tips.
// Eugenio: «como un videojuego, que vas subiendo de nivel y pasando fases… un caminito que tiene que ir recorriendo».

export type Fase = { n: number; nombre: string; emoji: string; cuando: string; premio: string; consejo: string };

export const FASES: Fase[] = [
  { n: 1, nombre: 'El mapa del tesoro', emoji: '🗺️', cuando: '15–23 dic', premio: 'Mapa completo',
    consejo: 'Primero se cuenta lo que hay. Un papel que ya tienes y no encuentras cuenta como un papel que no tienes.' },
  { n: 2, nombre: 'Los aliados', emoji: '🤝', cuando: '23 dic – 15 ene', premio: 'Sello de los ayuntamientos',
    consejo: 'Los alcaldes firman antes de Reyes o después de las rebajas. Escríbeles con dos líneas ya redactadas: solo tienen que firmar.' },
  { n: 3, nombre: 'El cofre de las cuentas', emoji: '💰', cuando: '2–22 ene', premio: 'Cofre abierto',
    consejo: 'Si el patrimonio neto sale negativo, el Ministerio dice que no. Míralo antes de seguir: es el jefe final escondido.' },
  { n: 4, nombre: 'El libro de las memorias', emoji: '📖', cuando: '12 ene – 5 feb', premio: 'Libro de las memorias',
    consejo: 'Una ficha por actividad, con números: cuántas personas, cuánta energía, cuántos colegios. Los adjetivos no puntúan.' },
  { n: 5, nombre: 'La gran asamblea', emoji: '🏛️', cuando: '26 ene – 12 feb', premio: 'Mazo de la asamblea',
    consejo: 'Quince días naturales entre la convocatoria y la asamblea. Ni catorce. El reloj del artículo 9 no perdona.' },
  { n: 6, nombre: 'Las firmas', emoji: '✍️', cuando: '12–22 feb', premio: 'Pluma dorada',
    consejo: 'Cada papel firmado se sube aquí en el momento. Un papel firmado en un cajón es un papel que hay que volver a firmar.' },
  { n: 7, nombre: 'El castillo del Ministerio', emoji: '🏰', cuando: 'antes del 26 feb', premio: 'Corona de la utilidad pública',
    consejo: 'Después de entregar, la DEHú cada semana. Si el Ministerio pide algo, suele dar diez días.' },
];

export const NIVELES = [
  { desde: 0, nombre: 'Aprendiz de papeleo', emoji: '🐣' },
  { desde: 0.15, nombre: 'Exploradora de expedientes', emoji: '🧭' },
  { desde: 0.35, nombre: 'Guardiana de sellos', emoji: '🛡️' },
  { desde: 0.6, nombre: 'Maestra de actas', emoji: '📜' },
  { desde: 0.85, nombre: 'Reina de la utilidad pública', emoji: '👑' },
];

export function nivelDe(fraccion: number) {
  let i = 0;
  NIVELES.forEach((n, j) => { if (fraccion >= n.desde) i = j; });
  const siguiente = NIVELES[i + 1];
  return { ...NIVELES[i], numero: i + 1, siguiente };
}

export const FRASES_PREMIO = [
  '¡Toma ya!', '¡Papel conquistado!', 'El Ministerio tiembla.', '¡Un sello más para la colección!',
  '¡Eso es burocracia de élite!', '¡María imparable!', '¡Combo de eficiencia!',
];
export const fraseAlAzar = () => FRASES_PREMIO[Math.floor(Math.random() * FRASES_PREMIO.length)];
