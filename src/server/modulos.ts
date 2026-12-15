// ============================================================================
// LA LISTA DE MÓDULOS (2026-08-22)
// ============================================================================
// Registrar un módulo era **una reserva de `server.ts`**. En una sola hora ese
// fichero tuvo tres reservas seguidas —prog5, prog1 y prog2— por tres cosas
// que no se tocaban entre sí, y antes de eso alguien tuvo que colgar
// `/api/herramientas` de `publicar.ts`, donde no le corresponde, solo para no
// entrar. Eso no es disciplina: es una cola disfrazada de norma.
//
// Y encima `server.ts` está congelado (prohibición 8 del `CLAUDE.md` de la
// raíz), pero todo el mundo escribía en él igual, porque era el único sitio
// donde se podía enchufar un módulo. Una prohibición que hay que saltarse para
// trabajar deja de proteger nada.
//
// Ahora los módulos viven aquí. **Añadir uno es una línea en esta lista**, en
// la PR de quien lo escribe, sin reservar nada de nadie.
//
// ── EL ORDEN DE ESTA LISTA ES COMPORTAMIENTO, NO ESTILO ────────────────────
// En Express, montar antes o después cambia lo que pasa. Hoy mismo costó un
// 403 con una sesión de nivel 4 perfectamente válida: la ruta se registraba
// antes de que `registerAuthRoutes` hubiera instalado `req.user`, así que para
// ella no había nadie identificado.
//
// Por eso esta lista **no se ordena alfabéticamente y no se reordena por
// gusto**. Se añade al final del grupo que corresponda. Donde hay una
// dependencia de verdad, está escrita al lado — que es mejor que vivir en la
// cabeza de quien lo montó.
//
// ── LO QUE NO ESTÁ AQUÍ, Y POR QUÉ ─────────────────────────────────────────
// `registerAuthRoutes` se queda en `server.ts`: instala el middleware del que
// dependen todos los demás, así que no es un elemento de la lista, es la
// condición para que la lista funcione. Y el cronómetro de la medición se monta
// aún antes, porque mide el tiempo que espera quien pide.
import type { Express } from 'express';
import { registrarVoz } from './voz.js';
import { registrarVaciadoCuentas } from './vaciarCuentas.js';

