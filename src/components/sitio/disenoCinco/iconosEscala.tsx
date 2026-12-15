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

// The rules, from three rounds of a blind reviewer (5/10, 6.5/10, 7.8/10): two weights only (1.6 outline, 1.3 inner detail),
// no translucent lines, every stroke inside 2–22 and standing on y = 20, at least 1.8 of air between parallel strokes,
// the soft fill on the one main mass only, roofs at one slope; no halo, no cross, no steeple, no folded map (on a map
// it reads «ver mapa»), no paper plane, no Saturn.
const DIBUJOS: Record<IdEscala, (id: string) => ReactElement> = {
  // A person, calm.
  individuo: () => (
    <>
      <path d="M5 20c.3-4.4 3.1-6.8 7-6.8s6.7 2.4 7 6.8z" {...suave} />
      <circle cx={12} cy={6.8} r={3} {...linea} />
      <path d="M5 20c.3-4.4 3.1-6.8 7-6.8s6.7 2.4 7 6.8" {...linea} />
    </>
  ),
  // A house with its chimney and door: the reference of the family (its roof's slope is every roof's).
  hogar: () => (
    <>
      <path d="M6 10.4 12 5.4l6 5V20H6z" {...suave} />
      <path d="M3.6 11.8 12 4.6l8.4 7.2" {...linea} />
      <path d="M6 10V20h12V10" {...linea} />
      <path d="M10.3 20v-4.4a1.7 1.7 0 0 1 3.4 0V20" {...linea} />
      <path d="M15.8 7.7V5.6h1.6v3.4z" {...linea} fill="currentColor" />
    </>
  ),
  // A hamlet: two houses side by side and a pointed poplar, on one ground.
  aldea: () => (
    <>
      <path d="M3 20v-8.2l3.5-3 3.5 3V20z" {...suave} />
      <path d="M3 20v-8.2l3.5-3 3.5 3V20" {...linea} />
      <path d="M10 15.4l2.3-2 2.3 2V20" {...linea} />
      <path d="M3 20h18" {...linea} />
      <path d="M19 5.6c1.3 1.5 2 3.5 2 5.5 0 1.9-.8 3.3-2 3.3s-2-1.4-2-3.3c0-2 .7-4 2-5.5z" {...linea} />
      <path d="M19 14.4V20" {...linea} />
    </>
  ),
  // A town: a tower with the family's roof between a small house and a large one, out of symmetry so it is no church.
  pueblo: () => (
    <>
      <path d="M8.2 20V7.4l2.6-2.2 2.6 2.2V20z" {...suave} />
      <path d="M3.6 20v-5.6l2.3-2 2.3 2" {...linea} />
      <path d="M8.2 20V7.4l2.6-2.2 2.6 2.2V20" {...linea} />
      <path d="M13.4 13.4l3.5-3 3.5 3V20" {...linea} />
      <path d="M3.6 20h16.8" {...linea} />
    </>
  ),
  // A city: three towers of different heights, a few lit windows.
  ciudad: () => (
    <>
      <path d="M9.2 20V4.6h5.6V20z" {...suave} />
      <path d="M9.2 20V4.6h5.6V20" {...linea} />
      <path d="M3.6 20V10.2h5.6M14.8 7.8h5.6V20" {...linea} />
      <path d="M11.6 8h.8M11.6 11h.8M11.6 14h.8M6 14h.8M6 17h.8M17.2 11h.8M17.2 14h.8" {...fino} />
      <path d="M3.6 20h16.8" {...linea} />
    </>
  ),
  // A country: a territory with straight borders, a curved coast and its capital.
  pais: () => (
    <>
      <path d="M5 6.9L12.8 4.3L16.6 7.7C18.9 8.1 19.9 9.8 19.3 11.5C18.9 12.6 17.8 13 18 14.2C18.2 15.5 19.7 16.1 19.5 17.6C19.4 18.4 18.8 19 17.8 19.2L12.4 19.9L8.8 15.9L4.4 14.4z" {...suave} />
      <path d="M5 6.9L12.8 4.3L16.6 7.7C18.9 8.1 19.9 9.8 19.3 11.5C18.9 12.6 17.8 13 18 14.2C18.2 15.5 19.7 16.1 19.5 17.6C19.4 18.4 18.8 19 17.8 19.2L12.4 19.9L8.8 15.9L4.4 14.4z" {...linea} />
      <circle cx={11.3} cy={11.5} r={1.3} fill="currentColor" />
    </>
  ),
  // A continent: one land, three countries meeting at a point off its centre.
  continente: () => (
    <>
      <path d="M4.1 9.4c.1-1 .7-2.3 1.5-3c.8-.7 2.2-1 3.2-1.2c1-.2 1.6 .1 2.6 .1c1 0 2-.4 3.2-.3c1.2 .1 3 .1 3.8 .8c.8 .7 1.1 2.1 1.2 3.2c.1 1.1-.5 2.1-.4 3.2c.1 1.1 1 2.6 .8 3.6c-.2 1-1.3 2.1-2.2 2.6c-.9 .5-2.4 0-3.4 .2c-1 .2-1.9 1-2.8 .8c-.9-.2-2.1-1-2.8-1.8c-.7-.8-.6-2.4-1.2-3.2c-.6-.8-2-1-2.6-1.8c-.6-.8-1-2.2-.9-3.2z" {...suave} />
      <path d="M4.1 9.4c.1-1 .7-2.3 1.5-3c.8-.7 2.2-1 3.2-1.2c1-.2 1.6 .1 2.6 .1c1 0 2-.4 3.2-.3c1.2 .1 3 .1 3.8 .8c.8 .7 1.1 2.1 1.2 3.2c.1 1.1-.5 2.1-.4 3.2c.1 1.1 1 2.6 .8 3.6c-.2 1-1.3 2.1-2.2 2.6c-.9 .5-2.4 0-3.4 .2c-1 .2-1.9 1-2.8 .8c-.9-.2-2.1-1-2.8-1.8c-.7-.8-.6-2.4-1.2-3.2c-.6-.8-2-1-2.6-1.8c-.6-.8-1-2.2-.9-3.2z" {...linea} />
      <path d="M11.4 5.3l.8 5.7M12.2 11l-3.4 6.6M12.2 11l7 1.2" {...fino} />
    </>
  ),
  // The Earth: the largest disc of the series, with its lands (the bar's «Idioma» uses a globe of meridians, so this one
  // carries continents instead).
  planeta: id => (
    <>
      <defs><clipPath id={id}><circle cx={12} cy={12} r={7.8} /></clipPath></defs>
      <circle cx={12} cy={12} r={7.8} {...suave} />
      <g clipPath={`url(#${id})`} fill="currentColor">
        <path d="M4.2 8.4c1.3-1.5 3.4-2.1 4.8-1.3 .8 .5 .5 1.4-.2 1.8-.6 .3-.8 1-.4 1.6 .4 .6 .2 1.2-.5 1.3-1 .1-1.4-.8-2.1-1.1-.6-.3-1.4-.6-1.6-1.2z" />
        <path d="M8.4 13c1-.2 2.1 .4 2.2 1.4 .2 1.2-.6 2-1.1 3-.3 .7-1 .7-1.2 0-.3-1.2-.8-2.2-.6-3.4 .1-.6 .3-1 .7-1z" />
        <path d="M15.6 7.2c1.4-.2 2.9 .6 3.7 1.8 .5 .8-.1 1.4-.8 1.8-.7 .4-.6 1.4 0 1.9 .6 .6 .7 1.4 .2 2.1-.6 .6-1.5 .5-2-.2-.6-.7-.3-1.7-.9-2.3-.5-.6-1.4-.7-1.5-1.4-.2-.8 .5-1.3 .6-2 .2-.7 .1-1.5 .7-1.8z" />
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
