// The colour ladder of the pyramids (2026-12-12, Eugenio: «utiliza una escalera
// de colores… permite que se apague y se encienda el color con un botón en el
// front… y configurar los colores, los gradientes en el back»). Each step has
// its own vertical gradient; the editor can paint all of them at once from a
// few colour stops (a preset or its own), or one by one.

export interface Tramo { abajo: string; arriba: string }
export interface Colores {
  /** Whether the page opens in colour (the visitor can still switch it). */
  encendido: boolean;
  /** One gradient per step, in the content's step order. */
  escalones: Tramo[];
  /** Accent colours; what each one paints depends on the pyramid. */
  acentos: string[];
}

const HEX = /^#[0-9a-f]{6}$/i;
export const esColor = (c: unknown): c is string => typeof c === 'string' && HEX.test(c);

const aRgb = (c: string) => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const aHex = (r: number[]) => '#' + r.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');

/** The colour at `t` (0–1) along the stops. */
export function enLaEscalera(paradas: string[], t: number) {
  const p = paradas.filter(esColor);
  if (!p.length) return '#888888';
  if (p.length === 1) return p[0];
  const x = Math.max(0, Math.min(1, t)) * (p.length - 1);
  const i = Math.min(p.length - 2, Math.floor(x)), u = x - i;
  const a = aRgb(p[i]), b = aRgb(p[i + 1]);
  return aHex(a.map((v, k) => v + (b[k] - v) * u));
}

/** Lighter (`k` > 0) or darker (`k` < 0) version of a colour. */
export function aclarar(c: string, k: number) {
  const r = aRgb(c);
  return aHex(r.map(v => (k >= 0 ? v + (255 - v) * k : v * (1 + k))));
}

/**
 * One gradient per row, from the bottom row to the top one, painted along the
 * stops. `orden[n]` is the step drawn in row n (bottom first), so a mirrored
 * pyramid gets one continuous ladder.
 */
export function pintarEscalera(paradas: string[], orden: number[]): Tramo[] {
  const n = orden.length;
  const r: Tramo[] = new Array(n);
  orden.forEach((paso, fila) => {
    const abajo = enLaEscalera(paradas, n === 1 ? 0 : fila / (n - 1));
    r[paso] = { abajo, arriba: aclarar(abajo, 0.22) };
  });
  return r;
}

/** Ready-made ladders for the editor. */
export const PALETAS: { nombre: string; paradas: string[] }[] = [
  { nombre: 'Arcoíris', paradas: ['#b3261e', '#c8611a', '#b98a07', '#2f8f57', '#1f6fb2', '#4b3bb5', '#7a2fb0'] },
  { nombre: 'Rosa y violeta', paradas: ['#6e2a55', '#c4527f', '#e8a0a8', '#7fc7c0', '#4f7fcf', '#3b3685'] },
  { nombre: 'Amanecer', paradas: ['#4a1a5e', '#a3305f', '#d9603d', '#e89a2c', '#d8b736'] },
  { nombre: 'Océano', paradas: ['#0b3550', '#155e75', '#1f8a8a', '#2fa77f', '#5bb85f'] },
  { nombre: 'Tierra y cielo', paradas: ['#5b3a1e', '#8a5a2b', '#6f7d3a', '#3f7f8f', '#3c5ea8', '#5a4aa8'] },
];

/** Saved colours, checked and completed with the defaults (a bad colour falls back to its default). */
export function limpiarColores(guardado: any, def: Colores): Colores {
  const g = guardado && typeof guardado === 'object' ? guardado : {};
  return {
    encendido: typeof g.encendido === 'boolean' ? g.encendido : def.encendido,
    escalones: def.escalones.map((d, i) => {
      const t = Array.isArray(g.escalones) ? g.escalones[i] : null;
      return { abajo: esColor(t?.abajo) ? t.abajo : d.abajo, arriba: esColor(t?.arriba) ? t.arriba : d.arriba };
    }),
    acentos: def.acentos.map((d, i) => (Array.isArray(g.acentos) && esColor(g.acentos[i]) ? g.acentos[i] : d)),
  };
}

/**
 * Saved content completed with the defaults, key by key. A saved value counts
 * only if it has the default's shape; arrays named in `variables` may grow or
 * shrink (lists the editor can add to), every other array keeps the default's
 * length (the steps of the drawing).
 */
export function fusionar<T>(def: T, val: any, variables: Set<string>, clave = ''): T {
  if (Array.isArray(def)) {
    if (!Array.isArray(val)) return def;
    if (variables.has(clave)) {
      const molde = def[0];
      return val.slice(0, 60).map(v => (molde === undefined ? v : fusionar(molde, v, variables))).filter(v => v !== undefined) as any;
    }
    return def.map((d, i) => fusionar(d, val[i], variables)) as any;
  }
  if (def && typeof def === 'object') {
    if (!val || typeof val !== 'object' || Array.isArray(val)) return def;
    const r: any = {};
    for (const k of Object.keys(def as any)) r[k] = fusionar((def as any)[k], val[k], variables, k);
    return r;
  }
  if (typeof def === 'string') return (typeof val === 'string' ? val : def) as any;
  if (typeof def === 'number') return (typeof val === 'number' && Number.isFinite(val) ? val : def) as any;
  if (typeof def === 'boolean') return (typeof val === 'boolean' ? val : def) as any;
  return def;
}
