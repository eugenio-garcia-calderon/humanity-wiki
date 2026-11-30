/**
 * The 15 kW motor radar (2026-11-30, Eugenio: «quiero un motor que sea de 15 kW nominales pero 30 kW pico durante unos
 * segundos, que sea económico y ligero, y de alta eficiencia, hazme una gráfica de múltiples ejes como la de geometría
 * política … incluye la garantía o calidad constructiva como parámetro»).
 *
 * Eight motors of the catalogue (catalogoTren.ts) whose continuous power is 14.5–21 kW, scored 0–10 on seven axes.
 * Six axes are a straight line from a published figure; «Garantía y calidad» is OUR judgement, written down with its
 * reason so it can be argued with. A figure the source does not publish scores null: the radar draws it at 0 with a
 * hollow mark, and the table says «sin dato». Nothing is estimated.
 *
 * Eight is also the most the categorical palette has (validated 2026-11-30, light surface: CVD worst ΔE 8.4, contrast
 * below 3:1 for four hues, relieved by the chips and the table). A ninth motor replaces one, it never gets a new hue.
 */
import { MOTORES, precioEuros, type MotorCatalogo } from '../catalogoTren';

export const OBJETIVO = { kWCont: 15, kWPico: 30 } as const;

export type Eje = 'nominal' | 'pico' | 'par' | 'ligereza' | 'precio' | 'rendimiento' | 'calidad';

/** The axes, clockwise from the top, and the straight line each one uses (shown under the chart). */
export const EJES: { id: Eje; nombre: string; escala: string }[] = [
  { id: 'nominal', nombre: 'Potencia nominal', escala: '10 con 15 kW continuos o más; 0 con 0 kW' },
  { id: 'pico', nombre: 'Potencia de pico', escala: '10 con 30 kW o más; 0 con 0 kW' },
  { id: 'par', nombre: 'Par de pico', escala: '10 con 150 N·m o más; 0 con 0 N·m' },
  { id: 'ligereza', nombre: 'Ligereza', escala: '10 con 15 kg o menos; 0 con 55 kg o más' },
  { id: 'precio', nombre: 'Precio', escala: '10 con 500 € o menos; 0 con 3.000 € o más (el motor solo, sin IVA aclarado)' },
  { id: 'rendimiento', nombre: 'Rendimiento', escala: '10 con el 96 % (el mejor publicado, EMRAX); 0 con el 85 %' },
  { id: 'calidad', nombre: 'Garantía y calidad', escala: 'nuestra nota: garantía escrita, quién lo fabrica, protección (IP) y qué documentación publica' },
];

export interface Calidad {
  /** 0–10, our judgement */
  nota: number;
  /** the warranty as published, or that it is not */
  garantia: string;
  porque: string;
}

export interface Candidato { id: string; corto: string; calidad: Calidad }

/** In palette order: slot 1 first. */
export const CANDIDATOS: Candidato[] = [
  { id: 'me1507', corto: 'Motenergy ME1507', calidad: { nota: 6, garantia: 'no publicada', porque: 'Marca estadounidense fabricada en China, muy usada en motos y karts eléctricos; IP65, sensor seno/coseno y de temperatura, y curvas de par y rendimiento publicadas. Dos fuentes dan cifras distintas.' } },
  { id: 'ea193-120-80', corto: 'Electrified EA-193-120', calidad: { nota: 8, garantia: 'no publicada', porque: 'Fabricante británico de motores industriales; IP69K (aguanta agua a presión y caliente) y diseño para fabricación automatizada en serie. Ficha corta y sin precio.' } },
  { id: 'cmvte-96-15', corto: 'CMVTE 96 V 15/30', calidad: { nota: 4, garantia: 'no publicada', porque: 'Vendedor chino de kits de conversión. IP67 y aislamiento clase H, pero sin rendimiento, sin precio a la vista ni fabricante identificado.' } },
  { id: 'gm-hpm15kw', corto: 'Golden Motor HPM15KW', calidad: { nota: 5, garantia: '1 año', porque: 'Fábrica china con muchos años vendiendo a particulares; CE e ISO 9001 y garantía escrita de un año. Cifras escuetas: no da la potencia de pico.' } },
  { id: 'dana-ipm200-66', corto: 'Dana IPM 200-66', calidad: { nota: 9, garantia: 'no publicada (se negocia con el fabricante)', porque: 'Dana es proveedor de primer nivel del automóvil y la maquinaria; la serie IPM 200 (diseño de Ashwoods) va en carretillas y excavadoras. Vende a empresas: no publica masa ni precio.' } },
  { id: 'me1616', corto: 'Motenergy ME1616', calidad: { nota: 6, garantia: 'no publicada', porque: 'El hermano refrigerado por agua del ME1507, misma marca y fábrica. Dos tiendas dan par y masa distintos.' } },
  { id: 'aft140i-96', corto: 'Saietta AFT140i', calidad: { nota: 6, garantia: 'no publicada', porque: 'Diseño británico de flujo axial con el inversor dentro y ficha completa del fabricante; la marca pasó a Turntide, así que el suministro hay que confirmarlo.' } },
  { id: 'shinegle-15', corto: 'Shinegle 15 kW', calidad: { nota: 3, garantia: '«de 3 meses a 1 año»', porque: 'Anuncio de Alibaba sin reseñas y con cifras que no cuadran entre anuncios; 55 kg apuntan a un motor industrial adaptado. IP67.' } },
];

