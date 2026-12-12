import { useEffect, useSyncExternalStore } from 'react';

// ============================================================================
// THE PURPLE THEME OF DISEÑO 4 (2026-12-12, Eugenio)
// ============================================================================
// «Que el tema del fondo no sea oscuro. O si el fondo es oscuro, haz que todo sea mismo un fondo oscuro… el fondo
// oscuro tiene que ser el morado y todo tiene ese fondo oscuro de morado.»
//
// While the home page shows Diseño 4, the whole page is the logo's purple: the header, every section and the footer.
// The home page turns it on (`usarTemaMorado`); the header, which lives outside it, reads it (`useTemaMorado`). The
// class on <html> is for what is easier to repaint from the stylesheet (the page background, the footer, whose colours
// come from the site's configuration): see `index.css`, «Diseño 4».

const CLASE = 'luz-tema-morado';
let activo = false;
const oyentes = new Set<() => void>();
function poner(v: boolean) {
  if (activo === v) return;
  activo = v;
  if (typeof document !== 'undefined') document.documentElement.classList.toggle(CLASE, v);
  oyentes.forEach(f => f());
}

/** Turns the purple theme on while the calling component is mounted and `si` holds. */
export function usarTemaMorado(si: boolean) {
  useEffect(() => {
    poner(si);
    return () => poner(false);
  }, [si]);
}

/** Whether the page is in Diseño 4's purple theme now. */
export function useTemaMorado(): boolean {
  return useSyncExternalStore(f => { oyentes.add(f); return () => { oyentes.delete(f); }; }, () => activo, () => false);
}
