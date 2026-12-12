import type { CSSProperties } from 'react';

/** The inks of Diseño 3, sampled from the logo (`config.icono` of the root page): its purple rgb(46 34 92) and yellow
 *  rgb(252 228 56), a cream and a lavender made from them, and one green. Each Diseño 3 section sets them on its own
 *  root (the flower, the history path, the people), so every one of them works wherever it is placed. */
export const MARCA = {
  '--morado': 'rgb(46 34 92)',
  '--amarillo': 'rgb(252 228 56)',
  '--amarillo-claro': 'rgb(254 243 170)',
  '--crema': 'rgb(255 251 234)',
  '--lavanda': 'rgb(240 237 250)',
  '--verde': 'rgb(92 164 108)',
  '--verde-claro': 'rgb(208 232 200)',
} as CSSProperties;