/** Tailwind hues for the eight slots (validated as hex, see the header). */
export const COLORES = [
  'var(--color-blue-600)', 'var(--color-orange-500)', 'var(--color-emerald-500)', 'var(--color-amber-500)',
  'var(--color-pink-400)', 'var(--color-green-700)', 'var(--color-violet-600)', 'var(--color-red-500)',
];

const lim = (v: number) => Math.max(0, Math.min(10, v));
const r1 = (v: number) => Math.round(v * 10) / 10;

export const motorDe = (id: string): MotorCatalogo => {
  const m = MOTORES.find(x => x.id === id);
  if (!m) throw new Error(`radar15kw: ${id} no está en el catálogo`);
  return m;
};

export function puntuar(m: MotorCatalogo, c: Calidad): Record<Eje, number | null> {
  const eur = precioEuros(m.precio);
  return {
    nominal: m.kWCont == null ? null : r1(lim(10 * m.kWCont / OBJETIVO.kWCont)),
    pico: m.kWPico == null ? null : r1(lim(10 * m.kWPico / OBJETIVO.kWPico)),
    par: m.nmPico == null ? null : r1(lim(10 * m.nmPico / 150)),
    ligereza: m.kg == null ? null : r1(lim(10 * (55 - m.kg) / 40)),
    precio: eur == null ? null : r1(lim(10 * (3000 - eur) / 2500)),
    rendimiento: m.rendimiento == null ? null : r1(lim(10 * (m.rendimiento - 85) / 11)),
    calidad: c.nota,
  };
}

const n = (v: number, d = 0) => v.toLocaleString('es-ES', { minimumFractionDigits: d, maximumFractionDigits: d });

/** The published figure behind an axis, as the table shows it. */
export function dato(m: MotorCatalogo, c: Calidad, e: Eje): string | null {
  const eur = precioEuros(m.precio);
  switch (e) {
    case 'nominal': return m.kWCont == null ? null : `${n(m.kWCont, 1)} kW`;
    case 'pico': return m.kWPico == null ? null : `${n(m.kWPico)} kW`;
    case 'par': return m.nmPico == null ? null : `${n(m.nmPico)} N·m`;
    case 'ligereza': return m.kg == null ? null : `${n(m.kg, 1)} kg`;
    case 'precio': return eur == null ? null : `≈ ${n(Math.round(eur / 10) * 10)} €`;
    case 'rendimiento': return m.rendimiento == null ? null : `${n(m.rendimiento)} %`;
    case 'calidad': return `garantía ${c.garantia}`;
  }
}

export interface FilaRadar { c: Candidato; m: MotorCatalogo; color: string; p: Record<Eje, number | null>; suma: number; datos: number }

export const FILAS_RADAR: FilaRadar[] = CANDIDATOS.map((c, i) => {
  const m = motorDe(c.id), p = puntuar(m, c.calidad);
  const vals = EJES.map(e => p[e.id]);
  return { c, m, color: COLORES[i], p, suma: r1(vals.reduce<number>((a, v) => a + (v ?? 0), 0)), datos: vals.filter(v => v != null).length };
});

export const SELECCION_INICIAL = ['me1507', 'ea193-120-80', 'cmvte-96-15', 'gm-hpm15kw'];
