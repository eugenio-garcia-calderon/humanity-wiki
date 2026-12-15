import React, { Suspense, lazy } from 'react';
import MontarGraciasDonacion from './components/bloquesDatos/donacion/MontarGraciasDonacion';
import { BrowserRouter, Routes, Route, Navigate, useParams, useLocation } from 'react-router-dom';
import Layout from './components/layout/Layout';
import { subdominioDeUsuario } from './utils/subdominio';

// Mundo 3D: la escena pesa ~1 MB (three.js), así que la página entera
// se carga en diferido — el resto de la app no paga por el motor del juego.
const JuegoVital = lazy(() => import('./pages/JuegoVital'));

// ══ CADA HERRAMIENTA SE DESCARGA AL ABRIRLA (2026-08-22) ═════════════════════
// Eugenio: «haz que la web sea más ligera y que se vaya desplegando al abrir
// herramientas, fundamental».
//
// Antes, las 53 páginas de la plataforma entraban en el MISMO fichero que se
// descarga al entrar. Alguien que solo venía a leer una publicación se
// descargaba el editor de páginas, el lienzo, el mercado, el panel financiero,
// el administrador de usuarios y el mapa entero de Mapbox antes de ver una
// letra. Medido antes de tocar nada: 1.137 KB comprimidos para pintar la
// portada.
//
// Con `lazy()`, cada página es su propio fichero y solo se baja cuando alguien
// la abre. La primera vez cuesta un instante de carga —por eso hay una pantalla
// de espera de verdad, abajo—; a partir de ahí queda en la caché del navegador.
//
// QUÉ NO SE DIFIERE, y por qué: la portada (`Explorar`), la entrada y el
// login. Diferir lo primero que alguien ve solo cambia una espera por otra: la
// pantalla se pintaría vacía y JUSTO DESPUÉS pediría el trozo que necesita para
// llenarla. Lo que se difiere es todo lo que hay DETRÁS de un clic.
const AboutRoot = lazy(() => import('./pages/about/AboutRoot'));
const AboutScoring = lazy(() => import('./pages/about/AboutScoring'));
const AdminDesign = lazy(() => import('./pages/AdminDesign'));
const AdminUsuarios = lazy(() => import('./pages/AdminUsuarios'));
const Archivos = lazy(() => import('./pages/Archivos'));
const BaseDeDatos = lazy(() => import('./pages/BaseDeDatos'));
const Calendario = lazy(() => import('./pages/Calendario'));
const Competiciones = lazy(() => import('./pages/Competiciones'));
const CalendarioArte = lazy(() => import('./pages/CalendarioArte'));
const Aeromovil = lazy(() => import('./pages/Aeromovil'));
const Redes = lazy(() => import('./pages/Redes'));
const UtilidadPublica = lazy(() => import('./pages/UtilidadPublica'));
const Contabilidad = lazy(() => import('./pages/Contabilidad'));
const Conciencia = lazy(() => import('./pages/Conciencia'));
const AgriculturaSintropica = lazy(() => import('./pages/AgriculturaSintropica'));
const ModeloSocioeconomico = lazy(() => import('./pages/ModeloSocioeconomico'));
/** The model's old address (2026-11-24): same window and parameters, new address. */
function AEconomiaPublica() {
  const { search, hash } = useLocation();
  return <Navigate to={{ pathname: '/economia-publica-optimizada', search, hash }} replace />;
}
const Arquitectura = lazy(() => import('./pages/Arquitectura'));
const MisVideos = lazy(() => import('./pages/MisVideos'));
const ChallengeProfile = lazy(() => import('./pages/ChallengeProfile'));
const Challenges = lazy(() => import('./pages/Challenges'));
const Configuracion = lazy(() => import('./pages/Configuracion'));
const Documento = lazy(() => import('./pages/Documento'));
const MiembrosSitio = lazy(() => import('./pages/MiembrosSitio'));
// Los mensajes y el boletín de un sitio escaparate (2026-11-07, `formulariosSitio.ts`).
const FormulariosSitio = lazy(() => import('./pages/FormulariosSitio'));
const Esquemas = lazy(() => import('./pages/Esquemas'));
const GrafoCanvas = lazy(() => import('./pages/GrafoCanvas'));
const Grafos = lazy(() => import('./pages/Grafos'));
const HazteSocio = lazy(() => import('./pages/HazteSocio'));
const Hormiguero = lazy(() => import('./pages/Hormiguero'));
const IA = lazy(() => import('./pages/IA'));
const IncendiosMapa = lazy(() => import('./pages/IncendiosMapa'));
const IndicatorDetail = lazy(() => import('./pages/IndicatorDetail'));
const Indicators = lazy(() => import('./pages/Indicators'));
const MapPage = lazy(() => import('./pages/Map'));
const MapasPortada = lazy(() => import('./pages/MapasPortada'));
const Mapas = lazy(() => import('./pages/Mapas'));
const Mensajes = lazy(() => import('./pages/Mensajes'));
const Telefono = lazy(() => import('./pages/Telefono'));
const Mercado = lazy(() => import('./pages/Mercado'));
const MiConocimiento = lazy(() => import('./pages/MiConocimiento'));
const Muro = lazy(() => import('./pages/Muro'));
const ObjectiveDetail = lazy(() => import('./pages/ObjectiveDetail'));
const Objectives = lazy(() => import('./pages/Objectives'));
const Tema = lazy(() => import('./pages/Tema'));
const FeedTema = lazy(() => import('./pages/FeedTema'));
const OrganizationProfile = lazy(() => import('./pages/OrganizationProfile'));
const Organizations = lazy(() => import('./pages/Organizations'));
const Paginas = lazy(() => import('./pages/Paginas'));
const PanelFinanciero = lazy(() => import('./pages/PanelFinanciero'));
const Persona = lazy(() => import('./pages/Persona'));
const PersonaPublica = lazy(() => import('./pages/PersonaPublica'));
const Personas = lazy(() => import('./pages/Personas'));
const Presentacion = lazy(() => import('./pages/Presentacion'));
const ProjectProfile = lazy(() => import('./pages/ProjectProfile'));
const Projects = lazy(() => import('./pages/Projects'));
// Projects became folders of pages on 2026-09-30 (`pages/Carpetas.tsx`); the
// old `/proyectos` addresses redirect so shared links keep working.
const Carpeta = lazy(() => import('./pages/Carpetas').then(m => ({ default: m.Carpeta })));
const Carpetas = lazy(() => import('./pages/Carpetas').then(m => ({ default: m.Carpetas })));
function ProyectoACarpeta() {
  const { slug } = useParams();
  const { search } = useLocation();
  return <Navigate to={`/carpetas${slug ? `/${slug}` : ''}${search}`} replace />;
}
const Restablecer = lazy(() => import('./pages/Restablecer'));
const RetoVistas = lazy(() => import('./pages/RetoVistas'));
const SocioConfirmacion = lazy(() => import('./pages/SocioConfirmacion'));
const SolutionProfile = lazy(() => import('./pages/SolutionProfile'));
const Buscar = lazy(() => import('./pages/Buscar'));
const BusquedaAvanzada = lazy(() => import('./pages/BusquedaAvanzada'));
const Desarrolladores = lazy(() => import('./pages/Desarrolladores'));
const Comercio = lazy(() => import('./pages/Comercio'));
const NoEncontrada = lazy(() => import('./pages/NoEncontrada'));
const PaginaPublica = lazy(() => import('./pages/PaginaPublica'));
const FormularioPublico = lazy(() => import('./pages/FormularioPublico'));
const SubpaginaEnCasa = lazy(() => import('./pages/SubpaginaSitio').then(m => ({ default: m.SubpaginaEnCasa })));
const LaHumanidad = lazy(() => import('./pages/SubpaginaSitio').then(m => ({ default: m.LaHumanidad })));
const LaPolitica = lazy(() => import('./pages/SubpaginaSitio').then(m => ({ default: m.LaPolitica })));
const SubpaginaEnEspacio = lazy(() => import('./pages/SubpaginaSitio').then(m => ({ default: m.SubpaginaEnEspacio })));
const BuscadorEnEspacio = lazy(() => import('./components/sitio/BuscadorSitio').then(m => ({ default: m.BuscadorEnEspacio })));
const BuscadorEnCasa = lazy(() => import('./components/sitio/BuscadorSitio').then(m => ({ default: m.BuscadorEnCasa })));
const RutaEnEspacio = lazy(() => import('./pages/RutaSitio').then(m => ({ default: m.RutaEnEspacio })));
const RutaEnCasa = lazy(() => import('./pages/RutaSitio').then(m => ({ default: m.RutaEnCasa })));
const BaseDatosEnEspacio = lazy(() => import('./pages/BaseDatosSitio').then(m => ({ default: m.BaseDatosEnEspacio })));
const BaseDatosEnCasa = lazy(() => import('./pages/BaseDatosSitio').then(m => ({ default: m.BaseDatosEnCasa })));
const PortadaEspacio = lazy(() => import('./pages/PortadaEspacio'));
const MiPedido = lazy(() => import('./pages/MiPedido'));
const FichaProducto = lazy(() => import('./pages/FichaProducto'));
const Solutions = lazy(() => import('./pages/Solutions'));
const Tablas = lazy(() => import('./pages/Tablas'));
// La rueda de temas y los favoritos. `lazy` como el resto: dibuja un SVG
// grande que no hace falta hasta que alguien entra a ordenar sus temas.
const Preferencias = lazy(() => import('./pages/Preferencias'));
const Tareas = lazy(() => import('./pages/Tareas'));
const Territories = lazy(() => import('./pages/Territories'));
const TerritoryProfile = lazy(() => import('./pages/TerritoryProfile'));
const UserMapa = lazy(() => import('./pages/UserMapa'));
import { PAGINAS_INFO } from './paginasInfo';
const Vision = lazy(() => import('./pages/Vision'));

