import { lazy, Suspense, useEffect, type ReactNode } from 'react';
import { apuntarRutaConfirmada } from '../utils/rutasLegibles';
import { useParams } from 'react-router-dom';
import VistaPagina, { Cargando, SinPagina, type DatosPagina } from '../components/sitio/VistaPagina';
import { useSitio, ProveedorSitio, sitioConAnfitrion, sitioEnCasa } from '../components/sitio/ContextoSitio';
import { esWebPropiaDeProyecto, anfitrionActual } from '../components/sitio/barraDelSitio';
import { paginaPrecargada } from '../utils/precargado';
import MuroMiembros, { useLecturaSitio } from '../components/sitio/MuroMiembros';
import BarraMiembro from '../components/sitio/BarraMiembro';
import { conMenuDeSitio } from '../components/sitio/sitioWeb';
import HerramientasPagina from '../components/acceso/HerramientasPagina';
import CabeceraSitio from '../components/sitio/CabeceraSitio';
import AplicacionIncrustada from '../components/sitio/AplicacionIncrustada';

// ============================================================================
// UNA SUBPÁGINA DE UN SITIO PUBLICADO — `/p/:id` (2026-09-30)
// ============================================================================
// Lo que se abre al pinchar una tarjeta de la galería de una página publicada.
// Eugenio: «cuando se pincha en un elemento de la base de datos vuelve a
// aparecer el menú general de Humanity.Wiki, y eso es un error. Tiene que
// permanecer en ese dominio como si fuese una página».
//
// Quién puede verla lo decide el servidor (`sitios.ts`): la página si está
// publicada, o si lo está la página que contiene su base de datos.

import type { ContextoRuta } from '../utils/precargado';

