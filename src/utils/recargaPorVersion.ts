// ============================================================================
// A DEPLOY TAKES THE PREVIOUS BUILD'S PIECES WITH IT (2026-12-05)
// ============================================================================
// Eugenio, on luzhumanidad.com: María Roca's profile showed «Este bloque no se ha
// podido mostrar» instead of her name, photo and areas. The page was fine; his
// tab was not. Every block's reading component is its own chunk, loaded when a
// page first needs it, and every deploy builds a new image that holds only the
// new chunks. A tab opened before a deploy still asks for the old file names —
// `Lectura-BcnUyl8s.js` — and gets «Failed to fetch dynamically imported module».
// That afternoon there were eight deploys, so any tab left open was one click away.
//
// Vite announces that failure with `vite:preloadError`. The answer is the one a
// person would give: reload, which fetches the current page and its current
// pieces. Once: if the same thing fails again within a minute the problem is not a
// stale tab (offline, a broken build), and reloading forever would hide it, so the
// error is left to the block's own message («Hay una versión nueva…», registro.tsx).
//
// Without sessionStorage there is no way to know it already tried, so it does not
// reload at all rather than risk a loop.
const CLAVE = 'recarga-por-version';
const ESPERA_MS = 60_000;

export function instalarRecargaPorVersion() {
  if (typeof window === 'undefined') return;
  window.addEventListener('vite:preloadError', () => {
    try {
      if (Date.now() - Number(sessionStorage.getItem(CLAVE) || 0) < ESPERA_MS) return;
      sessionStorage.setItem(CLAVE, String(Date.now()));
    } catch { return; }
    window.location.reload();
  });
}

/** Whether an error is a piece of an older build that no longer exists (Chrome, Safari, Firefox wordings). */
export const esPiezaDeOtraVersion = (e: unknown) =>
  /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|Unable to preload CSS/i.test(String((e as any)?.message || e || ''));