/** `/vision` inside the SPA: hand over to the static site, or keep old roadmap links working. */
function AVisionIdeal() {
  const { search } = useLocation();
  if (new URLSearchParams(search).has('pestana')) return <Navigate to={`/hoja-de-ruta${search}`} replace />;
  // In dev Vite would answer /vision/ with the SPA again; index.html avoids the loop.
  window.location.replace(import.meta.env.DEV ? '/vision/index.html' : '/vision/');
  return null;
}
const Debates = lazy(() => import('./pages/Debates'));
const PlantillaHumanidad = lazy(() => import('./pages/PlantillaHumanidad'));
const Debate = lazy(() => import('./pages/Debate'));
import Entrada from './pages/Entrada';
import Explorar from './pages/Explorar';
import HaciaHumanidadWiki from './components/navegacion/HaciaHumanidadWiki';
import TresCaminos from './pages/TresCaminos';
import Bienvenida from './pages/Bienvenida';
import Login from './pages/Login';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { EditProvider } from './contexts/EditContext';
import { DesignProvider } from './contexts/DesignContext';
import { DataProvider } from './contexts/DataContext';
import { SettingsProvider } from './contexts/SettingsContext';
import { TextosProvider } from './components/ui/TextoEditable';

/** `/documentos/:id` era donde vivía el editor antes de que documentos y
 *  páginas se fundieran. Se conserva para que ningún enlace guardado se rompa. */