// PÁGINAS QUE SON UNA APLICACIÓN (2026-11-10, Eugenio: el mapa de la teoría
// sintérgica como proyecto de luzhumanidad.com). A page whose
// `config.aplicacion` names one of these shows that screen instead of its
// blocks. The blocks still matter: they are what the project card, the
// server-rendered HTML and search engines read. Lazy, so nobody else on a
// site pays for the map. Add an entry here, never a route in
// AplicacionDeDominio (that would appear on every customer's domain).
const Conciencia = lazy(() => import('./Conciencia'));
const ModeloSocioeconomico = lazy(() => import('./ModeloSocioeconomico'));
const ObservatorioPolarizacion = lazy(() => import('./ObservatorioPolarizacion'));
const PoliticaHerramientas = lazy(() => import('./PoliticaHerramientas'));
// The views of the observatory document a page may ask for in `config.vista` (see ObservatorioPolarizacion.tsx)
const VISTAS_DOC = new Set(['geometria', 'observatorio', 'perfiles', 'decidir']);
const SolSolidario = lazy(() => import('./SolSolidario'));
const CadenaSolar = lazy(() => import('./CadenaSolar'));
const AgriculturaSintropica = lazy(() => import('./AgriculturaSintropica'));
const DemocraciaOrganica = lazy(() => import('./DemocraciaOrganica'));
const CalefaccionRenovable = lazy(() => import('./CalefaccionRenovable'));
const PiramideAmor = lazy(() => import('./PiramideAmor'));
const EscaleraConsciencia = lazy(() => import('./EscaleraConsciencia'));
const MapaJung = lazy(() => import('./MapaJung'));
const Alberche = lazy(() => import('./Alberche'));
const RedIntercambio = lazy(() => import('./RedIntercambio'));
const APLICACIONES: Record<string, (p: { inicio: string; conBarra: boolean; pagina: DatosPagina }) => ReactNode> = {
  // 2026-12-15 (Eugenio): «crea un nuevo proyecto que se llame Red de Intercambio… el Amazon de las participaciones».
  'red-intercambio': () => <RedIntercambio />,
  conciencia: ({ inicio, conBarra }) => <Conciencia enSitio={{ inicio, conBarra }} />,
  'modelo-socioeconomico': ({ inicio }) => <ModeloSocioeconomico enSitio={{ inicio }} />,
  // Una página, varias webs: el mismo documento, con `config.vista` = 'geometria' en «Geometría política»,
  // y 'observatorio', 'perfiles' o 'decidir' en las tres herramientas de Política (2026-11-24).
  'observatorio-polarizacion': (p) => {
    const v = String(p.pagina?.config?.vista || '');
    return <ObservatorioPolarizacion vista={VISTAS_DOC.has(v) ? (v as 'geometria' | 'observatorio' | 'perfiles' | 'decidir') : 'politica'} />;
  },
  // 2026-11-24 (Eugenio): «en la URL de política… solo tarjetas que si pinchas te lleva a esa URL».
  'politica-herramientas': ({ inicio }) => <PoliticaHerramientas inicio={inicio} />,
  // 2026-11-12 (Eugenio): «crea el proyecto de Sol Solidario con su página web… con el menú arriba y abajo el Sol Solidario».
  'sol-solidario': ({ pagina }) => <SolSolidario raizId={pagina.sitio?.raizId || null} paginaId={pagina.id} config={(pagina.config || {}) as any} />,
  // 2026-11-12 (Eugenio): «haz un web en luzhumanidad.com que sea de la cadena de valor de instalación de energía solar en España… hazlo visual».
  // Also the page of «Optimización del sistema de energía» (0208: «fusiónalo»).
  'cadena-solar': () => <CadenaSolar />,
  // 2026-11-25 (Eugenio): «vamos a crear dentro de Luz de Humanidad una nueva página… agricultura sintrópica».
  // The designer and simulator, full screen (it has its own header with a link to luzhumanidad.com).
  'agricultura-sintropica': () => <AgriculturaSintropica />,
  // 2026-11-28 (Eugenio): «un modelo de democracia orgánica moderna… en /politica este sexto bloque». The study, framed.
  'democracia-organica': () => <DemocraciaOrganica />,
  // 2026-12-11 (Eugenio): «un proyecto dentro del área de innovación de energía que explique de forma gráfica y animada»
  // la calefacción con aerotermia solar, leña y depósito de inercia. luzhumanidad.com/energia/calefaccion (migration 0258).
  'calefaccion-renovable': () => <CalefaccionRenovable />,
  // 2026-12-12 (Eugenio): «crea un nuevo proyecto dentro de la rama de innovación en conciencia… sobre la Pirámide
  // del Amor». luzhumanidad.com/conciencia/piramide-del-amor (migration 0259).
  // Its content is `config.piramide` of the page, edited there by whoever can edit the page (/api/piramides).
  'piramide-amor': ({ inicio, pagina }) => <PiramideAmor inicio={inicio} pagina={pagina} />,
  // 2026-12-12 (Eugenio): «crea un proyecto que sea la escalera de la consciencia… dentro de innovación de la
  // consciencia». luzhumanidad.com/conciencia/escalera-de-la-consciencia (migration 0259). Same editing.
  'escalera-consciencia': ({ inicio, pagina }) => <EscaleraConsciencia inicio={inicio} pagina={pagina} />,
  // 2026-12-18 (Eugenio): «crea una nueva página dentro del área de innovación de consciencia que sea el mapa mental de
  // Jung… un esquema animado donde al hacer hover se explica la conexión entre uno y otro». luzhumanidad.com/conciencia/
  // mapa-de-jung (migration 0282).
  'mapa-jung': ({ inicio, pagina }) => <MapaJung inicio={inicio} pagina={pagina} />,
  // 2026-12-13 (Eugenio): «crea un proyecto… que se llame Alberche… haz un mapita mirando el catastro, todas las 9
  // parcelas… y hazlo en un mapa interactivo donde podamos agregar la información de interés». luzhumanidad.com/alberche
  // (migration 0276). Shared notes in `config.alberche`, edited by whoever can edit the page (/api/alberche).
  alberche: ({ pagina }) => <Alberche pagina={pagina} />,
};
// Apps that sit under the site's own top bar, like any other page of the site
// (2026-11-12, Eugenio on the consciousness map: «haz que aparezca el menú
// superior de luzhumanidad.com en esta página»). Opt-in, so the other apps
// keep their full screen until someone asks; an app that joins must leave room
// for the bar in its own heights (see `conBarra` in Conciencia.tsx).
// The observatorio too (2026-11-12, Eugenio: «pon el menú superior en el observatorio de polarización»).
// Política, not any more (2026-11-18, Eugenio: «quita el menú de Luz & Humanidad»): its footer names Luz & Humanidad instead.
const CON_BARRA = new Set(['conciencia', 'sol-solidario', 'cadena-solar', 'calefaccion-renovable', 'piramide-amor', 'escalera-consciencia', 'mapa-jung', 'alberche']);
// PILOTS: the pilot banner above everything. Empty since the Red de Intercambio's second version (2026-12-15, Eugenio:
// «No hace falta que aparezca… el menú superior. Luego, la web piloto en pruebas… ponlo como un mensaje flotando abajo
// a la derecha en pequeño»): that page carries its own floating note. Kept for the next pilot that wants the banner.
const PILOTOS = new Set<string>([]);
// EMBEDDED IN THE PAGE (2026-11-12, Eugenio: «que el modelo socioeconómico esté
// embebido en la página de luzhumanidad.com, que aparezca el menú de Luz &
// Humanidad arriba, y que se pueda expandir a pantalla completa y salir»).
// The site's bar on top and the app as the rest of the page, scrolling with
// it; a full-screen button in the app's header hides the bar (`AplicacionIncrustada`).
const INCRUSTADAS = new Set(['modelo-socioeconomico']);

