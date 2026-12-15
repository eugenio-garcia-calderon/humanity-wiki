import type { ReactElement } from 'react';
import type { IdEscala } from './escalas';

// ============================================================================
// DISEÑO 5: ONE ICON PER SCALE, FOR THE MENU ALONG THE TOP (2026-12-15, Eugenio)
// ============================================================================
// «Quita el número de personas que hay en cada escala y quita los numeritos… Puedes poner, si quieres, un icono muy
// sofisticado y bonito por cada escala. Cúrrate los iconos con un revisor de iconos para que el nivel sea alto.»
// Reviewed by the `evaluador-iconos` agent (`.claude/agents/`), on the sheet made by `scripts/diseno5/iconos.py`.
//
// One family: a 24 × 24 grid, a 1.6 line with round ends in `currentColor`, and one soft fill (the same colour at
// 16 %) for the main mass, so each reads at 20 px on white and on the menu's night purple. They grow with the scale:
// a person, a house, a hamlet, a town with its tower, a skyline, a folded map, a land with its network, the planet.

const linea = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
const suave = { fill: 'currentColor', fillOpacity: 0.16, stroke: 'none' };

const DIBUJOS: Record<IdEscala, () => ReactElement> = {
  // A person, calm, with the faint arc of an aura over the head.
  individuo: () => (
    <>
      <path d="M6.8 20.2c.3-4.1 2.4-6.8 5.2-6.8s4.9 2.7 5.2 6.8z" {...suave} />
      <circle cx={12} cy={8.1} r={2.6} {...linea} />
      <path d="M6.8 20.2c.3-4.1 2.4-6.8 5.2-6.8s4.9 2.7 5.2 6.8" {...linea} />
      <path d="M8.6 3.9a5.2 5.2 0 0 1 6.8 0" {...linea} strokeWidth={1.3} opacity={0.7} />
    </>
  ),
  // A house with its chimney and door.
  hogar: () => (
    <>
      <path d="M6 10.4 12 5.4l6 5V20H6z" {...suave} />
      <path d="M3.6 11.8 12 4.6l8.4 7.2" {...linea} />
      <path d="M6 10V20h12V10" {...linea} />
      <path d="M10.3 20v-4.4a1.7 1.7 0 0 1 3.4 0V20" {...linea} />
      <path d="M15.6 6.8V4.3h2v4.2" {...linea} />
    </>
  ),
  // A hamlet: two small houses and a tree between them, on one ground.
  aldea: () => (
    <>
      <path d="M3.9 13.2 6.9 10.6l3 2.6V19.4h-6z" {...suave} />
      <path d="M14.1 13.2l3-2.6 3 2.6V19.4h-6z" {...suave} />
      <path d="M2.8 14.1 6.9 10.6l4.1 3.5M3.9 13.2v6.2h6v-6.2" {...linea} />
      <path d="M13 14.1l4.1-3.5 4.1 3.5M14.1 13.2v6.2h6v-6.2" {...linea} />
      <circle cx={12} cy={8.2} r={2.6} {...linea} />
      <path d="M12 10.8v8.6" {...linea} />
      <path d="M2.2 19.4h19.6" {...linea} />
    </>
  ),
  // A town: a bell tower between two roofs.
  pueblo: () => (
    <>
      <path d="M9.9 20V9.2L12 6.6l2.1 2.6V20z" {...suave} />
      <path d="M9.9 20V9.2L12 6.6l2.1 2.6V20" {...linea} />
      <path d="M12 6.6V3.4M11 4.4h2" {...linea} />
      <path d="M11.2 12.6v-1a.8.8 0 0 1 1.6 0v1z" {...linea} strokeWidth={1.3} />
      <path d="M2.8 20v-5.4l3.6-3 3.5 2.9M4 13.6V20" {...linea} />
      <path d="M21.2 20v-5.4l-3.6-3-3.5 2.9M20 13.6V20" {...linea} />
      <path d="M2 20h20" {...linea} />
    </>
  ),
  // A city: three towers of different heights, a few lit windows.
  ciudad: () => (
    <>
      <path d="M9.4 20V4.6h5.2V20z" {...suave} />
      <path d="M9.4 20V4.6h5.2V20" {...linea} />
      <path d="M3.6 20V10.2h5.8M14.6 7.8h5.8V20" {...linea} />
      <path d="M11.4 8h1.2M11.4 11h1.2M11.4 14h1.2M5.6 13.2h1.6M5.6 16.2h1.6M16.8 11h1.6M16.8 14h1.6" {...linea} strokeWidth={1.4} />
      <path d="M2 20h20" {...linea} />
    </>
  ),
  // A country: a folded map with a border running across it.
  pais: () => (
    <>
      <path d="M9 4.6l6 2v13l-6-2z" {...suave} />
      <path d="M3.4 6.6 9 4.6l6 2 5.6-2v12.8L15 19.4l-6-2-5.6 2z" {...linea} />
      <path d="M9 4.6v12.8M15 6.6v12.8" {...linea} strokeWidth={1.3} opacity={0.75} />
      <path d="M5.4 13.4c1.6-.6 2.4-2.4 4.4-2.2 1.8.2 2.6 2 4.6 1.6 1.4-.3 2.2-1.6 3.6-1.8" {...linea} strokeWidth={1.3} strokeDasharray="0.1 2.2" />
    </>
  ),
  // A continent: one land, and the network that joins its cities.
  continente: () => (
    <>
      <path d="M5.1 7.6c1.8-1.7 4.3-2.1 6.1-1.3 1.2.5 2.2 0 3.5-.4 2.1-.6 4.2.8 4.6 2.9.3 1.6-.6 2.6-.4 4 .3 1.9 1.6 3 1.1 4.7-.5 1.6-2.4 2.3-3.9 1.6-1.3-.6-2.2.3-3.6.6-2 .4-3.7-1-3.9-3-.1-1.3-1-2-2.1-2.6C5.1 13.1 3.9 11.8 4.1 10c.1-1 .3-1.7 1-2.4z" {...suave} />
      <path d="M5.1 7.6c1.8-1.7 4.3-2.1 6.1-1.3 1.2.5 2.2 0 3.5-.4 2.1-.6 4.2.8 4.6 2.9.3 1.6-.6 2.6-.4 4 .3 1.9 1.6 3 1.1 4.7-.5 1.6-2.4 2.3-3.9 1.6-1.3-.6-2.2.3-3.6.6-2 .4-3.7-1-3.9-3-.1-1.3-1-2-2.1-2.6C5.1 13.1 3.9 11.8 4.1 10c.1-1 .3-1.7 1-2.4z" {...linea} />
      <path d="M8.4 10.2 15 9.2l-1.6 6.4z" {...linea} strokeWidth={1.2} opacity={0.8} />
      <circle cx={8.4} cy={10.2} r={1.1} fill="currentColor" />
      <circle cx={15} cy={9.2} r={1.1} fill="currentColor" />
      <circle cx={13.4} cy={15.6} r={1.1} fill="currentColor" />
    </>
  ),
  // The planet: a globe with its meridian, and an orbit that passes behind it and in front.
  planeta: () => (
    <>
      <path d="M2.4 15.5 2.3 15.1 2.4 14.7 2.6 14.3 2.9 13.8 3.3 13.3 3.8 12.8 4.4 12.3M18 7.3 18.8 7.3 19.5 7.4 20.1 7.5 20.7 7.7 21.1 7.9 21.4 8.2 21.6 8.5" {...linea} strokeWidth={1.3} />
      <circle cx={12} cy={12} r={6.3} {...suave} />
      <circle cx={12} cy={12} r={6.3} {...linea} />
      <path d="M12 5.7c-1.9 1.7-2.8 3.8-2.8 6.3s.9 4.6 2.8 6.3M5.9 10.6h12.2" {...linea} strokeWidth={1.3} opacity={0.75} />
      <path d="M21.6 8.5 21.7 8.9 21.6 9.3 21.4 9.7 21.1 10.2 20.7 10.7 20.2 11.2 19.6 11.7 18.9 12.2 18.1 12.8 17.2 13.3 16.2 13.8 15.2 14.2 14.2 14.7 13.1 15.1 12 15.5 11 15.8 9.9 16.1 8.9 16.3 7.9 16.5 6.9 16.6 6 16.7 5.2 16.7 4.5 16.6 3.9 16.5 3.3 16.3 2.9 16.1 2.6 15.8 2.4 15.5" {...linea} strokeWidth={1.3} />
    </>
  ),
};

/** The icon of a scale, in the current text colour. */
export function IconoEscala({ escala, className = 'h-5 w-5' }: { escala: IdEscala; className?: string }) {
  const Dibujo = DIBUJOS[escala];
  return <svg viewBox="0 0 24 24" className={className} aria-hidden="true"><Dibujo /></svg>;
}