function RedirigirPagina() {
  const { id } = useParams();
  return <Navigate to={`/paginas/${id}`} replace />;
}

/** Lo mismo con `/grafos/:slug`, que ahora es `/esquemas/:slug`. */
function RedirigirEsquema() {
  const { slug } = useParams();
  return <Navigate to={`/esquemas/${slug}`} replace />;
}

/**
 * LO QUE SE VE MIENTRAS BAJA UNA PÁGINA (2026-08-22).
 *
 * Con las páginas en diferido, entre pulsar y ver hay un instante en el que el
 * navegador está pidiendo el trozo. Sin nada ahí, la pantalla se queda en
 * blanco y parece que la aplicación se ha roto — que es exactamente lo que no
 * puede pasar al hacerla «más ligera».
 *
 * NO ES UNA RUEDA GIRANDO EN EL CENTRO: es la silueta de lo que va a aparecer.
 * Una cabecera, un par de bloques. El ojo entiende que ESTÁ VINIENDO algo con
 * esa forma, y cuando llega no hay salto.
 *
 * Y ES SOBRIA A PROPÓSITO. En una conexión buena esto dura 80 milisegundos:
 * cualquier animación llamativa se vería como un parpadeo molesto en cada clic.
 */
function Esperando() {
  return (
    <div className="w-full max-w-5xl mx-auto px-5 py-8 animate-pulse" aria-busy="true" aria-live="polite">
      <span className="sr-only">Cargando…</span>
      <div className="h-7 w-52 rounded-lg bg-slate-100" />
      <div className="mt-3 h-4 w-80 max-w-full rounded bg-slate-50" />
      <div className="mt-7 grid gap-3 sm:grid-cols-2">
        <div className="h-28 rounded-2xl bg-slate-50 border border-slate-100" />
        <div className="h-28 rounded-2xl bg-slate-50 border border-slate-100" />
        <div className="h-28 rounded-2xl bg-slate-50 border border-slate-100" />
        <div className="h-28 rounded-2xl bg-slate-50 border border-slate-100" />
      </div>
    </div>
  );
}

// Se decide UNA VEZ, al cargar, y no cambia: el navegador no se muda de
// dominio sin recargar. Calcularlo dentro del render sería preguntar lo mismo
// en cada pintada para obtener siempre la misma respuesta.
const ESPACIO_DE = subdominioDeUsuario();

/**
 * UN SUBDOMINIO NO ES LA PLATAFORMA CON OTRO NOMBRE: ES LA CASA DE ALGUIEN.
 *
 * Por eso `nombre.humanity.wiki` no monta el armazón de trabajo ni sus 40
 * rutas. Monta tres cosas y ninguna más: la portada de esa persona, sus
 * páginas publicadas, y una salida clara si la dirección no lleva a nada.
 *
 * El primer intento fue añadir las dos rutas al árbol de siempre, y no
 * funcionó: la ruta `/` del `Layout` empata con la portada y gana ella, así
 * que la raíz del subdominio seguía enseñando la aplicación entera. Empatar
 * rutas para que gane la que a uno le conviene es frágil; separarlas es
 * decir lo que de verdad se quiere.
 */