import { registrarGuardia } from './seguridad/guardia.js';
import { registrarSelladoAutomatico } from './seguridad/selladoAutomatico.js';
import { registrarTransparencia } from './seguridad/transparencia.js';
import { registrarAnclajeAutomatico } from './seguridad/anclaje.js';
import { registerMedicionRoutes } from './medicion.js';
import { registerGraphRoutes } from './graph.js';
import { registerSocialRoutes } from './social.js';
import { registerBloqueosRoutes } from './bloqueos.js';
import { registerAIRoutes } from './ai/assistant.js';
import { registerKnowledgeRoutes } from './knowledge.js';
import { registerUploadRoutes } from './uploads.js';
import { registerRoadmapRoutes } from './roadmap.js';
import { registerJuegoRoutes } from './juego.js';
import { registerNavegadorRoutes } from './navegador.js';
import { registerArchivosRoutes } from './archivos.js';
import { registerArchivoRoutes } from './archivo.js';
import { registerIncidenciasRoutes } from './incidencias.js';
import { registerBdRoutes } from './bd.js';
import { registrarContribuir, identidadDeContribuidor } from './contribuir.js';
import { registrarPerfil } from './perfil.js';
import { registrarMapaWeb } from './mapaWeb.js';
import { registrarCreaciones } from './creaciones.js';
import { registrarRutaRelaciones } from './rutaRelaciones.js';
import { registrarVaciado } from './cacheCorta.js';
import { registrarPlantillaFicha } from './bd/plantillaFicha.js';
import { registerPublicarRoutes } from './publicar.js';
import { registerHerramientasRoutes } from './herramientas.js';
import { registerDominiosRoutes } from './dominios.js';
import { registrarTraducciones } from './traducciones.js';
import { registrarSitios } from './sitios.js';
import { registrarBuscadorSitio } from './buscadorSitio.js';
import { registrarRutasFila } from './rutasFila.js';
import { registrarSeoSitio } from './seoSitio.js';
import { registrarSeoEscaparate } from './seoEscaparate.js';
import { registrarPaginasEscaparate } from './paginasEscaparate.js';
import { registrarIndexNow } from './indexNow.js';
import { registerBuscadorRoutes } from './buscador.js';
import { registrarRepublicar } from './republicar.js';
import { registrarFuente } from './fuente.js';
import { registrarTemas } from './temas.js';
import { registrarTronco } from './tronco.js';
import { registrarAgregador } from './agregador.js';
import { registrarFeedTema } from './feedTema.js';
import { registrarRamas } from './ramas.js';
import { registrarGaleria } from './galeria.js';
import { registrarCompartir } from './compartir.js';
import { registerNavegadorRemotoRoutes } from './navegadorRemoto.js';
import { registerFinanzasRoutes } from './finanzas.js';
import { registerYoutubeRoutes } from './youtube.js';
import { registerSpotifyRoutes } from './spotify.js';
import { registerStripeRoutes } from './stripe.js';
import { registerPuntosRoutes } from './puntos.js';
import { registerGastoRoutes } from './gasto.js';
import { registerDocumentosRoutes } from './documentos.js';
import { registrarEdicionPaginas } from './edicionPaginas.js';
import { registrarColab } from './colabServidor.js';
import { registrarPermisos } from './permisos.js';
import { registrarPeticionActual } from './peticionActual.js';
import { registrarMiembros } from './miembros.js';
import { registrarValoraciones } from './valoraciones.js';
import { registrarConsola } from './consola.js';
import { registrarOptimizacion } from './optimizacion.js';
import { registrarComentarios } from './comentarios.js';
import { registrarVersiones } from './versiones.js';
import { registrarSeguir } from './seguir.js';
import { registrarEstadisticas } from './estadisticas.js';
import { registerMenuRoutes } from './menu.js';
import { registerMensajesRoutes } from './mensajes.js';
import { registerCalendarioRoutes } from './calendario.js';
import { registerCalendarioArteRoutes } from './calendarioArte.js';
import { registerAeromovilRoutes } from './aeromovil.js';
import { registrarFichasAeromovil } from './aeromovilFichas.js';
import { registrarAdjuntosAeromovil } from './aeromovilAdjuntos.js';
import { registrarExpedienteAeromovil } from './aeromovilExpediente.js';
import { registerConcienciaRoutes } from './conciencia.js';
import { registrarPiramides } from './piramides.js';
import { registrarAlberche } from './alberche.js';
import { registrarUtilidadPublica } from './utilidadPublica.js';
import { registrarContabilidad } from './contabilidad/index.js';
import { registerBuzonProyectosRoutes } from './buzonProyectos.js';
import { registerPersonasRoutes } from './personas.js';
import { registerGuardarRoutes } from './guardar.js';
import { registerVeracidadRoutes } from './veracidad.js';
import { registerAgendaRoutes } from './agenda.js';
import { registerGoogleRoutes } from './google.js';
import { registerMisVideosRoutes } from './misVideos.js';
import { registerContactosGoogleRoutes } from './contactosGoogle.js';
import { registerCalendarioGoogleRoutes } from './calendarioGoogle.js';
import { registerTelecomRoutes } from './telecom.js';
import { registerTextosRoutes } from './textos.js';
import { registerRellenarPorChatRoutes } from './rellenarPorChat.js';
import { registrarEspacio } from './espacio.js';
import { registrarApiPublica } from './apiPublica.js';
import { registrarWebhooks } from './webhooks.js';
import { registrarPedidoGestionadoRutas } from './pedidoGestionado.js';
import { registrarOfertas } from './ofertas.js';
import { registrarSoporte } from './soporte.js';
import { registrarExpertos } from './expertos.js';
import { registrarFormulariosSitio } from './formulariosSitio.js';
import { registrarFiguras } from './figuras.js';
import { registrarPrestamos } from './prestamos.js';
import { registrarPlanificador } from './planificador.js';
import { registrarRedIntercambio } from './redIntercambio.js';
import { registrarRedes } from './redes.js';

/**
 * Un módulo de la API.
 *
 * `nota` no es adorno: es donde se dice **por qué está donde está**, si es que
 * el sitio importa. Si no dice nada, es que da igual y se puede mover.
 */
export type Modulo = {
  nombre: string;
  montar: (app: Express, db: any) => void;
  nota?: string;
};