export default function SubpaginaSitio({ propio, idFijo, contexto }: { propio: boolean; idFijo?: string; contexto?: ContextoRuta['contexto'] }) {
  const { id: idDeRuta } = useParams();
  // Por `/p/:id` el id viene en la dirección; por la dirección legible de una
  // ficha (`/powerbanks/anker-737`) lo trae `RutaSitio`.
  const id = idFijo || idDeRuta;
  const sitio = useSitio();
  // Al entrar directamente por `/p/:id`, la página ya viene en el HTML. Si es
  // de un sitio con miembros, se vuelve a pedir con la sesión (ver
  // `useLecturaSitio`), y si es «solo miembros» llega el muro.
  const { pagina, muro, estado, recargar } = useLecturaSitio(id, paginaPrecargada(id) as DatosPagina | null);
  // NUNCA SE QUEDA EN `/p/:id` (2026-11-12, Eugenio: «me aparece una URL muy fea… que esto no vuelva a
  // ocurrir»). Un enlace que el navegador arma sin saber la dirección legible de la página la abre por su
  // id, y en la web no se le pregunta al servidor. Aquí se le pregunta: `/p/:id` contesta con un 301 a la
  // legible (`rutaBonita`, sitios.ts); se sigue con HEAD (sin cuerpo) y se cambia la barra sin recargar.
  // También se apunta, para que los enlaces siguientes a esta página ya salgan bien.
  useEffect(() => {
    if (estado !== 'ok' || !id) return;
    const camino = window.location.pathname;
    if (!/^(\/@[^/]+)?\/p\/[^/]+\/?$/.test(camino)) return;
    let vivo = true;
    fetch(camino, { method: 'HEAD', headers: { Accept: 'text/html' }, credentials: 'same-origin' })
      .then(r => {
        if (!vivo || !r.redirected) return;
        const u = new URL(r.url);
        if (u.origin !== window.location.origin || u.pathname === camino || /\/p\/[^/]+\/?$/.test(u.pathname)) return;
        window.history.replaceState(window.history.state, '', u.pathname + window.location.search + window.location.hash);
        apuntarRutaConfirmada(id, u.pathname.replace(/^\/(@[^/]+\/)?/, '').split('/').map(decodeURIComponent).join('/'));
      })
      .catch(() => {});
    return () => { vivo = false; };
  }, [estado, id]);

  if (estado === 'cargando') return <Cargando />;
  if (muro) return <MuroMiembros muro={muro} paginaId={id} onDentro={recargar} />;
  if (estado !== 'ok' || !pagina) {
    return (
      <SinPagina
        titulo={estado === 'no' ? 'Esta página no está aquí' : 'No se ha podido cargar'}
        texto={estado === 'no' ? 'O nunca existió, o ha dejado de estar publicada.' : 'Inténtalo dentro de un momento.'}
        volver={sitio && propio ? '/' : null}
      />
    );
  }
  const nombreApp = String(pagina.config?.aplicacion || '');
  const App = APLICACIONES[nombreApp];
  if (App) {
    // The same rule as VistaPagina: only sites that ask for the bar (`sitio.barra`).
    const incrustada = INCRUSTADAS.has(nombreApp);
    // (2026-11-25: not on a project's own domain, `barraDelSitio.ts`)
    const conBarra = (CON_BARRA.has(nombreApp) || incrustada) && !!pagina.sitio?.raizId && pagina.sitio?.config?.barra === true && !esWebPropiaDeProyecto(pagina.sitio?.raizId, sitio, anfitrionActual());
    if (incrustada) return <Suspense fallback={<Cargando />}>
      {/* The spacer is what the bar's negative top margin pulls into (see the CON_BARRA branch). */}
      {conBarra && <><div aria-hidden data-espacio-barra className="h-[18px] sm:h-5" /><CabeceraSitio raizId={pagina.sitio!.raizId}
        proyecto={{ titulo: pagina.titulo, href: typeof window === 'undefined' ? '' : window.location.pathname }} /></>}
      {/* The app is the rest of the page (its own <main> and <h1>); -mt-4 undoes the bar's mb-4. */}
      <div className={conBarra ? '-mt-4' : undefined}>
        <AplicacionIncrustada>
          <App inicio={sitio && propio ? '/' : 'https://luzhumanidad.com'} conBarra={false} pagina={pagina} />
        </AplicacionIncrustada>
      </div>
    </Suspense>;
    return <Suspense fallback={<Cargando />}>
      {PILOTOS.has(nombreApp) && <BannerPiloto />}
      {conBarra && <>
        {/* The bar pulls itself up over the reading page's top margin (-mt-[18px] / sm:-mt-5);
            here there is no such margin, so this spacer gives it one. */}
        <div aria-hidden className="h-[18px] sm:h-5" />
        <CabeceraSitio raizId={pagina.sitio!.raizId} />
      </>}
      {/* …and its mb-4 would leave a white strip above a dark app. */}
      <div className={conBarra ? '-mt-4' : undefined}>
        <App inicio={sitio && propio ? '/' : 'https://luzhumanidad.com'} conBarra={conBarra} pagina={pagina} />
      </div>
    </Suspense>;
  }
  return <>
    <VistaPagina pagina={pagina} propio={propio} contexto={contexto} />
    {pagina.miembros?.raiz && <BarraMiembro raiz={pagina.miembros.raiz} paginaId={pagina.id} onCambio={recargar} conMenu={conMenuDeSitio(pagina)} />}
      <HerramientasPagina key={pagina.id} paginaId={pagina.id} raiz="article" contarVisita />
  </>;
}

