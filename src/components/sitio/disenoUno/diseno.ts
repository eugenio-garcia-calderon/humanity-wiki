// ============================================================================
// EL DISEÑO DE LA PORTADA DE luzhumanidad.com
// ============================================================================
// 2026-11-27, Eugenio: «una página web alternativa para probar diferentes diseños: tocando en el logo se puede elegir
// diseño 1 o diseño 2». Diseño 1 (PortadaDisenoUno) became the default the same day.
// 2026-12-02, Eugenio: «ya puedes eliminar el "Diseño 2" que aparece al hacer click en el logo». The choice is gone:
// the home page is always Diseño 1. What a browser saved back then (`luz-diseno-v2`, `luz-diseno`) and `?diseno=2`
// no longer change anything. The old home (the sector rows of VistaProyectosSitio) still serves the editor and the
// sites that are not a showcase.
export type Diseno = '1';

export function useDiseno(): Diseno {
  return '1';
}
