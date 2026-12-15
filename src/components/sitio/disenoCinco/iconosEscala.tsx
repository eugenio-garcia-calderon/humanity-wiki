import { useId, type ReactElement } from 'react';
import type { IdEscala } from './escalas';

// ============================================================================
// DISEÑO 5: ONE ICON PER SCALE, FOR THE MENU ALONG THE TOP (2026-12-15, Eugenio)
// ============================================================================
// «Quita el número de personas que hay en cada escala y quita los numeritos… Puedes poner, si quieres, un icono muy
// sofisticado y bonito por cada escala. Cúrrate los iconos con un revisor de iconos para que el nivel sea alto.»
// Reviewed by the `evaluador-iconos` agent (`.claude/agents/`), on the sheet made by `scripts/diseno5/iconos.py`.
//
// One family: a 24 × 24 grid, a 1.6 line with round ends in `currentColor`, and one soft fill (at 16 %) for the main
// mass, so each reads at 20 px on white and on the menu's night purple. They grow with the scale:
// a person, a house, a hamlet, a town with its clock tower, a skyline, a territory with its capital, a land of three
// countries, the Earth.

const linea = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
const fino = { ...linea, strokeWidth: 1.3 };
// The soft fill has its own colour (round 1 of the reviewer: yellow at 16 % over night purple came out a muddy brown);
// the active button sets `--icono-relleno` to white.
const suave = { fill: 'var(--icono-relleno, currentColor)', fillOpacity: 0.16, stroke: 'none' };

