import { useEffect, useState } from 'react';

// ============================================================================
// EL DISEÑO DE LA PORTADA DE luzhumanidad.com
// ============================================================================
// 2026-11-27, Eugenio: «una página web alternativa para probar diferentes diseños: tocando en el logo se puede elegir
// diseño 1 o diseño 2». Diseño 1 (PortadaDisenoUno) became the default the same day.
// 2026-12-02 (afternoon), Eugenio: «ya puedes eliminar el "Diseño 2"» — that Diseño 2 was the old sector rows.
// 2026-12-02 (evening), Eugenio: «hazme un diseño paralelo al actual, que se pinche en el logo y se pueda pinchar en
// ese diseño, como diseño número 2… en vez de enseñar todas las tarjetas de proyectos, enseñe todas las áreas de
// innovación, cada una un círculo, todas en una circunferencia, y en el centro el logo» → disenoDos/PortadaDisenoDos.
//
// The choice is remembered in this browser (localStorage) and shared across its tabs; `?diseno=1` or `?diseno=2` in
// the address sets it too, so a link can open one design. Default: 3 since 2026-12-12 (it was 1).
// THE KEY CHANGED AGAIN (v3): browsers that chose the *old* Diseño 2 on 2026-11-27 still hold '2' under
// 'luz-diseno-v2'. Read as the new Diseño 2, that copy would open the wheel for people who never asked for it, so it
// is ignored and removed, like 'luz-diseno' before it.
// 2026-12-12, Eugenio: a third one, the flower of the areas (disenoTres/PortadaDisenoTres), «que ocupe toda la
// pantalla». `?diseno=3` opens it. Hours later: «haz que el diseño 3 sea por defecto el que se enseña» — so a browser
// that never chose sees the flower; one that chose 1 or 2 (it is remembered) keeps its choice.
// 2026-12-12 (later), Eugenio: «haz un rediseño de la flor… que en vez de ser pétalos sean círculos… un nuevo diseño
// que se llame diseño 4 y que haya que pinchar en él para que se muestre, y así lo comparamos con el diseño 3» →
// disenoCuatro/PortadaDisenoCuatro. Only by choosing it in the logo menu, or `?diseno=4`; the default stays 3.
// 2026-12-12 (22:08), Eugenio: «genera un diseño número 5… un mapa 3D… escala de comunidad… parecido a un videojuego»
// → disenoCinco/PortadaDisenoCinco. Only by choosing it in the logo menu, or `?diseno=5`; the default stays 4.
export type Diseno = '1' | '2' | '3' | '4' | '5';
const VALIDOS: string[] = ['1', '2', '3', '4', '5'];
// 2026-12-12 (16:44), Eugenio: «haz que el diseño 4 sea el de por defecto». A browser that chose another one in the logo
// menu keeps it.
const POR_DEFECTO: Diseno = '4';
// 2026-12-13 (19:03), Eugenio: «haz que por defecto se enseñe el diseño 4». Diseño 5 is a work in progress: choosing it
// lasts for this tab's session only (sessionStorage), so the next visit opens Diseño 4 again. A '5' remembered in
// localStorage from before this change is dropped. 1–4 are still remembered as before.
const SOLO_SESION: string[] = ['5'];
const CLAVE = 'luz-diseno-v3';
const CLAVES_ANTIGUAS = ['luz-diseno', 'luz-diseno-v2'];
const EVENTO = 'luz-diseno';

export function leerDiseno(): Diseno {
  try {
    for (const k of CLAVES_ANTIGUAS) window.localStorage.removeItem(k);
    const q = new URLSearchParams(window.location.search).get('diseno');
    if (q && VALIDOS.includes(q)) { guardar(q as Diseno); return q as Diseno; }
    const s = window.sessionStorage.getItem(CLAVE);
    if (s && SOLO_SESION.includes(s)) return s as Diseno;
    const v = window.localStorage.getItem(CLAVE);
    if (v && SOLO_SESION.includes(v)) { window.localStorage.removeItem(CLAVE); return POR_DEFECTO; }
    return v && VALIDOS.includes(v) ? (v as Diseno) : POR_DEFECTO;
  } catch { return POR_DEFECTO; }
}

function guardar(d: Diseno) {
  if (SOLO_SESION.includes(d)) window.sessionStorage.setItem(CLAVE, d);
  else { window.localStorage.setItem(CLAVE, d); window.sessionStorage.removeItem(CLAVE); }
}

export function elegirDiseno(d: Diseno) {
  try { guardar(d); } catch { /* sin almacenamiento: solo esta vez */ }
  window.dispatchEvent(new CustomEvent(EVENTO, { detail: d }));
}

export function useDiseno(): Diseno {
  const [d, setD] = useState<Diseno>(() => (typeof window === 'undefined' ? POR_DEFECTO : leerDiseno()));
  useEffect(() => {
    const oir = (e: Event) => setD(((e as CustomEvent).detail as Diseno) || leerDiseno());
    const oirOtra = () => setD(leerDiseno());
    window.addEventListener(EVENTO, oir); window.addEventListener('storage', oirOtra);
    return () => { window.removeEventListener(EVENTO, oir); window.removeEventListener('storage', oirOtra); };
  }, []);
  return d;
}