export const MODULOS: Modulo[] = [
  {
    nombre: 'seguridad/guardia',
    montar: app => registrarGuardia(app),
    nota: 'EL PRIMERO DE LA LISTA, y aquí el orden importa más que en ningún otro sitio: '
        + 'mira TODAS las escrituras de la API contra la tabla de permisos, así que un módulo '
        + 'montado antes que él quedaría fuera de la comprobación sin que nadie lo notara. '
        + 'Va después de `registerAuthRoutes` como todos —necesita `req.user` para saber el nivel— '
        + 'y arranca en modo avisar: anota lo que habría rechazado y no rechaza nada. '
        + 'Se enciende con SEGURIDAD_MODO=exigir, sin desplegar. Ver src/server/seguridad/CLAUDE.md.',
  },
  // Delante de las demás rutas: traduce lo que sale de las rutas de las tablas y los sitios hacia el dominio en otro idioma.
  { nombre: 'traducciones', montar: (app, db) => registrarTraducciones(app, db) },

  {
    nombre: 'seguridad/transparencia',
    montar: (app, db) => registrarTransparencia(app, db),
    nota: 'DESPUÉS del guardián y ANTES que todo lo demás, y aquí el orden vuelve a ser '
        + 'comportamiento: cierra `GET /api/db/tables/:name` para un puñado de tablas que son '
        + 'de las personas y no nuestras, y para eso tiene que llegar antes que la ruta de '
        + '`server.ts` que las serviría. Lo que sí se permite, lo anota en el registro sellado. '
        + 'No decide permisos: eso lo hacen las rutas.',
  },

  {
    nombre: 'seguridad/anclaje',
    montar: (app, db) => registrarAnclajeAutomatico(app, db),
    nota: 'No registra rutas: publica una vez al día, FUERA de aquí, el resumen de lo anotado en el '
        + 'registro sellado. Es lo que convierte «verificable por nosotros» en «verificable por '
        + 'cualquiera», y lo único que sale son 32 bytes. El sitio en la lista da igual; está aquí '
        + 'para que se vea que existe.',
  },

  {
    nombre: 'seguridad/sellado',
    montar: (app, db) => registrarSelladoAutomatico(app, db),
    nota: 'No registra ninguna ruta: vacía cada dos minutos el buzón de cambios que llenan los '
        + 'disparadores de la base de datos, encadenando y firmando. Sale JUNTO con esos disparadores '
        + 'a propósito: ponerlos sin nada que vacíe el buzón es un grifo con el desagüe tapado. '
        + 'El sitio en la lista da igual; está aquí para que se vea que existe.',
  },

  {
    nombre: 'medicion',
    montar: (app, db) => registerMedicionRoutes(app, db),
    nota: 'DESPUÉS de la autenticación: comprueba que quien mira es administrador, '
        + 'y `req.user` lo instala `registerAuthRoutes`. El cronómetro se monta antes, en `server.ts`.',
  },

  // Grafo de conocimiento, red social y mercado (fases 3-5). Van después de la
  // autenticación porque dependen de `req.user` para los niveles de rol.
  {
    nombre: 'cache-corta',
    montar: app => registrarVaciado(app),
    nota: 'ANTES de cualquier ruta: toda escritura vacía la memoria corta de lecturas públicas (`cacheCorta.ts`).',
  },
  {
    nombre: 'peticion-actual',
    montar: app => registrarPeticionActual(app),
    nota: 'ANTES de cualquier ruta: deja la petición a mano para quien no la recibe '
        + '(`tablaVisible`, que `bd.ts` llama sin ella). Un módulo montado antes no la tendría.',
  },
  {
    nombre: 'miembros',
    montar: (app, db) => registrarMiembros(app, db),
    nota: 'Miembros de los sitios publicados (carril acceso). ANTES de social, knowledge, publicar '
        + 'y stripe, y aquí el orden es comportamiento: instala `identidadDeSitio`, que convierte la '
        + 'sesión de un sitio en `req.user` para una lista cerrada de rutas (comentar, favoritos, '
        + 'comprar). Montado después, esas rutas ya habrían contestado «inicia sesión».',
  },
  {
    nombre: 'contribuir-identidad',
    montar: (app, db) => app.use(identidadDeContribuidor(db)),
    nota: 'Justo después de «miembros» y ANTES de las subidas: `POST /api/uploads?contribuir=<página>` con la sesión '
        + 'de miembro de quien puede añadir entradas en esa página (ver `contribuir.ts`).',
  },

  {
    nombre: 'api-publica',
    montar: (app, db) => registrarApiPublica(app, db),
    nota: 'La API pública /api/v1 con claves (#24). ANTES de las rutas de bases de datos: para leer filas '
        + 'reescribe la dirección hacia `/api/bd/tablas/:id` y esa ruta tiene que montarse DESPUÉS (Express '
        + 'solo busca hacia delante). Va tras `miembros` y sobrescribe `req.user` con el de la clave.',
  },
  { nombre: 'webhooks', montar: (app, db) => registrarWebhooks(app, db), nota: 'Webhooks salientes firmados y su cola de reintentos (#24).' },
  { nombre: 'graph', montar: (app, db) => registerGraphRoutes(app, db) },
  { nombre: 'social', montar: (app, db) => registerSocialRoutes(app, db) },

  {
    nombre: 'bloqueos',
    montar: app => registerBloqueosRoutes(app),
    nota: 'Bloquear a una persona: último requisito de la App Store que dependía de nosotros. '
        + 'Va DESPUÉS de `social`, que es donde vive seguir a alguien — bloquear rompe el '
        + 'seguimiento, y eso lo hace un disparador de la base de datos (migración 0091), no este '
        + 'módulo. La regla de quién ve a quién tampoco está aquí: es la función SQL '
        + '`bloqueado_entre(a, b)`, para que las consultas que filtran digan todas lo mismo en vez '
        + 'de repetir cinco veces un NOT IN que se olvida en el sexto sitio.',
  },

  // Grafos de conocimiento (fase 11) y todo lo que se apoya en ellos.
  { nombre: 'knowledge', montar: (app, db) => registerKnowledgeRoutes(app, db) },
  { nombre: 'uploads', montar: (app, db) => registerUploadRoutes(app, db) },
  { nombre: 'roadmap', montar: (app, db) => registerRoadmapRoutes(app, db) },
  { nombre: 'juego', montar: (app, db) => registerJuegoRoutes(app, db) },
  { nombre: 'navegador', montar: app => registerNavegadorRoutes(app) },
  { nombre: 'archivos', montar: (app, db) => registerArchivosRoutes(app, db) },
  // Estaba colgado de `publicar` porque `server.ts` no se podía tocar. Vuelve
  // aquí el mismo día que existe esta lista: un apaño que funciona es el que
  // se queda diez meses, y el peligro no es que falle, es que nadie recuerde
  // por qué está donde está.
  { nombre: 'herramientas', montar: (app, db) => registerHerramientasRoutes(app, db) },
  // Dominios propios. Lleva la ruta que Caddy consulta ANTES de emitir un
  // certificado, así que si este módulo no monta, nadie puede estrenar un
  // dominio nuevo — pero los que ya tienen certificado siguen funcionando.
  { nombre: 'dominios', montar: (app, db) => registerDominiosRoutes(app, db) },
  // Rellenar bases de datos hablando, con la IA de la casa (sin coste).
  { nombre: 'datos-chat', montar: (app, db) => registerRellenarPorChatRoutes(app, db) },
  // Los sitios publicados: subpáginas visibles por herencia, la vista previa
  // al compartir escrita en el HTML, y robots/sitemap de cada dominio. Tiene
  // que ir antes que el comodín de la aplicación (que está en `server.ts`,
  // después de todos los módulos), porque escribe el HTML de las direcciones
  // de páginas publicadas. Si no monta, las páginas se siguen viendo: sólo
  // se pierde la vista previa y las subpáginas públicas.
  { nombre: 'sitios', montar: (app, db) => registrarSitios(app, db) },
  // El buscador de cada sitio publicado (Wikiproducts, 2026-10-18).
  { nombre: 'buscadorSitio', montar: (app, db) => registrarBuscadorSitio(app, db) },
  { nombre: 'rutasFila', montar: (app, db) => registrarRutasFila(app, db) },
  { nombre: 'seoSitio', montar: () => registrarSeoSitio() },
  { nombre: 'indexNow', montar: (app, db) => registrarIndexNow(app, db) },
  // La consola de la cadena de valor de una web: sólo para quien gestiona la página y sólo desde humanity.wiki.
  { nombre: 'consola', montar: (app, db) => registrarConsola(app, db) },
  // Optimización web de una página publicada: medición real, recomendaciones e indexación (solo quien edita).
  { nombre: 'optimizacion', montar: (app, db) => registrarOptimizacion(app, db) },
  { nombre: 'buscador', montar: (app, db) => registerBuscadorRoutes(app, db) },
  { nombre: 'republicar', montar: (app, db) => registrarRepublicar(app, db) },
  { nombre: 'fuente', montar: (app, db) => registrarFuente(app, db) },
  { nombre: 'temas', montar: (app, db) => registrarTemas(app, db) },
  // El tronco del conocimiento: raíz → ramas → los quince. Va justo detrás de
  // `temas` porque son las dos mitades del mismo árbol —arriba lo que decide
  // la casa, abajo lo que propone la gente— y sus rutas no se rozan:
  // `/api/tronco/…` contra `/api/temas/…`. Si este módulo no monta, el árbol
  // no se dibuja y la rueda sigue funcionando: son dos vistas, no una encima
  // de otra.
  { nombre: 'tronco', montar: (app, db) => registrarTronco(app, db) },
  // Va DESPUÉS de `temas`: lee el árbol que aquel crea. Sus rutas cuelgan de
  // `/api/agregador/…` y no de `/api/temas/…` a propósito — `/api/temas/:objetivo`
  // es un comodín de un segmento y cualquier ruta nueva ahí se le puede colar.
  { nombre: 'agregador', montar: (app, db) => registrarAgregador(app, db) },
  // El feed de un tema: lo tuyo o lo público de todos sobre «movilidad» (2026-10-05).
  { nombre: 'feed-tema', montar: (app, db) => registrarFeedTema(app, db) },
  // Las ramas de un proyecto. Cuelgan de `/api/proyectos/:id/ramas`, que es
  // una ruta más específica que cualquiera de las de `proyectos`, así que el
  // orden entre las dos da igual — pero se monta después por costumbre: lo
  // que depende de otra cosa, detrás.
  { nombre: 'ramas', montar: (app, db) => registrarRamas(app, db) },
  { nombre: 'galeria', montar: (app, db) => registrarGaleria(app, db) },
  // La cajita de compartir, común a páginas y proyectos. Va DESPUÉS de
  // `dominios`, que sigue sirviendo lo suyo: las dos leen la misma tabla y
  // ninguna se pisa las rutas — `/api/compartir/…` contra `/api/dominios/…`.
  { nombre: 'compartir', montar: (app, db) => registrarCompartir(app, db) },
  { nombre: 'archivo', montar: (app, db) => registerArchivoRoutes(app, db) },
  { nombre: 'incidencias', montar: (app, db) => registerIncidenciasRoutes(app, db) },
  { nombre: 'bd', montar: (app, db) => registerBdRoutes(app, db) },
  { nombre: 'contribuir', montar: (app, db) => registrarContribuir(app, db), nota: 'Añadir entradas desde la página publicada (2026-10-20). DESPUÉS de «bd»: usa `bdInterno.crearFila`/`escribirCeldas`.' },
  { nombre: 'perfil', montar: (app, db) => registrarPerfil(app, db), nota: 'El perfil de una persona (fila de «Personas» con página): datos, áreas y editar el suyo (2026-10-26).' },
  { nombre: 'mapa-web', montar: (app, db) => registrarMapaWeb(app, db), nota: 'El mapa web del pie de un sitio: portada y páginas del menú con lo que cuelga de ellas (2026-10-26).' },
  { nombre: 'creaciones', montar: (app, db) => registrarCreaciones(app, db), nota: 'Las creaciones publicadas, para la portada de Humanity.Wiki (2026-11-05).' },
  { nombre: 'ruta-relaciones', montar: (app, db) => registrarRutaRelaciones(app, db), nota: 'La ruta de una entrada subiendo por sus relaciones de un solo valor hasta la portada (2026-10-26).' },
  {
    nombre: 'bd/plantillaFicha',
    montar: (app, db) => registrarPlantillaFicha(app, db),
    nota: 'DESPUÉS de «bd»: lee las tablas con `bdInterno.leerTabla`, que rellena registerBdRoutes. '
        + 'Fichas de producto de Wikiproducts: plantilla por base de datos y procedencia de cada dato.',
  },
  // Community ratings per criterion (Wikiproducts W4). After `bd`: it asks `bdInterno` who may read a table.
  { nombre: 'valoraciones', montar: (app, db) => registrarValoraciones(app, db) },
  { nombre: 'publicar', montar: (app, db) => registerPublicarRoutes(app, db) },
  { nombre: 'navegadorRemoto', montar: app => registerNavegadorRemotoRoutes(app) },
  { nombre: 'finanzas', montar: (app, db) => registerFinanzasRoutes(app, db) },
  { nombre: 'youtube', montar: (app, db) => registerYoutubeRoutes(app, db) },
  { nombre: 'spotify', montar: (app, db) => registerSpotifyRoutes(app, db) },

  {
    nombre: 'ai',
    montar: (app, db) => registerAIRoutes(app, db),
    nota: 'Se enruta siempre. Sin ANTHROPIC_API_KEY responde 503 con un mensaje claro, '
        + 'en vez de fallar de forma opaca.',
  },

  // Economía y mercado (fase 6): Connect, checkout embebido, apoyo a creadores
  // y reembolsos. Convive con el flujo de socios que sigue en `server.ts`.
  { nombre: 'stripe', montar: (app, db) => registerStripeRoutes(app, db) },
  { nombre: 'puntos', montar: (app, db) => registerPuntosRoutes(app, db) },
  { nombre: 'gasto', montar: (app, db) => registerGastoRoutes(app, db) },
  { nombre: 'documentos', montar: (app, db) => registerDocumentosRoutes(app, db) },
  { nombre: 'edicionPaginas', montar: (app, db) => registrarEdicionPaginas(app, db) },
  {
    nombre: 'colab',
    montar: (app, db) => registrarColab(app, db),
    nota: 'Edición simultánea con Yjs: WebSocket `/api/colab/:id` (se engancha a `app.listen`, sin tocar '
        + '`server.ts`) y `/api/colab/:id/estado`. Ver la cabecera de `colabServidor.ts`.',
  },
  {
    nombre: 'permisos',
    montar: (app, db) => registrarPermisos(app, db),
    nota: 'Quién puede qué en una página: roles, equipos, invitaciones y herencia (#12). '
        + 'Sólo rutas bajo `/api/permisos/…` y `/api/equipos/…`; el sitio en la lista da igual.',
  },
  {
    nombre: 'comentarios',
    montar: (app, db) => registrarComentarios(app, db),
    nota: 'Hilos anclados a un trozo de texto, con respuestas, resolver y menciones (#11). Después de '
        + '`miembros`, que convierte la sesión de un sitio en `req.user` para `/api/comentarios`.',
  },
  { nombre: 'versiones', montar: (app, db) => registrarVersiones(app, db), nota: 'Historial de versiones de una página: ver, comparar y restaurar (#8).' },
  { nombre: 'seguir-paginas', montar: (app, db) => registrarSeguir(app, db), nota: 'Seguir páginas y avisar cuando cambian (#31). Misma tabla `follows`.' },
  { nombre: 'estadisticas', montar: (app, db) => registrarEstadisticas(app, db), nota: 'Visitas por día, únicos y origen, sin datos personales (migración 0139).' },
  { nombre: 'menu', montar: (app, db) => registerMenuRoutes(app, db) },
  { nombre: 'mensajes', montar: (app, db) => registerMensajesRoutes(app, db) },
  { nombre: 'calendario', montar: (app, db) => registerCalendarioRoutes(app, db) },
  {
    nombre: 'calendario-arte',
    montar: (app, db) => registerCalendarioArteRoutes(app, db),
    nota: 'Calendario Arte para la Humanidad: doce meses editables, carpeta de referencias y buzón de ideas. '
        + 'Comprueba el nivel, así que va después de la autenticación.',
  },
  {
    nombre: 'aeromovil',
    montar: (app, db) => registerAeromovilRoutes(app, db),
    nota: 'Aeromóvil Gota: buzón de comentarios de mejora que son las tareas pendientes del diseño. '
        + 'Lee req.user (opcional), así que va después de la autenticación.',
  },
  {
    nombre: 'aeromovil-fichas',
    montar: (app, db) => registrarFichasAeromovil(app, db),
    nota: 'Aeromóvil: la ficha de cada componente que se pincha en el 3D (alternativas, stock, imágenes, notas; migración 0236). '
        + 'Guardar pide ser el dueño del Aeromóvil o admin (lee req.user), así que va después de la autenticación.',
  },
  {
    nombre: 'aeromovil-adjuntos',
    montar: (app, db) => registrarAdjuntosAeromovil(app, db),
    nota: 'Aeromóvil: archivos de cada componente (presupuestos, fichas técnicas; migración 0224). '
        + 'Subir pide nivel 1 (lee req.user), así que va después de la autenticación.',
  },
  {
    nombre: 'aeromovil-expediente',
    montar: (app, db) => registrarExpedienteAeromovil(app, db),
    nota: 'Aeromóvil: expediente del fabricante del ciclo de pedales con pedaleo asistido (matriz de conformidad, ensayos, documentos; migración 0234). '
        + 'Solo el dueño o un admin (lee req.user), así que va después de la autenticación.',
  },
  {
    nombre: 'conciencia',
    montar: (app, db) => registerConcienciaRoutes(app, db),
    nota: 'Estudio sobre la conciencia: el mapa editable de la teoría sintérgica, con historial. '
        + 'Guardar pide cuenta (lee req.user), así que va después de la autenticación.',
  },
  {
    nombre: 'buzon-proyectos',
    montar: (app, db) => registerBuzonProyectosRoutes(app, db),
    nota: 'Buzón de mejoras común a las páginas de proyecto (migración 0183); el primero, el Modelo socioeconómico. '
        + 'Lee req.user (opcional), así que va después de la autenticación.',
  },
  { nombre: 'personas', montar: (app, db) => registerPersonasRoutes(app, db) },
  { nombre: 'guardar', montar: (app, db) => registerGuardarRoutes(app, db) },
  { nombre: 'veracidad', montar: (app, db) => registerVeracidadRoutes(app, db) },
  {
    nombre: 'agenda',
    montar: (app, db) => registerAgendaRoutes(app, db),
    nota: 'Rutas concretas bajo `/api/agenda/…`, nunca un comodín: un catch-all por '
        + 'delante de `telecom` apagaría los teléfonos de toda la plataforma, porque '
        + '`/api/telecom/conexion` es una respuesta que no termina nunca. '
        + 'Una de sus rutas NO mira la sesión a propósito: por ahí entra el Atajo del '
        + 'iPhone, que no tiene navegador y se identifica con su propia llave.',
  },
  {
    nombre: 'textos',
    montar: (app, db) => registerTextosRoutes(app, db),
    nota: 'Los textos de las páginas de información, editables por un administrador. '
        + 'Comprueba el nivel, así que necesita `req.user`: después de la autenticación.',
  },

  {
    nombre: 'telecom',
    montar: (app, db) => registerTelecomRoutes(app, db),
    nota: 'Mensajes en vivo, llamadas y videollamadas. DESPUÉS de la autenticación: '
        + 'todas sus rutas empiezan por «¿quién eres?». Su conexión abierta (SSE) es una '
        + 'respuesta que no termina nunca, así que cualquier cosa que capture «/api» '
        + 'entero tiene que ir después de esta línea, no antes.',
  },
  {
    nombre: 'google',
    montar: (app, db) => registerGoogleRoutes(app, db),
    nota: 'Una de sus rutas, `/api/google/vuelta`, la abre Google en el navegador de la '
        + 'persona y NO lleva sesión: se identifica con un pase firmado que viaja en el '
        + '`state`. Es a propósito y está explicado en el módulo.',
  },
  {
    nombre: 'misVideos',
    montar: (app, db) => registerMisVideosRoutes(app, db),
    nota: 'NO es `youtube`, que ya está en esta lista y es la pantalla de cine de la '
        + 'aldea. Aquella recomienda lo que no has visto; esta enseña lo que ya has '
        + 'guardado. Depende de `google` para la llave, pero no del orden: se la pide '
        + 'en cada petición, no al montarse.',
  },
  {
    nombre: 'contactosGoogle',
    montar: (app, db) => registerContactosGoogleRoutes(app, db),
    nota: 'La cuarta puerta de la agenda, con el .vcf, el Atajo del iPhone y el selector '
        + 'del navegador. Las cuatro pasan por `importarContactosDe()`: son las reglas de '
        + 'no duplicar y no pisar nombres, y no puede haber dos copias.',
  },
  {
    nombre: 'calendarioGoogle',
    montar: (app, db) => registerCalendarioGoogleRoutes(app, db),
    nota: 'El único de los tres de Google que NO guarda copia: un calendario cambia '
        + 'mientras lo miras, y una cita vieja te presenta a la hora que no es. El '
        + 'porqué está escrito en la cabecera del módulo.',
  },
  {
    nombre: 'voz',
    montar: (app, db) => registrarVoz(app, db),
    nota: 'Dictado en tiempo real (2026-10-02): el audio entra por HTTP en trozos y '
        + 'el texto sale por SSE; el websocket sólo existe hacia el transcriptor.',
  },
  {
    nombre: 'vaciar-cuentas',
    montar: (app, db) => registrarVaciadoCuentas(app, db),
    nota: 'No monta rutas: una pasada al día que vacía las cuentas que pidieron borrarse hace más '
        + 'de 15 días. Vivía en GitHub Actions y no había funcionado nunca (ver el módulo).',
  },
  { nombre: 'espacio', montar: (app, db) => registrarEspacio(app, db), nota: 'Favoritos, recientes y búsqueda avanzada del espacio de trabajo (#14, #15).' },
  { nombre: 'pedido-gestionado', montar: (app, db) => registrarPedidoGestionadoRutas(app, db), nota: 'Wikiproducts (W5): la cola de pedidos a distribuidores y el feed de ofertas para Google.' },
  { nombre: 'ofertas', montar: (app, db) => registrarOfertas(app, db), nota: 'Wikiproducts (W5): las ofertas de una ficha de producto, para el bloque «Ofertas».' },
  // Chat de ayuda de los sitios y consultas de pago con expertos (W6 de Wikiproducts).
  // Leen la sesión de miembro del sitio por su cuenta (`miembroActual`), así que no
  // dependen del orden respecto a `miembros`; el aviso de pago les llega desde `stripe.ts`.
  { nombre: 'soporte', montar: (app, db) => registrarSoporte(app, db) },
  { nombre: 'expertos', montar: (app, db) => registrarExpertos(app, db) },
  {
    nombre: 'formularios-sitio',
    montar: (app, db) => registrarFormulariosSitio(app, db),
    nota: 'Los formularios de un escaparate: «quiero colaborar» y el boletín, y el panel de quien administra la raíz '
        + '(2026-11-07, migración 0175). Sólo rutas `/api/sitio/:raiz/{formulario,mensaje,boletin…,formularios…}`, ninguna '
        + 'de un solo tramo, así que el sitio en la lista da igual; va junto al SEO del escaparate porque lee su modelo.',
  },
  {
    nombre: 'figuras-geometria',
    montar: (app, db) => registrarFiguras(app, db),
    nota: 'El test de geometría política (2026-11-19): figuras publicadas sin cuenta y su galería '
        + '(/api/figuras). Migración 0232. Escritura anónima con guardián de envíos y clave de borrado; ver src/server/figuras.ts.',
  },
  {
    nombre: 'prestamos',
    montar: (app, db) => registrarPrestamos(app, db),
    nota: 'Formalizar un préstamo desde el bloque «Formalizar préstamo» (2026-11-10, SolarCrowd, migración 0180): firma, '
        + 'justificante, contrato en PDF y copia por correo. Solo rutas `/api/prestamo/…`; el envío trae su propio tipo '
        + '(`application/x-prestamo-json`) porque el JSON global de server.ts corta en 100 kB.',
  },
  {
    nombre: 'redes',
    montar: (app, db) => registrarRedes(app, db),
    nota: 'Redes sociales de Luz & Humanidad (2026-12-12, humanity.wiki/redes): conexión con Facebook e Instagram (Meta Graph API), '
        + 'publicaciones con una versión por red, aprobación, calendario, números, aprendizajes y comunidad. Solo administración; '
        + 'rutas `/api/redes/…` y una imagen pública por versión aprobada (`/api/redes/imagen/:id.jpg`) para que Meta la descargue.',
  },
  {
    nombre: 'planificador',
    montar: (app, db) => registrarPlanificador(app, db),
    nota: 'Planificador económico de proyectos (2026-12-05, luzhumanidad.com/planificador): cada plan es una página privada '
        + '(`config.aplicacion = planificador`), su dossier para inversores otra pública con bloques «prestamo». Rutas '
        + '`/api/planificador/…`; el guardado trae su tipo (`application/x-planificador-json`) por el tope de 100 kB.',
  },
  {
    nombre: 'red-intercambio',
    montar: (app, db) => registrarRedIntercambio(app, db),
    nota: 'Red de Intercambio (2026-12-15, luzhumanidad.com/economia/red-de-intercambio): demostración con puntos de prueba '
        + '(`red_carteras`, 100 de regalo; no son los puntos de la plataforma), compras del catálogo, reventa entre personas, '
        + 'banco de tiempo, ofertas de proveedores y valores de referencia. Rutas `/api/red/…`; lee req.user.',
  },
  {
    nombre: 'piramides',
    montar: (app, db) => registrarPiramides(app, db),
    nota: 'Pirámide del amor y escalera de la consciencia (2026-12-12, luzhumanidad.com/conciencia/…): guardar su contenido en '
        + '`config.piramide` de su página. Quien puede editar la página (lee req.user), así que va después de la autenticación.',
  },
  {
    nombre: 'alberche',
    montar: (app, db) => registrarAlberche(app, db),
    nota: 'Proyecto Alberche (2026-12-13, luzhumanidad.com/alberche): guardar las notas compartidas del mapa de la finca (puntos, '
        + 'notas de cada parcela, estado de cada documento) en `config.alberche` de su página. Quien puede editar la página.',
  },
  {
    nombre: 'contabilidad',
    montar: (app, db) => registrarContabilidad(app, db),
    nota: 'La contabilidad de la asociación (2026-12-15, humanity.wiki/contabilidad, migración 0281): facturas, banco, préstamos, '
        + 'impuestos y libros. Entra una cuenta autorizada (administración o correo en `conta_accesos`) Y con el código; pone una puerta '
        + '(`app.use`) delante de todo `/api/contabilidad`, así que va después de la autenticación.',
  },
  {
    nombre: 'utilidadPublica',
    montar: (app, db) => registrarUtilidadPublica(app, db),
    nota: 'La gincana de María Roca (2026-12-15, humanity.wiki/utilidad-publica): misiones, papeles y borradores para pedir la '
        + 'utilidad pública. Entra quien sabe el código (hash en `up_ajustes`, frenado por IP) o un admin; archivos privados. Rutas `/api/utilidad-publica/…`.',
  },
  // EL ÚLTIMO A PROPÓSITO: su ampliación de la página tiene que pasar después de la
  // ficha de producto y de las valoraciones, que en un escaparate no aplican.
  { nombre: 'seoEscaparate', montar: (app, db) => registrarSeoEscaparate(app, db), nota: 'SEO de un sitio escaparate (luzhumanidad.com): títulos, descripciones, datos estructurados, sitemap y mapa del pie (2026-11-06).' },
  { nombre: 'paginasEscaparate', montar: (app, db) => registrarPaginasEscaparate(app, db), nota: 'Las páginas propias de un escaparate (Colabora, Sala de prensa, Quiénes somos, 2026-11-07): los datos de sus secciones y su <head>. DESPUÉS de seoEscaparate: su ampliación escribe encima de la de aquél.' },
];

/**
 * Monta todos, en el orden de la lista.
 *
 * Si uno revienta al montarse, **se dice cuál y se para**. Un servidor que
 * arranca con la mitad de la API en pie es peor que uno que no arranca: la
 * mitad que falta se manifiesta como 404 sueltos, y un 404 no dice que el
 * módulo no llegó a montarse.
 */
export function montarModulos(app: Express, db: any) {
  for (const m of MODULOS) {
    try {
      m.montar(app, db);
    } catch (e: any) {
      console.error(`[modulos] «${m.nombre}» no se ha podido montar:`, e?.message || e);
      throw e;
    }
  }
}