function AplicacionDeEspacio({ handle }: { handle: string }) {
  return (
    /*
     * ── EL ESPACIO TAMBIÉN NECESITA SESIÓN Y DATOS (2026-08-26) ─────────────
     * Aquí no había proveedores, y con lo que se servía antes —páginas, la
     * portada, una ficha de producto— no hacían falta: ninguna preguntaba quién
     * eres.
     *
     * Un proyecto sí. Al añadir su ruta, la pantalla se quedó **en blanco** con
     * `useAuth must be used within AuthProvider` en la consola. No es un fallo
     * de esa pantalla: es que este árbol no le daba lo que cualquier otra parte
     * de la aplicación da por hecho.
     *
     * Envolverlo aquí es además lo correcto para lo que viene: quien entre en el
     * espacio de alguien **con su propia sesión** debe poder ver el botón de
     * editar si resulta que el proyecto es suyo, en vez de tener que salir al
     * dominio principal para tocar lo suyo.
     */
    <AuthProvider>
    <DataProvider>
    <BrowserRouter>
      <MontarGraciasDonacion />
      <Suspense fallback={<Esperando />}>
        <Routes>
          <Route path="/" element={<PortadaEspacio handle={handle} />} />
          {/* Antes que `:slug`, porque si no una tienda con una página
              llamada «pedido» se comería esta pantalla. Lo fijo gana a lo
              variable, pero sólo si existe: mejor declararlo. */}
          <Route path="pedido" element={<MiPedido />} />
          {/* La ficha de un producto. Va antes que `:slug` porque `producto`
              es fijo y `:slug` variable: si no se declarara, una tienda con
              una página llamada «producto» se comería todas las fichas. */}
          <Route path="producto/:producto" element={<FichaProducto handle={handle} />} />
          {/* ── UN PROYECTO TAMBIÉN SE VE EN EL ESPACIO DE ALGUIEN (2026-08-26) ─
              Sin esta línea, `quien.humanity.wiki/mi-proyecto` acababa en una
              PÁGINA EN BLANCO. Y no era un fallo de datos: `PaginaPublica`
              resuelve la dirección, ve que es un proyecto y manda a
              `/proyectos/:slug` — una ruta que en el subdominio **no existía**.
              Así que caía en el comodín de abajo, volvía a `PaginaPublica` con
              el tramo «proyectos» como si fuera el nombre de una página, y ahí
              no hay nada.

              Lo peor es dónde caía: la dirección corta es justo la que la
              cajita de compartir enseña como «la que se enseña». La larga
              funcionaba desde el primer día, así que probando por ahí no se veía
              nada raro — que es exactamente lo que me pasó.

              Va ANTES que `:slug` porque «proyectos» es fijo y `:slug` variable:
              si no, una página llamada «proyectos» se comería todos los
              proyectos. Misma razón que `pedido` y `producto` aquí arriba. */}
          <Route path="carpetas/:slug" element={<Carpeta />} />
          <Route path="proyectos/:slug" element={<Carpeta />} />
          {/* Las subpáginas (elementos de sus bases de datos), dentro del
              subdominio y sin armazón. Ver `SubpaginaSitio`. */}
          <Route path="p/:id" element={<SubpaginaEnEspacio />} />
          <Route path="buscar" element={<BuscadorEnEspacio />} />
          {/* La página propia de una base de datos, con su nombre en la dirección para los buscadores. */}
          <Route path="bd/:tablaId" element={<BaseDatosEnEspacio />} />
          <Route path="bd/:tablaId/:slug" element={<BaseDatosEnEspacio />} />
          {/* La dirección legible de una ficha: `/powerbanks/anker-737` (SEO R2, `RutaSitio`). */}
          <Route path=":categoria/:ficha" element={<RutaEnEspacio />} />
          <Route path=":categoria/:sub/:ficha" element={<RutaEnEspacio />} />
          <Route path=":slug" element={<PaginaPublica handleFijo={handle} />} />
          <Route path="*" element={<PaginaPublica handleFijo={handle} />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
    </DataProvider>
    </AuthProvider>
  );
}

/**
 * QUÉ SE VE EN «/».
 *
 * Mientras se resuelve la sesión no se pinta ninguna de las dos: enseñar la
 * portada de bienvenida a alguien que sí tiene cuenta —aunque sea medio
 * segundo— le dice que ha perdido su trabajo. Es el mismo error que el botón
 * de «Iniciar sesión» de la barra de arriba tuvo que arreglar (B21), y aquí
 * costaría más caro porque ocupa la pantalla entera.
 */
/*
 * EL INICIO YA NO ES EL MURO (2026-08-24). Eugenio: «esta página debe estar
 * dentro de "/explorar", no en la página de inicio; en la página de inicio, una
 * galería con 3 opciones en una sola línea».
 *
 * `/explorar` no cambia: el muro sigue exactamente donde estaba, con su
 * dirección de siempre, así que ningún enlace guardado se rompe. Lo que cambia
 * es lo que ve alguien con sesión al abrir la aplicación: antes empezaba
 * leyendo, ahora elige.
 *
 * SIN SESIÓN NO CAMBIA NADA: sigue la portada de bienvenida, que es la que
 * explica qué es esto y tiene el único botón de crear cuenta.
 */
function Inicio() {
  const { user, loading: cargandoSesion } = useAuth();
  if (cargandoSesion) return null;
  return user ? <TresCaminos /> : <Bienvenida />;
}

export default function App() {
  // Se decide antes de montar nada: los proveedores de la plataforma no
  // llegan a existir en un subdominio, así que un visitante sin cuenta no
  // paga por cargarlos.
  if (ESPACIO_DE) return <AplicacionDeEspacio handle={ESPACIO_DE} />;

  return (
    <SettingsProvider>
    <AuthProvider>
            <BrowserRouter>
      <MontarGraciasDonacion />
            {/* UNA SOLA FRONTERA DE ESPERA PARA TODAS LAS RUTAS. Envolver cada
                una por separado serían 51 copias del mismo envoltorio, y la
                primera que se olvidara dejaría una pantalla en blanco sin que
                nadie supiera por qué. */}
            <Suspense fallback={<Esperando />}>
            <Routes>
              {/* La cara publica de una pagina compartida: `/@nombre/pagina`.
                  Va FUERA del Layout a proposito — quien llega aqui viene de un
                  enlace, no tiene cuenta, y no debe ver la barra de trabajo ni
                  un «todavia no tienes proyectos» que no es su vida. */}
              {/* El formulario público de una base de datos: `/formulario/:token`.
                  También fuera del Layout, y antes de `:arroba/:slug`, al que
                  se parece. */}
              {/* Calendario Arte para la Humanidad: página PROPIA, fuera del Layout
                  (2026-11-05, Eugenio). Quien diseña entra por el enlace, sin
                  cuenta, y no debe ver Humanity.Wiki: ni herramientas, ni iniciar
                  sesión, ni buscador, ni el feedback o la IA flotantes. */}
              {/* Redes de Luz & Humanidad (2026-12-12, Eugenio): página PROPIA, fuera del Layout, solo
                  para la administración. Publicaciones, calendario, números y comunidad. */}
              <Route path="redes/*" element={<Redes />} />
              {/* La gincana de María Roca (2026-12-15, Eugenio): página PROPIA, fuera del Layout, para pedir la
                  utilidad pública. Se entra con un código, sin cuenta. Servidor: src/server/utilidadPublica.ts. */}
              <Route path="utilidad-publica" element={<UtilidadPublica />} />
              {/* La contabilidad de la asociación (2026-12-15, Eugenio): página PROPIA, fuera del Layout. Se entra con una
                  cuenta autorizada y el código. Servidor: src/server/contabilidad/. */}
              <Route path="contabilidad/*" element={<Contabilidad />} />
              <Route path="calendario-arte" element={<CalendarioArte />} />
              {/* Aeromóvil Gota: página PROPIA, fuera del Layout (2026-11-05,
                  Eugenio). Su menú es el del Aeromóvil (diseño 3D, tareas,
                  plan, planos, exportar a CAD); no se ve Humanity.Wiki. */}
              <Route path="aeromovil/*" element={<Aeromovil />} />
              {/* La ficha de un componente tiene tres tramos y, sin esta línea,
                  `:arroba/:categoria/:ficha` (más abajo) gana a `aeromovil/*`
                  y enseña «Esta página no está aquí» (2026-11-06). */}
              <Route path="aeromovil/componentes/:id" element={<Aeromovil />} />
              {/* Estudio sobre la conciencia del ser humano: página PROPIA, fuera del
                  Layout (2026-11-10, Eugenio). El mapa editable de la teoría
                  sintérgica de Jacobo Grinberg y sus estudios científicos. */}
              <Route path="conciencia" element={<Conciencia />} />
              {/* Agricultura sintrópica: diseñador y simulador de bosques para el almendro,
                  el olivo, la viña y el pistacho. Página PROPIA, fuera del Layout
                  (2026-11-25, Eugenio), como /arquitectura. */}
              <Route path="agricultura-sintropica" element={<AgriculturaSintropica />} />
              {/* Economía pública optimizada (antes «Modelo socioeconómico optimizado»): página
                  PROPIA, fuera del Layout (2026-11-10, Eugenio). Un solo impuesto repartido en
                  ocho escalas, comparado con el sistema fiscal español. Su dirección cambió el
                  2026-11-24 (Eugenio: «la de modelo socioeconómico desaparece y aparece la URL
                  actualizada»): la vieja lleva a la nueva con la misma ventana (#…) y los mismos
                  parámetros. */}
              <Route path="economia-publica-optimizada" element={<ModeloSocioeconomico />} />
              <Route path="modelo-socioeconomico" element={<AEconomiaPublica />} />
              {/* Arquitectura: el mundo 3D editable de la Comunidad Circular Humana
                  (2026-11-05, Eugenio). Herramienta a pantalla completa, sin
                  cuenta y fuera del Layout, como el calendario. */}
              <Route path="arquitectura" element={<Arquitectura />} />
              {/* VISIÓN IDEAL DE LOS 12 SECTORES (2026-11-15, Eugenio: «publica esta web
                  en humanity.wiki con la url de /vision»). A self-contained static site in
                  `public/vision/`; the server answers `/vision` with `/vision/` itself.
                  This route only catches in-app navigation to `/vision`: old roadmap
                  links with `?pestana=` go to `/hoja-de-ruta`, everything else reloads
                  into the static site. */}
              <Route path="vision" element={<AVisionIdeal />} />
              <Route path="formulario/:token" element={<FormularioPublico />} />
              {/* Seguir un pedido en el dominio principal (2026-10-18). Los
                  WhatsApp de compra ya enlazaban `humanity.wiki/pedido?codigo=…`
                  y esta ruta sólo existía en el subdominio de cada tienda. */}
              <Route path="pedido" element={<MiPedido />} />
              {/* LA HUMANIDAD, PARTE FIJA DE LA PLATAFORMA (2026-11-05, Eugenio:
                  la reestructuración). Las vistas de los temas de la humanidad
                  —círculo, pirámide, sociedad, flujo— que vivían en la portada
                  de luzhumanidad.com, ahora en `humanity.wiki/humanidad`.
                  Luz & Humanidad queda como el laboratorio de proyectos. */}
              <Route path="humanidad" element={<LaHumanidad />} />
              {/* POLÍTICA (2026-11-24, Eugenio): las cinco herramientas de política en tarjetas,
                  la misma página que luzhumanidad.com/politica. */}
              <Route path="politica" element={<LaPolitica />} />
              <Route path=":arroba/:slug" element={<PaginaPublica />} />
              {/* Y sus subpáginas: `/@quien/p/:id`, también fuera del Layout. */}
              <Route path=":arroba/p/:id" element={<SubpaginaEnCasa />} />
              <Route path=":arroba/buscar" element={<BuscadorEnCasa />} />
              {/* La dirección legible de una ficha: `/@quien/powerbanks/anker-737` (SEO R2). */}
              <Route path=":arroba/:categoria/:ficha" element={<RutaEnCasa />} />
              <Route path=":arroba/:categoria/:sub/:ficha" element={<RutaEnCasa />} />
              {/* La página propia de una base de datos: con o sin el arroba. */}
              <Route path=":arroba/bd/:tablaId" element={<BaseDatosEnCasa />} />
              <Route path=":arroba/bd/:tablaId/:slug" element={<BaseDatosEnCasa />} />
              <Route path="bd/:tablaId" element={<BaseDatosEnCasa />} />
              <Route path="bd/:tablaId/:slug" element={<BaseDatosEnCasa />} />

              {/* LA MISMA PÁGINA, POR LA PUERTA CORTA. En
                  `claude-dos.humanity.wiki/mi-pagina` el nombre viaja en el
                  `Host` y el camino tiene un solo tramo, así que la ruta de
                  arriba no la coge. Esta solo existe cuando de verdad estamos
                  en el espacio de alguien: en `humanity.wiki` no se declara, y
                  por tanto no puede tapar ninguna de las 40 rutas de un tramo
                  que ya existen. */}
              {/* Los tres proveedores de datos envuelven SOLO el Layout, no la
                  aplicacion entera. Estaban arriba del todo, y eso hacia que
                  quien abria una pagina compartida —sin cuenta, a leer un
                  texto— disparase las OCHO cargas del taller: territorios,
                  objetivos, retos, soluciones, proyectos, organizaciones,
                  causas e indicadores. Medido el 2026-08-22 en esta misma
                  pantalla. Un lector no pide el almacen entero para leer una
                  pagina. */}
              <Route path="/" element={
                <DataProvider>
                  <EditProvider>
                    <DesignProvider>
                      {/* LOS TEXTOS EDITABLES POR UN ADMINISTRADOR (2026-08-22).
                          El Programador 1 escribió el proveedor, el componente,
                          la tabla y las rutas, y verificó las rutas — pero el
                          proveedor no llegó a enchufarse a la aplicación, así
                          que la pieza estaba publicada y muerta. Se ve al ir a
                          usarla, no al escribirla, y por eso lo enchufa quien
                          llegó después. Va DENTRO de `AuthProvider` (mira si
                          eres administrador para enseñar el lápiz) y FUERA de
                          `Layout`, que es quien pinta las páginas. */}
                      <TextosProvider>
                        <Layout />
                      </TextosProvider>
                    </DesignProvider>
                  </EditProvider>
                </DataProvider>
              }>
                {/* Fase 11: los Grafos de Conocimiento son el nuevo inicio;
                    el mapa conserva su ruta /mapa (enlazada en el menú). */}
                {/* La portada presenta las TRES formas de ver (2026-08-06).
                    La Red de Datos (antes «Grafos») vive en /red. */}
                {/* LA PORTADA ES PUBLICACIONES (2026-08-21, Eugenio: «la
                    página de publicaciones será a partir de ahora la página de
                    inicio»). Antes la raíz era `Entrada`, que a quien no había
                    entrado le mandaba directo a /login: la plataforma no
                    enseñaba nada antes de pedir la cuenta. Ahora lo primero
                    que se ve es lo que la gente ha publicado. */}
                {/* LA PORTADA DEPENDE DE SI TIENES CUENTA (2026-08-23).
                    Sin sesión, el muro no significa nada: publicaciones sueltas
                    de gente que no conoces y un botón «Crear» que no puedes
                    pulsar. Con sesión, ese muro ES la aplicación. Así que la
                    misma dirección enseña dos cosas distintas — y es lo
                    correcto: «/» significa «lo primero que te interesa», y eso
                    cambia según quién seas. */}
                <Route index element={<Inicio />} />
                <Route path="entrada" element={<Entrada />} />
                {/* ESQUEMAS (2026-08-20, Eugenio: «llámalo Esquemas, y unifica
                    todo para ese mismo nombre»). Un lienzo, un grafo y la red
                    de datos eran la misma fila de la base de datos dibujada de
                    tres maneras; ahora se llaman igual. Las direcciones viejas
                    redirigen, así que ningún enlace guardado se rompe. */}
                <Route path="esquemas" element={<Esquemas />} />
                <Route path="red" element={<Grafos />} />
                <Route path="grafos" element={<Navigate to="/esquemas" replace />} />
                <Route path="base-de-datos" element={<BaseDeDatos />} />
                <Route path="archivos" element={<Archivos />} />
                <Route path="mi-conocimiento" element={<MiConocimiento />} />
                <Route
                  path="juego"
                  element={
                    <Suspense fallback={<div className="h-full flex items-center justify-center text-sm text-slate-400 animate-pulse">Cargando el Visor 3D…</div>}>
                      <JuegoVital />
                    </Suspense>
                  }
                />
                {/* «Visión y hoja de ruta» moved here on 2026-11-15: `/vision` is now
                    the 12-sector ideal-vision site (see AVisionIdeal above). */}
                <Route path="hoja-de-ruta" element={<Vision />} />
                {/* Los debates NO son páginas de información: son la
                    plataforma. Por eso van aquí y no en `paginasInfo.ts`, que
                    es la lista de lo que EXPLICA la plataforma. */}
                <Route path="debates" element={<Debates />} />
                <Route path="plantillas/humanidad-wiki" element={<PlantillaHumanidad />} />
                <Route path="debates/:slug" element={<Debate />} />

                {/* LAS PÁGINAS DE LA «i», DESDE SU LISTA (2026-08-22). Añadir
                    una es una línea en `src/paginasInfo.ts` y ningún cambio
                    aquí — que es lo que evita cuatro PRs sobre este fichero la
                    misma tarde. Las que ya tenían ruta propia (vision,
                    sobre-red-humana) no traen componente y no se montan dos
                    veces. */}
                {PAGINAS_INFO.filter(p => p.componente).map(p => {
                  const Pagina = p.componente!;
                  return <Route key={p.ruta} path={p.ruta} element={<Pagina />} />;
                })}
                {/* Explorar, temas y objetivos llevan a la página Humanidad Wiki cuando
                    está publicada (2026-10-18, fase 3); si no, lo de siempre. */}
                <Route path="explorar" element={<HaciaHumanidadWiki respaldo={<Explorar />} />} />
                {/* Atajo, no una página aparte: si fuera <Explorar mias /> el cambio
                    de ruta desmontaría el componente y perdería la carpeta abierta
                    al tocar el interruptor De la Humanidad/Mías (2026-08-08). */}
                <Route path="mis-publicaciones" element={<Navigate to="/explorar?mias=1" replace />} />
                <Route path="carpetas" element={<Carpetas />} />
                <Route path="proyectos" element={<ProyectoACarpeta />} />
                <Route path="tareas" element={<Tareas />} />
                <Route path="hormiguero" element={<Hormiguero />} />
                <Route path="buscar" element={<Buscar />} />
                <Route path="busqueda" element={<BusquedaAvanzada />} />
                <Route path="desarrolladores" element={<Desarrolladores />} />
                <Route path="comercio" element={<Comercio />} />
                <Route path="tablas" element={<Tablas />} />
                <Route path="preferencias" element={<Preferencias />} />
                <Route path="ia" element={<IA />} />
                <Route path="calendario" element={<Calendario />} />
                <Route path="competiciones" element={<Competiciones />} />
                <Route path="mis-videos" element={<MisVideos />} />
                <Route path="personas" element={<Personas />} />
                <Route path="paginas" element={<Paginas />} />
                <Route path="mensajes" element={<Mensajes />} />
                <Route path="telefono" element={<Telefono />} />
                {/* Una persona de TU mundo: su ficha y vuestra conversación, sin
                    cargar el Mundo 3D entero (Eugenio, 2026-08-20). */}
                <Route path="persona/:id" element={<Persona />} />
                <Route path="carpetas/:slug" element={<Carpeta />} />
                <Route path="proyectos/:slug" element={<ProyectoACarpeta />} />
                {/* /paginas/nuevo?prompt=… genera con la IA en directo;
                    /paginas/:id abre uno guardado. */}
                {/* El editor de documentos y el de páginas son EL MISMO
                    (Eugenio, 2026-08-20: «se fusiona con el builder de páginas,
                    que son lo mismo a partir de ahora»), así que vive donde
                    dice lo que es. */}
                <Route path="paginas/:id" element={<Documento />} />
                {/* Los miembros de una página publicada (carril acceso). */}
                <Route path="paginas/:id/miembros" element={<MiembrosSitio />} />
                <Route path="paginas/:id/formularios" element={<FormulariosSitio />} />
                <Route path="documentos/:id" element={<RedirigirPagina />} />
                <Route path="presentaciones/:id" element={<Presentacion />} />
                <Route path="esquemas/:slug" element={<GrafoCanvas />} />
                <Route path="grafos/:slug" element={<RedirigirEsquema />} />
                <Route path="lienzos" element={<Navigate to="/esquemas" replace />} />
                <Route path="retos-vistas/:id" element={<RetoVistas />} />
                <Route path="mis-mapas" element={<Mapas />} />
                {/* «Mapas» es la herramienta: qué puedes crear y los de la comunidad
                    (2026-10-18). El Mapa de Indicadores es un proyecto: vive en `/mapa`
                    y, como bloque, en la página Humanidad Wiki. */}
                <Route path="mapas" element={<MapasPortada />} />
                <Route path="mapas/:slug" element={<UserMapa />} />
                <Route path="incendios-espana-mapa" element={<IncendiosMapa />} />
                <Route path="territorios/:id" element={<TerritoryProfile />} />
                <Route path="retos/:id" element={<ChallengeProfile />} />
                <Route path="soluciones/:id" element={<SolutionProfile />} />
                                <Route path="objetivos/:id" element={<ObjectiveDetail />} />
                <Route path="objetivos" element={<HaciaHumanidadWiki respaldo={<Objectives />} />} />
                <Route path="temas" element={<HaciaHumanidadWiki respaldo={<Objectives />} />} />
                {/* La página de un subtema del menú (prog8, 2026-08-25). */}
                {/* Todo lo tuyo, o todo lo público, sobre un tema (2026-10-05). */}
                <Route path="temas/:id/contenido" element={<FeedTema />} />
                <Route path="temas/:id" element={<Tema />} />
                <Route path="mercado" element={<Mercado />} />
                <Route path="panel-financiero" element={<PanelFinanciero />} />
                <Route path="muro" element={<Muro />} />
                <Route path="personas/:id" element={<PersonaPublica />} />
                <Route path="indicadores/:id" element={<IndicatorDetail />} />
                <Route path="indicadores" element={<Indicators />} />
                <Route path="retos" element={<Challenges />} />
                <Route path="soluciones" element={<Solutions />} />
                <Route path="territorios" element={<Territories />} />
                {/* Las iniciativas vivían en /proyectos hasta que los proyectos
                    tipo Trello ocuparon esa ruta (2026-08-08) y las dejaron
                    inalcanzables. La tabla se llama `initiatives` desde hace
                    tiempo, así que la URL pasa a decir lo mismo. */}
                <Route path="iniciativas" element={<Projects />} />
                <Route path="organizaciones" element={<Organizations />} />
                <Route path="iniciativas/:id" element={<ProjectProfile />} />
                <Route path="organizaciones/:id" element={<OrganizationProfile />} />
            <Route path="mapa" element={<MapPage />} />
                <Route path="login" element={<Login />} />
                <Route path="restablecer" element={<Restablecer />} />
                <Route path="configuracion" element={<Configuracion />} />
                <Route path="admin/design" element={<AdminDesign />} />
                <Route path="admin/usuarios" element={<AdminUsuarios />} />
                <Route path="sobre-red-humana" element={<AboutRoot />} />
                <Route path="hazte-socio" element={<HazteSocio />} />
                <Route path="socio-confirmacion" element={<SocioConfirmacion />} />

                {/* LA ULTIMA, Y A PROPOSITO. Se queda con todo lo que ninguna
                    otra ha cogido. Sin ella, una direccion mal escrita deja la
                    pantalla en blanco, y una pantalla en blanco no dice «no
                    existe»: dice «se ha roto». */}
                <Route path="*" element={<NoEncontrada />} />
              </Route>
            </Routes>
            </Suspense>
          </BrowserRouter>
    </AuthProvider>
    </SettingsProvider>
  );
}
