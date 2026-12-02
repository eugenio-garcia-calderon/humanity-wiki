import { Suspense, lazy, useEffect, type MouseEvent, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import BloquesLectura, { EdicionTextos } from '../knowledge/BloquesLectura';
import { useEdicionSitio, cambiarConfigPagina, cambiarTituloPagina, cambiarTextoDeBloque } from './edicion/edicionSitio';
import { LecturaBloqueDatos } from '../bloquesDatos/registro';
import EnlazanAqui from '../knowledge/EnlazanAqui';
import { contarPagina, textoLectura } from '../../utils/ajustesPagina';
import { GaleriaHijasLectura } from '../knowledge/PaginasHijas';
import RedRelaciones, { AccionesPagina } from './RedRelaciones';
import type { ContextoRuta } from '../../utils/precargado';
import SugerirCorreccion from '../bloquesDatos/ficha/SugerirCorreccion';
import { useSitio } from './ContextoSitio';
import { esWebPropiaDeProyecto, anfitrionActual } from './barraDelSitio';
import { useEsMovil } from '../../hooks/useEsMovil';
import { MarcoLectura, CabeceraLectura } from './CabeceraLectura';
import { cn } from '../../utils/cn';
import { completarSitio } from './sitioWeb';
import CabeceraSitio from './CabeceraSitio';
import PestanasTitulos from './PestanasTitulos';
import RutaRelaciones from './RutaRelaciones';
import VistaMapaSitio, { useVista, vistaInicialDe, vistasDe } from './VistaMapaSitio';
import VistaCirculo2Sitio from './VistaCirculo2Sitio';
import VistaPiramideSitio from './VistaPiramideSitio';
// La pizarra lleva React Flow, que pesa: se descarga solo al abrir la vista Sociedad.
const VistaSociedadSitio = lazy(() => import('./VistaSociedadSitio'));
const VistaFlujoSitio = lazy(() => import('./VistaFlujoSitio'));
const VistaProyectosSitio = lazy(() => import('./VistaProyectosSitio'));
import BotonOpinion from './BotonOpinion';
import { EscaparateContexto, RaizEscaparateContexto } from './escaparate';
import CabeceraPaginaEscaparate, { esPaginaEscaparate } from './CabeceraPaginaEscaparate';
const CabeceraProyectoEscaparate = lazy(() => import('./CabeceraProyectoEscaparate'));
const SubproyectosSitio = lazy(() => import('./SubproyectosSitio'));
const BarraSiEsDeSol = lazy(() => import('./solSolidario/marca').then(m => ({ default: m.BarraSiEsDeSol })));

// ============================================================================
// UNA PÁGINA PUBLICADA, COMO SE LEE (2026-09-30)
// ============================================================================
// La misma para las tres puertas (dominio propio, subdominio, `/@quien/…`) y
// para las subpáginas. Antes había dos copias —`PaginaPublica` y
// `PaginaDeDominio`— y se habían separado: una enseñaba el autor y la otra
// no, ninguna enseñaba la portada ni el icono que el autor había puesto.
//
// Lo que se enseña lo decide quien escribe, en «Ajustes de la página»:
//   · el autor, APAGADO por defecto (Eugenio: «quita por defecto el autor»),
//   · la fecha, apagada por defecto,
//   · el ancho completo.
// Una página publicada es una web: la firma es una decisión, no un sello.

export type { DatosPagina } from './CabeceraLectura';
import type { DatosPagina } from './CabeceraLectura';

const esUrl = (s: string) => /^(https?:|\/)/.test(s);

export default function VistaPagina({ pagina, propio, pie, contexto }: {
  pagina: DatosPagina;
  /** Entrando por `madre/pestaña/entrada`: esas dos van en las migas (2026-10-21). */
  contexto?: ContextoRuta['contexto'];
  /** Dominio propio o subdominio: el título de la pestaña no lleva la marca
   *  de la plataforma y el icono de la página hace de favicon. */
  propio: boolean;
  /** Lo que va debajo (una cesta, un pie). */
  pie?: ReactNode;
}) {
  const sitio = useSitio();
  const cfg = pagina.config || {};
  const todos = cfg.bloques || cfg.blocks || [];
  // EDITING IN PLACE ON THE SITE'S OWN DOMAIN (2026-12-02, edicion/edicionSitio.tsx): the texts of this very page
  // answer to a click; each change is written into this page's config, read fresh, with its version.
  const edSitio = useEdicionSitio();
  const editaAqui = edSitio.edita && !pagina.virtual && !!pagina.id;
  const guardarTextoBloque = async (id: string, texto: string) => {
    const ok = await cambiarConfigPagina(pagina.id, c => (cambiarTextoDeBloque(c.bloques || c.blocks || [], id, texto) ? c : null));
    if (!ok) edSitio.avisar('No se ha podido guardar ese texto. Recarga la página e inténtalo otra vez.');
    return ok;
  };
  const edicionCabecera = editaAqui ? {
    enSitio: true,
    titulo: pagina.titulo || '',
    onTitulo: (v: string) => { void cambiarTituloPagina(pagina.id, v).then(ok => { if (!ok) edSitio.avisar('No se ha podido guardar el título.'); }); },
    subtitulo: typeof cfg.subtitulo === 'string' ? cfg.subtitulo : '',
    onSubtitulo: (v: string) => {
      void cambiarConfigPagina(pagina.id, c => { if (v) c.subtitulo = v; else delete c.subtitulo; return c; })
        .then(ok => { if (!ok) edSitio.avisar('No se ha podido guardar la descripción.'); });
    },
  } : undefined;
  // EL TERMÓMETRO COMO CABECERA (2026-10-25): si la página empieza por él, él
  // lleva el título, la portada y la descripción; debajo, la red y lo demás.
  const termo = !pagina.virtual && todos[0]?.tipo === 'termometro' ? todos[0] : null;
  // EL PERFIL DE UNA PERSONA COMO CABECERA (2026-10-26, `bloquesDatos/perfil`): su foto, su nombre, sus
  // áreas y sus botones (seguir, conectar, compartir, editar) van en lugar de la cabecera de siempre.
  const perfil = !pagina.virtual && !termo && todos[0]?.tipo === 'perfil' ? todos[0] : null;
  const bloques = termo || perfil ? todos.slice(1) : todos;
  // SIN CABECERA (2026-10-26, Eugenio: «en la página de donar, el bloque de donación arriba del todo»): ni
  // migas, ni icono, ni título a la vista (queda para los lectores de pantalla), ni seguir y compartir.
  const sinCabecera = !pagina.virtual && cfg.sinCabecera === true;
  const icono: string | null = cfg.icono || null;
  const esMovil = useEsMovil();

  // El título de la pestaña, la orden a los buscadores y el icono. El servidor
  // ya los escribe en el HTML para quien no ejecuta JavaScript; esto los
  // mantiene al navegar de página en página sin recargar.
  useEffect(() => {
    const antes = document.title;
    document.title = propio ? (pagina.titulo || 'Sin título') : `${pagina.titulo || 'Sin título'} · humanity.wiki`;
    let robots = document.querySelector('meta[name="robots"]') as HTMLMetaElement | null;
    const creada = !robots;
    if (!robots) { robots = document.createElement('meta'); robots.name = 'robots'; document.head.appendChild(robots); }
    robots.content = pagina.indexable === false ? 'noindex,nofollow' : 'index,follow';

    const quitados: HTMLLinkElement[] = [];
    let mio: HTMLLinkElement | null = null;
    if (propio && icono) {
      document.querySelectorAll<HTMLLinkElement>('link[rel="icon"]').forEach(l => { quitados.push(l); l.remove(); });
      mio = document.createElement('link');
      mio.rel = 'icon';
      mio.href = esUrl(icono) ? icono
        : `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text y=".9em" font-size="90">${icono}</text></svg>`)}`;
      document.head.appendChild(mio);
    }
    return () => {
      document.title = antes;
      if (creada && robots) robots.remove();
      if (mio) { mio.remove(); quitados.forEach(l => document.head.appendChild(l)); }
    };
  }, [pagina.id, pagina.titulo, pagina.indexable, propio, icono]);

  // LA MIGA DE PAN (2026-10-18): Inicio › Energía portátil › Powerbanks ›
  // esta página, sin salir del sitio. Si el servidor no trae el camino
  // entero, sólo la madre, como antes.
  const padre = pagina.padre;
  const enlaceDe = (m: NonNullable<DatosPagina['padre']>) => sitio
    ? (sitio.raizId === m.id || pagina.sitio?.raizId === m.id ? '/' : m.slug ? sitio.enlaceSlug(m.slug, m.handle) : sitio.enlacePagina(m.id))
    : null;
  const migas = sitio ? (pagina.migas?.length ? pagina.migas : padre ? [padre] : []) : [];
  // En su contexto: Inicio › Movilidad › Líneas de desarrollo › esta entrada.
  const migasContexto = sitio && contexto ? [
    ...(pagina.sitio?.raizId ? [{ clave: 'inicio', titulo: 'Inicio', href: '/' }] : []),
    { clave: 'madre', titulo: contexto.madre.titulo, href: contexto.madre.camino },
    { clave: 'grupo', titulo: contexto.grupo.nombre, href: contexto.grupo.camino },
  ] : null;
  const esRaiz = !!pagina.sitio?.raizId && pagina.sitio.raizId === pagina.id;
  const escaparate = pagina.sitio?.config?.escaparate === true;
  // Un proyecto del escaparate (una fila de `sitio.proyectos`): su cabecera propia, con la portada
  // grande y todo lo relacionado alrededor, en vez de la cabecera, seguir y las pestañas.
  const proyectoEscaparate = escaparate && !esRaiz && !pagina.virtual && !!pagina.fila
    && pagina.fila.tabla_id === pagina.sitio?.config?.proyectos;
  // LAS PÁGINAS PROPIAS DEL ESCAPARATE (2026-11-07: Colabora, Sala de prensa, Quiénes somos): las que
  // llevan alguna sección automática (el bloque `escaparate`) y no son la fila visible de una tabla.
  // Su cabecera es la del escaparate (`CabeceraPaginaEscaparate`) y no llevan seguir, compartir, la
  // red ni comentarios: en el escaparate no hay cuentas (Eugenio, 2026-11-06). Las demás páginas del
  // sitio (Proyectos, Personas, Mejoras y sus filas) siguen como estaban.
  const paginaEscaparate = esPaginaEscaparate(pagina);

  // EL MENÚ NAVEGA SIN RECARGAR (2026-10-02). Sus enlaces son `<a>` normales
  // —el servidor también los pinta—, así que aquí se cogen los que van a
  // otra página del mismo sitio y se abren con el enrutador. Y se cierran las
  // tres rayas, que si no seguirían abiertas en la página nueva.
  const navegar = useNavigate();
  const alPinchar = (e: MouseEvent) => {
    const a = (e.target as HTMLElement).closest?.('a[data-interno]') as HTMLAnchorElement | null;
    a?.closest('details')?.removeAttribute('open');
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
    const href = a.getAttribute('href') || '';
    if (!href.startsWith('/')) return;
    e.preventDefault();
    // UNA PÁGINA DEL MENÚ QUE VIVE EN LA PORTADA (2026-11-05, Eugenio: «cuando pinches en
    // Personas, en vez de abrirte la página, que la base de datos esté en la página inicial
    // y que te haga un scroll down hasta allí»). `sitio.anclas` empareja páginas con su
    // ancla en la portada: en la portada se baja hasta ella; desde otra página se vuelve a
    // la portada con el `#`, y la vista baja al montarse (`useBajarAlAncla`).
    const anclas: Record<string, string> = pagina.sitio?.config?.anclas || {};
    const ancla = Object.entries(anclas).find(([pid]) => href === `/p/${pid}` || href.endsWith(`/p/${pid}`))?.[1];
    if (ancla && pagina.sitio?.raizId) {
      const el = esRaiz ? document.querySelector(`[data-ancla="${CSS.escape(ancla)}"]`) : null;
      if (el) { history.replaceState(null, '', `${window.location.pathname}${window.location.search}#${ancla}`); el.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
      const inicio = sitio ? sitio.enlacePagina(pagina.sitio.raizId) : '/';
      navegar(`${inicio}#${ancla}`);
      return;
    }
    navegar(href);
    window.scrollTo(0, 0);
  };
  const rutas = sitio && pagina.sitio ? { enlacePagina: sitio.enlacePagina, enlaceBd: sitio.enlaceBd, enlaceBuscar: sitio.enlaceBuscar, raizId: pagina.sitio.raizId } : undefined;

  // LA BARRA DEL SITIO (2026-10-26): logo, territorio, ruta, Donar, menú y cuenta en una línea,
  // en todas las páginas del sitio menos la portada (que tiene su cabecera) y salvo que el sitio
  // tenga su propio menú arriba. Con el termómetro de cabecera, la ruta la pone él en la barra.
  const menuPropio = !!(pagina.sitio?.config && completarSitio(pagina.sitio.config).menu.activo);
  // Solo en los sitios que la piden (`sitio.barra`, hoy luzhumanidad.com): los demás conservan su cabecera.
  // También en la portada (2026-10-26, Eugenio: «la página principal con la misma estructura»), en lugar de su cabecera.
  // (2026-11-25) …salvo en la web propia de un proyecto (aeromovil.org): allí no va la barra de la web madre ni su ruta (`barraDelSitio.ts`).
  const webPropia = esWebPropiaDeProyecto(pagina.sitio?.raizId, sitio, anfitrionActual());
  const conBarra = !!pagina.sitio?.raizId && !menuPropio && pagina.sitio?.config?.barra === true && !webPropia;
  // LA VISTA DE MAPA (2026-10-26, `VistaMapaSitio.tsx`): el mapa a toda la pantalla bajo la barra. La página
  // sigue montada y escondida: su termómetro o su filtro son los que ponen el territorio en la barra.
  // La portada abre en la vista que pida el sitio (`sitio.vistaInicial`); las demás páginas, en la suya.
  const vistaInicial = esRaiz ? vistaInicialDe(pagina.sitio?.config) : 'tabla';
  const [elegida] = useVista(vistaInicial);
  // Solo las vistas de este sitio (`sitio.vistas`, 2026-11-05): un `?vista=` que ya no
  // es suyo —un enlace viejo de Luz a las de la humanidad— enseña la página normal.
  const vista = vistasDe(pagina.sitio?.config).includes(elegida) ? elegida : null;
  const mapa = conBarra && vista === 'mapa';
  // LA VISTA «CÍRCULO» (2026-10-28, `VistaCirculo2Sitio.tsx`, el antiguo Círculo 2.0): el arco, la rama y el sector
  // elegido con sus objetivos, que se abren según se pincha, sin cambiar de página.
  const circulos = conBarra && vista === 'circulos';
  // LA PIRÁMIDE (2026-10-28, `VistaPiramideSitio.tsx`): los cinco sectores en una pirámide en 3D.
  const piramide = conBarra && vista === 'piramide';
  // LA SOCIEDAD (2026-10-29, `VistaSociedadSitio.tsx`): los post-its de Eugenio en una pizarra, con el selector de actores.
  const sociedad = conBarra && vista === 'sociedad';
  // EL FLUJO (2026-10-30, `VistaFlujoSitio.tsx`): el sistema operativo de España, con el detalle de cada conexión.
  const flujo = conBarra && vista === 'flujo';
  // EL LABORATORIO (2026-11-05, `VistaProyectosSitio.tsx`): los proyectos en tarjetas, por categoría.
  const proyectos = conBarra && vista === 'proyectos';
  const migasEl = (<>{migasContexto ? (
        <nav aria-label="Estás en" className="mb-4">
          <ol className="flex flex-wrap items-center gap-x-1 gap-y-1 text-base text-slate-600">
            {migasContexto.map((m, i) => (
              <li key={m.clave} className={cn('items-center gap-1', i === migasContexto.length - 1 ? 'flex' : 'hidden sm:flex')}>
                {i === migasContexto.length - 1 ? <ChevronLeft className="w-4 h-4 text-slate-500 sm:hidden" aria-hidden /> : null}
                <Link to={m.href} className="font-bold hover:text-slate-900 hover:underline py-3">{m.titulo}</Link>
                <ChevronRight className={cn('w-4 h-4 text-slate-500', i === migasContexto.length - 1 && 'hidden sm:block')} aria-hidden />
              </li>
            ))}
            <li aria-current="page" className="hidden sm:block text-slate-700 truncate max-w-full">{pagina.titulo || 'Sin título'}</li>
          </ol>
        </nav>
      ) : migas.length > 0 && (
        <nav aria-label="Estás en" className="mb-4">
          <ol className="flex flex-wrap items-center gap-x-1 gap-y-1 text-base text-slate-600">
            {/* On a phone, one line: only the level just above, the way back.
                The full trail took three lines before the title (evaluator
                round 2, 2026-10-18); from `sm` up it is all there. */}
            {migas.map((m, i) => (
              <li key={m.id} className={cn('items-center gap-1', i === migas.length - 1 ? 'flex' : 'hidden sm:flex')}>
                {i === migas.length - 1 ? <ChevronLeft className="w-4 h-4 text-slate-500 sm:hidden" aria-hidden /> : null}
                <Link to={enlaceDe(m) || '/'} className="font-bold hover:text-slate-900 hover:underline py-3">
                  {i === 0 && (sitio?.raizId === m.id || pagina.sitio?.raizId === m.id) ? 'Inicio' : (m.titulo || 'Volver')}
                </Link>
                <ChevronRight className={cn('w-4 h-4 text-slate-500', i === migas.length - 1 && 'hidden sm:block')} aria-hidden />
              </li>
            ))}
            <li aria-current="page" className="hidden sm:block text-slate-700 truncate max-w-full">{pagina.titulo || 'Sin título'}</li>
          </ol>
        </nav>
      )}</>);
  return (
    <div onClickCapture={alPinchar}>
    <MarcoLectura pagina={pagina} rutas={rutas}>
      {/* LA CABECERA DEL SITIO Y LA RUTA CENTRADA (2026-10-26, Eugenio: «que aparezca Luz &
          Humanidad como logo con el menú completo; y arriba centrado Movilidad en una ruta web,
          con su imagen de portada sin ningún color»). Solo con el termómetro de cabecera. */}
      {conBarra && <CabeceraSitio raizId={pagina.sitio!.raizId} simple={cfg.barraSimple === true} vistaInicial={vistaInicial} />}
      {/* Saltar al contenido, para quien va con el teclado (bot de UX, ronda 3). */}
      <a href="#contenido" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:px-3 focus:py-2 focus:text-sm focus:font-bold focus:shadow-lg">Saltar al contenido</a>
      {mapa && <VistaMapaSitio raizId={pagina.sitio!.raizId} />}
      {circulos && <VistaCirculo2Sitio raizId={pagina.sitio!.raizId} />}
      {piramide && <VistaPiramideSitio raizId={pagina.sitio!.raizId} />}
      {sociedad && <Suspense fallback={null}><VistaSociedadSitio raizId={pagina.sitio!.raizId} /></Suspense>}
      {flujo && <Suspense fallback={null}><VistaFlujoSitio /></Suspense>}
      {proyectos && <Suspense fallback={null}><VistaProyectosSitio raizId={pagina.sitio!.raizId} /></Suspense>}
      <div hidden={mapa || circulos || piramide || sociedad || flujo || proyectos || undefined}>
      {!termo && !sinCabecera && <div>
      {/* LA RUTA POR RELACIONES (2026-10-26, Eugenio: «Sistemas de la Humanidad › Movilidad › el objetivo ›
          el indicador, con icono y desplegable»), si la entrada cuelga de la portada; si no, las migas. */}
      {/* En el escaparate (`sitio.escaparate`, 2026-11-06, Eugenio: «en la ruta pone Inicio, Donar,
          José Luis Pasamontes: eso está fatal, quítalo») no hay ruta. */}
      {escaparate || webPropia ? null : conBarra && !esRaiz && !pagina.virtual && !perfil
        ? <RutaRelaciones paginaId={pagina.id} sinRuta={migasEl} />
        : migasEl}
      </div>}
      {/* La región principal, para los lectores de pantalla (bot de UX, ronda 1). */}
      <EscaparateContexto.Provider value={escaparate}>
      <RaizEscaparateContexto.Provider value={escaparate ? pagina.sitio?.raizId || null : null}>
      <main id="contenido" tabIndex={-1} className="outline-none">
      <EdicionTextos.Provider value={editaAqui ? guardarTextoBloque : null}>
      <article>
        {((conBarra && esRaiz) || sinCabecera) && <h1 className="sr-only">{pagina.titulo || 'Sin título'}</h1>}
        {/* Un proyecto de Sol Solidario lleva debajo de la barra del sitio la de la marca (2026-11-12, `solSolidario/marca.tsx`). */}
        {proyectoEscaparate && pagina.fila?.fila_id && <Suspense fallback={null}><BarraSiEsDeSol filaId={pagina.fila.fila_id} tablaId={pagina.fila.tabla_id} /></Suspense>}
        {(conBarra && esRaiz) || sinCabecera ? null : termo
          ? <LecturaBloqueDatos bloque={{ ...termo, datos: { ...(termo.datos || {}), comoCabecera: true } }} paginaId={pagina.id} />
          : perfil ? <LecturaBloqueDatos bloque={perfil} paginaId={pagina.id} />
          : proyectoEscaparate || cfg.cabecera?.estilo === 'portada' ? <Suspense fallback={<div className="mb-10 aspect-[16/9] w-full animate-pulse rounded-2xl bg-slate-100" />}><CabeceraProyectoEscaparate pagina={pagina} edicion={edicionCabecera} /></Suspense>
          : paginaEscaparate ? <CabeceraPaginaEscaparate pagina={pagina} />
          : <CabeceraLectura pagina={pagina} esMovil={esMovil} />}
        {/* Si es la página de una fila: con qué está conectada (solo lo que tiene algo). */}
        {cfg.tiempoLectura === true && (() => {
          const c = contarPagina(bloques);
          return c.palabras > 0 ? <p className="-mt-4 mb-6 text-xs font-bold text-slate-400" data-tiempo-lectura>{textoLectura(c.palabras, c.minutos)}</p> : null;
        })()}
        {/* La página de una base de datos no es una página de verdad: no tiene
            relaciones, ni comentarios, ni quien la enlace. */}
        {/* A product sheet (W1) already shows its brand, claims, recalls and
            offers in its own blocks: the generic list would say it twice. */}
        {/* SEGUIR Y LA RED DE LA PÁGINA (2026-10-21): bajo la cabecera, las acciones y
            las pestañas de lo relacionado, con su galería (`RedRelaciones.tsx`). */}
        {/* Con el termómetro de cabecera, las pestañas de la red van justo debajo,
            en la primera pantalla (2026-10-25: «que se vea que hay muchas opciones
            donde pinchar sin bajar»); seguir y compartir, después. */}
        {!pagina.virtual && !esRaiz && !termo && !perfil && !sinCabecera && !proyectoEscaparate && !paginaEscaparate && <AccionesPagina paginaId={pagina.id} />}
        {/* Las páginas hijas en galería (2026-10-23, `PaginasHijas.tsx`). */}
        {!pagina.virtual && !termo && <GaleriaHijasLectura config={(pagina as any).config} />}
        {/* También en las fichas: la red es la forma de llegar a lo relacionado. */}
        {!pagina.virtual && !proyectoEscaparate && !paginaEscaparate && <RedRelaciones paginaId={pagina.id} titulo={pagina.titulo || ''} autorHandle={pagina.autor?.handle} esRaiz={esRaiz} />}
        {termo && <GaleriaHijasLectura config={(pagina as any).config} titulo={`Páginas dentro de ${pagina.titulo || 'esta página'}`} />}
        {termo && !esRaiz && <AccionesPagina paginaId={pagina.id} />}
        {/* Los títulos 2 como pestañas (`PestanasTitulos.tsx`), si la página lo pide. */}
        {cfg.pestanasTitulos && !pagina.virtual
          ? <PestanasTitulos bloques={bloques} paginaId={pagina.id} lado={cfg.pestanasTitulos === 'lado'} />
          : paginaEscaparate
            // Más aire antes de cada título de sección (el `titulo1` del editor): se lee por partes, como la portada.
            // El subtítulo de una sección («Logotipo», «Fotos de los proyectos») justo debajo de uno de esos
            // títulos va pegado a él; detrás de otra sección conserva su aire (`data-subtitulo`).
            ? <div className="[&_[data-tipo=titulo1]]:mt-14 sm:[&_[data-tipo=titulo1]]:mt-20 [&>div>div:first-child>[data-tipo=titulo1]]:mt-0 [&>div>div:first-child>[data-tipo=titulo1]>*]:mt-0 [&_div:has(>[data-tipo=titulo1])+div_[data-subtitulo]]:mt-0"><BloquesLectura bloques={bloques} paginaId={pagina.id} /></div>
            : <BloquesLectura bloques={bloques} comentable={pagina.virtual ? undefined : pagina.id} paginaId={pagina.virtual ? undefined : pagina.id} />}
        {/* Los proyectos que cuelgan de este (subelementos de la tabla de proyectos), en las
            mismas tarjetas que la portada (2026-11-12, `SubproyectosSitio.tsx`). */}
        {proyectoEscaparate && pagina.fila?.fila_id && <Suspense fallback={null}>
          <SubproyectosSitio filaId={pagina.fila.fila_id} tablaId={pagina.fila!.tabla_id} sistemasId={pagina.sitio?.config?.sistemas}
            titulo={typeof cfg.subproyectos?.titulo === 'string' ? cfg.subproyectos.titulo : undefined} />
        </Suspense>}
        {!pagina.virtual && !escaparate && (pagina as any).ficha && <SugerirCorreccion paginaId={pagina.id} />}
        {!pagina.virtual && !paginaEscaparate && <EnlazanAqui paginaId={pagina.id} />}
      </article>
      </EdicionTextos.Provider>
      </main>
      </RaizEscaparateContexto.Provider>
      </EscaparateContexto.Provider>
      </div>
      {!mapa && pie}
      {/* ¿QUÉ MEJORARÍAS? (2026-10-28, `BotonOpinion.tsx`): el botón de opinión, abajo y centrado, en todas las páginas
          de un sitio; y un hueco al final para que no tape lo último del pie. */}
      {pagina.sitio && !escaparate && <><div aria-hidden className="h-20" /><BotonOpinion /></>}
    </MarcoLectura>
    </div>
  );
}

/** La pantalla de «no está» de un sitio: sin marca y sin mandar a nadie
 *  fuera. En el sitio de otra persona, «Ir a humanity.wiki» no es una salida,
 *  es un anuncio. */
export function SinPagina({ titulo, texto, volver }: { titulo: string; texto: string; volver?: string | null }) {
  return (
    <div className="min-h-screen bg-white grid place-items-center px-5">
      <div className="text-center max-w-sm">
        <p className="text-5xl font-black text-slate-200">404</p>
        <h1 className="mt-3 text-lg font-black text-slate-800">{titulo}</h1>
        <p className="mt-1 text-base text-slate-500">{texto}</p>
        {volver && (
          <Link to={volver} className="inline-block mt-5 h-11 leading-[2.75rem] px-4 rounded-xl bg-slate-900 text-white text-base font-bold">
            Ir al inicio
          </Link>
        )}
      </div>
    </div>
  );
}

/** Mientras baja: sobrio y sin logo. */
export function Cargando() {
  return (
    <div className="min-h-screen bg-white grid place-items-center">
      <div className="w-6 h-6 rounded-full border-2 border-slate-200 border-t-slate-400 animate-spin" />
    </div>
  );
}