// Round 2 (reviewer, 5/10 → corrections): two weights only (1.6 outline, 1.3 inner detail), no translucent lines, every
// stroke inside 2–22 and standing on y = 20, at least 1.8 of air between parallel strokes; no halo, no cross, no folded
// map (on a map it reads «ver mapa»), no paper plane, no Saturn.
const DIBUJOS: Record<IdEscala, (id: string) => ReactElement> = {
  // A person, calm.
  individuo: () => (
    <>
      <path d="M5.8 20c.3-4.2 2.8-6.6 6.2-6.6s5.9 2.4 6.2 6.6z" {...suave} />
      <circle cx={12} cy={7.2} r={2.8} {...linea} />
      <path d="M5.8 20c.3-4.2 2.8-6.6 6.2-6.6s5.9 2.4 6.2 6.6" {...linea} />
    </>
  ),
  // A house with its chimney and door: the reference of the family (its roof's slope is every roof's).
  hogar: () => (
    <>
      <path d="M6 10.4 12 5.4l6 5V20H6z" {...suave} />
      <path d="M3.6 11.8 12 4.6l8.4 7.2" {...linea} />
      <path d="M6 10V20h12V10" {...linea} />
      <path d="M10.3 20v-4.4a1.7 1.7 0 0 1 3.4 0V20" {...linea} />
      <path d="M15.6 7.4V5.4h2v3.8" {...linea} />
    </>
  ),
  // A hamlet: two houses side by side and a poplar.
  aldea: () => (
    <>
      <path d="M3 20v-8.2l3.5-3 3.5 3V20z" {...suave} />
      <path d="M10 20v-4.6l2.3-2 2.3 2V20z" {...suave} />
      <ellipse cx={18.6} cy={10.4} rx={2.4} ry={3.4} {...suave} />
      <path d="M3 20v-8.2l3.5-3 3.5 3V20" {...linea} />
      <path d="M10 15.4l2.3-2 2.3 2V20" {...linea} />
      <path d="M3 20h11.6" {...linea} />
      <ellipse cx={18.6} cy={10.4} rx={2.4} ry={3.4} {...linea} />
      <path d="M18.6 13.8V20" {...linea} />
    </>
  ),
  // A town: a clock tower between a small house and a large one.
  pueblo: () => (
    <>
      <path d="M8 20V9l2.6-3.6L13.2 9v11z" {...suave} />
      <path d="M13.2 20v-6.6l3.5-3 3.5 3V20z" {...suave} />
      <path d="M3.4 20v-5.6l2.3-2 2.3 2" {...linea} />
      <path d="M8 20V9l2.6-3.6L13.2 9v11" {...linea} />
      <path d="M13.2 13.4l3.5-3 3.5 3V20" {...linea} />
      <path d="M3.4 20h16.8" {...linea} />
      <circle cx={10.6} cy={11.8} r={1} fill="currentColor" />
    </>
  ),
  // A city: three towers of different heights, a few lit windows.
  ciudad: () => (
    <>
      <path d="M9.2 20V4.6h5.6V20z" {...suave} />
      <path d="M9.2 20V4.6h5.6V20" {...linea} />
      <path d="M3.6 20V10.2h5.6M14.8 7.8h5.6V20" {...linea} />
      <path d="M11.6 8.4h.8M11.6 11.6h.8M11.6 14.8h.8M6 13.6h.8M6 16.8h.8M17.2 11h.8M17.2 14.2h.8" {...fino} />
      <path d="M3.6 20h16.8" {...linea} />
    </>
  ),
  // A country: a territory with straight borders, a curved coast and its capital.
  pais: () => (
    <>
      <path d="M5.2 6.8 12.6 4.6l3.4 3.2c1.6.2 2.8 1.2 2.6 2.8-.2 1.2-1.4 1.6-1.2 2.8l1.8 4.2-7.2 2-3.4-3.8-4.2-1.4z" {...suave} />
      <path d="M5.2 6.8 12.6 4.6l3.4 3.2c1.6.2 2.8 1.2 2.6 2.8-.2 1.2-1.4 1.6-1.2 2.8l1.8 4.2-7.2 2-3.4-3.8-4.2-1.4z" {...linea} />
      <circle cx={11} cy={11.6} r={1.3} fill="currentColor" />
    </>
  ),
  // A continent: one land, three countries meeting at a point off its centre.
  continente: () => (
    <>
      <path d="M5.1 7c1.8-1.7 4.3-2.1 6.1-1.3 1.2.5 2.2 0 3.5-.4 2.1-.6 4.2.8 4.6 2.9.3 1.6-.6 2.6-.4 4 .3 1.9 1.6 3 1.1 4.7-.5 1.6-2.4 2.3-3.9 1.6-1.3-.6-2.2.3-3.6.6-2 .4-3.7-1-3.9-3-.1-1.3-1-2-2.1-2.6C5.1 12.5 3.9 11.2 4.1 9.4c.1-1 .3-1.7 1-2.4z" {...suave} />
      <path d="M5.1 7c1.8-1.7 4.3-2.1 6.1-1.3 1.2.5 2.2 0 3.5-.4 2.1-.6 4.2.8 4.6 2.9.3 1.6-.6 2.6-.4 4 .3 1.9 1.6 3 1.1 4.7-.5 1.6-2.4 2.3-3.9 1.6-1.3-.6-2.2.3-3.6.6-2 .4-3.7-1-3.9-3-.1-1.3-1-2-2.1-2.6C5.1 12.5 3.9 11.2 4.1 9.4c.1-1 .3-1.7 1-2.4z" {...linea} />
      <path d="M11.2 5.7l1 5.3M12.2 11l-3.6 5.1M12.2 11l6.7 1.2" {...linea} />
    </>
  ),
  // The Earth: the largest disc of the series, with its lands (the bar's «Idioma» uses a globe of meridians, so this one
  // carries continents instead).
  planeta: id => (
    <>
      <defs><clipPath id={id}><circle cx={12} cy={12} r={7.8} /></clipPath></defs>
      <circle cx={12} cy={12} r={7.8} {...suave} />
      <g clipPath={`url(#${id})`} fill="currentColor">
        <path d="M3.6 8.2c1.6-1.9 4.2-2.6 6-1.6 1 .6.6 1.8-.3 2.3-.8.4-1 1.3-.5 2 .5.7.2 1.5-.6 1.6-1.2.1-1.8-1-2.6-1.4-.8-.4-1.7-.8-2-1.5z" />
        <path d="M10.3 13.1c1.3-.3 2.6.5 2.8 1.8.2 1.5-.8 2.5-1.4 3.8-.4.9-1.3.9-1.5 0-.4-1.5-1-2.8-.8-4.3.1-.7.4-1.2.9-1.3z" />
        <path d="M15.2 6.3c1.7-.2 3.6.7 4.6 2.3.6 1-.1 1.8-1 2.3-.9.5-.8 1.7 0 2.4.8.7.9 1.8.2 2.6-.7.8-1.9.6-2.5-.2-.7-.9-.4-2.1-1.1-2.9-.6-.7-1.7-.9-1.9-1.8-.2-1 .6-1.6.8-2.5.2-.9.1-1.9.9-2.2z" />
      </g>
      <circle cx={12} cy={12} r={7.8} {...linea} />
    </>
  ),
};

/** The icon of a scale, in the current text colour. */
export function IconoEscala({ escala, className = 'h-5 w-5' }: { escala: IdEscala; className?: string }) {
  const id = `ie${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  return <svg viewBox="0 0 24 24" className={className} aria-hidden="true">{DIBUJOS[escala](id)}</svg>;
}