/** Por subdominio: `quien.humanity.wiki/p/:id`. */
export function SubpaginaEnEspacio() {
  return (
    <ProveedorSitio sitio={sitioConAnfitrion(null)}>
      <SubpaginaSitio propio />
    </ProveedorSitio>
  );
}

/**
 * LA HUMANIDAD — `humanity.wiki/humanidad` (2026-11-05, la reestructuración).
 * La página «La Humanidad» (copiada de la portada de luzhumanidad.com, con sus
 * vistas de círculo, pirámide, sociedad y flujo) es parte fija de la
 * plataforma: una dirección corta propia, sin arroba. Es una página publicada
 * normal —sus datos siguen en las tablas de siempre— servida con el contexto
 * del espacio de Eugenio (`@luz`), que es donde viven sus subpáginas.
 */
export const HUMANIDAD_PORTADA_ID = 'KWMHUMANIDAD';
export function LaHumanidad() {
  return (
    <ProveedorSitio sitio={sitioEnCasa('luz')}>
      <SubpaginaSitio propio={false} idFijo={HUMANIDAD_PORTADA_ID} />
    </ProveedorSitio>
  );
}

/**
 * POLÍTICA EN HUMANITY.WIKI — `humanity.wiki/politica` (2026-11-24, Eugenio: «en la URL de
 * humanity.wiki/política tienen que aparecer todas las herramientas…»). The same page as
 * luzhumanidad.com/politica, like `/humanidad` above. Its cards link to luzhumanidad.com,
 * where the five tools are pages of the site (`inicio` is not '/' here).
 */
export const POLITICA_ID = 'KWMOBSPOLARIZ01';
export function LaPolitica() {
  return (
    <ProveedorSitio sitio={sitioEnCasa('luz')}>
      <SubpaginaSitio propio={false} idFijo={POLITICA_ID} />
    </ProveedorSitio>
  );
}

/** En casa: `humanity.wiki/@quien/p/:id`. */
export function SubpaginaEnCasa() {
  const { arroba } = useParams();
  if (!arroba?.startsWith('@')) return <SinPagina titulo="Esta página no está aquí" texto="La dirección no es correcta." volver="/" />;
  return (
    <ProveedorSitio sitio={sitioEnCasa(arroba.slice(1))}>
      <SubpaginaSitio propio={false} />
    </ProveedorSitio>
  );
}

/** The pilot banner: the first thing on the page, above the site's menu, so nobody reads the demo as real. */
function BannerPiloto() {
  return (
    <div role="note" className="relative z-40 border-b-4 border-amber-900 bg-amber-300 px-4 py-4 text-center text-stone-950 sm:py-5">
      <p className="text-xl font-black uppercase tracking-wide sm:text-3xl">Web piloto en pruebas</p>
      <p className="mt-1 text-base font-semibold sm:text-lg">La información que se ofrece es ilustrativa, no real.</p>
    </div>
  );
}
