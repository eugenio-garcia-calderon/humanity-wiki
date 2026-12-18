# 03 — Registro de Decisiones

> **Este es el archivo más importante del proyecto.** Cada decisión importante (arquitectura, modelo de datos, seguridad, diseño de producto) se añade aquí en el momento en que se toma.
>
> **Formato obligatorio:** Fecha / Problema / Opciones consideradas / Decisión tomada / Motivo / Consecuencias.
>
> **Regla innegociable: nunca se borran decisiones antiguas.** Si una decisión se revierte o cambia, se añade una **nueva entrada** que referencia a la anterior — la entrada original permanece intacta como registro histórico.

---

## 2026-08-01 — Clave secreta de Stripe hardcodeada en el código

- **Problema**: el `server.ts` exportado desde AI Studio contenía una clave secreta de Stripe **en vivo** (`sk_live_...`) hardcodeada como fallback cuando `STRIPE_SECRET_KEY` no estaba definida en el entorno.
- **Opciones consideradas**: (a) dejarla y solo advertir al usuario; (b) eliminar el fallback y exigir la variable de entorno, tras confirmar con el usuario que la clave expuesta se revoca.
- **Decisión tomada**: opción (b). Se eliminó el fallback hardcodeado; `getStripe()` ahora lee exclusivamente `process.env.STRIPE_SECRET_KEY` y lanza error si falta.
- **Motivo**: una clave secreta en vivo en un repositorio (aunque sea privado) es una vulnerabilidad crítica — permite mover dinero real y crear cargos en nombre del usuario. Se avisó al usuario antes de subir nada a GitHub y este confirmó la revocación de la clave expuesta.
- **Consecuencias**: el arranque del servidor falla explícitamente si `STRIPE_SECRET_KEY` no está en `.env`; cualquier IA futura debe asegurarse de que la variable existe en el entorno antes de probar rutas de Stripe, y **nunca** debe reintroducir un valor hardcodeado como solución rápida a ese fallo.

---

## 2026-08-01 — Motor de base de datos: PostgreSQL 17 (no 16) con PostGIS

- **Problema**: el proyecto necesita datos geoespaciales (polígonos de territorios, puntos de estaciones) con consultas espaciales eficientes.
- **Opciones consideradas**: (a) PostgreSQL 16 + PostGIS; (b) PostgreSQL 17 + PostGIS; (c) prescindir de PostGIS y guardar geometrías como JSON plano.
- **Decisión tomada**: PostgreSQL 17 + PostGIS 3.6.
- **Motivo**: Homebrew solo publica paquetes de PostGIS compatibles con PostgreSQL 17/18, no con 16 (se descubrió tras instalar 16 primero y fallar la instalación de PostGIS). Prescindir de PostGIS habría significado perder `ST_AsMVT` (vector tiles), índices espaciales y funciones de proximidad (`/api/geo/near`).
- **Consecuencias**: cualquier entorno de desarrollo nuevo debe instalar `postgresql@17` (no 16) vía Homebrew antes de instalar la extensión PostGIS. En producción (Cloud SQL u otro proveedor gestionado), verificar la misma compatibilidad de versión antes de aprovisionar.

---

## 2026-08-01 — Flujo de migraciones: `drizzle-kit generate` + `psql` manual, nunca `drizzle-kit push`

- **Problema**: aplicar cambios de esquema (`src/db/schema.ts`) a la base de datos de forma reproducible.
- **Opciones consideradas**: (a) `drizzle-kit push` (aplica el diff directamente, con prompts interactivos de confirmación); (b) `drizzle-kit generate` (genera un archivo `.sql` versionado) seguido de aplicación manual con `psql -f`.
- **Decisión tomada**: opción (b).
- **Motivo**: `drizzle-kit push` se queda colgado indefinidamente en este entorno de shell no interactivo porque espera una confirmación de teclado que nunca llega. Además, generar migraciones versionadas en `drizzle/000X_*.sql` deja un historial auditable de cambios de esquema, alineado con la filosofía de trazabilidad del proyecto.
- **Consecuencias**: todo cambio de esquema futuro debe seguir el flujo: editar `schema.ts` → `npx drizzle-kit generate` → revisar el `.sql` generado → `psql -f drizzle/000X_nombre.sql`. Ver detalle en `01_ARCHITECTURE.md` y `05_STYLE_GUIDE.md`.

---

## 2026-08-01 — Corrección de 13 violaciones de "Rules of Hooks" en páginas

- **Problema**: 13 componentes de página llamaban hooks de React (`useState`, `useEffect`, etc.) después de un `return` condicional temprano (`if (loading) return ...`), violando las reglas de hooks y causando comportamiento indefinido al cambiar el estado de carga.
- **Opciones consideradas**: (a) reordenar todos los hooks antes de cualquier `return` condicional en las 13 páginas; (b) refactorizar a un patrón de carga distinto (p. ej. Suspense).
- **Decisión tomada**: opción (a), cambio mínimo y quirúrgico.
- **Motivo**: es el fix correcto y menos invasivo; no había necesidad de introducir Suspense u otro patrón para resolver un bug de orden de hooks.
- **Consecuencias**: patrón a seguir en cualquier página nueva — todos los hooks van antes de cualquier `return` condicional, sin excepción.

---

## 2026-08-02 — Identificar indicadores/marcadores/métricas por `id`, nunca por `name`

- **Problema**: nombres como "Acceso", "Seguridad", "Calidad" se repiten en varios objetivos/indicadores distintos. Usar el nombre para iconografía o routing causaba icono equivocado o navegación al elemento incorrecto.
- **Opciones consideradas**: (a) forzar nombres únicos en toda la base de datos; (b) mantener nombres repetidos (son correctos semánticamente — "Calidad" del agua y "Calidad" de la vivienda son conceptos distintos) e indexar toda la lógica de UI por `id`.
- **Decisión tomada**: opción (b).
- **Motivo**: los nombres repetidos son válidos y deseables desde el punto de vista de producto; el problema era técnico (uso del nombre como clave), no de datos.
- **Consecuencias**: `INDICATOR_ICONS`, `MARKER_ICONS`, `METRIC_ICONS` (en `src/utils/`) están keyeados por `id`; la navegación de `Indicators.tsx` usa `indicator.id` en vez de `slugify(indicator.name)`. Cualquier mapa nuevo de icono/color/ruta por entidad de este dominio debe seguir el mismo patrón.

---

## 2026-08-02 — Duplicados en `/api/data/indicators` por falta de filtro de territorio en el JOIN

- **Problema**: el endpoint hacía `LEFT JOIN indicator_observations` sin filtrar por territorio, así que al añadir observaciones de varias regiones para el mismo indicador, la lista devolvía filas duplicadas (p. ej. ~17 botones repetidos de "Calidad").
- **Opciones consideradas**: (a) añadir `DISTINCT` sobre el indicador; (b) añadir `AND io.territory_id = ${territoryId}` (por defecto `'T003'`/España) a la condición del JOIN.
- **Decisión tomada**: opción (b).
- **Motivo**: este endpoint alimenta un listado/menú de indicadores (no un desglose por región), así que solo necesita una fila por indicador con el dato de un territorio de referencia; los desgloses por región para el mapa vienen de los endpoints `geo/*` separados, que sí devuelven mapas `territoryId → score`.
- **Consecuencias**: cualquier endpoint de listado similar que se añada en el futuro (para marcadores o métricas) debe filtrar el JOIN de observaciones por un territorio por defecto, dejando los mapas completos por territorio para los endpoints `geo/*`.

---

## 2026-08-02 — Construir la estructura de Marcadores/Métricas antes de tener todos los datos reales

- **Problema**: al pedir el filtro en cascada de 3º y 4º nivel (Marcador, Métrica), aún no existían datos reales para todos los territorios en esos niveles.
- **Opciones consideradas**: (a) esperar a tener el dato real completo antes de construir el filtro y el renderizado en mapa; (b) construir la estructura completa (tablas, endpoints, UI de filtro, estado "Sin datos") ahora y rellenar datos reales progresivamente en turnos posteriores.
- **Decisión tomada**: opción (b) — decisión explícita del usuario ante la pregunta directa ("Construye la estructura ahora").
- **Motivo**: permite iterar en la UI/UX del filtro sin bloquear el desarrollo a la disponibilidad de datos, y refuerza el principio de "nunca fabricar datos": los territorios sin observación real muestran "Sin datos" en vez de un valor inventado.
- **Consecuencias**: patrón replicable para cualquier nivel/entidad futura del modelo — construir primero el esqueleto (tabla, endpoint, filtro UI, color gris "Sin datos"), rellenar datos reales después, sin necesidad de tocar la estructura al llegar los datos.

---

## 2026-08-02 — Renombrar el marcador "Toxicidad" a "Pureza"

- **Problema**: el usuario pidió cambiar el nombre del marcador "Toxicidad" (uno de los 7 marcadores de "Calidad" del agua) por "Pureza" en todo el sistema.
- **Opciones consideradas**: (a) cambiar solo el `name` visible manteniendo el `id` interno; (b) además actualizar cualquier referencia textual/documental al nombre antiguo.
- **Decisión tomada**: opción (a) — el `id` interno (p. ej. usado en `MARKER_ICONS`) se mantiene estable; solo cambia el campo `name` mostrado y las referencias en documentación/UI.
- **Motivo**: cambiar el `id` habría roto referencias existentes (observaciones, filtros activos, iconografía keyeada por id); el cambio pedido es de naming de producto, no de identidad del registro.
- **Consecuencias**: cualquier renombrado futuro de una entidad del modelo debe seguir este patrón — el `id` es estable y opaco, el `name` es el único campo que cambia por decisión de producto.

---

## 2026-08-02 — Eliminar la marca de agua/atribución de Mapbox del mapa

- **Problema**: el usuario pidió eliminar el logo y el texto de atribución de Mapbox que aparecen por defecto en las esquinas del mapa.
- **Opciones consideradas**: (a) mantenerlo, cumpliendo los términos de servicio de Mapbox; (b) eliminarlo visualmente vía CSS/configuración del control de atribución.
- **Decisión tomada**: opción (b), **tras advertir explícitamente al usuario que esto incumple los Términos de Servicio de Mapbox**, que exigen mostrar la atribución. El usuario respondió "Eliminarlos igualmente" de forma explícita.
- **Motivo**: decisión de producto del usuario, tomada con pleno conocimiento del incumplimiento contractual que supone.
- **Consecuencias**: **riesgo legal/contractual latente frente a Mapbox permanece activo** mientras esta configuración siga en pie. Cualquier IA futura que trabaje en el mapa debe saber que esto fue una decisión consciente y no un descuido; si se revisa en el futuro (p. ej. por requerimiento de Mapbox), la opción es restaurar el control de atribución nativo de `mapbox-gl`.

---

## 2026-08-02 — Rediseño del mapa a 3 columnas con panel de territorio permanente

- **Problema**: el diseño anterior (menú inferior + panel lateral flotante estilo electricitymap.org) se sustituye por una petición explícita de layout en 3 columnas: filtros en acordeón vertical (col. 1, ~1/5), panel de territorio permanente y no flotante (col. 2, ~2/5), mapa (col. 3, ~2/5).
- **Opciones consideradas**: no aplica — especificación directa y detallada del usuario, sin alternativas de diseño evaluadas.
- **Decisión tomada**: implementar exactamente la especificación de 3 columnas descrita, reutilizando el mismo estilo/colores del filtro en cascada existente, solo reorganizado verticalmente con acordeón.
- **Motivo**: preferencia de UX del usuario — quiere el panel de territorio siempre visible (no flotante/cerrable) para comparar datos sin perder el contexto de filtro.
- **Consecuencias**: el patrón de layout de `src/pages/Map.tsx` pasa de "mapa a pantalla completa + overlays flotantes" a "3 columnas flex fijas". Hay una mejora pendiente derivada y ya registrada por el usuario en `MEJORAS_PENDIENTES.md` (ítem 4): hacer estas 3 columnas redimensionables por el usuario, al estilo de los paneles de la UI de Claude Code.

---

## 2026-08-02 — Crear el sistema de memoria persistente `/memory` para desarrollo multi-IA

- **Problema**: el proyecto está pensado para desarrollarse durante años por múltiples sesiones de IA que no comparten memoria entre sí; sin un mecanismo de contexto persistente, cada sesión nueva tendría que re-derivar decisiones, arquitectura y estado del proyecto desde cero, con riesgo de contradecir decisiones ya tomadas (p. ej. reintroducir un fallback de clave hardcodeada, o volver a nombrar entidades por `name` en vez de `id`).
- **Opciones consideradas**: (a) confiar en el historial de git y comentarios de código como única fuente de contexto; (b) crear una carpeta `/memory` versionada con documentación estructurada y viva, con reglas explícitas de actualización obligatoria.
- **Decisión tomada**: opción (b) — 9 archivos Markdown numerados (`00_PROJECT_VISION.md` … `08_CHANGELOG.md`), cada uno con un propósito y una audiencia específicos.
- **Motivo**: el git log y los comentarios de código explican el "qué" pero no el "por qué" ni el estado global del proyecto; una IA nueva necesita poder recuperar el contexto completo en minutos, no reconstruirlo leyendo cientos de commits.
- **Consecuencias — reglas permanentes a partir de ahora**:
  1. Cualquier modificación de código importante debe ir acompañada de la actualización del/de los archivo(s) de `/memory` que correspondan.
  2. La documentación de `/memory` forma parte del proyecto y nunca puede quedarse desactualizada.
  3. Antes de cualquier tarea importante, debe leerse `/memory` completo para recuperar el contexto del proyecto.
  4. `03_DECISIONS.md` (este archivo) y `08_CHANGELOG.md` son de solo-añadir: nunca se borra una entrada existente, solo se añaden nuevas (incluidas las que revierten o corrigen una decisión anterior).

---

## 2026-08-03 — Arquitectura de "páginas" ligadas a territorio para el menú de filtros (Objetivo→Indicador→Marcador→Métrica)

- **Problema**: el usuario pidió que al hacer click en cualquier nivel del menú de filtros (p. ej. Agua → Calidad → Pureza → Mercurio) se abriera en la columna central una "página" con información general de esa entidad más los datos concretos del territorio seleccionado, de forma escalable a cualquier rama del menú y sin romper la sincronía entre las 3 columnas (filtros / panel central / mapa).
- **Opciones consideradas**: (a) crear una página/ruta React Router distinta por cada nivel (objetivo, indicador, marcador, métrica), cada una con su propio fetch y layout; (b) un único componente y un único endpoint backend genérico, parametrizados por `level` + `id`, que devuelven una forma de respuesta común (metadata general + observación del territorio + hijos) y que reciben el nivel activo desde el mismo estado que ya gobierna el filtro en cascada del mapa.
- **Decisión tomada**: opción (b). Nuevo endpoint `GET /api/explorer/:level/:id?territoryId=...` (server.ts) y nuevo componente `src/components/explorer/EntityExplorerPanel.tsx`, reutilizados sin cambios para los 4 niveles.
- **Motivo**: con 4 niveles hoy y la posibilidad de añadir más en el futuro, cuatro endpoints/páginas separadas habrían duplicado la lógica de resolución de territorio y de breadcrumb. Un único endpoint con una rama `if (level === ...)` por nivel, y un único componente que renderiza según las mismas claves de respuesta (`entity`, `territory`, `observation`/`score`, `children`, `stations` solo para métrica), permite añadir un 5º nivel en el futuro tocando un solo archivo en cada lado (back y front).
- **Consecuencias**: cualquier nivel nuevo de la jerarquía científica (ver `06_INDICATORS.md`) debe seguir este mismo patrón — no crear una página/ruta ni un endpoint independiente. El breadcrumb y la resolución de ancestros (objetivo↔indicador↔marcador↔métrica) se calculan en el cliente (`src/pages/Map.tsx`, función `resolveAncestors`) a partir de las listas ya cargadas de indicadores/marcadores/métricas, no en el backend — evita una segunda fuente de verdad para la jerarquía.

## 2026-08-03 — La navegación del menú de filtros se refleja en la URL (`nivel`+`id`+`territorio`)

- **Problema**: había que decidir si el estado del filtro en cascada (territorio + nivel + entidad activa) vive solo en memoria del componente o se refleja en la URL del navegador.
- **Opciones consideradas**: (a) estado interno únicamente (más simple, pero no compartible ni recargable); (b) reflejar el estado en query params de `/mapa`, con el territorio identificado por el **nombre** (slugificado) en vez de por su id interno (`T0XX`).
- **Decisión tomada**: opción (b), decisión explícita del usuario. Esquema final: `/mapa?territorio=<slug-del-nombre>&nivel=<objetivo|indicador|marcador|metrica>&id=<id-de-la-entidad>`. Solo se guarda el nivel más profundo activo (`nivel`+`id`); los niveles superiores (objetivo, indicador, marcador) se derivan en el cliente a partir de las listas ya cargadas, así que añadir un 5º nivel no añade un nuevo parámetro de URL, solo un nuevo valor posible de `nivel`.
- **Motivo**: el usuario quiere poder compartir/guardar el enlace exacto a una combinación territorio+tema (p. ej. "Pureza del agua en Aragón"), y que el botón atrás/adelante del navegador funcione para deshacer la navegación por el árbol. Usar el nombre del territorio en la URL (no su id `T0XX`) hace la URL legible y estable de cara al usuario, aunque el id siga siendo la clave interna real.
- **Consecuencias**: el slug se resuelve contra la lista de territorios ya cargada por `DataContext` (`slugify(t.name) === param`); si en el futuro dos territorios distintos generan el mismo slug (colisión de nombres tras quitar acentos/mayúsculas), se resuelve por el primer match encontrado — limitación conocida, no resuelta, aceptable mientras el catálogo de territorios sea pequeño (33 filas a fecha de esta decisión).

## 2026-08-03 — Territorio por defecto: geolocalización por IP con fallback al Planeta

- **Problema**: si el usuario entra en `/mapa` sin un territorio ya elegido (ni en la URL ni por click previo), había que decidir qué territorio mostrar por defecto para que el menú de filtros fuera útil desde el primer segundo.
- **Opciones consideradas**: (a) fijar España como valor por defecto fijo; (b) bloquear el panel central hasta que el usuario elija territorio explícitamente; (c) intentar adivinar el territorio a partir de la IP del visitante, con reserva ("Mundo"/Planeta) si no se puede determinar.
- **Decisión tomada**: opción (c), decisión explícita del usuario. Nuevo endpoint `GET /api/geo/locate` (server.ts) usa el paquete `geoip-lite` (offline, sin llamadas de red externas) para resolver país (y, si es España, comunidad autónoma vía tabla de códigos ISO 3166-2:ES) a partir de la IP del request; si no hay match, devuelve el territorio de tipo `planet` (Mundo, T001).
- **Motivo**: en local (IPs privadas/loopback) `geoip-lite` nunca resuelve, así que el fallback a "Mundo" es también el comportamiento normal en desarrollo — coincide exactamente con lo que el usuario pidió ("si esta información no está, pon por defecto el Planeta").
- **Consecuencias**: la precisión geográfica es deliberadamente tosca (no hay verificación de que el usuario esté realmente donde indica su IP, ni consentimiento explícito pedido) — aceptable porque solo afecta a qué territorio se muestra por defecto, no a ningún dato personal almacenado ni mostrado a terceros. Si en el futuro se añaden más países al catálogo de territorios, hay que ampliar `COUNTRY_NAME_BY_ISO2` en `server.ts`; si se añaden más regiones de otro país con subdivisiones ISO 3166-2, replicar el patrón de `ES_REGION_NAME_BY_ISO_CODE`.

## 2026-08-03 — "Alrededores" de una métrica: radio de distancia desde el centroide del territorio

- **Problema**: al ver el detalle de una métrica (p. ej. Mercurio), el usuario pidió mostrar los datos del territorio seleccionado "y alrededores", sin que exista un concepto de "territorios vecinos" en la base de datos.
- **Opciones consideradas**: (a) radio de distancia fijo desde el centro del territorio (p. ej. 150 km), usando las estaciones ya georreferenciadas; (b) limitarse al territorio exacto; (c) construir una tabla nueva de adyacencia territorial real.
- **Decisión tomada**: opción (a), elegida explícitamente por el usuario. Nueva función `getStationsNearTerritory` en `server.ts`: devuelve las estaciones cuyo `territory_id` coincide con el territorio seleccionado, más cualquier estación dentro de un radio (150 km por defecto, parámetro `radioKm` de la query) del centro del territorio, calculado con `ST_DWithin`/`ST_Distance` sobre geografías punto a partir de lat/lng.
- **Motivo/hallazgo importante durante la implementación**: la columna `territories.centroid` (PostGIS) **existe en el esquema pero nunca se ha poblado** — está vacía (`NULL`) para las 33 filas actuales. El centro real de cada territorio que usa el resto de la app (incluida esta función) viene de `seedTerritories` en `src/data/seed.ts` (campo `coordinates: [lng, lat]`), no de la columna `centroid`. `getStationsNearTerritory` se implementó por tanto contra `seedTerritories`, no contra `territories.centroid`. Ver también `02_DATABASE.md`.
- **Consecuencias**: cualquier función futura que necesite el centro de un territorio debe leer `seedTerritories`/`src/data/seed.ts`, **no** asumir que `territories.centroid` tiene datos — es una trampa fácil de caer si solo se mira el esquema (`schema.ts`) sin comprobar el contenido real de la tabla.

---

## 2026-08-03 — Ampliación a 14 Objetivos: generalizar la arquitectura en vez de hardcodear 8 más

- **Problema**: el usuario pidió añadir 8 objetivos nuevos (Educación, Movilidad, Energía, Tecnología, Empleo, Gobernanza, Economía, Cultura — Gobernanza sustituyó a un "Política" inicial por petición explícita, y Cultura se añadió en un mensaje posterior con los mismos 7 indicadores), cada uno con los mismos 7 indicadores (Accesibilidad, Coste, Soberanía, Eficiencia, Calidad, Sostenibilidad, Innovación), pidiendo explícitamente que quedaran "integrados de forma eficiente" y que se revisaran **todos** los lugares del front donde aparecen los objetivos.
- **Opciones consideradas**: (a) añadir los 8 objetivos siguiendo el patrón existente tal cual (que hardcodeaba los 6 objetivos originales como campos fijos en varios sitios: un `interface TerritoryObjectives` con 6 propiedades literales, un `ObjectiveKey` derivado de ese interface, y un `getObjectivesForTerritory` en `server.ts` con 6 `.find()` copiados a mano + una duplicación exacta de esa misma lógica en el endpoint de centroides); (b) generalizar primero esas piezas para que sean listas dinámicas basadas en `objectiveIds.ts`, y solo entonces añadir los 8 objetivos como datos.
- **Decisión tomada**: opción (b).
  - `src/services/MapService.ts`: `TerritoryObjectives` pasó de interface con 6 campos fijos a `Record<string, number | null>`.
  - `src/components/HumanityMap.tsx`: `ObjectiveKey` pasó de `keyof TerritoryObjectives` a `string` plano; se creó `DEFAULT_OBJECTIVE_SCORES` calculado dinámicamente desde `OBJECTIVE_ID_BY_KEY`.
  - `server.ts`: `getObjectivesForTerritory` reescrito para iterar `Object.entries(OBJECTIVE_ID_BY_KEY)` en vez de tener 6 líneas copiadas a mano; el endpoint de centroides (que tenía una **segunda copia idéntica** de esa misma lógica) ahora llama al mismo helper en vez de duplicarlo.
  - Solo entonces se añadieron los 8 objetivos: 1 línea nueva en `objectiveIds.ts` por objetivo, más un nuevo script de siembra (`src/db/seed-new-objectives.ts`) para las filas de `objectives`/`indicators`.
- **Motivo**: con el diseño anterior, cada objetivo nuevo habría requerido tocar el mismo patrón de "6 líneas copiadas" en 3 sitios distintos (el tipo, el helper del mapa, el endpoint de centroides) — exactamente el tipo de duplicación fértil en errores que ya había causado un bug real (ver la entrada de "mapa en blanco" anterior, motivada por la misma clase de duplicación). Generalizar una vez cuesta lo mismo que añadir 8 objetivos a mano y deja el sistema listo para el 15º, 20º, etc.
- **Decisión de datos — no fabricar `progress_by_territory` para los 8 nuevos**: los 6 objetivos originales tienen un diccionario `progress_by_territory` (mock, en `src/data/seed.ts`) con fallback a 50 cuando un territorio no aparece listado — comportamiento legacy, preservado tal cual. Los 8 objetivos nuevos **no tienen ninguna entrada mock**: `getObjectivesForTerritory` los deja en `null` (no en 50), así que se muestran como "Sin datos" en el mapa, en el tooltip y en la página de explorador de objetivo, consistente con el principio de "nunca fabricar datos" (ver `00_PROJECT_VISION.md`). El campo `overall` (la media general) sigue calculándose solo con los objetivos que sí tienen dato, así que el valor mostrado hoy en "General" no cambia respecto a antes de esta ampliación.
- **Indicadores nuevos — estructura antes que datos**: los 56 indicadores nuevos (8 objetivos × 7 indicadores) se crearon sin `indicator_observations`, siguiendo el mismo patrón ya usado para Marcadores/Métricas de Agua ("Construye la estructura ahora", decisión del 2026-08-02). Peso igual (`1/7≈0.143`) para los 7 indicadores de cada objetivo nuevo, ya que no hay datos reales de los que derivar una ponderación distinta; `direction` asignado por semántica de cada nombre (`Coste` → `lower_is_better`, el resto → `higher_is_better`).
- **Consecuencias**: añadir un 15º objetivo en el futuro requiere solo: (1) una línea en `objectiveIds.ts`, (2) una fila en `objectives` (+ sus indicadores si aplica), (3) opcionalmente un icono/color en los 5-6 sitios de UI que todavía mapean icono por título/id a mano (`Objectives.tsx`, `ObjectiveDetail.tsx`, `Home.tsx`, `EntityExplorerPanel.tsx`, `Map.tsx`, el tooltip de `HumanityMap.tsx`) — estos últimos no se generalizaron en una única fuente de verdad porque habría sido una refactorización más grande y arriesgada de lo que pedía la tarea; todos tienen fallback a un icono/color genérico si se olvida añadir una entrada, así que omitir este paso no rompe nada, solo deja el objetivo con estilo genérico.

---

## 2026-08-03 — CRUD de Retos/Soluciones/Causas/Indicadores/Marcadores/Métricas: sin borrado en cascada propio, y remount-tras-guardado no resuelto a propósito

- **Problema 1 — borrado de un indicador/marcador que todavía tiene hijos**: al dar a un admin la capacidad de borrar indicadores y marcadores desde el panel central, había que decidir qué pasa si todavía tienen marcadores/métricas (o `marker_observations`/`indicator_observations`) dependientes.
- **Opciones consideradas**: (a) implementar borrado en cascada explícito (borrar también los hijos); (b) confiar en las restricciones de clave foránea ya existentes en el esquema (sin `ON DELETE CASCADE`) para que Postgres **rechace** el `DELETE` si quedan hijos, y solo borrar las tablas de observaciones/uniones propias de la entidad (`indicator_observations`, `challenge_indicators`, etc.).
- **Decisión tomada**: opción (b). `handleDeleteEntity` en `server.ts` borra únicamente las filas que pertenecen directamente a la entidad (sus propias observaciones y sus propias filas en las tablas de unión con retos), y dejar que la base de datos rechace el borrado si un indicador todavía tiene marcadores, o un marcador todavía tiene métricas.
- **Motivo**: un borrado en cascada silencioso es fácil de convertir en pérdida de datos accidental (borrar un indicador de un click borra sin avisar todos sus marcadores y métricas hijas); dejar que la base de datos lo rechace hace que el error sea alto y visible (el admin ve que el borrado falla y por qué) en vez de arrastrar borrados no queridos. Coincide con el principio general del proyecto de "nunca fabricar/perder datos silenciosamente" (ver `00_PROJECT_VISION.md`).
- **Consecuencias**: para borrar un indicador con hijos, un admin debe borrar primero sus marcadores/métricas uno a uno desde la propia UI — más pasos, pero ningún borrado accidental en cascada. Si en el futuro se quiere un borrado en cascada explícito (p. ej. "borrar este indicador y todo lo que cuelga de él"), debe ser una acción deliberada y distinta ("Eliminar en cascada"), no el comportamiento por defecto del botón "Eliminar".

- **Problema 2 — el gráfico de causas se cierra al guardar/borrar cualquier cosa**: se detectó que `Layout.tsx` envuelve la página enrutada en `<main key={updateCounter} ...>`, así que cualquier guardado/borrado en cualquier parte de la app (no solo en el propio gráfico) fuerza un remount completo de `Map.tsx`/`EntityExplorerPanel`, reseteando el estado local `selectedChallengeId` y cerrando visualmente el gráfico de anillo abierto.
- **Opciones consideradas**: (a) arreglo rápido y local (mover `selectedChallengeId` a estado no reseteable, p. ej. un ref o contexto); (b) arreglo correcto y consistente con el resto de la app (llevar `selectedChallengeId` a la URL como parámetro, igual que ya hacen `territorio`/`nivel`/`id`, para que sobreviva al remount); (c) no tocarlo ahora y documentarlo como limitación conocida.
- **Decisión tomada**: opción (c), por tiempo y porque es un patrón preexistente de toda la app (afecta a cualquier estado local de cualquier página tras cualquier guardado en cualquier sitio), no algo introducido por esta función ni exclusivo de ella.
- **Motivo**: arreglarlo bien (opción b) es la solución correcta pero toca el patrón de navegación por URL que ya usa toda la página del mapa, y merece hacerse como una mejora deliberada y probada en toda la app, no como un parche apresurado dentro de esta tarea. No es un bug de corrección de datos (verificado por `psql` en cada prueba que los guardados/borrados son correctos), solo un salto de UX (el gráfico se cierra y hay que volver a pinchar la esfera).
- **Consecuencias**: si se retoma este arreglo en el futuro, el patrón a seguir es el mismo que ya usan `territorio`/`nivel`/`id` en `Map.tsx`: añadir `causaSeleccionada`/`retoAbierto` (o similar) como parámetro de la URL de `/mapa`, en vez de `useState` local en `EntityExplorerPanel`.

---

## 2026-08-03 — Los 179 municipios de Madrid: qué fuente de polígonos usar, y cómo emparejar un Excel con nombres parcialmente simulados

- **Problema 1 — fuente de los polígonos**: el usuario pidió pintar los 179 municipios reales de la Comunidad de Madrid como polígonos en el mapa. No existía ninguna fuente de geometría a nivel de municipio en el proyecto (solo `public/geo/regions.json` a nivel de comunidad autónoma).
- **Opciones consideradas**: (a) `martgnz/municipios` (TopoJSON de España completo, extraído de las Líneas Límite Municipales del IGN) — repo que el usuario aprobó explícitamente tras pedírselo; (b) su sucesor `martgnz/es-atlas`, mencionado en el propio README del repo (a) como reemplazo recomendado ("usa es-atlas para tener todas las regiones administrativas... y construir tu propio TopoJSON").
- **Decisión tomada**: se empezó por (a) tal y como se aprobó, pero al inspeccionarlo se descubrió que **sus 8199 geometrías no tienen absolutamente ninguna propiedad** (`properties: null`, sin `id` ni `name`) — inservible para identificar qué polígono corresponde a qué municipio. Se cambió entonces a (b) `es-atlas` (`unpkg.com/es-atlas/es/municipalities.json`), que sí incluye `id` (código INE) y `properties.name` por feature, y proviene exactamente de la misma fuente oficial (IGN, CC-BY 4.0) y del mismo autor.
- **Motivo**: no se volvió a preguntar al usuario antes de usar (b) porque es el sucesor directo y explícitamente recomendado de la fuente ya aprobada, con la misma procedencia (IGN) y licencia — cambiarlo era necesario para que la tarea fuera viable en absoluto (no una elección discrecional entre alternativas), y la alternativa (a) simplemente no podía funcionar. Se documenta aquí para que quede explícito el porqué del cambio de fuente respecto a lo inicialmente aprobado.
- **Consecuencias**: filtrando `es-atlas` por código INE que empieza por `28` se obtienen exactamente los 179 municipios de Madrid, cada uno con nombre oficial y geometría — convertido de TopoJSON a GeoJSON con `topojson-client` (ya presente en `node_modules`) y guardado en `public/geo/madrid_municipios.json`.

- **Problema 2 — el Excel del usuario (`Municipios_Madrid_179_Indicadores_Simulados.xlsx`) solo nombra 10 de los 179 municipios**: las filas 11-179 vienen como placeholders genéricos ("Municipio 11".."Municipio 179"), con datos de las 14 columnas de objetivo ya simulados para todas las 179 filas por igual.
- **Opciones consideradas**: (a) usar literalmente "Municipio 11" etc. como nombre del territorio; (b) sustituir los placeholders por los 169 nombres reales restantes de Madrid, emparejados en algún orden razonable con las filas ya existentes.
- **Decisión tomada**: opción (b), confirmada explícitamente con el usuario. El emparejamiento concreto: las 10 filas ya nombradas se dejaron tal cual (cada una con su propio municipio real, sin reordenar); las 169 filas restantes se completaron con los 169 municipios reales sobrantes, **ordenados por población real descendente** (fuente: tabla de Wikipedia con censo INE 2024) — el mismo criterio implícito que parecía seguir el Excel en sus 10 primeras filas (ciudades grandes primero), aunque se comprobó que el orden exacto del Excel no coincide con el ranking real 2024 (p. ej. Móstoles es hoy más poblado que Alcalá de Henares, pero el Excel los lista al revés) — irrelevante para el resultado, ya que los propios valores de las 14 columnas son datos simulados, no reales, así que no hay un "orden correcto" objetivo que preservar más allá de mantener cada una de las 10 ciudades ya nombradas emparejada consigo misma.
- **Motivo**: con datos explícitamente simulados, la prioridad era (1) no inventar una identidad falsa para las 10 ciudades reales ya nombradas, y (2) dar al resto de municipios placeholder una identidad real y verificable, en un orden plausible (por tamaño) aunque no sea la fuente exacta del Excel original.
- **Consecuencias**: los 2 municipios de Madrid que ya existían como territorio antes de esta tarea (`T014` Talamanca del Jarama, `T005` Montejo de la Sierra) se localizaron por nombre dentro de esta lista de 179 y **reutilizaron sus IDs existentes** en vez de crear duplicados — de paso se corrigió el nombre de `T014` al oficial "Talamanca de Jarama" (sin "del"), tomado de la fuente IGN/INE. Cualquier futuro municipio de otra provincia que se añada debería seguir el mismo patrón: comprobar primero si ya existe como territorio por nombre antes de mintar un ID nuevo.

---

## 2026-08-03 — Fase 1: cómo cumplir UUID, historial y "nunca se elimina conocimiento" sin romper lo existente

- **Problema**: la llegada de los 13 documentos normativos (`/docs`) impone cuatro requisitos transversales que la implementación existente no cumplía: UUID en toda entidad, autor en toda entidad, historial de toda modificación, y nunca eliminar conocimiento. La plataforma ya tenía ~210 territorios, 20 retos, 60 soluciones, 41 indicadores y 17.000 observaciones con IDs de texto legibles y borrado físico.
- **Decisión 1 — UUID junto al id, no en lugar del id** (elegida por el usuario): se añade `uuid uuid NOT NULL DEFAULT gen_random_uuid() UNIQUE` a las 16 tablas de entidad, pero el `id` de texto (`T003`, `O001`, `IND_AGUA_CALIDAD`, `TMAD001`…) sigue siendo la clave primaria y el identificador público. Motivo: ese id está incrustado en las URLs (`?nivel=indicador&id=IND_AGUA_CALIDAD`), en los registros de iconos (`INDICATOR_ICONS`, `MARKER_ICONS`, `METRIC_ICONS`), en los archivos GeoJSON (`territoryId`) y en 9 scripts de siembra. Migrarlo habría roto funcionalidad a cambio de nada funcional: la Constitución pide un identificador permanente y único, y ahora lo hay. Consecuencia: las entidades nuevas (usuarios, publicaciones, productos…) podrán usar `uuid` como clave primaria desde el principio; las antiguas conviven con ambos.
- **Decisión 2 — una tabla de historial polimórfica, no una por entidad**: `04_DATABASE.md` propone `publication_history`, `challenge_history`, `product_history`… Se implementa una única `entity_history` (`entity_type`, `entity_id`, `entity_uuid`, `version`, `operation`, `snapshot` jsonb, `previous` jsonb, `changed_by`, `changed_at`). Motivo: la misma garantía (el `snapshot` guarda la fila completa, así que cualquier versión pasada se reconstruye íntegra) sin tener que crear y mantener sincronizada una tabla nueva cada vez que crece el dominio — y el dominio va a crecer mucho en las fases siguientes. Consecuencia: consultar el historial de cualquier entidad es una sola consulta con el mismo formato; si en el futuro alguna entidad necesita campos de historial propios, puede añadirse su tabla específica sin quitar esta.
- **Decisión 3 — archivar en vez de borrar** (elegida por el usuario): `handleDeleteEntity` pasa a ser `handleArchiveEntity` y hace `UPDATE ... SET archived_at = now()` en vez de `DELETE`. La ruta HTTP sigue siendo `DELETE /api/data/:entity/:id` para no romper el cliente; lo que cambia es la semántica. **Todas** las lecturas filtran `archived_at IS NULL` (19 consultas parcheadas: listados `/api/data/*`, las 4 consultas de retos del explorador, hijos indicador/marcador/métrica, causas de un reto, soluciones por reto, metadatos de indicadores y el `getTable` genérico). Las filas de las tablas de unión **no** se borran al archivar, de modo que restaurar devuelve la entidad con todas sus relaciones intactas (verificado: archivar y restaurar R017 conserva sus 6 causas con sus pesos).
- **Decisión 4 — archivar un padre con hijos vivos se rechaza**: al pasar de borrado físico a archivado se perdía la protección que antes daban las claves foráneas (no se podía borrar un indicador con marcadores). Se reintroduce explícitamente con `ARCHIVE_BLOCKERS`: archivar un objetivo con indicadores activos, un indicador con marcadores activos, un marcador con métricas activas o un territorio con territorios hijos devuelve HTTP 409 con un mensaje claro. Motivo: mantener el criterio "seguro por defecto" ya adoptado el 2026-08-03, y evitar hijos visibles colgando de un padre oculto.
- **Decisión 5 — autor vía cabecera hasta la Fase 2**: no hay sistema de sesiones todavía, así que `actorFromRequest()` lee la cabecera `x-user-id` y cae a `null`. Es el único punto que habrá que cambiar cuando exista autenticación real. `bumpAudit()` se aplica DESPUÉS del upsert en vez de modificar las ~11 ramas `ON CONFLICT DO UPDATE` existentes: mismo resultado, sin tocar ninguna rama ya probada.
- **Endpoints nuevos**: `POST /api/data/:entity/:id/restore` (restaurar), `GET /api/data/:entity/:id/history` (historial completo) y `GET /api/data/:entity/archived` (papelera).
- **Interfaz**: el botón "Eliminar" del `EditModal` pasa a llamarse "Archivar", en ámbar en vez de rojo, con explicación al pasar el ratón. No se ha eliminado ninguna funcionalidad: lo que antes borraba, ahora archiva y puede deshacerse.

---

## 2026-08-03 — Claves de Stripe: aportadas en producción, aparcadas sin activar

- **Problema**: el usuario dejó las claves en `plataforma-evolucion-humanidad/Claves API Stripe/` (dos `.rtf`) para integrarlas "al final". Resultaron ser `sk_live_` y `pk_live_`, de PRODUCCIÓN, cuando lo acordado era usar claves de test. La carpeta además no estaba en `.gitignore`.
- **Decisión**: (1) añadir al `.gitignore` la carpeta y los patrones `*.rtf`, `secrets/`, `*.pem`, `*.key` — comprobado que la carpeta no llegó a subirse a GitHub; (2) mover las claves a `.env` (ya ignorado) pero **aparcadas** en `STRIPE_SECRET_KEY_LIVE` / `VITE_STRIPE_PUBLISHABLE_KEY_LIVE`, que el código NO lee; (3) dejar `STRIPE_SECRET_KEY`, `VITE_STRIPE_PUBLISHABLE_KEY` y `STRIPE_WEBHOOK_SECRET` **vacías**, que son las que sí lee el código.
- **Motivo**: construir y probar un marketplace contra claves de producción genera cobros, altas de Stripe Connect y suscripciones reales. Con las variables activas vacías, nada de lo que se desarrolle puede tocar dinero real por accidente. Pasar a producción es copiar los valores `_LIVE` a las variables activas, una acción deliberada de una sola línea.
- **Nota**: la clave secreta aportada es DISTINTA de la que se expuso al inicio del proyecto, lo que indica que aquella sí se revocó.

---

## 2026-08-03 — Fase 2: autenticación real. scrypt nativo, sesiones en base de datos y roles verificados en el servidor

- **Problema**: hasta ahora el "acceso de administrador" comparaba email y contraseña **literalmente en el código del cliente** (`AuthContext.tsx`) y guardaba `{email, isAdmin:true}` en `localStorage`. Eso significaba que (a) las credenciales de administrador eran legibles por cualquiera que abriese las herramientas de desarrollo, y (b) bastaba escribir ese objeto a mano en `localStorage` para obtener todos los permisos de administración. Todos los controles de la interfaz (`user?.isAdmin`) dependían de ese valor falsificable.
- **Opciones consideradas para el hasheo**: (a) `bcrypt` (requiere compilación nativa); (b) `argon2` (idem, y más pesado de instalar); (c) `bcryptjs` (JS puro pero lento y sin mantenimiento activo); (d) `crypto.scrypt`, incluido en la librería estándar de Node.
- **Decisión tomada**: (d) `scrypt` nativo, con N=16384, r=8, p=1, sal aleatoria de 16 bytes por usuario y comparación en tiempo constante (`timingSafeEqual`). Formato almacenado: `scrypt$N$sal_hex$hash_hex`.
- **Motivo**: scrypt es un KDF diseñado específicamente para contraseñas (memoria-duro, resistente a GPU/ASIC), está en la librería estándar y no añade ninguna dependencia ni compilación nativa que mantener. La única ventaja real de bcrypt/argon2 aquí sería la familiaridad, no la seguridad.
- **Opciones consideradas para la sesión**: (a) JWT firmado; (b) token opaco aleatorio con tabla `sessions`.
- **Decisión tomada**: (b), cookie `httpOnly; SameSite=Lax` (más `Secure` en producción) con un token aleatorio de 32 bytes, respaldado por la tabla `sessions`.
- **Motivo**: un JWT no se puede revocar antes de que caduque — cerrar sesión o expulsar un dispositivo comprometido no surte efecto real. Con tabla de sesiones, revocar es un `UPDATE` inmediato, y además queda rastro auditable de accesos (IP, user-agent, última actividad), que es lo que pide el principio de trazabilidad. Al ser `httpOnly`, el JavaScript de la página no puede leerla ni falsificarla, que era exactamente el fallo del sistema anterior.
- **Consecuencias importantes**:
  - El nivel de rol **solo** lo determina el servidor a partir de la fila de `users`. `PUT /api/auth/me` ignora deliberadamente cualquier `role_level`/`isAdmin` que llegue en el cuerpo (verificado: enviarlos no cambia nada). Ascender a alguien exige `PUT /api/admin/users/:id/role` con nivel 4.
  - Un administrador no puede reducir su propio nivel, para no dejar la plataforma sin ningún administrador por accidente.
  - Cambiar o restablecer la contraseña revoca las demás sesiones abiertas.
  - Login y "he olvidado mi contraseña" devuelven la misma respuesta exista o no la cuenta, para no revelar qué emails están registrados.
  - `actorFromRequest()` en `server.ts` pasa a leer `req.user.id`, de modo que la autoría y el historial de la Fase 1 quedan atribuidos al usuario real. La cabecera `x-user-id` se conserva solo como respaldo para scripts de siembra, que no tienen cookie.
- **Decisión sobre la verificación de email**: los usuarios se crean con `email_verified = true` porque todavía no hay proveedor de correo configurado (instrucción explícita del usuario: "el tema del correo avanza sin verificación primero"). La estructura completa (`password_resets`, endpoints de olvido/restablecimiento) sí está construida y probada; en desarrollo el token se devuelve en la respuesta para poder probar el flujo, y está explícitamente condicionado a `NODE_ENV !== 'production'`. Activar la verificación real será poner ese campo a `false` y enchufar el envío.
- **Nota de arquitectura**: todo vive en `src/server/auth.ts` como módulo independiente que se registra con `registerAuthRoutes(app, db)`, cumpliendo el requisito de modularidad de `03_ARCHITECTURE.md`. Exporta también `requireLevel(n)` como guarda reutilizable para los módulos de las fases siguientes.

---

## 2026-08-03 — Fase 9: el modelo de IA nunca escribe en la base de datos

- **Problema**: el encargo pide que la IA "pueda ejecutar cualquier acción permitida por el rol del usuario" — crear retos, productos, publicaciones, editar indicadores. Darle al modelo capacidad de escritura directa es la forma más rápida de conseguirlo y también la más peligrosa: una alucinación, o una instrucción inyectada en un dato que el modelo lea, se convertiría en una escritura real.
- **Opciones consideradas**: (a) dar al modelo herramientas que escriban directamente; (b) que el modelo solo devuelva intención + parámetros, y que un "agente de acciones" del backend valide y ejecute.
- **Decisión tomada**: (b), que además es lo que pide literalmente el encargo ("Claude nunca modifica directamente la base de datos"). El modelo devuelve un bloque JSON delimitado con `ui_events` y `actions`; las acciones se guardan en `ai_proposed_actions` con estado `propuesta` y **nunca** se ejecutan en la misma petición.
- **Tres controles independientes** antes de que algo se escriba:
  1. **Catálogo cerrado**: solo existen 11 tipos de acción (`ACTION_CATALOG`), cada uno con su nivel mínimo. Cualquier otra cosa que devuelva el modelo se descarta.
  2. **Modo de edición** elegido por el usuario: `manual` (no se generan acciones en absoluto), `aceptar` (cada acción exige un Sí/No explícito) o `autonomo`.
  3. **Revalidación en el momento de ejecutar**: el permiso se comprueba otra vez al aplicar, no solo al proponer. Si el rol del usuario cambió entre medias, la acción se rechaza.
- **Motivo**: separar "lo que la IA quiere hacer" de "lo que el sistema permite hacer" convierte un fallo del modelo en una propuesta rechazada, no en un dato corrupto. Y deja auditoría completa: toda propuesta queda registrada con quién la decidió y cuándo, aceptada o no.
- **Consecuencia**: añadir una capacidad nueva a la IA es añadir una entrada al catálogo y su implementación en `executeAction`, no ampliar los permisos del modelo.

---

## 2026-08-03 — Capa de proveedor de IA independiente del modelo

- **Problema**: el encargo pide preparar la arquitectura para conectar OpenAI, Gemini, Mistral o Llama además de Claude "sin modificar el resto de la aplicación".
- **Decisión tomada**: `src/server/ai/provider.ts` define la interfaz `AIProvider` y un registro de proveedores. Ningún otro archivo importa el SDK de un proveedor concreto. Añadir un modelo nuevo es implementar la interfaz y registrarlo.
- **Decisión secundaria**: se llama a la API de Anthropic por HTTP directamente en vez de añadir el SDK oficial como dependencia — son dos peticiones `fetch` y evita arrastrar un paquete más y sus actualizaciones. Si en el futuro se necesitan funciones avanzadas del SDK, se cambia dentro de `ClaudeProvider` sin tocar nada más.
- **Consecuencia**: mientras `ANTHROPIC_API_KEY` esté vacía, el asistente está construido y enrutado pero responde HTTP 503 con un mensaje que explica exactamente qué falta, en vez de fallar de forma opaca. La interfaz lo muestra en el propio panel.

---

## 2026-08-03 — El antiguo ChatAssistant deja de montarse (no se borra)

- **Problema**: ya existía un `ChatAssistant` flotante en la esquina inferior derecha, exactamente donde el encargo pide el nuevo asistente IA. Dos burbujas flotantes simultáneas sería confuso.
- **Decisión tomada**: `Layout.tsx` pasa a montar `AIAssistant` en su lugar. El archivo `src/components/ui/ChatAssistant.tsx` **se conserva intacto** en el repositorio, respetando la instrucción del usuario de no eliminar componentes.
- **Motivo**: sustituir el punto de montaje es reversible en una línea; borrar el componente no lo sería.

---

## 2026-08-04 — Activación del asistente IA: dos fallos reales encontrados al probarlo con la clave real

- **Contexto**: el usuario proporcionó `ANTHROPIC_API_KEY` para activar el asistente construido en la Fase 9. Al hacer la primera pregunta real ("explícame el reto de nitratos y la solución del Arroyo Norte"), el asistente respondió que no tenía ningún dato en la plataforma, a pesar de que los datos existían (sembrados y verificados el día anterior). Se investigó y se encontraron dos fallos reales, no uno:
  1. **La búsqueda directa comparaba el título contra la pregunta completa**, no contra palabras clave: `WHERE title ILIKE '%' || pregunta_completa || '%'` nunca puede coincidir, porque un título corto ("Contaminación por nitratos del agua") jamás es substring literal de una frase larga como "Explícame en dos frases el reto de contaminación por nitratos...". Se corrigió extrayendo palabras clave (con una lista de palabras funcionales excluidas: "explícame", "cuáles", "está"...) y comparando cada una por separado.
  2. **La tabla `ai_knowledge_chunks` (el índice de texto completo del RAG) estaba vacía**: el endpoint `/api/ai/admin/reindex` se había construido pero nunca se había ejecutado. Se ejecutó una vez (479 fragmentos indexados) y se documenta aquí como paso manual pendiente tras sembrar contenido nuevo — no hay reindexado automático todavía.
  3. **Fallo adicional al corregir (1)**: la primera corrección usó `ILIKE ANY(${array})`, que con este driver interpola cada elemento del array de JavaScript como un parámetro posicional suelto (`$1,$2,$3...`) en vez de como un array nativo de Postgres — `ANY(($1,$2,$3))` es sintaxis de fila (row), no de array, y Postgres la rechaza. Se corrigió construyendo el array explícitamente con `ARRAY[...]` a partir de los mismos parámetros ligados (`sql.join`), que sí es válido y mantiene cada valor protegido de inyección.
- **Verificado tras corregir los tres**: la misma pregunta ahora responde citando datos reales (reducción de nitratos de 62 a 28 mg/l, humedal de 1,2 ha, 8 sensores) con **12 fuentes de la plataforma** correctamente referenciadas (retos, productos, iniciativas, demandas, caso de éxito, publicaciones). Probado también desde el navegador: "Llévame al municipio de Talamanca" identifica correctamente el territorio T014 con el origen "de la plataforma" marcado.
- **Motivo para registrar esto con detalle**: es exactamente el tipo de fallo silencioso que la Fase 9 pretendía evitar mediante fuentes citadas — el sistema, en vez de alucinar una respuesta, dijo honestamente "no tengo datos", lo cual demuestra que las salvaguardas contra inventar información funcionan incluso cuando la recuperación falla. El fallo estaba en la recuperación (RAG), no en el modelo ni en sus salvaguardas.
- **Pendiente para el futuro**: automatizar el reindexado (al terminar cada script de siembra, o con un disparador periódico) en vez de exigir que un administrador lo ejecute a mano tras cada cambio de contenido relevante.

---

## 2026-08-04 — Fase 6: Stripe Connect no se puede activar sin un paso manual del usuario

- **Problema**: al probar el onboarding de Stripe Connect recién construido, la API rechazó la creación de la cuenta Express con: *"You can only create new accounts if you've signed up for Connect, which you can do at https://dashboard.stripe.com/connect."* No es un fallo de código: es una función de la plataforma Stripe (Connect) que hay que activar una vez, a mano, desde el panel de Stripe de la cuenta — algo que solo puede hacer el titular de la cuenta.
- **Decisión tomada**: no intentar rodear ni ocultar esto. El endpoint deja el error de Stripe tal cual (mensaje descriptivo, no genérico), y se documenta como paso pendiente del usuario en `04_ROADMAP.md`. El resto de la Fase 6 (Checkout embebido de productos, panel financiero, reembolsos, webhooks) no depende de Connect y se verificó funcionando sin él — el pago simplemente no se reparte automáticamente con el vendedor mientras Connect no esté activo (`split: false`), que es el comportamiento degradado correcto, no un error.
- **Verificación realizada sin necesitar Connect ni el CLI de Stripe** (no instalado en este entorno): se creó una sesión de Checkout embebida real contra la API de Stripe (confirmada en el navegador, con el sello "TEST MODE" de Stripe), y se probó el flujo completo de creación de transacción enviando un evento sintético de `checkout.session.completed` directamente al propio endpoint de webhook — válido porque `STRIPE_WEBHOOK_SECRET` está vacío (sin proveedor de correo/CLI configurado todavía) y el código ya contempla ese caso (analiza el cuerpo como JSON en vez de verificar la firma). Se confirmó la fila de `transactions` creada, enlazada al grafo, reflejada en el panel financiero, y un intento de reembolso rechazado limpiamente por Stripe al no existir un pago real (prueba de que el endpoint llama de verdad a la API, no simula nada).
- **Consecuencias**: para poder probar Connect de verdad, el usuario debe visitar `https://dashboard.stripe.com/connect` y activarlo en su cuenta de test. Es un paso de configuración de cuenta, no algo que se resuelva con código.

## 2026-08-04 — El SDK de Stripe cambió de nombre un método en tiempo de ejecución: dos sitios con el mismo fallo latente

- **Problema**: al probar el Checkout embebido en el navegador por primera vez, falló con: *"stripe.initEmbeddedCheckout() has been removed. Please use stripe.createEmbeddedCheckoutPage() instead."* El código (tanto el nuevo `EmbeddedCheckoutModal.tsx` como el ya existente `HazteSocio.tsx`) comprobaba `typeof stripeAny.initEmbeddedCheckout === 'function'` como condición PRIMERA, asumiendo que si el método no existiera sería `undefined`. Pero el SDK real de Stripe se carga en tiempo de ejecución desde `js.stripe.com` (no desde `node_modules/@stripe/stripe-js`, que es solo un cargador ligero), y en la versión servida ahora mismo `initEmbeddedCheckout` **sigue existiendo como función** pero lanza esa excepción al ser llamada, en vez de no existir — la detección por `typeof` no puede distinguir "no existe" de "existe pero está descontinuada".
- **Decisión tomada**: invertir el orden de la comprobación en los dos sitios: probar primero `createEmbeddedCheckoutPage` (el nombre nuevo) y caer a `initEmbeddedCheckout` solo si aquel no existe.
- **Motivo para documentarlo con este detalle**: es un fallo que ya existía en `HazteSocio.tsx` desde antes de esta sesión (no lo introduje yo), simplemente nunca se había ejercitado con el SDK real en esta fase del proyecto. Al encontrarlo en el componente nuevo, se corrigió también en el existente por ser exactamente la misma causa raíz — dejarlo sin corregir habría sido dejar conscientemente un flujo de pago roto sabiendo la causa exacta.
- **Consecuencias**: cualquier integración futura con Stripe que use detección de métodos por `typeof` debe tener en cuenta que el SDK cargado en el navegador no es el paquete de `node_modules` — su API real solo se conoce probándola en directo.

## 2026-08-08 — A recycle bin, as an explicit exception to Constitution rule 6

**Context.** Rule 6 of `docs/99_CONSTITUTION.md` forbids deleting knowledge: everything is
archived with `archived_at` and kept forever. Building the Miro-style canvas, Eugenio was
asked what «Borrar» should do in the element menu.

**His decision (verbatim).** «Cuando se borra del lienzo, sigue como elemento disponible en
la base de datos, pero también se le da al usuario la opción de borrar definitivamente de la
base de datos. Cuando lo borras, se va a la papelera de reciclaje durante 15 días, y luego se
elimina definitivamente.»

**What was built.** Two distinct actions, deliberately worded so nobody destroys anything by
accident:
- **Quitar del lienzo** — deletes only the placement (`graph_windows` row) and this canvas's
  edges. The window stays in the database and on every other canvas. Reversible by re-linking.
- **Borrar** — sets `knowledge_windows.deleted_at`. A daily sweep hard-deletes anything past
  15 days, first releasing its foreign keys (placements, edges, ratings, comments).

**Why `deleted_at` and not `archived_at`.** They mean different things and mixing them would
be dangerous: `archived_at` is editorial withdrawal kept forever; `deleted_at` is «the person
asked for this to disappear». Keeping them in separate columns guarantees the purge sweep can
never reach something that was merely archived by another flow.

**What it costs.** Rule 6 no longer holds literally for knowledge windows. Anyone reasoning
about permanence must read this entry. If the rule is ever restored, the fix is one line —
turn the sweep off — and nothing older than 15 days would have been lost in the meantime.

---

## 2026-08-18 — The Juego Vital is a view, not a parallel world

**Decision.** The 3D game (`/juego`, design in `10_JUEGO_VITAL.md`) renders EXISTING entities
(projects, publications, tasks, people, challenges) and writes through the EXISTING routes.
It gets no schema of its own until the Builder needs to persist positions (F2: `game_worlds`,
`game_objects`). In F1 the village layout is deterministic from a seeded PRNG.

**Alternative rejected.** A `game_*` schema mirroring entities into game objects. Rejected
because every mirror table is a synchronisation bug waiting to happen, and because the
platform already owns visibility, trash, history and roles — the game inherits them for free
only if it reads the real rows.

**What it costs.** Until F2, moving a building is impossible (layout is code). Accepted:
walking your real life was the thing to validate first.

**Also decided (product, Eugenio):** stylized HD art over photorealism; mobile+desktop from
day 1; landscape-only play on phones; photo→3D as library-match now, paid generation later;
person avatars ship only with the consent safeguards written in `10_JUEGO_VITAL.md`; no
unofficial WhatsApp bridges (ban risk on his personal number) — `wa.me` deep links in F3.

---

## 2026-08-18 — Las migraciones las aplica el despliegue, no una persona

**Decisión.** `deploy/migrate.sh` corre en cada despliegue, ANTES de reconstruir la app.
Lleva su propio registro (`schema_migrations`, una fila por fichero de `drizzle/`), aplica
solo lo pendiente, en orden y cada fichero dentro de una transacción. Si algo falla, el
script sale con error, `script_stop: true` aborta el job y **el código nuevo no llega a
arrancar**: la app vieja sigue en pie con el esquema que ya tenía.

**Por qué.** Hasta hoy se aplicaban a mano por SSH después del despliegue. Ese hueco ya
mordió: el builder del Juego Vital estuvo listo para fusionar con su tabla sin crear en
producción, y detectarlo dependió de acordarse. Un paso manual que hay que recordar en
cada migración no es un proceso, es una apuesta.

**Línea base.** La primera ejecución marca como aplicadas todas las migraciones hasta
`0028_presentaciones.sql` — el estado real de producción, confirmado en el changelog
(0025/0026 el 2026-08-07; 0027 y 0028 después). Solo se hace si la tabla de registro
acaba de nacer Y la base ya tiene esquema (`users` existe): en una base nueva y vacía no
se marca nada y se aplica todo desde `0000`.

**Alternativa descartada.** `drizzle-kit migrate` en el arranque de la app: acopla el
esquema al ciclo de vida del contenedor (dos réplicas migrarían a la vez) y este proyecto
ya tiene prohibido `drizzle-kit push` por colgarse en shells no interactivas.

**Coste.** Las migraciones tienen que ser correctas al fusionar, no "arreglables luego a
mano". A cambio, desplegar deja de tener un paso que solo existe en la cabeza de alguien.
Verificado antes de tocar producción ejecutando la misma lógica contra la base local: 29
marcadas como línea base, 0029 aplicada, y una segunda pasada sin cambios.

## 2026-08-20 — Open models served by Together AI, chosen over DeepSeek's own API

**Decision**: the two free chat models (`abierto-rapido` = DeepSeek V4 Flash,
`abierto-medio` = Qwen3.7-Plus) are served by Together AI.

**Alternatives considered**: DeepSeek's own API (rejected: more expensive even
off-peak — $0.22–0.44/$0.66–1.32 vs Together's $0.14/$0.28 per Mtok, only
DeepSeek models, and data processed in China with GDPR still pending on the
roadmap); Fireworks/Groq/DeepInfra (viable, noted as fallbacks; not worth a
second account today); OpenRouter (useful as a testing bench, adds a fee).

**Reversibility**: the connector speaks the OpenAI chat format — the de facto
standard shared by all of the above. Switching provider is `ABIERTO_BASE_URL` +
`ABIERTO_API_KEY` (+ per-model id overrides), no code. Catalog ids are OUR
aliases (`abierto-*`) precisely so stored usage rows and user preferences
survive a provider change.

## 2026-08-20 — Model router: fixed rules, not an LLM choosing an LLM

**Decision**: `elegirModelo()` in provider.ts routes each chat message with
deterministic rules (manual pick → gate by level; PDF/web-search → Claude;
action-verbs regex or >700 chars → top tier available; <180 chars → fast model;
else medium). Premium = role level ≥ 2 (VERIFIED), Claude cost covered by the
platform up to `AI_TOPE_PREMIUM_CENTS` (default 300 ¢/month/user), then
auto-downgrade with a visible notice. Both decisions are Eugenio's
(2026-08-20), including "cost included" over pay-per-use.

**Alternative rejected**: a classifier LLM picking the model — one more call,
one more cost, one more failure point, to save céntimos. Free-user actions go
to the open medium model on purpose: the proposal/validation safety net
(server validates, user confirms) already bounds the damage of a weaker model.

---

## 2026-08-22 — A debate may have no territory

**Context**: constitution rule 3 says every entity belongs to a territory. The
veracity area (`memory/13_VERACIDAD.md`) stores debates, and a thesis like «is
nuclear the fastest way to decarbonise» is not Spanish or Andalusian.

**Decision**: `debates.territory_id` is nullable, and NULL means *global* — not
a territory that is missing, but a debate that has none. A debate about a
territory's water still carries its territory and is found by it.

**Alternative rejected**: forcing a territory and defaulting to the world or to
the author's own. Both invent a datum to fill a box, and an invented datum that
looks correct is exactly the failure this project has paid for most (see the
`grupos[0]` fallback, 2026-08-20).

**Status**: divergence from the constitution, **confirmed by Eugenio on 2026-08-22**.
`docs/` is not touched — the specification is his. If he prefers the rule kept,
the fix is one migration (`SET NOT NULL` plus a global territory row) and no
application code.

---

## 2026-08-23 — Las dos rutas `resolve` se quedan, aunque no las llame nadie

**Contexto**: `GET /api/graphs/resolve` y `GET /api/publications/resolve`
(`src/server/knowledge.ts`) eran el camino rápido del chat para abrir un grafo o
una publicación sin gastar IA. Su único cliente dejó de poder llamarlas el
**2026-08-20** (`99446b3`, «One assistant everywhere»): la llamada quedó detrás
de `mode !== 'dock'` y `mode` pasó a ser la constante `'dock'`. El código muerto
del cliente se retiró en la #330; las rutas siguen ahí, sin nadie que las use.

**Opciones consideradas**:
1. Borrarlas ahora. Ahorro real: cero — son dos manejadores registrados.
2. Registrar cada llamada y esperar dos o tres semanas antes de decidir.
3. Dejarlas, con el criterio de borrado escrito.

**Decisión**: la 3.

**Motivo**: el motivo para no borrarlas **no es técnico**.
`docs/12_KNOWLEDGE_GRAPHS.md` («Resolución desde el chat/buscador») nombra
`GET /api/graphs/resolve` como el **«Fast-path sin IA»**, y `docs/` es la
especificación de Eugenio. Borrar la ruta sin más sería incumplir la
especificación por la puerta de atrás.

**Y el matiz que lo resuelve: la promesa del documento se sigue cumpliendo.** El
camino rápido sin IA existe hoy — lo hace `/api/search` desde la #290, y con más
alcance: busca en las 20 tablas del grafo, no solo en grafos y publicaciones. Lo
que sobra es **la implementación vieja, no la función**. Esto es lo que hace que
la divergencia sea de forma y no de fondo, y por eso queda aquí anotado en vez
de tocar `docs/`.

La opción 2 se descartó por lo que cuesta de verdad: no escribir el registro,
sino leerlo. Un pendiente que depende de que alguien lea un fichero de registro
dentro de tres semanas es un pendiente que no se hace.

**Consecuencias**: las dos rutas siguen respondiendo, **públicas y sin sesión**,
como han estado siempre. Se borran cuando alguien toque `knowledge.ts` por otro
motivo, y ese día esta entrada dice por qué se pueden borrar sin incumplir nada.
Ver la deuda con su criterio en `09_TARGET_ARCHITECTURE/02_TECH_DEBT.md`.

**Lo que NO demuestra la medición por ruta**, por si alguien la usa para esto:
`src/server/medicion.ts` vive en memoria y se pierde en cada reinicio, y cada
despliegue reinicia. Sirve para «qué se está pidiendo ahora», nunca para «desde
cuándo no lo pide nadie».
## 2026-08-22 — Who opens a debate, and who closes it

**Context**: the veracity area needed a permission level for each operation, and
`src/server/CLAUDE.md` says to reuse the catalogue rather than invent a policy
per endpoint.

**Decision**, confirmed by Eugenio the same day:

| Operation | Level | Why |
|---|---|---|
| Open a debate, argue, cite a source | 1 (USER) | Same standing as publishing. A thesis asserts nothing about the commons: it asks. What it costs to be wrong is an argument against, which is what the thing is for |
| Close or reopen a debate | 3 (KNOWLEDGE) | Saying "this discussion is over" is a judgement about the commons |
| Move the veracity badge to verificada / disputada / refutada | 3 (KNOWLEDGE), **and never your own argument** | Signing your own claim as verified is not a review, it is an assertion with extra steps. An admin is not exempt: the rule is about who wrote it, not about rank |
| Move it to sin_fuente / con_fuente | **nobody** | Those two follow the citations. A hand that could set them would make the badge say something the sources do not |

**Alternative rejected**: level 2 (VERIFIED) to open a debate. It would have made
the area quiet by default, and a debate with nobody in it is worth less than a
wrong debate somebody corrects.

**Consequence**: `refutada` and `disputada` demand a written reason. Marking
something false without saying why leaves the author nothing to answer and the
reader nothing to check — the same rule as citing a source for a figure.

## 2026-08-26 — The trunk of knowledge is a GRAPH, not a tree (prog2)

Eugenio asked for a tree above the wheel: root "Red de Conocimiento" → three
areas (social / ecology / technology) → the fifteen objectives → down to
millions of pages, "each page linked like a mycelium to different branches".

**The decision, and it was his.** I offered a tree (one mother per branch) and a
graph (several). I recommended the tree and said why: with two mothers the same
branch is drawn in two places and "where does this live?" stops having one
answer. He chose the graph. Recorded here so that in a year it reads as a
decision, not an oversight.

**What the graph costs, concretely, and what was built to pay it:**

| Cost | Paid with |
|---|---|
| A cycle makes the drawing recurse forever — the browser hangs, no error | `seLlegaBajando` runs before every write. It carries a `vistos` set, which is not an optimisation: without it, a graph that already has a cycle hangs the very check meant to prevent one |
| Removing the last mother leaves a branch written but undrawable — alive in the database, invisible | `DELETE /api/tronco/arista` refuses the last edge and says why |
| The same node drawn twice reads as a duplicate someone will "fix" by deleting one | Nodes are keyed by PATH, not id; repeats are hollow, dashed, say "·también aquí", and do not expand — so their children are counted once, not twice |

**Two tables for one tree, on purpose.** `tronco_aristas` holds root → branches →
objectives; `subtemas` (0120) holds everything below. It looks like duplication
and is not: above there are fifteen names the house decides and that change once
a year; below, a million the public proposes, changing hourly. Different write
rates, different guarantees, different tables.

**The mycelium needs no new table.** `subtema_contenido` has been many-to-many
since 0120, so a page already hangs from as many subthemes as it likes. The rule
is: *a branch has one place, a page has many* — and that is what keeps the
left-to-right drawing drawable.

**The reparto is A, and its number is 7.** SOCIAL carries 7 of the 15. I said a
branch holding half of everything does not sort anything, and offered a 5×3
alternative. He chose A. Phase 1 is draggable precisely so that number can be
felt and changed by looking, not argued.

## 2026-09-30 — Carpetas reuse the `proyectos` table instead of a new one

**Context.** Eugenio renamed projects to folders that hold pages only.

**Options.** (a) A new `carpetas_paginas` table and move pages over; (b) keep
`proyectos` as the folder and change what the product does with it.

**Chosen: (b).** Pages already hung from projects through
`knowledge_windows.proyecto_id` (0043), and shared links, `/@who/slug`, custom
domains (`dominios_paginas.entidad_tipo = 'proyecto'`) and the share registry
all key on the project row. A new table would have broken every one of them
for a rename. The name `carpetas` was also taken: 0024's bookmark folders for
publications (`/api/carpetas`, `ORGANIZAR_CARPETAS`) — a different feature.

**Cost.** Internal names say `proyecto` while the product says `carpeta`
(`/api/proyectos`, `tipo: 'proyecto'`, `proyecto_id`). Renaming them is a
multi-table migration plus every client; not worth it until something else
forces it.

**Rescue, not move.** What a project held that is not a page was *copied* into
pages (0132), and the originals were left in place: tasks still live in
`roadmap_items` and show in `/tareas`. Nothing was deleted, so the rescue can be
redone or improved later without data loss.

## 2026-10-02 — Filling databases by chat with a model on our own server (recipes, not prompts)

**Context.** Eugenio: filling a site's databases by talking to the chat must cost
nothing — no credits on any external AI — and the AI should only *understand*
the request; *how* to do it must be preprogrammed.

**Architecture (`src/server/rellenarPorChat.ts`, `src/server/iaLocal.ts`).**

| Layer | What it does | Model? |
|---|---|---|
| Gate | Is this about data? (data verb, a table name or one of its words, or an existing entry + a column) | No |
| Rules | Form-like sentences: «añade a Productos: Miel, precio 12 €», «cambia el precio de Miel a 14» | No |
| Local model | Free-form sentences → slots of a recipe, output forced into a JSON schema whose enums are the page's real table and column names | Qwen2.5-1.5B on llama.cpp, in our container |
| Guard | Drops any value the person did not say (measured: the model invents prices and categories), recovers original casing, converts spoken dates, turns «add» of an existing name into «edit» | No |
| Typing | Every value through the grid's own `tipar`; select options matched by label | No |
| Proposal | Shown as a card; nothing is written until «Guardar» | — |
| Save | Re-validates everything server-side, then `bdInterno.crearFila` + `bdInterno.escribirCeldas` — the same permission and validation path as the grid | No |

Recipes today: `anadir_entrada`, `editar_entrada`. Adding one = a case in
`construirPropuesta` + `guardar` and its name in the schema enum.

**Why not let the model write.** House rule: a bug that depends on the model
behaving is postponed, not fixed. A 1.5B model misreads; here a misread is a
card the person discards.

**Why this model.** 2 vCPU / 3.8 GB shared with the site. Qwen2.5-1.5B-Instruct
Q4_K_M: ~1.1 GB, Apache-2.0, good Spanish, 2–4 s per request on a laptop.
Container capped at 1.5 CPU / 1.8 GB, one request at a time, queue of 2, 15
requests per person per minute. The 3B would be better at understanding but
its licence is not Apache and it would not leave room on this machine.

**Never silently paid.** If the local model is down or busy the chat says so and
offers «Pedírselo a la IA de pago»; it never falls through to a paid model by
itself.

**`bd.ts` change.** The body of `PUT /api/bd/filas/:id` became
`escribirCeldas()` (exposed on `bdInterno`), unchanged in behaviour, so the
chat and the grid share one write path.

## 2026-10-05 — A feed per theme without a theme column: keywords with the badge on

**Context.** No table ties a page, a row or a folder to one of the 15 themes
(`objetivos.ts` says so; `subtema_contenido` exists but almost nothing uses
it). Eugenio wanted a landing with everything about a theme, mine and public.

**Options.** (a) Add `objetivo_id` to every content table and ask people to
classify; (b) classify with the local AI at write time; (c) search by
keywords at read time, and show which signal each card came from.

**Chosen: (c), with (a)'s existing links honoured first.** Classified items
(`subtema_contenido`, `publication_links`) come first and say «Del tema»;
everything else says «Por palabras». Nobody is told that a keyword match is a
classification — that was the rule written in `objetivos.ts` on 2026-08-21.

**What it cost to get the keywords right** (three rounds): sub-topic names
looked like free vocabulary and were not — «público», «personas», «carga»,
«crisis» pulled posts from other themes. Kept: the theme's hand-picked stems
(title: one; body: two, three in long texts) and sub-topic names as whole
phrases. Dropped: single sub-topic words. Recall is lower; precision was the
complaint every round.

**Next step when it hurts:** (b). The free local model (`iaLocal.ts`) could
tag pages on save into `subtema_contenido`, turning «Por palabras» into «Del
tema» over time without a schema change.

## 2026-10-06 — A shop inside a database: roles on existing types, a product behind each row

**Context.** Eugenio wants the page/database builder to double as a product
builder, Notion style: properties «Precio», «Variantes», «Envío» and a «Botón
de compra» with a units selector, created by hand like any other property.

**Options.** (a) A parallel shop on `bd_filas`: its own cart lines, checkout,
stock and orders keyed by row. (b) New column types `precio`, `envio`,
`variantes` everywhere a type is switched on. (c) Existing types plus a
`config.rol`, one new type (`compra`), and an ordinary `products` row behind
each selling row.

**Chosen: (c).** Cart, checkout, reservations, orders, payouts and receipts
are reused untouched; a «Precio» sorts, filters, sums and charts as the
`moneda` it is. New code: `bd/tienda.ts`, `BotonCompra.tsx`, five entries in
the property picker, migration 0144.

**The copy is made on READ, not on write.** A row changes through many doors
(cells, title, photos, renamed options, AI filling). Each read of a table
with a buy button hashes the relevant values per row and writes only when
`products.bd_huella` differs; rows that left the table archive their product.
Cost: one extra SELECT per read of a shop table. It also means an anonymous
read can write — but only a deterministic copy of the owner's own data.

**Known edges.** Editing a database-backed product in Comercio is overwritten
by the row on the next read (the row is the source). Variants are by name and
share the product price/stock. The unverified-seller cap (30) applies: rows
beyond it show the reason instead of a button.

## 2026-10-18 — Published pages carry their content in the server HTML (Wikiproducts W2, SEO R1/R3/R16)

**Context.** Public pages shipped title + description in the HTML and the body
only as JSON in `window.__SITIO__`. AI search crawlers (GPTBot, ClaudeBot,
PerplexityBot) do not run JavaScript, so they saw nothing else. Wikiproducts'
SEO plan (`/mnt/project-files/wikiproducto/seo/requisitos-tecnicos.md`) makes
this the top blocker.

**Options.** (a) Full React SSR + `hydrateRoot` of the reading view;
(b) a separate static block→HTML writer injected into `#root`, replaced by
`createRoot` when JS boots; (c) prerender per bot (cloaking, rejected).

**Chosen: (b)**, `src/server/htmlBloques.ts`. It already matched how the custom
domain header worked (`cabeceraSitio.tsx`), needs no change to the client, and
the reading components fetch their own data (`Rejilla`, `RelacionesPublicas`),
which makes (a) a rewrite. Same HTML for every visitor; it only writes what the
page shows when read. **Cost:** two renderers of the same blocks can drift. A
new block type that wants to be indexable must register a writer
(`registrarHtml`). Moving to (a) later means making the reading view
data-in/props-out first.

**Canonical (R3).** Every page now declares one canonical URL: its site's active
custom domain, else its user subdomain. 301 redirects from the other forms are
**not** done yet: they change behaviour for every existing site and wait for
Eugenio's OK.

**Known gaps.** The database table in the HTML ignores the view's filters and
sort (it lists rows in their stored order, capped at 500); relation, file and
computed columns are left to React. The row page's own properties are not in
the public reading view today, so they are not in the HTML either: W1's
`Propiedad` block will add them, with its writer.

## 2026-10-18 — Community ratings: one criterion = one computed column (`comunidad`)

**Context.** Wikiproducts (plan §2.3, 3.3, 3.10): members rate each product 1-5
on calidad, precio, garantía, ecología, salud, estética and ética, and each
distributor on atención al cliente; the gallery sorts by any criterion; the
ranking must never read commission.

**Options.** (a) A rating block with its own criteria list in `bloque.datos`
and a separate «sort by criterion» feature in the gallery. (b) A new computed
column type whose cell is the score, filled on read from a `valoraciones`
table, like the buy button is filled from `products`.

**Chosen: (b).** Sorting (`?orden=`), filtering, formulas, the public API, the
comparator and «la mejor en cada criterio» (W1) all read a number in a cell
with zero new code. The block reads the table's `comunidad` columns as its
criteria. Pieces: `drizzle/0152_valoraciones.sql`, `src/server/bd/comunidad.ts`
(the maths, pure), `src/server/valoraciones.ts` (routes), the block in
`src/components/bloquesDatos/valoracion/`.

**The numbers.** Bayesian with a neutral prior: (5·3 + Σ w·x)/(5 + Σ w),
verified buyer w = 2, nothing shown under 3 voters. The prior is the scale's
middle (3), not the table's mean: measured in `scripts/probar-valoraciones.ts`,
with the table's mean as prior one popular 4.6 product lifts the prior and
three 5s outrank it (4.75 vs 4.6). The adjusted note ORDERS; the plain mean is
what is SHOWN, because «3,75» for three people who all gave 5 reads as a bug.

**Verified buyer is read, not stored.** A paid/sent/delivered order of the
product behind the row, or behind a row that links to it (offer → distributor).
A refund removes the weight by itself. Cost: one CTE over `pedidos` per read of
a rated table, limited to people who voted.

**Commission.** `bd/comunidad.ts` receives votes and row ids, never row cells;
the test fails if the word appears in that file or if 50 random commission
changes move the order.

## 2026-10-18 — A database's sheet template is a page; sheet blocks decide once and paint twice (Wikiproducts W1)

**Template.** `bd_tablas.config.plantilla.pagina_id` points to an ordinary
private page. Rejected: a new «layout» object with its own editor (weeks, and a
second editor to maintain). Cost of the choice: the row page in the editor
shows only its own blocks, not the template's; the template is edited on its
own page. On publish, the ampliación (`server/bd/plantillaFicha.ts`) puts the
template's blocks in front of the row's.

**Decide once.** Every sheet block is drawn by React and again as server HTML
for crawlers (SEO R1). What each shows (which rows, who is best, which
sentence for an empty recall list) lives in pure functions
(`bloquesDatos/ficha/vistas.ts`); both painters only loop over the result.
Rejected: each painter deciding on its own — they would drift, and Google
penalises markup that differs from the visible page.

**Roles by config, never by name.** A column says what it is in
`config.ficha` (sheet role), `config.grupo`, `config.comparar`. W5's offers
use `config.rol` on the offers table (its contract); the schema sets both
where they meet (EAN has `ficha: 'gtin'` and `rol: 'gtin'`).

**Offers: one table per category**, each with a «Producto» relation
(`rol: producto`, `reciproca`) to its product table, as W5 reads them. A single
offers table would have needed five product columns, four empty per row. The
products' «price from/to» and «number of offers» are aggregates over that
relation seen from the product side (`direccion: destino`), so there is one
list of links, not two that can disagree.

**Provenance per cell** in `bd_filas.procedencia` (jsonb by column id), not a
side table: it travels with the row, is read in the same query, and adds no
junction table (CLAUDE.md rule 6).

## 2026-10-18 — Readable row URLs from a per-table template (Wikiproducts W2, SEO R2)

**Context.** Product sheets are database rows, each with its page at `/p/BDF…`.
SEO R2 asks for `/category/brand-model`. Agreed with W1 (product sheet) and W3
(data loading) through the coordinator: one product table per subcategory, the
URL's category is fixed text in the template.

**Chosen.** `bd_tablas.config.ruta` holds a template (`powerbanks/{Marca}-{Modelo}`);
the resulting path is stored in the row page's existing `knowledge_windows.slug`
(unique per owner) with `/` inside, and old ones go to a history table
`direcciones_anteriores` that answers 301 forever. Alternatives rejected: a
`ruta` column on `bd_filas` (a second address field next to `slug`, two
lookups), and computing the path on every request without storing it (renames
could not redirect).

**Computed on read, not on write.** A row is written by five paths (grid, page,
public API, assistant, recurrences); hooking all of them is how one gets
forgotten. `asegurarRutas` runs from the sitemap, on a `/p/:id` visit and from
`POST /api/bd/tablas/:id/rutas`, and writes only what changed. **Cost:** a row
renamed in the grid keeps its old URL until one of those runs; the old URL
still works and the sitemap fixes it on the next crawl.

**At least two segments**, the first never an app route (`TRAMOS_RESERVADOS`),
so a row URL can never shadow an ordinary page (`/my-page`) or an app path.
On a custom domain an unknown two-segment path still answers 200 with the site's
root page, as before; on a subdomain and in casa it is a 404.

## 2026-10-18 — Wikiproducts purchases: one seller, a managed order per distributor (W5)

**Context.** Wikiproducts sells products it does not stock: the customer pays
the shop's retail price on our site and we buy it from the distributor, who
pays us a commission. The commission must be visible on every line and must
never decide the order (Eugenio's ethics code).

**Options.** (a) Each distributor a seller with its own Stripe account (the
existing multi-store cart, one payment per shop). (b) Every offer row belongs
to the Wikiproducts account: one cart, one payment, and the order is split
afterwards into one entry per distributor that a person places by hand.
(c) Affiliate links only, no checkout.

**Chosen: (b), with (c) alongside.** Distributors have no accounts here and
will not onboard to Stripe Connect for an MVP; (b) reuses cart, checkout,
reservations, receipts and webhooks untouched. The «Ver en la tienda» link
keeps (c) for shops we do not buy from. New: `pedidos_distribuidor` (0157),
offer roles on the existing column types (no new types), commission
snapshotted on `pedido_lineas` at payment.

**Rules fixed in code.** `ordenarOfertas` takes no commission input that it
reads; shipping is summed per distributor (one box each, the free threshold
measured on that shop's part only); a shop entry only moves forward
(«Incidencia» is the exit, delivered and cancelled are final) and the
customer's order is deduced from all entries and never goes back.

**Diverges from `docs/`?** Not that we know of; payment option A in Stripe
test mode is the plan's default, real keys wait for Eugenio.

## 2026-10-18 — Site support chat and paid expert consultations (Wikiproducts W6)

**Own tables, not `mensajes`.** Direct messages are person-to-person and need
a platform session. A site's support is answered by whoever is on the site's
team, and most askers have no account. `soporte_conversaciones` +
`soporte_mensajes` reuse the same notification paths (`avisar`, `telecomHub`).
Visitors without an account are identified by a random token in an HttpOnly
cookie on that host; only its sha256 is stored.

**No AI auto-answer yet.** Answering with the model when nobody is online is
one call per question and, on an encyclopedia that sells «no invented
claims», a wrong answer is worse than «we'll reply here». Left for Eugenio.

**Expert payments: Connect when the expert has it, else the platform holds
the money and records the debt on the consultation** (`cobro = 'plataforma'`,
`neto_experto_centimos`, cleared only with a transfer reference). Not reusing
`liquidaciones`: it is keyed by `pedido_id` and its unique index is per order.
Price and commission are read server-side from the expert row and frozen on
the consultation. The commission is shown to the buyer in euros.

**Double booking is prevented by a partial unique index**
`(experto_id, inicio) WHERE estado IN ('reservando','pagada','hecha')`, not
by a check-then-insert. A held slot expires with the 30-minute Stripe session.
Late payment for a taken slot is refunded automatically.

**Availability is stored in the expert's local time** (`zona_horaria`) and
converted per day with `Intl`, so DST does not move consultations; no date
library added.

### 2026-10-18 — W6: help chat hidden, expert payments on live Stripe

**Decision (Eugenio):** do not offer the site help chat for now, and use the
live Stripe account rather than test mode for expert consultations.

**How:** the `chat` block gets `enMenu: false` (kept in code: expert
consultations reuse the same conversation server, and blocks already placed
still render). Live vs test is decided only by `STRIPE_SECRET_KEY` on the
server, so no code path changes. Re-offering the chat is deleting one line.

**Consequence:** the paid Checkout flow was never exercised against Stripe
(not reachable from the build environment). The first real booking after the
merge is the first real test; a low-priced test consultation, refunded from
the management panel, is the cheapest way to check it.

## 2026-10-18 — Offers inherit the product sheet's visibility, same owner only

**Context.** `puedeConTabla` makes a table public only when it is embedded in a published page; an offers table is shown only through the sheet's «Ofertas» block, so visitors saw nothing. **Options.** (a) Ask authors to also embed the offers table somewhere public (leaks every row, every commission, as a table). (b) Treat any table with a «Producto» relation to a visible sheet as visible (lets anyone advertise on someone else's sheet). (c) Visible sheet + same owner for both tables. **Chosen: (c)**, in `permisoOfertas` (`src/server/ofertas.ts`). Only `OfertaPublica` fields leave; the commission is public by design.

## 2026-10-18 — What a Wikiproducts sitemap and site search contain (W2)

- **Sitemap.** A site where at least one table has a route template lists only
  pages and rows with a readable path. Rows without one (offers, auxiliary
  tables) and `/bd/…` table pages are left out: they still open, but they are
  not offered to search engines as pages. Alternative: list everything (510
  URLs, 409 of them `/p/…` rows that are thin or duplicate) or give every table
  a route. Sites without any template keep the old behaviour, so the change
  only reaches sites that opted into readable URLs.
- **Site search order.** Tiers derived from table structure, not names: rows of
  tables with a sheet template, then targets of those tables' direct relation
  columns (brands), then the rest. Alternative: a per-table priority setting —
  more control, one more field nobody would fill in.
- **R10 without a photo.** The spec (`requisitos-tecnicos.md` R10) lists a
  licensed photo as part of the indexing bar. Dropped from the bar and kept as
  `mejoras`, because the first catalogue went live with no photos and the rule
  kept every sheet out of Google. Diverges from the SEO requirements text.

## 2026-10-18 — Sheet: a fifth provenance nature, and the first paint waits for the sheet's blocks (W1)

- **`tercero` nature.** Values relayed by a shop, the press, a regulator or
  Wikipedia were stored as `declarado` and read «Según la marca» with a source
  that was not the brand (1,041 values). They now take `tercero`, shown as
  «Según <host>». Approved by the coordinator; W3a reclassifies by host.
  `no_publicado` reads per column (`config.sin_dato`, else a short map by
  loader clave, else «El fabricante no lo publica»).
- **Alternatives: same type AND comparable size.** Half to double the row's
  `tamano` column (energy or peak power), dropped if it leaves fewer than three.
  Alternative considered: a hand-set «segment» column per product; rejected
  because nobody fills it in and the size is already in the data.
- **CLS.** `main.tsx` waits (max 1.5 s, in parallel with the app chunk) for the
  reading chunks of the data blocks on the page the server sent, and for its
  community scores; meanwhile the server HTML stays visible. Alternative:
  importing the sheet blocks eagerly into the entry chunk — rejected, every
  humanity.wiki page would pay for them. Measured locally: 0.78 → 0.00.
- **«Sugerir una corrección»** reuses `POST /api/report` (`content_reports`,
  reviewed at level 3) with the reason prefixed «Corrección sugerida». Needs an
  account, like voting. A dedicated corrections queue is the right shape once
  volume justifies it; today the table has zero rows.
## 2026-10-18 — Site search tolerance, the 404 page, and the menu over the API (W2)
- **Search matches word by word, not the whole phrase.** Every word (singularised: `paneles` → `panel`) must appear somewhere in the page's "haystack" (title, table name, visible column values, block text), in any order. Typos are corrected only for words that appear in no title of the site, against that site's own title vocabulary (edit distance 1 for 4–5 letters, 2 from 6), and the correction is shown. Synonyms are a short hard-coded Spanish energy list in `buscadorSitio.ts` (`SINONIMOS`). Alternatives: `pg_trgm` (needs an extension in production and still no synonyms), or full-text search with a Spanish dictionary (stemming, but no typo tolerance). The in-code list is the cheapest that solves «powerbak» and «placa»; per-site synonyms in `config.sitio` are the next step if a second site needs other words.
- **An unknown address on a custom domain shows a 404 page, not the home page.** This replaces the 2026-08-22 decision («`lamieldelasierra.com/loquesea` shows the honey»): since SEO R16 the server already answered 404 + `noindex`, so the screen contradicted the status code. The home is one click away from the 404 page.
- **The menu API only accepts destinations inside the site** (a page of the same owner, the home, or a path starting with `/`), like the blocks API: a leaked key cannot plant an external link in a published menu. External links stay an editor-only action.
- **Contrast and 16 px are fixed with a scoped stylesheet** (`.sitio-lectura` in `index.css`) over the published reading frame, not by editing each block's classes. See the tech-debt entry.


## 2026-10-18 — Turning on a site's members from a migration (Wikiproducts)

Members can only be activated with the owner's session (`PUT /api/sitio-miembros/:raiz/config`); the `/api/v1` key does not reach it. For Wikiproducts the activation went into migration 0159, keyed by the site's address and guarded by "no config yet", rather than a new public-API endpoint or a step in `cargar-en-servidor.sh` (owned by W3a). Alternative kept open: a `/api/v1` members endpoint, if other sites need it scripted. Cost of switching later: the migration is a one-off, nothing depends on it.
## 2026-10-18 — Product sheet header from columns, and the layout as a script (W1)

**Decision.** The shop-style header is the existing `propiedad` block in `cabecera` style. It reads price, score and key figures from the row's columns, and no new block type was added. The key figures are chosen by loader key, in code (`DESTACADAS_POR_CLAVE`).

**Why.**
- The key figures live in code because production column config cannot be patched through `/api/v1`; it is the same reason `ROL_POR_CLAVE` exists.
- The order of the sheet lives in `plantilla-ficha.json` and is applied by a script, because a template's blocks can only be changed one by one through the API.

**Alternatives.**
- A new «compra» block. Rejected: the price and the score would then be painted by two blocks.
- Editing each template by hand. Rejected: there are five templates, and a by-hand edit cannot be reproduced on a fresh copy.

**Cost of the shortcut.**
- `plantillaInicial()` repeats the JSON's order: two lists to keep in step, about 5 minutes to unify when the API can read a file.
- The script rewrites every data block of a template when the order differs, which is about 28 API writes per table, once.


## 2026-10-18 — A row whose last route segment has an empty column gets its title there (W2)

Before: a missing column anywhere in the route template left the sheet at `/p/:id` "until its data is complete". In Wikiproducts some products genuinely have no model code (Riapow, two lights), so they would never get a readable address, and the search linked them to `/p/…`. Now an empty column in the LAST segment falls back to the row's title. In any other segment the old rule stands, because a half address (`/-a1689`) is worse than `/p/:id`. If the data arrives later the address changes, and the old one is kept in `direcciones_anteriores`, which redirects. Alternative rejected: an explicit fallback syntax in the template (`{Modelo|Nombre}`). It is more general, but it costs a parser change and a migration of every template for a case that today has one answer.

## 2026-10-18 — Folding a guide through the API instead of rewriting the page (W2)

The subcategory guide had to fold on load. Options: (a) `PATCH` the whole block list from the loader, (b) let `crear-esquema`/`cargar` write it folded, (c) a narrow `fold` route on API v1. Chose (c): API v1 only edits text, so (a) would have opened a general write path; (b) only covers new pages. The route moves the blocks that follow a top-level heading into it (until the next heading of the same or higher level or a database block), is idempotent and checks ownership with `paginaParaEditar`.
## 2026-10-18 — Shop conditions live on the distributor row, not on each offer (W5, evaluator round 2)
- **Decision**: delivery days, shipping rule, returns, warranty handler and the policy link are typed columns of «Distribuidores» (found by `config.rol`: `entrega_min`, `entrega_max`, `envio_tienda`, `envio_gratis_desde`, `devolucion_dias`, `devolucion_gratis`, `garantia`, `envia_espana`, `condiciones`, `condiciones_fecha`). The offer row keeps `plazo`/`envio`, which override the shop's rule when present.
- **Why**: these are per-shop policies. Copying them into 143 offer rows would mean 143 places to update when a shop changes its returns window.
- **Alternatives**: per-offer columns (rejected, duplication); free text on the distributor (the old `envio`/`devoluciones` texto_largo; kept for history, not read by the box, since a sentence cannot be compared or say «unknown» distinctly).
- **Rule**: conditions are read only from a distributors table with the same owner as the offers table, so a foreign row cannot promise «free returns» on someone's sheet.
- **Unit**: delivery is shown as plain «días». Shops publish working days, calendar days or neither; the published unit travels in each value's provenance note.

## 2026-10-18 — Third-party ratings are a separate, sourced fact, never a vote (W4)

The evaluator (round 2) scored criterion 4 at 5 because no sheet had any rating, and community ratings cannot be invented. We now show ratings published elsewhere (Trustpilot for shops; the maker's shop or a retailer for products) as a fact with source, link and the day it was read, in a box apart from the community block. They never feed `bd/comunidad.ts`, the ordering or the AggregateRating JSON-LD (Google only accepts ratings collected on the page, and a borrowed one would be a made-up rating to us). Amazon is excluded: robots.txt blocks it and its terms only allow its stars through its API.

**Alternatives.**
- Mix them into the community score as prior votes. Rejected: the score would stop meaning "what people here said", and a sheet could rank on a figure nobody here gave.
- A dedicated column type. Rejected for now: a hidden long-text column with JSON plus a validator costs nothing in the column editor. A real type is about 1 h (editor + cell + export) once a second site needs it.

**Cost of the shortcut.** The figures are copied by hand and go stale; the date is shown so a reader sees how old they are. Refreshing them is a re-run of the research, not automated.


## 2026-10-18 — Rubric criteria in «La mejor en cada criterio»: votes first, named data until then (W4)

Evaluator round 3 (fix 5): the alternatives block ranked by technical figures only, so «the best in ecology / in ethics» did not exist. The block now leads with the rubric criteria. Each is decided by community votes once two products have a note, and until then by one published figure that is named on the line: price per unit, warranty years, declared cycles or annual degradation, and recalls among searched products. Quality, aesthetics and ethics show only with votes.

**Alternatives.**
- A new block. Rejected: two «best in» lists on one sheet.
- A composite «ecology score» mixing chemistry, repairability and cycles. Rejected: the weights would be our opinion presented as data.

**Cost.** The criterion → column map (`RUBRICA` in `ficha/vistas.ts`) is by `config.clave`, so a new table needs its keys there. That is about 5 minutes per table.
## 2026-10-18 — Catalog filters as visitor chips over the existing view filters (W2)

Evaluator round 3 wanted category filters visible. Options: (a) a new block config listing which filters to show, set by the loader; (b) derive them from column roles/keys at render time; (c) open the generic «Filtrar» menu by default. Chose (b): zero loader changes, works for any catalog-like table, and the tramos come from the data (thirds, two significant digits). Filters go through the existing visitor path (`filtros`/`orden` URL params on `/api/bd/tablas/:id`), ANDed with the author's view filters. Cost of moving to (a) later: one config field read by `MandosCatalogo`.
## 2026-10-19 — Gallery «Comparar» reuses the sheet comparator (W4)

Evaluator round 4: the visitor should choose what to compare. Options: (a) a new compare page with mode `url`, which needs a page per site created by the loader; (b) link to the first ticked product's sheet with `?comparar=` for the rest, reusing mode `fila`; (c) a comparison modal inside the gallery. Chose (b): no new page, no loader change, the address is shareable, and the first product is pinned on the left on phones as on any sheet. Shown only when the table has ≥2 `config.comparar` columns, so non-product galleries never change. Cost of moving to (a) later: the bar's `href` only.

## 2026-10-19 — A catalog's default order is decided by the server in reading mode (W2)

Evaluator round 4: «"Orden de la página" no explica qué criterio sigue». Options: (a) relabel the manual row order; there is no honest name for it, it is the loader's insertion order; (b) have the loader create a table view sorted by size; that needs a views endpoint in `/api/v1` plus a full load, and the editor would lose drag-to-reorder for those tables; (c) the client applies a sort after the first load; a second fetch and the cards reorder on screen (layout shift); (d) the server sorts by `columnaOrdenCatalogo` when there is no author or visitor order and the request says `lectura=1`. Chosen (d): one rule in one helper, the selector's label reads the same helper, and the editor is untouched. Cost of switching to (b) later: the views endpoint (~1 h) and deleting four lines in `bd.ts`.

## 2026-11-04 — Calendario Arte: one JSONB row per month, defaults in code
Options: (a) one row per day phrase and per field; (b) one `contenido` JSONB per (year, month) holding only what was edited, merged over `src/data/calendarioArte.ts`; (c) all content seeded into the database by the migration. Chose (b): the screen edits and prints a whole month at once, an empty table renders the full calendar (same idea as `textos_editables`), and `version` gives optimistic locking per month (409 instead of silent overwrite). Month 0 holds what is common to the year (design principles, style folder). References live in their own column and route so adding a photo never conflicts with someone editing phrases. Cost of moving to (a) later: a migration that explodes the JSON (~1 h) and the merge function.

## 2026-11-04 — Calendario Arte: print through the browser, not a server PDF
Options: (a) server-side PDF with the Playwright already in dependencies; (b) `window.print()` of a portal rendered at real millimetres, with `@page` A3 or A4. Chose (b): what is printed is exactly the component on screen, text stays vector, uploaded illustrations go out at full resolution, and no server CPU (2 cores) is spent. Cost: the person has to pick «Guardar como PDF», margins none and background graphics; the export menu says so. Moving to (a) later is ~2 h (an endpoint that loads the same page headless).

## 2026-11-04 — Calendario Arte: who edits
Editing what ends up printed needs level 3; proposing an idea, level 1. Reading is public, because the QR on paper has to open without an account. Declared in `seguridad/politica.ts`.

## 2026-11-05 — Calendario Arte: editing open to anyone, without an account
Eugenio: «haz que cualquier persona sin necesidad de registrarse pueda editar el contenido desde este enlace, pero que no se indexe en Google». This supersedes the 2026-11-04 decision («Editing what ends up printed needs level 3»).
Options for "anyone": (a) open routes, made safe by history + rate brake; (b) a secret edit token in the URL, with the public link read-only; (c) keep login. Chose (a) because it is literally what was asked («desde este enlace»). What makes it acceptable: a snapshot before every change (at most one per 10 minutes while editing, always before restore/reset), restore available to anyone, the house brake (`frenos`) keyed by IP and hour (600 writes, 40 images, 30 ideas per hour), and images only from our own uploads (an external URL would let anyone plant a tracking pixel). Constitution rule 2 («toda entidad tiene autor»): anonymous edits are recorded with author NULL, shown as «Visitante sin cuenta»; no IP is stored anywhere (the brake keys expire in 2 days). Switching to (b) later: ~1 h (token column, check in the five write routes, read-only UI without it).
Not indexed: `X-Robots-Tag: noindex, nofollow, noarchive, noimageindex` on `/calendario-arte*` and `/api/calendario-arte*` plus a `robots` meta tag from the page. Deliberately not in `robots.txt`: a blocked URL can still be indexed because Google never reads its `noindex`.

## 2026-11-05 — Calendario Arte as a standalone app outside the Layout
Eugenio asked for its own logo and menu and none of Wiki Creator's chrome. Options: (a) a "bare" flag on the Layout; (b) a top-level route like `/formulario/:token` and the public pages. Chose (b): the Layout's tools, search, login, feedback and AI buttons simply never mount, and nothing in the Layout has to learn about this page. Global things that run outside React still had to be told: the iOS install prompt (`avisoInstalar.ts`) now skips `/calendario-arte`. Editing is always on (Notion-like) with a «Vista final» toggle instead of an «Editar» mode. Fonts are self-hosted with @fontsource and loaded on demand (none of the 10 families is in the main bundle). Folder items are the same `referencias` list with a `tipo` (ilustracion | boceto | referencia); untyped = referencia, so older items keep working.

## 2026-11-05 — Aeromóvil Gota: one geometry in TypeScript, mirrored in a CadQuery script
Eugenio asked for a CAD deliverable with layers and a page where the design can be tuned. Options: (a) generate STEP on the server on every change (CadQuery/OpenCASCADE in the container, ~1 min per model and ~400 MB of wheels); (b) compute everything in the browser and ship a STEP of the default design plus the script and a params JSON to regenerate it locally; (c) browser-only meshes, no STEP. Chose (b): the server stays as it is, the page is instant, and a real STEP with named layers exists. Cost: the formulas live twice (`src/components/aeromovil/geometria.ts` and `public/aeromovil/aeromovil_cad.py`) and must be changed together; the header comment of both says so. Doors exist only in the viewer; the STEP skin is closed.
Improvement mailbox: a comment IS a pending task (one table, `aeromovil_tareas`, with a state), copied from the Calendario Arte pattern: open without account, IP+hour brake, honeypot, nothing deleted. Page outside the Layout like `/calendario-arte`; the iOS install prompt skips `/aeromovil`.

## 2026-11-05 — Aeromóvil Gota: ownership through a page row, and `config.ruta`
The sidebar only lists pages inside a project, so "appear in his sidebar as a page" needs a project and a `knowledge_windows` page owned by Eugenio (migration 0165, looked up by e-mail, idempotent). Options for where the page points: (a) a normal document with a link to /aeromovil; (b) a `config.ruta` that the menu and the document opener follow. Chose (b): one click lands on the app, and any future standalone screen can get its sidebar entry the same way. Only internal paths matching `^/[a-z0-9][a-z0-9-/]*$` are followed, never another host. The owner of the Aeromóvil is that page's `creator_user_id`; changing a task's state now needs the owner or an admin (`PATCH /api/aeromovil/tareas/:id` moved from `publica` to `propietario`), while commenting stays open. If the row is missing, only admins decide.

## 2026-11-05 — Arquitectura: one parametric geometry feeding 3D, plans and numbers
Eugenio asked for an editable 3D world of the Circular Human Community with sliders, plans in a CAD format, top and front views and the map dimensions. Options: (a) model it in a CAD tool and publish files; (b) a parametric model in the browser from which the 3D view, the DXF/SVG plans and the dimension table are all derived; (c) a 3D-only toy. Chose (b): a slider changes all three at once, so the plan downloaded is exactly what is on screen. `src/components/arquitectura/geometria.ts` is pure (no three.js) and is run by the exporters too. Rendering a 30 km city in a few dozen draw calls: flat surfaces merged per layer and painted without depth test in a fixed order (no z-fighting from 20 km to 2 m), everything else instanced, trees only inside a "detail" scope, logarithmic depth buffer. DXF is AutoCAD R12 (AC1009) with a LAYER table and `$INSUNITS = 6` (metres): the most widely readable flavour; R12 has no Unicode, so texts are transliterated to ASCII. Nothing is persisted server-side (no table, no route): parameters live in localStorage and in a shareable `#p=` link; moving to a saved-designs table is ~2 h if versions need to be shared between people.
## 2026-11-05 — Aeromóvil Gota: saved designs store parameters, edited by creator key
A design is `{nombre, parametros}` in `aeromovil_disenos` (migration 0167): parameters, not geometry, so old designs benefit from model fixes; `{}` means "the current defaults". Options for who edits: (a) anyone (like the calendar, with history); (b) accounts only; (c) creator via a random key kept in their browser, plus the owner/admins. Chose (c): it keeps saving open without an account and stops one visitor overwriting another's design without needing a history table. Only the SHA-256 of the key is stored, so a backup carries nothing that can edit. Removing archives (`archived_at`). Weight model: tubes are weighed from the model geometry with the chosen material; bought parts and laminate per m² come from sliders whose min/max define the «todo ligero / todo pesado» range.

## 2026-11-05 — Arquitectura: prototypes with baked vertex colours, tinted per instance
Eugenio asked for more realistic buildings and roads, loading identical buildings only once. Options: (a) glTF models downloaded per building type; (b) procedural prototypes built once in code (`prototipos.ts`), merged into one geometry each with per-vertex colours (wall, glass, tile…), drawn with InstancedMesh and tinted by instance colour; (c) per-building meshes. Chose (b): no download, one GPU call per model type, and the instance colour multiplies the vertex colour so one nest/annex model serves every system colour while glass and tiles stay readable. Ground textures are painted on 256 px canvases at first use (`texturas.ts`) and mapped in world metres. Switching to (a) later (artist-made glTF) only replaces the factory functions; the instancing stays.

## 2026-11-05 — Aeromóvil Gota: other velomobiles are silhouettes, not CAD
Eugenio asked to "extract the 3D model" of the AeroRider and the Quatrevelo from web photos and drawings and compare it with ours. No CAD of either is public, and the agent cannot measure pixels of web photos it only displays. Options: (a) hand-model each one in CadQuery from photos (~half a day each, still a guess); (b) a silhouette model — side profile (top/bottom), plan half-width and wheel positions, in metres with our origin — built from the published dimensions, rendered as superelliptic sections; (c) a table of numbers only. Chose (b): it is enough to compare size, shape and footprint, and the same structure is what the photo tool produces, so catalog and user models share one renderer and one comparison. The catalog lives in code (`referencias.ts`); user models in `aeromovil_referencias` (0168) with the same creator-key rule as designs. Photo processing runs in the browser (corner-colour background, largest connected blob) so photos never reach the server. The ghost is drawn without depth test so it reads over our opaque body in the side view.

## 2026-11-05 — Aeromóvil Gota: ground clearance lifts the whole interior
`clear` used to move only the fairing bottom while the chassis sat at fixed heights (YS 0.20, HIP_Y 0.36), so at Eugenio's default of 21 cm the main beam stuck 5 cm out of the bottom. Options: (a) keep two parameters (skin clearance and chassis height); (b) one "altura de los bajos" that offsets every chassis-mounted height by `clear − BAJOS_BASE` (0.13, the clearance the interior heights were designed for); (c) clamp the slider so the skin never goes above the beam. Chose (b): it is what "underbody height" means to a person, and the beam can never poke out again. Wheels stay on the ground; swingarm pivot, parallelogram arms and uprights follow the frame, with the upright stretched down to the hub. The bottom bracket keeps its own height (max(0.48, beam + 0.10)) because raising it pushes the pedals into the fork crown. Same change in `aeromovil_cad.py`.

## 2026-11-05 — Aeromóvil Gota: autosave only what this browser created
Eugenio asked for designs to save themselves. Options: (a) autosave whatever design is open; (b) autosave only designs whose creation key is in this browser, manual save for the rest; (c) also auto-create a design when none is open. Chose (b): designs have no history, so autosaving the base design or someone else's on the first slider move would overwrite work with no way back; and (c) would fill the shared list with every visitor's experiments. Throttled to one write per 40 s after 3 s idle, under the server brake of 120/hour/IP; a final keepalive PUT on pagehide. Cost of (a) later: a `aeromovil_disenos_historial` table and an undo (~2 h).

## 2026-11-05 — Aeromóvil Gota: long-wheelbase recumbent frame with a direct chopper bar
Eugenio asked for a Tour Easy-style frame and bar. The indirect steering (mast between the knees plus drag link) is replaced by a stem on the steerer and a bar sweeping back outside the knees: fewer parts, and the brake levers sit where the hands are. Cost: a tiller effect (grips ~0.6 m behind the steering axis swing sideways when turning), which is why the fairing check rotates the bar ±15°. Curved tubes are a list of pass points through one Catmull-Rom shared by viewer, drawings, mass and the CadQuery script (as overlapping straight segments there: a swept spline in OCC made the STEP fragile). The windshield start was anchored to BB+0.13 so moving the BB back 3 cm did not change the skin split, which had tripled the STEP size.
## 2026-11-05 — Calendario Arte: «Crear nuevo diseño» is a queue drawn by Eugenio's own scheduled Claude, not a server-side AI call
Eugenio asked for a button that gets Claude to draw a new design without the chat, paid by his Claude subscription rather than API credits, checking every 30 s. Options: (a) call the Anthropic API from the server (~1–1.5 € per design, would also drain the platform's 2 €/day AI cap and switch off the chat); (b) put his subscription token (`claude setup-token`) on the server and spawn Claude Code per request — **not allowed**: subscriptions may not serve third parties or be stored on a server (code.claude.com/docs/en/legal-and-compliance); (c) the button only writes a row to `calendario_arte_disenos` (0169), and a scheduled task in his account draws the queue. Chosen (c). Scheduled tasks start at most hourly, so each run polls `POST /robot/pasada` every 30 s from a shell loop (no model tokens while idle) for ~55 min; the next hourly run takes over. Claiming a job is atomic (PATCH to `dibujando` only from `en_cola` or stale >2 h). The routes are open like the rest of the calendar (rate-limited, images must be uploaded here). Needs `humanity.wiki` in the cloud environment's allowed domains. Instructions for the bot: `design/calendario-arte/DIBUJANTE.md`.

## 2026-11-05 — Calendario Arte: designs listed in code, favourite separate from the printed one
`ContenidoMes.disenos` (generated, never saved) lists the house designs 1..N; generated designs come from the queue table and are appended at load. `favorito` (saved) is what the page shows on load — default Design 2, Eugenio's choice — and is independent of `imagen`, which is what prints. «Vista final» shows the printed one. Only designs someone has looked at are loaded (3+ print-size JPGs × 12 months would be >100 MB).
## 2026-11-05 — /arquitectura: the community breaks the "ring at 0.2·R" rule
Eugenio asked for the forest in the centre, the hub further north and the village road bending over the top through a roundabout. Options: (a) move the parent ring itself further from the community centre — the whole village geometry (ring radius, spacing, village size) would change; (b) keep the ring where it is and **bend it locally** over each community with a C1 bump that rejoins the ring tangentially at ±X. Chose (b): the village and city stay identical, the bend is contained in each community, and the ring arcs are simply cut between bends. Village and city keep the original rule. `desplazamientoDivisoria` still positions the community relative to the ring.
Animation: one instanced mesh per crowd, matrices rewritten each frame, agents loop along precomputed lane polylines (`Mundo.rutas`); no collision or right-of-way. Chosen over a traffic simulation because the goal is to show life in the plan, not to model traffic.

## 2026-11-06 — Aeromóvil 1: a second vehicle in the same page, not a second page
Eugenio asked for the Aeromóvil 1 (a four-wheel electric car shaped like the SZEmission) to become the default, with every layer, cut, occupants, doors, trunks, batteries and components. Options: (a) a new page `/aeromovil-1` with its own viewer and sidebar; (b) one page and one viewer, with `Parametros.disposicion` choosing between two geometry modules (`geometriaA1.ts`, `geometria.ts`'s Gota) behind one `Modelo` union and one `Superficie` abstraction (frame + section + zones + doors); (c) rewrite the Gota into the A1 and drop the Gota. Chose (b): designs, autosave, the catalogue of other velomobiles, drawings and export keep working for both, old saved designs (no `disposicion`) still open as the Gota, and the viewer code that was already generic (skin grid, doors on pivots, chassis tubes) is shared. Cost: `Aeromovil.tsx` carries two sidebars and the viewer two "mobile" builders; ~15 % of the viewer is Gota-only and could move to its own file (~1 h) if a third vehicle ever comes.

## 2026-11-06 — Aeromóvil 1: shape fitted by an evaluator agent, in rounds
The first A1 did not look like the photos and the agent could not measure what it drew. Options: (a) keep eyeballing; (b) a separate evaluator agent that reads photos and renders, measures silhouettes in pixels and returns quantitative, prioritised changes in terms of the model's control curves, applied by the builder, iterated; (c) image-based optimisation of the parameters. Chose (b), three rounds. Round 1 overshot in two places (canopy width 0.66 instead of 0.48, windshield at u = 0.10 instead of 0.19) and round 2 corrected them with grid measurements, which is why the evaluator must measure and not describe. What remains (sharp shoulder crease, concave fillet at the canopy base, rear-wheel fairings as bulges) is below what one superellipse exponent per half can express.

## 2026-11-06 — Aeromóvil 1 CAD: the viewer exports geometry, the script converts it
The Gota's CadQuery script duplicates every formula of `geometria.ts` (known debt). For the A1, options: (a) duplicate again (~400 lines of Python to keep in step); (b) `cad.ts` serialises the computed geometry (skin patches as point grids merged into large faces, tubes with pass points, wheels, boxes, seats, mannequins) and `aeromovil_1_cad.py` only builds solids from it; (c) opencascade.js in the browser. Chose (b): one source of truth, and the script is 200 lines that never change when the shape does. The STEP is bigger (22 MB raw, 5.8 MB zipped) because each patch is a thickened B-spline face instead of one lofted solid; a loft of the exported control sections (`cuadernas`, also in the JSON) is the way back to a small file (~2 h). The Gota keeps its script until someone needs to touch it.

## 2026-11-06 — Aeromóvil 1 components: catalogue in code, choice in the design
Each component page shows weight (from the parametric model), an estimated cost, suppliers and alternatives. Options for where "which alternative" lives: (a) a table per design; (b) `P.variantes` inside the design's parameters, with each alternative carrying the parameter patch it implies (`mMotor: 8`, `whKg: 125`…). Chose (b): the choice is saved and autosaved with the design, the 3D mass and the checks recompute from the patched parameters, and no migration was needed. Costs are hand-written estimates from public catalogues (Nov 2026) and will drift; the catalogue (`componentes.ts`) is code, so updating a price is a PR.

## 2026-11-06 — Aeromóvil 1 cabin: one canopy surface, zones for glass, pillars as a sloped boundary
Eugenio asked for an XL1-style flat windshield (default, no bubble option), raked A-pillar bars, side windows and a solar roof sloping to the tail like the Aptera. Options: (a) model windshield, windows and roof as separate surfaces; (b) keep the single canopy surface and express glass vs solar as zones in (u, θ), with the raked pillar and the raked window rear edge as θ-ranges that depend on u (`Zona.tDe`), and draw the frames as sunk tubes along those same lines. Chose (b): doors, trunk lid, checks, areas, CAD export and the click-to-component all keep working unchanged, and the cell-by-cell boundary is hidden under the frame tube. The evaluator agent measured the first render against the photos and its eight changes were applied in one pass; a second round was skipped at Eugenio's request to publish after one.

## 2026-11-06 — Aeromóvil render: image-to-image from the viewer's own capture, raw body, session + brake
Eugenio wants a "photo of the built vehicle" of the view he is looking at. Options: (a) text-to-image from a description (cheap, but it never matches the shape or the view); (b) image-to-image: capture the WebGL canvas and ask Gemini to turn that frame into a photograph (`generarImagenDesdeImagen`, same `gemini-2.5-flash-image` family already used elsewhere); (c) a local path-tracer in the browser (hours of work, no "real world" look). Chose (b). The capture (~0.1–1 MB) cannot travel as JSON because `server.ts` is frozen with a 100 kB `express.json` limit, so the route takes `application/octet-stream` with its own `express.raw` (6 MB) and the view name and a short description go in the query string. Each call costs money, so the route needs a session and `FRENO_RENDER` (12/h per IP, then closes), listed in `politica.ts`. The image comes back as a data URL and is not stored: a gallery of renders per design would be the next step if people use it (one table, ~1 h).

## 2026-11-06 — Aeromóvil 1: gaskets, divider and the navy nose are skin zones, not extra meshes
Eugenio asked for credible windows, door cut lines like the XL1/Aptera and an Aptera-style navy nose with the logo. Options: (a) draw gaskets and the nose as separate meshes floated over the skin (z-fighting, duplicated area, invisible to the CAD); (b) two new `Piel` kinds, `marco` and `morro`, resolved by the same zone machinery as glass and solar, so the viewer, the areas and the CAD export all see them, and the CAD treats both as body. Chose (b). Cost: every `Record<Piel, …>` grows by two entries, and a zone boundary sloped in (u, θ) still shows the mesh's teeth, which is why the frame tubes now run along the gasket's outer edge. The body opening under the canopy is a `hueco` zone for the same reason: the cabin floor is the chassis, not the skin.

## 2026-11-06 — Aeromóvil 1: the door closes on structure (pillar bar + safety hoop), the rear gives up its towers
Eugenio asked for a steel hoop between the two seats where the pilot's door closes, hinges on real bars, and a rear end without a cage so the trunk is flat and as big as possible. Options for the hoop: (a) a decorative tube in the viewer only; (b) a chassis `tubo` with a curve (counted in mass and exported to CAD) that also becomes the door's rear edge (`uArco`) and the window divider. Chose (b). For the rear suspension: (a) keep the McPherson pair (needs 70 cm towers in the trunk); (b) trailing arms with laid-down dampers anchored at `ys + 16 cm` under a flat trunk floor. Chose (b): the floor height is computed from what sits beneath it (`yMaletero`), so a taller motor or inverter raises the floor rather than poking through it. Cost: the rear roll stiffness now depends on the stabiliser bar and the arm geometry is a sketch — a real design needs a kinematics check before any part is cut.

## 2026-11-07 — Escaparate pages (Colabora, Sala de prensa, Quiénes somos): one data block with sections, not a page-level view
Options: (a) special blocks rendered by `BloquesLectura` and by `htmlBloques`; (b) a page-level view like `VistaProyectosSitio`. Chose (a), through the existing data-block registry (`bloquesDatos/escaparate`): the text stays as ordinary blocks Eugenio edits, the editor already shows registered data blocks, and `htmlBloques` already has `registrarHtml`. One type with `datos.seccion` rather than fourteen types: one folder, one registry entry, one server writer. The data travel inside the block (`datos.precargado`, added by an ampliación) so the first client paint equals the server HTML, which is rendered with the same component through `renderToStaticMarkup`: no skeleton, no extra request; the editor asks `/api/sitio/escaparate/:raiz/:seccion`. Cost: the page payload carries the data (the press room sends ~120 kB of JSON for ~170 news items, ~60 kB gzipped for the whole HTML). If the archive reaches the thousands, `medios` should page from the API instead (about an hour). Review of the same day: the escaparate header goes only to pages that carry an `escaparate` section and are not the visible row of a table (the first rule, «everything that is not the root, a project or a person», changed 17 existing public pages); the alternative, an explicit `config.paginaEscaparate` flag, was rejected because the sections already say it and a flag could drift from them.

## 2026-11-07 — Garage Twizy from a third-party mesh; wind tunnel as an illustration, not CFD
**Twizy body.** Options: (a) keep improving the hand-coded lofts; (b) use StreetDrone's SD-TwizyModel STL (Apache 2.0, the only openly licensed Twizy mesh found); (c) a commercial model. Chose (b): it is the real car's shape, the licence allows redistribution with the notice and a statement of changes (both in `public/aeromovil/garaje/LICENSE-SDTwizy.txt`), and the conversion is a script in the repo that reproduces the binary byte for byte. The STL disagrees with Renault's sheet (wheelbase 1 650 vs 1 686, height 1 577 vs 1 454, the rear pod 18 cm past the rear wheel when the sheet says flush), so the sheet wins: per-axis scale plus a smooth quadratic compression of everything behind the rear seat. Its wheels were boxes and are drawn in code. Format: a custom `TWZ1` binary (int16 positions at 0.1 mm, uint16 indices, parts grouped by material) instead of glTF, to avoid shipping `GLTFLoader` for one model; if a second garage model comes from a mesh, switching to GLB costs about an hour and is the right call then. Cost now: the part indices in the script depend on the STL's connected-component order, so a different STL needs a re-check.
**Wind tunnel.** Options: (a) a real solver (lattice Boltzmann in a worker or on the GPU); (b) a kinematic illustration from each car's silhouette. Chose (b): a believable 3D solver in the browser is days of work and would still be wrong in ways nobody here could audit, while the decision Eugenio needs — how much the air costs each car — comes from Cd and frontal area, which the card shows with their sources. The lines conserve the area the car takes from the air (r² = r0² + R(x)², ground reflected), never enter the body, take one side for good, and get a wake sized by the tail's last section; the screen says it is an illustration. Each garage vehicle opts in with `aero` and `envolvente` in `VehiculoGaraje`; without them the tunnel draws nothing for it and the card shows no row, rather than inventing a Cd.

## 2026-11-07 — Aptera drawn from stations; overlay with a depth pre-pass; tunnel card at the wheels
**Aptera.** No openly licensed mesh exists (marketplace models are paid or unlicensed), so the body is a set of superelliptic stations in `garaje/forma.ts`. The mesh, the tunnel silhouette and the frontal area all come from the same stations, so they cannot disagree. Windows, solar panels and lights are separate patches 2–3 mm off the skin whose edges follow curves (belt line, roof cut); classifying the body quads instead gave stair-stepped edges. Track, overhangs and body width are not published and come from press photos, inside the published overall sizes; this is written in the file header and in the card's sources.
**Overlay.** Options: (a) a translucent hull rebuilt from each car's silhouette, like the velomobile comparison; (b) the real model, translucent. Chose (b) with a depth-only pre-pass plus a «less or equal» colour pass, so only the front skin of each ghost shows instead of every interior part on top of the others, and with silhouette lines drawn over everything. Only the line that reads in the current view is shown: side profile, plan outline or largest section. Cost: the GTAO pass sees the pre-pass depth, which adds a little grain on the ghosts; acceptable for a comparison view.
**Tunnel card.** At the wheels (air + rolling), not at the battery: the A1's 88 % efficiency and 250 W of equipment are this project's assumptions and would be invented for the other cars. Rolling uses Crr 0.009 for every car with car tyres; it is the A1's value, and the default A1 runs the same tyre sizes as the Twizy. The other cars' rows say it is assumed.

## 2026-11-08 — Aeromóvil import duties: one data module, rates read from TARIC mirrors, prices estimated

**What.** New section `/aeromovil/aranceles` (Eugenio: «aranceles de importación de China a España con todos los componentes… menos el chasis y el carenado… si es solo IVA ponlo aparte… compáralo con importar el vehículo completo»). Data and arithmetic in `src/components/aeromovil/aranceles.ts`, layout in `Aranceles.tsx`.
**Why a section and not a component field.** The duty depends on the CN code, and one catalogue component is declared under several codes (wheels = aluminium rims 8708 70 50 + tyres 4011 10 00, each with its own anti-dumping). So each piece carries `partidas` with a share of its price, instead of one rate per component in `componentes.ts`.
**Sources.** Conventional rates were read code by code on third-party TARIC mirrors (celna24.pl, zolltarifnummern.de, tariffnumber.com) because `ec.europa.eu/taxation_customs/dds2/taric` refuses automated reads (robots). Lines not read for the exact code carry `confirmar`. Trade defence from the regulations: BEV countervailing duty 2024/2754 (category L excluded, per the Commission's Access2Markets notice), tyres 2026/1540 (45.3 % used: unnamed maker), aluminium wheels 2023/112 (22.3 %), fasteners 2022/191 (listed, not computed).
**Estimates, said on the page.** Prices in China (no quotation), freight (1 000 € parts / 1 400 € vehicle), destination costs, Chinese chassis and body at 50 % of the catalogue, 1 500 € Chinese assembly and margin. The comparison shows that the complete L7e vehicle can come out cheaper landed than parts + Spanish chassis/body even after the 10 % duty, and says Spanish assembly is not counted.
**Alternatives not taken.** Putting the rates into `componentes.ts` (would mix sourced catalogue prices with tariff data and still need the per-code split); a live TARIC lookup (no public API we can call from the browser, and robots-blocked).

## 2026-11-08 — Garage realism: Aptera matched to photos by solved cameras; 1-Litre rebuilt on the press spec, not on Wikipedia

**Aptera.** Options: (a) keep tuning stations by eye against photos; (b) solve each press photo's camera from known points (three tyre contacts, nose centre, roof top), draw the model over it with that camera and ray-cast the photo's features (pillars, glass corners, shut lines) onto the model. Chose (b): it turns «looks a bit off» into centimetres. The two best photos still disagree by 10–15 cm along the car around the doors; the model sits in the middle, and the header says so. The tail stays a 1.26 m wing (Launch Edition photos) although the 2020–21 prototypes were ~1.5 m wide. Detail lives in two new files (`apteraPiel.ts` skin patches, `apteraDetalle.ts` materials, procedural canvas textures, wheels, cabin); textures are drawn in code, nothing is downloaded. 229k triangles; `construir()` ~60 ms warm.
**1-Litre.** English Wikipedia gives 3.47 m; the VW press-release spec tables (ultimatecarpage, supercars.net, traumautoarchiv, the German press release) give 3.646 m with wheelbase 2.205 m and tracks 1.000/0.810 m. Chose the press tables: they agree with each other and with the 1.0 m² frontal area on German Wikipedia. Body changed from silver to black unpainted carbon (press release: «unlackiert»; period press: «schwarze Zigarre»). No photo could be loaded in the sandbox, so the surface is a reconstruction checked only against the published dimensions; the header says it. The model is built once per page and cloned (first build ~300 ms, later ~10 ms); 129k triangles.
**Cost.** Neither model's canvas textures or materials are disposed when the garage is emptied (same as the other garage cars): a few hundred kB per page visit, not per rebuild for the 1-Litre (cached), per rebuild for the Aptera. Disposing them in the viewer's garage cleanup is ~15 minutes if it ever shows up in memory.

## 2026-11-09 — Garage: SZEmission re-measured at 3.42 m; the catalogue card reads the garage stations; the A1 is left alone

**SZEmission size.** The 2026-11-06 reading (2.80 × 1.25 × 1.03 m, wheelbase 1.15 m) scaled the side photo by height as if it had no perspective. Solving the cameras of three photos together (side with the team, low 3/4, head-on 706) gives 3.42 × 1.28 × 1.045 m, wheelbase 1.21 m, ±3 %.
- **Scale.** Front track measured at 0.77 of body width, set to the rules' 1.00 m minimum.
- **Independent checks.**
  - The tyre is 0.556 m, the team's earlier car per its public ROS config.
  - People about 1 m behind the car come out about 1.78 m tall.
  - 1.15 m would fail the rules' wheelbase minimum of ≥ 1.20 m.
- **Mechanism, rechecked by hand.** With a camera about 4 m from the centreline, the near-side ground contact is about 0.5 m closer than the canopy top and the nose and tail tips. That inflates apparent height by about 13 % against length, which matches the gap between 2.8 and 3.4.
- **Still an estimate.** The team publishes no dimensions; searched again in English and Hungarian, nothing found.

**One source for one car.** Options:
- (a) keep the «Otros velomóviles» card's own hand-traced curves and only change its numbers;
- (b) have the card sample the garage model's stations (`szemissionForma.ts` via `estacion`).

Chose (b): two hand-made silhouettes of the same car had already disagreed by 60 cm. The cost is that `referencias.ts` now imports from `garaje/` (and `three`, through `apteraPiel.ts`). The removed helpers `suave` and `perfilDePuntos` had no other user.

**The Aeromóvil 1 is not rescaled.** It was born as «SZEmission × 1.3» from the old reading. Against the new one it is +15 % long, +21 % wide and +6 % high. Whether that changes the design is Eugenio's call. Only sentences stating the SZEmission's size, or the 30 % to its builders, were corrected. Dated code comments recording how the A1 was born keep the history.

**Jaguar D-Type.** Modelled the 1955 short-nose customer car, not the 1955 works long-nose car (190 mm longer): its published dimensions agree across sources, and it is the car in the only photo that loaded. `alto` is the published 0.80 m without the fin, so the fin is not in the tunnel envelope.

**AeroRider.** Modelled as a non-tilting trike. No source says it tilts, and the full AQUA equipment list would have said so. No photo was found, so the surface is a reconstruction on the published sizes.

**Storage.** Bumped to `aeromovil_garaje_v4`, forgetting only the stored `jaguarD` entry (hidden while it was a placeholder), as was done for the XL1 between v2 and v3.

## 2026-11-09 — Garage: production XL1 back, 2011 Concept out; layout reset once; overlap guard on load; 3D fullscreen

**XL1.** On 2026-11-08 «estos dos… están repetidos» was read as the production XL1 and the L1 2009. On 2026-11-09 Eugenio's photos made clear that the two XL1s he wants are the production car (white, 2013) and the 2002 concept (the 1-Litre). The production car (`xl1`, already in `xl1.ts`) comes back. The 2011 Qatar Concept (`xl1concept`), which drew the same body, leaves, and its export is deleted. The 1-Litre keeps id `unlitro` and is renamed «VW 1-Litro Concept 2002». VW never called the 2002 car "XL1"; the name keeps "1-Litro" so it stays true.

**Why the 1-Litre "disappeared".** Saved garages keep each car's `z`, and the defaults have changed three times. Eugenio's saved list (layout of 2026-11-07) had the 1-Litre at −9 m, and the new Jaguar default was −9 m. Options considered:
- (a) bump the key and drop only the affected entries, as done for v3 and v4;
- (b) reset the layout once;
- (c) resolve overlaps on load.

Chose (b) + (c). With (b) everyone lands on the clean default layout now. With (c) the next new car cannot hide an old one even if someone moved cars around. (c) uses footprints from `largo`/`ancho`/`batalla`, swaps them when the car is turned 90°, adds a 0.3 m margin, and keeps a fixed footprint for the Aeromóvil at the centre. It runs only on load, not while dragging.

**Fullscreen.** Uses the Fullscreen API on the viewer `<section>` when `document.fullscreenEnabled` is true. Otherwise (iPhone Safari) it falls back to `fixed inset-0 z-[100] h-[100dvh]` with body scroll locked and Esc to close. The canvas already follows its box through a `ResizeObserver`, so both modes resize the renderer. Cards in the top-right corner move to `right-[52px]` from `sm` up, and below the button on phones. The wind-tunnel card stays outside the section (2026-11-07 decision), so it is not visible in fullscreen.

## 2026-11-09 — Viewer render layers: photographed environment, fitted sun shadow, Neutral tone mapping; no bloom

**Environment.** Candidates were three Poly Haven HDRIs (CC0, fetched from `pmndrs/drei-assets` with a blobless sparse clone): Rooitou Park, Potsdamer Platz and Kiara dawn.
- Potsdamer Platz (overcast city) gave the most "photographic" reflection lines. But it greyed dark paint against our sunny background and tinted rims red from the paving.
- Chose Rooitou Park and edited it:
  - Its sun is painted out by interpolating the clean sky across ±230 px and keeping only darker pixels (trees). Our own sun sphere is added to the PMREM scene, so glints stay aligned with the shadow.
  - Below the horizon, grass becomes an asphalt-grey gradient.
- Shipped as an sRGB JPG of radiance/1.2 (35 kB) instead of the 1.6 MB `.hdr`. The sky's peak radiance after removing the sun is ~1.15, so 8-bit loses only ~2 % median (measured).
- The HDR file would have been ~1.5 MB per visit after each deploy, because only the entry bundle is precached and code caches are purged on activate.
- Settings: `environmentIntensity` 1.5. Measured alternatives: 0.55–1.0 left paint dull; the procedural sky stays until the JPG loads.

**Shadow.** The sun's ortho shadow box was fixed at ±5 m around the origin, so garage cars at 9–12 m had no shadow. It is now fitted to the box of `coche ∪ grupoRef ∪ grupoGaraje`, projected into light space, whenever those change and once per second (for models that finish loading late). `mapSize` stays 2048:
- the A1 alone gets ~2.4 mm/texel (was ~5);
- the full garage, ~13 mm.

4096 was tried and made every frame several times slower on the software renderer used for checks. The cost on real GPUs was not measured, so it was not shipped.

**Tone mapping.** Moved from ACES Filmic to Neutral. ACES desaturates and greys whites; most garage cars are white, and Neutral is meant for product renders. AgX was also compared.

**Bloom.** UnrealBloomPass was tried at threshold 1.6 and at 6. At 1.6 it veiled white bodywork. At 6 it turned the sun glint on the canopy into a large blob. Removed; it can come back for emissive lamps alone with a selective (layer-masked) bloom, ~1 h.

## 2026-11-09 — The two XL1s rebuilt against Eugenio's photos

**Production XL1.** Rebuilt as `xl1Forma.ts` + `xl1Modelo.ts`, adapted from the 1-Litre's section pipeline. Cameras were solved on 4 photos; headlamp and windscreen points were triangulated across two of them. Tracks measured on photos are 1.46 / 1.24 m (was 1.41 / 1.29). No published tracks were found. `vmax` stays 158 (Wikipedia); the VW press kit says 160, as the header notes. Known defect at merge: glass and frit edges are cell-stepped at close range. The same bot is fixing it as a follow-up.

**1-Litre 2002.** Measured on one photo; the same frame was found on public GitHub (`mono/SkiaSharp.Extended`) at 799×533.
- **Paint.** Kept "unpainted carbon under clear coat" against the photo's charcoal look: the sources say unpainted, and the photo's luminance (body 50–60 vs tyres 15) fits clear-coated carbon in daylight. The weave was lightened instead of repainting.
- **Removed.** The rear spats and engine-cover lines were invented in the 2026-11-08 version; the photo shows no evidence of them, so they are gone.
- **Frontal area.** On the model it is 1.09 m² against the published 1.0. The tunnel and the consumption figures keep using the published value.

## 2026-11-09 — Wind tunnel: source-panel method + integral boundary layer, one fitted constant, shown next to (not instead of) the editor's Cd

**Method.** Options:
- (a) keep the illustration;
- (b) a 2D/axisymmetric estimate;
- (c) a 3D constant-strength source-panel method on each silhouette (`envolvente` + section exponent), half-model with symmetry and a mirror image under the road, dense LU in a Web Worker, cached by shape;
- (d) real CFD.

Chose (c).
- **Separation:** Thwaites, then Michel transition or a laminar bubble, then Head turbulent with separation at H = 2.4, along traced surface streamlines.
- **Cd:** flat-plate friction × Hoerner form factor; plus the base area behind separation × 0.2 (Hucho); plus rotating wheels 0.58 × exposed frontal area (Fackrell & Harvey); plus a fixed details increment.
- **Fit:** only the details increment (0.051) is fitted, on the four closed cars with a published Cd. The Twizy (open sides) is excluded.
- **Uncertainty band:** the leave-one-out RMS, ±15 % with today's XL1 and 1-Litre silhouettes.

**Not adopted by the editor.** The tunnel gives 0.125 for the default A1 against the formula's 0.153 (−19 %). Energy, range and department figures keep `res.Cd`. The decision belongs to Eugenio, and the card puts the two side by side.

**Stored calibration.** `tunel/calibracion.ts` keeps the calibration table so the card does not recompute five cars on every visit. `scripts/tunel-pruebas.ts` fails when it no longer matches the code. It failed at integration, because the XL1 and 1-Litre silhouettes changed the same day. The table was re-run before merging. **Rerun the script after any change to a garage silhouette.**

## 2026-11-09 — Wind tunnel explanations: text generated from the computed result, sliders read from the editor, «Probar» runs on a copy

**Where the text lives.** `tunel/explicaciones.ts` builds each panel from the live `ResultadoTunel`, so the numbers in it are this car's and this speed's. Options considered:
- (a) static text per point type;
- (b) text assembled from the result, with a «calculado»/«general» tag on every sentence.

Chose (b): Eugenio asked for an explanation *of this value*, and the tags keep computed claims apart from textbook claims.

**Slider names are copied, not shared.** Corrected the same day: this entry first said the options read the label from the editor's own slider definitions. They do not. `tunel/explicaciones.ts` keeps its own `A1` and `GOTA` tables (label, section, range) copied from `src/pages/Aeromovil.tsx`; I had read `fichas[clave]` without looking at where `fichas` came from. All 19 labels matched the page on 2026-11-09, but a slider renamed in the page will keep its old name in the tunnel until someone edits both (see tech debt).

**No typed figures for the default design.** The bot's options carried six figures measured on the default designs (e.g. «Cd 0,122 → 0,108»). Removed at integration and replaced by the direction alone. Nothing checked them, and they would go stale silently when the defaults or the calibration change. «Probar» gives the live figure for the visitor's own design.

**«Probar» never writes.** The worker rebuilds the model from a modified copy of the parameters, runs the numbers-only tunnel and returns before → after. It is open to everyone, including visitors who cannot edit, because nothing is saved. Persisting a change stays with the slider and its existing owner check.

**Garage cars.** A short sentence per car on what its maker did, keyed by id in `GARAJE`. A car with no entry falls back to «Es un coche del garaje: su forma la decidió su fabricante». That fallback is wrong for any design of our own added to the garage, so such a car needs its own entry.

## 2026-11-09 — Cuadriciclo Bala: our own design in the garage, and the all-cars camera that never moved

**What it is.** A fixed garage model (`garaje/bala*.ts`), not a parametric design in the editor.
- It keeps the Gota's rhombus and wheel sizes. Wheelbase 2.45 m, lateral track 1.10 m.
- No `aero`; `fuente` says it is a proposal.
- The envelope is the body only. The pods, arms and fin are outside it.
- Making it a third editor design (a `PARAMETROS_BALA` family) would give it sliders and «Probar». That is days of work in `geometria*.ts`, and it is Eugenio's call.

**Tunnel seams owned at integration.**
- `RUEDAS_GARAJE` had no `bala` entry, so its wheels counted 0. Added: front and rear `dentro` (0.61 × 0.08 m), laterals `carenado` (0.508 × 0.07 m). The estimate went from 0.113 to 0.138.
- `explicaciones.ts` fell back to «su forma la decidió su fabricante». It got its own sentence, which says that the pods and arms are not in the calculation.
- The shared footer now says «Probar» works with «el diseño del editor», no longer «nuestro diseño», since the Bala is also ours.

**All-cars framing.**
- The effect behind «Cd y consumo» and the tunnel computed a camera distance (`d = 1 + ancho/6`). OrbitControls then clamped it to `maxDistance = 25`, so with cars from z = −12 to +12 the nearest ones were always cut off.
- Now `distanciaParaVer()` fits every car's box, its label and (with the tunnel) 2 m of wake into the real field of view.
- The camera keeps the distance it effectively had (`min(old, 25)`) and backs off only when something does not fit.
- While that view lasts, `maxDistance` is lifted to match, and it is restored when the camera gets home.
- Fog near/far and the ground disc scale with the distance beyond 25 m. Options considered: a wider FOV (distorts) or a broadside camera (needs the same distance), so the fog and the ground move instead.

## 2026-11-09 — NUS KRUCE: identified from a photo collage; only the length is published

**Identification.** The car in the photo collage is the NUS KRUCE (Kent Ridge Urban Concept Ecocar), launched 2009-04-20. The race photo (number 413) may show KRUCE 2 (Shell Eco-marathon Asia 2010). No source says whether the body changed, so the model follows the launch photo's proportions and the race photo's details.
- Sources: the NUS press release, TODAY and Channel NewsAsia, the NUS «ECO Car» page, and The Star of 2010-07-15.

**Dimensions.** Only the length (2.70 m) is published. The wheelbase, height, width and tracks were solved from the launch photo (camera solved from the rims) and the rear photo, and checked against the UrbanConcept rule bounds of 2008–2012. The race photo does not fit one pinhole camera with those proportions: its nose looks ~20 cm longer. It is used for details only, and `fuente` says so.

**No `aero`.** There is no published Cd or frontal area. The tunnel estimates Cd 0.198, and the car does not join the calibration.

**Paint.** The bot's 0x1f78d1 at metalness 0.55 rendered royal blue under the park environment. Lightened at integration to 0x3a95e0 at 0.4, closer to the photos' sky blue.

## 2026-11-09 — The Bala in the editor: one shape code, the garage builder parametrised

**Method.** The garage builder (`balaForma`, `balaPiezas`, `balaModelo`) was parametrised instead of rewriting the Bala as editor `Superficie` patches.
- It keeps the look Eugenio approved.
- The default is provably identical: `scripts/bala-huella.ts` compared the new code against main's code at integration and printed «IGUAL».
- The hand-drawn keyframes stay. Other dimensions reach them through:
  - a piecewise-linear x stretch between nose tip, front axle, canopy start and end, rear axle and tail tip;
  - a width factor;
  - a belly lift;
  - a scale above the widest point.

**Types.**
- `ModeloBala` is a third member of the `Modelo` union, without the Gota/A1 fields (frame, sec, superficies, tubos…). TypeScript listed every consumer, and each got a deliberate branch.
- `ModeloConPiel` (Gota | A1) is what `planos.ts` and `cad.ts` take.
- The Bala's parameters are optional fields of `Parametros`, prefixed `b`. Gota and A1 designs never carry them, so old designs open bit-identical.

**Sliders.** Labels, blocks and ranges live in one table, `DESLIZADORES_BALA`, read by both the page and `tunel/explicaciones.ts`. The ranges are symmetric about the garage values because the existing slider widget recentres on the default.

**No editor Cd for the Bala.** The Gota formula does not apply to this shape, and the screen says so. The tunnel's reference area is the body section, as for the garage car, not the 1.09 m² that includes the pods.

**Head clearance.** The rider is a mannequin scaled to the ANSUR II 2012 sitting heights for men (91.8 cm at the 50th percentile, 97.7 cm at the 95th), trunk leaning 5° forward, no helmet. The 5° lean is an assumption, picked because it reproduces the 7 and 1 cm stated for the pilot.

**Dragging.** Each slider step builds a quick model (half the rows, no small details) on the next frame. The full model follows 0.3 s after the last change.

## 2026-11-09 — A team base design for the Bala in «Diseños»

The editable Bala shipped with an entry in the «Vehículo» picker only. Eugenio looked for it in «Diseños», which lists rows of `aeromovil_disenos`. I had worded his choice as «un diseño más en "Diseños"», so the delivery did not match the promise, and the seam was mine.

Migration 0178 adds a team base design, `{"disposicion": "bala"}`, following 0170 (Aeromóvil 1). `deDiseno` fills the rest from `PARAMETROS_BALA`. The insert is idempotent and checks only non-archived team rows.

**Alternative not taken:** listing the three families as built-in entries in the menu, outside the database. It would duplicate what the base rows already do for the A1 and the Gota.

## 2026-11-09 — The vehicle is chosen in one place: the logo menu; header in one line

**One selector.** Eugenio asked for one selector, at the top. The «Vehículo» radio block duplicated the designs menu, which already held a team base design per family (0170, 0178), so it was removed. The designs menu's button became the page logo: the car mark, the vehicle name and a chevron, with the open design and its save state underneath.

**List grouped by family.** The menu lists its designs grouped by family (`VEHICULOS`, moved to `Disenos.tsx`). A family with no design left shows «Medidas de partida», which calls `cambiarVehiculo`. Without it, archiving a base design would leave that vehicle unreachable.

**One line.** The A1's eleven departments went from a second row to a dropdown at the end of the header line. Section labels show from 1360 px; below that the inactive sections are icons with `title`/`aria-label`. On phones the section strip scrolls sideways. Options considered:
- shortening the labels;
- a two-level menu.

Eugenio asked for one line and an elegant look; the dropdown keeps every name readable.

**Kept.** «Otros velomóviles» is a reference catalogue for comparison, not a selector of the vehicle being designed. It stays.

## 2026-11-10 — solarcrowd.com is an ordinary site made of pages, not a second escaparate

Eugenio asked to rescue solarcrowd.com (it lived on Softr) «con la arquitectura de Humanity Wiki, como Luz y Humanidad», and to turn it into a «portal» that publishes entities needing a loan.

**Chosen.** A normal published site: a root page («SolarCrowd», `KWMWAFZMATPX`) with its own menu and footer in `config.sitio`, a gallery of the database «Préstamos SolarCrowd» (`BDTMWAFL7L4XKCM`, route `prestamos/{Nombre}`), one page per loan, and three subpages (contracts, risks, for entities). All of it is content: built through the same calls the editor uses, editable by Eugenio in the editor, no code of its own.

**Rejected: a second escaparate** (`sitio.escaparate`, the luzhumanidad.com machinery). It would have brought the map, the history and the forms for free, but it speaks of «el laboratorio» in several fixed strings, hides category filters and assumes the Sistemas/Personas tables. Bending it to a lending portal meant several code changes inside a component that luzhumanidad.com depends on. Switching later costs one afternoon: point `sitio.proyectos` at the loans table and set `escaparate: true`.

**The only code change:** `menu.logoHorizontal` / `pie.logoHorizontal`, opt-in, so a wordmark logo is shown whole instead of cropped to a square. Off for every existing site.

## 2026-11-10 — Consciousness map: saving for everyone needs an account

`/conciencia` is a map people refine by editing it. Two ways to store edits were possible:

- **Open to anyone without an account**, like the Calendario Arte and the Aeromóvil. Eugenio asked for that explicitly on 2026-11-05 for those two pages. He did not ask for it here.
- **A signed-in account, level 1** (the catalogue level of `CREATE_KNOWLEDGE_GRAPH`, which is what a concept map is). Chosen, because `src/server/CLAUDE.md` says every write route checks the role and the open exception was granted page by page.

Without an account the page still lets anyone move and change things. Their changes stay in `localStorage` (`conciencia.mapa.borrador`) and can be downloaded as JSON. The page says so and links to the login.

Opening it later is one constant, `NIVEL_GUARDAR`, plus `puedeGuardar` in `src/server/conciencia.ts`. History (a copy every 10 minutes at most, always before restoring or resetting; 300 kept) and the per-IP brake are already there, so the open variant would be safe too.

**Storage shape:** one row per map with the whole map as JSONB (`conciencia_mapas`, key `principal`), `datos` NULL meaning «the map in the code», and `version` for 409 on concurrent saves. Same pattern as `calendario_arte_meses`. Node and edge rows were rejected: one drag would be dozens of writes, and the map is always read and drawn whole.

## 2026-11-10 — A site page can be an app (`config.aplicacion`)

The consciousness map had to live on luzhumanidad.com as one of its projects, at `/conciencia-del-ser-humano/teoria-sintergica`. Options:

- **A route in `AplicacionDeDominio`.** Rejected. That file exists so routes do not leak onto every customer's domain.
- **An iframe block pointing at humanity.wiki/conciencia.** Rejected. Two scroll bars on a phone and a second app download.
- **Chosen: a project page whose `config.aplicacion` names a screen.** `SubpaginaSitio` renders that screen (lazy) instead of the blocks. The blocks are still written, because the project card, the server HTML and search engines read them. The allowed names are a closed list in code (`APLICACIONES`), so data cannot load arbitrary code.

The project row was created by migration 0181, with ids read from production through the public read API. The alternative was creating it through the editor with Eugenio's session. That was not possible from this session: his Chrome sends every humanity.wiki address to the installed app.

## 2026-11-10 — The consciousness mailbox is open to anyone

«Añadir mejora o comentario» accepts posts without an account, like the Aeromóvil's improvement mailbox. Safeguards:
- a per-IP brake (20 an hour);
- a honeypot field;
- a cap of 500 pending items.

Marking items done or discarded is admin-only (level 4). Saving the map itself still needs an account (level 1), as decided earlier today.

## 2026-11-10 — Triciclo Bala: the Cuadriciclo's body on a tadpole layout

**Family and types.** Fourth family, `disposicion: 'triciclo'`, with `ModeloTriciclo` (tipo `'triciclo'`) in the `Modelo` union, so TypeScript listed every family branch; each got an explicit answer (viewer, tunnel body, planos «not yet», exportar STL only, comparison card, components). Parameters are optional `t…` fields; old designs never carry them (`scripts/triciclo-disenos.ts <copy of main>` checks Gota, A1 and Cuadriciclo designs open with the same parameters and the same `calcular` output as main). Team base design: migration 0182, same pattern as 0178.

**Shape reuse, not copy.** `crearForma` and the Bala builder take three optional `DimBala` fields read only by the Triciclo: `xLat` (axle of the wheels in pods), `pod {esc, ancho, cola}` and `cuerdaBrazo`. With them absent every number is the Cuadriciclo's: `bala-huella` prints IGUAL for the garage Bala and (new `--editor` mode) for the editor's default Cuadriciclo, against main. At its defaults the Triciclo's body meshes equal the Cuadriciclo's vertex for vertex.

**Coordinates.** The Triciclo is computed in the Cuadriciclo's frame: x = 0 is where the Cuadriciclo has its front wheel; the Triciclo's front axle is `tEjeDel` behind it (default 0.30 m). Sliders measured «al eje delantero» display and take values from the Triciclo's own axle (`vistaTriciclo`/`guardarTriciclo`), so the labels are true. Rejected for now: translating the whole model (debt entry).

**Pods turn with the wheels** (as on the Aptera). A fixed pod with room for a 28° lock would need about twice the half-width. Check: the turned pod's inner face to the skin, both directions, at full lock.

**Nose = battery.** The Cuadriciclo's front-wheel space holds a 25 L battery module, the rest a narrow module between the pilot's feet: weight low and close to the front axle, which is what a tadpole needs against rollover. Hub motor in the rear wheel.

**Rollover.** Static stability for a tadpole = t·b / (2·h·L) (t front track, b CG to rear axle, h CG height, L wheelbase), rigid body; exact for lateral acceleration perpendicular to the centreline (the axis tilt cancels). Thresholds are the bot's engineering choice, stated on screen: red below 0.9 g (a moped tyre's dry grip: it would tip before sliding), green from 1.05 g (grip + ~15 % for roll compliance). With two adults astride a 1.20 m track gives ~0.73 g; reaching ≥ 1.05 needed four levers together: track 1.80 m, front axle 0.30 m back, saddles 4 cm lower, 9 kWh battery in the nose. Default 1.09 g with two, 1.34 g with the pilot alone. Chosen over a narrower, Aptera-unlike track with a red check by default.

**Cd.** No editor formula: the tunnel's numbers-only run in the worker, in the background, keyed by the silhouette, interpolated between 50/80/120 km/h; «calculando…» while it runs, never a placeholder number.

**Sliders.** One table, `deslizadoresTriciclo()`, read by the page and by the tunnel's improvement options; shape rows reuse `DESLIZADORES_BALA`. A slider recentres on the default (`centrar`) only when the default is the midpoint of its range, so asymmetric ranges (recline −10…20°, handlebar −6…+10 cm) show whole in the existing widget.

**Recline.** Trunk reclines about the hip, head a third (A1 model). Pilot 0° → 20°: tall rider +4.8 cm under the canopy but ~15 cm less reach. Passenger: reclining costs headroom, because the canopy falls behind him.

## 2026-11-10 — Triciclo Bala as the default design, and reaching browsers that already had one

The default is data (`por_defecto`, migration 0185), not code, so the owner's star keeps working. The first-visit rule only opened the default when the browser had nothing stored, so Eugenio himself would never have seen the change. A one-shot localStorage flag (`aeromovil.inicio.triciclo`) opens the default once in every browser. Rejected: bumping `aeromovil.parametros.v5` to v6, which would also throw away every stored local state for good. Cost accepted: an unsaved local edit by a non-owner is replaced on that one load (the owner's designs autosave).

## 2026-11-10 — Triciclo base-design migration renumbered 0182 → 0186

Another session had claimed 0182 (`prestamos_firmados`) and Eugenio asked to move ours. Ours was already applied in production as `0182_aeromovil_triciclo_base.sql`; renamed to 0186 it runs once more on the next deploy and inserts nothing (WHERE NOT EXISTS). 0185 depends on the row, which already exists. Exception to drizzle/CLAUDE.md «renaming an applied migration is worse than the duplicate», safe only because the file is idempotent.

### 2026-11-10 — Triciclo Bala round two: solar roof and window frames as overlays on the canopy glass

Context: Eugenio asked for a solar roof up to the pilot's head and Aptera-style side windows with a curved A-pillar, "keeping the curvature".
Decision: the canopy's shape and its glass mesh are untouched. The panel and the frames are separate meshes laid 1.5 mm over the glass surface, addressed in the skin's own (x, t) coordinates (`ventanasDe`, `bandaMarco` in `garaje/balaMedidas.ts`; meshes in `garaje/balaModelo.ts`). The roof rail is a fixed fraction of the glass side band, tR = tC + alto·(1 − tC), so the side window closes in a teardrop at both canopy ends without extra rules. The pillar centre line is a quarter ellipse in (x, height between the glass edge and the rail): vertical at the glass edge, tangent to the rail at the top.
Alternatives: (a) splitting the glass grid into material groups by cell — exact areas but a jagged curved pillar unless the grid is re-laid around it, and it would change the glass mesh the Cuadriciclo shares; (b) new glass outline curves in the band layout of the skin — the right long-term pattern if windows are to open separately, ~1 day.
Mass accounting: the panel area counts as panel and as body laminate (the A1's convention); the frame area as laminate; both leave the glass.

### 2026-11-10 — Triciclo Bala: hub motor limit is a check, not a different drive

A hub motor is credible up to roughly 10–12 kW peak in a moped wheel and 35–60 kW in 13–15″ car rims (QS 273, Elaphe M700 as references). Above that, the honest drive is a motor on the swing arm with a belt; that is not modelled. The page and a check ("Motor de buje: potencia que cabe en la rueda trasera") say so instead of silently drawing an impossible hub. Motor and controller mass ranges depend on peak power.

### 2026-11-10 — Triciclo Bala: «Largo total» stretches the body, it does not scale the vehicle

An overall scale would also scale the riders, handlebar and seats, which is not what "make it bigger" means for people. «Largo total» shares a length change among nose, wheelbase and tail in proportion to each one's remaining room and moves the canopy's end with the rear axle; it has no stored field of its own.

## 2026-11-10 — Formalizing a loan: one contract function, the block as the source of truth, files kept private

Eugenio asked for a «Realizar préstamo» flow on solarcrowd.com: lender's details, conditions with a signature, transfer receipt, and a copy of what was signed mailed to the lender.

**Chosen.**
- A **data block** (`prestamo`) holds the loan's terms in `bloque.datos`. Each funding page carries its own block, editable in the page editor.
- The server reads the terms **from the stored page**, never from the request, so a visitor can only choose among the options the publisher offered.
- **One function writes the contract** (`contrato.ts`), imported by the screen, the server and the PDF. What the person reads in the fold is word for word what is signed, hashed and mailed. Every signed row keeps its own text and SHA-256, so editing the terms changes only future signatures.
- **The body arrives as `application/x-prestamo-json`, parsed with its own 12 MB limit.** `server.ts` is frozen and parses JSON globally with a 100 kB cap, which a receipt does not fit in.
- **Signature, receipt and PDF are private** (`/uploads/privado/`). They leave only through the managers' route or as e-mail attachments. Managers are whoever has `gestionar` on the page.

**Rejected.**
- **A site form** (`formulariosSitio.ts`). It stores fields, not contracts: no signature, no attachments, no per-page terms.
- **A database form** (`bd_formularios`). It writes rows that the editor can change later, which is wrong for a signed record.
- **An e-signature provider** (DocuSign and the like). Money and an account Eugenio did not ask for. What is collected is a simple electronic signature (eIDAS «simple»): a drawn signature, the time, the text's hash and the e-mail copy.

**The public write route has no role check, on purpose.** The lender has no account; the portal is account-free by Eugenio's design. In its place, the route has:
- a check that the request comes from the site itself (origin);
- the page must be visible and the block open;
- a trap field and a minimum of 15 s;
- per-IP and per-loan brakes;
- the files' own first bytes must match their type.

This is the same shape as the site forms.

## 2026-11-10 — Modelo socioeconómico: two readings of «20 % of every transaction»

Eugenio's model taxes every transaction at 20 %. Read literally, purchases between businesses pay too, and the tax stacks along supply chains (three links already take 35 % of a loaf of bread; Spain had that with the IGTE until VAT in 1986). Options:

- **Literal only.** Faithful to the words, but it hides a known flaw and collects ≈ 45 % of GDP, more than today.
- **Silently switch to a VAT-like credit.** Rejected: it would change his model without telling him.
- **Chosen: both readings on the page, with a switch.** Default «sin cascada entre empresas» (first called «una vez en cada producto»; renamed after the blind evaluation because the name did not say what it decides): every payment pays 20 % and a business recovers what it paid on its purchases when it sells, so each final product carries exactly 20 % (≈ 23 % of GDP). Every figure on the page follows the switch.

The base is built from INE and Fundación BBVA-Ivie 2025 aggregates (`BASE` in `src/data/modeloSocioeconomico.ts`). Business-to-business purchases (≈ 0,95 × GDP) and the used-housing price (200.000 €) are labelled estimates. The money is split per inhabitant within Spain at every scale, and Spain's continental and planetary shares are what Spain sends.

## 2026-11-10 — One mailbox table for every project

The third project mailbox would have been a third copy of the same table (`aeromovil_tareas`, `conciencia_comentarios`). Instead: `buzon_proyectos` with a `proyecto` key, accepted only if listed in `PROYECTOS` (`src/server/buzonProyectos.ts`). A new project's mailbox is one line there plus `<BuzonProyecto proyecto="…" />`. Same safeguards as the others: anyone writes, 20 an hour per IP, honeypot, 500 pending, level 4 to decide.

## 2026-11-10 — Modelo socioeconómico: three tiers, thirds and support between scales (second round)

Eugenio replaced the flat 20 % with **three tiers**: purchases 0 % (first necessity: water, energy, the home you live in, mobility), 20 % (second home, second vehicle…), 40 % (leisure, luxury); wages 0 % when a small company pays them, 20 % a medium one, 40 % a large one. He added: **every scale splits its eighth in thirds** (means of production, care, free); **help goes down and across** as loans at the CPI and one-off donations; **no constant pensions** except for people with a disability, in kind where possible.

Where he did not say, the page decides and says so (all in `src/data/modeloSocioeconomico.ts`):
- **Food, health and education are tier 1.** Asked; he gave no preference. Recommended option taken.
- **Administrations pay 0 % on their own wages.** Taxing them would only move public money between scales. Alternative: treat them by size like any employer.
- **Company size counted per group, EU thresholds (<50, 50–249, ≥250).** The page lists a marginal, IRPF-like version as an open path, because flat thresholds punish the 50th hire.
- ~~The rate stays a share of the payment~~ → **2026-11-11, Eugenio: «como el IVA».** Every tier goes on top of the price without tax (a 40 € dinner costs 56 €, 16 € to the fund); wages too (employer pays wage + tier). The fund gets t/(1+t) of each payment: `fraccion()`. Same day: rates 10 / 25 / 40 % (wages too, by size; administrations 0 %; general rate 25 %). Default reading ≈ 17 % of GDP, 744 € per person and scale.
- **Household spending by tier from EPF 2024 shares**, imputed rent (≈ 19 %, estimate) taken out; tourists' spending in Spain now counted (80 % of Egatur's 134.712 M€, mostly tier 3), since imputed rent no longer offsets it.
- **Second home share 18 %** (Fotocasa: second residence 10 % + investment 8 %); **second vehicle ≈ 1,2 points** of household spending (estimate from census vehicle counts).
- **Private wages by size 38/16/46 %** (Cifras PYME employment shares with higher pay in large firms; estimate). Public wages 181.494 M€ (IGAE via press).
- **Elderly dependency counts as disability** for the only constant support.
- In the literal reading, business-to-business purchases pay the general 20 %.

Result (default reading): ≈ 275.600 M€, **16,3 % of GDP** (flat 20 % was 23 %), 701 € per person and scale. Shown openly with health/education cuts, the pension transition, size thresholds, the necessity/luxury line and hospitality at 40 % as open problems. A sandbox lets the reader reclassify the 14 spending groups.

## 2026-11-10 — Calendario Arte: adding to a month's folder appends on the server

Eugenio asked that anyone with the link can add reference pictures to each month, with a «+» under the month that opens the paste / drag / file dialog (`SoltarImagen`). The folder already existed (`calendario_arte_meses.referencias`), written with `PUT …/:mes/referencias`, which **replaces the whole list with what the browser holds**. With open editing that loses work: a tab opened an hour ago that adds one picture erases every picture added since (a copy survives in the history, but nobody would know to look).

- **Keep using the PUT for adding.** Rejected for the reason above.
- **Version check on the PUT (409 and reload).** Safe, but makes someone adding a photo fight a conflict they did not cause.
- **Chosen: `POST …/:mes/referencias` appends one picture in a single SQL statement** (`referencias || nueva`, skipped if the same URL is already there, refused with 409 at 200 pictures) and returns the whole folder, so the tab also sees what others added. The folder view's «Añadir …» buttons use it too. The PUT stays for removing and for notes. Those still rewrite the list, but they are rarer and happen inside the folder view, where the list on screen is what the person is acting on.

## 2026-11-11 — Consciousness map: the artistic view is a `?vista=` value, drawn by hand, not generated from the map data

Eugenio asked for a much more artistic version without any text, and a menu with both views so the previous work is not lost.

- **A new page** (`/conciencia-arte`). Rejected: it is the same theory in a different shape, which `src/pages/CLAUDE.md` says is a view, not a place. It would also need a second site page in luzhumanidad.com.
- **Hide the text of the editable map.** Rejected: the schema is boxes and arrows, and taking the words away leaves boxes, not symbols.
- **Chosen: a second view on the same page**, `?vista=arte` (the default, so the parameter is omitted) and `?vista=esquema`, switched from a native `<select>` in the top band. The picture is a fixed, hand-drawn SVG (`VistaArtistica.tsx`) that reuses the head outline, the mesh patterns and the palette of the schema (`CABEZA`, `TINTES`). The schema and its saved map, history and editing are untouched.
- **Cost:** editing the schema does not change the picture. If a concept is renamed or a fourth lane is added, the picture has to be redrawn by hand. Its only link to the map data is the «5 claves» lists, which it reads from the map, so editing them in the schema also changes the bulbs' windows.


## 2026-11-11 — Pension tiers are partly estimated; budgets use each source's own items

- No public July 2026 table gives every pension bracket. Chosen: real count for ≥ 3.300 € (July 2026), 2025's split around 1.000/1.500/2.000 € applied to 2026's total, tier averages estimated from bracket limits, and the bottom tier closing against the real payroll. Alternative (the INSS bracket table, by month) is better and should replace this when someone downloads it; the page labels the middle tiers «estimación».
- Budgets show each scale's own items (Torrelodones by economic chapter, the family by EPF group) rather than forcing everything into six categories; the six categories are a separate comparison table where «—» means the scale does not pay for that.
- Debt repayments (amortización) are off by default: they are refinanced, not spent, and at Spain's scale (230.693 M€) they would dwarf every real item. One click adds them.

## 2026-11-11 — Triciclo Bala round three: rigid lift above 15.8 cm, three folding rows as a layout option, boot lid cut above the rear wheel

**Ground clearance.** The old slider moved only the belly (`dSuelo` lifts the belly fully, the widest point by 0.6 and the nose cap by 0.5, while the canopy top stays put), so going from 15.8 cm to 35 cm that way would have squashed the cabin by ~20 cm.
- Rejected: **reinterpret `tSuelo` everywhere as a rigid lift.** Saved designs between 12.4 and 15.8 cm would have changed.
- Chosen: **a hybrid.** Up to `SUELO_RIGIDO` (0.158 m, the old maximum) nothing changes. Above it, the shape is built at 0.158 and translated up by `elevar = tSuelo − 0.158`. This is an optional `DimBala.elevar`, added last to every height in `crearForma`, so `+ 0` keeps the Cuadriciclo bit-identical (`bala-huella` IGUAL).
- What rises with it: everything that used `F.dSuelo` as "on the floor" now adds `F.elevar`. That is the handlebar, the waterline and painted details, the cockpit, the steering head, the rack and «Varios»; the seats and the fin are lifted in `medidasTriciclo`.
- What stays: the wheels and the front pods stay on the road. `brazosDe` now returns `y` (at the pod) and `yCuerpo` (at the body), and the arms are drawn, measured (frontal area, mass) and fitted with the coil-over as sloped. The pods' waterline is not lifted (they do not rise).
- The rollover factor is unchanged and simply sees the higher centre of mass: 0.82 g at 35 cm (red).

**Seating.** A new selector `tAsientos: 'horcajadas' | 'filas'`, default astride, so every saved design and the default's numbers are unchanged (`triciclo-disenos.ts` now compares four Triciclos against main as well).
- Rejected: **a separate vehicle** (`disposicion`). It would duplicate the whole Triciclo for what is an interior choice.
- Rejected: **reusing `tPasX` / `tRecPas` for the rows.** The astride passenger's ranges are tied to the pilot. The rows get `tFila2X`, `tFila3X` and `tRecFila`; `tPasY` is reused as the rows' seat height.
- Row 2 seats sit at ±0.245 m: the mean male bideltoid breadth (49 cm, ANSUR II), so the shoulders just touch («pegaditos»).
- The feet go under the seat in front, as in a car. They are as low as the belly's curve allows at their outer edge, and get a check that they are under the cushion's pan (6 cm).

Dependent ranges, all measured on this model:
- Width ≥ 1.16 m (row 2's outer shoulders 2 cm from the canopy).
- Canopy top ≥ 1.56 m (the tall man's head 3 cm under the glass in every row).
- Wheelbase ≥ row-3 hips + 0.22 + swing arm − 0.01 (row 3's backrest ahead of the shock tower).
- Canopy end ≥ row-3 hips + 0.62.
- The rows and the swing arm are limited to what the 3.20 m maximum wheelbase leaves. The circle is broken on purpose: row 3 reads the stored swing-arm length, and the swing arm reads row 3 limited.

**Boot.** A geometric volume, not VDA: 2 cm slices inside the skin less 2 cm, up to the canopy's roof, behind the front backrest. It subtracts each seated passenger's box (toes to backrest), the rear wheel with its travel, the shock tower, the battery and the controller. It is said on screen to read 15–25 % above VDA.

**Boot lid.** The cut runs along the skin column where the canopy frame's edge runs (`tF`, which eases from the canopy's rear tip down to t = 0.62). It goes from the canopy's rear tip back to the tail ring, hinged across the top at the tip, with the fin riding on it.
- Rejected: **a clamshell of the whole tail.** The rear wheel and its arch live in the lower tail.
- Rejected: **a lid ending ahead of the fin.** Too short to load anything.
- The lid takes cells out of the body's index list but not its vertices, so the "body = Cuadriciclo, vertex for vertex" check still holds, with 'porton' and 'junta-porton' as new meshes. The viewer registers it as a `tipo: 'maletero'` door, the same mechanism as the Aeromóvil 1's boots.

## 2026-11-11 — Bala de cuatro ruedas: a Triciclo option, not a fifth vehicle; rear pods through a view of the shape

**Request.** Eugenio: the Triciclo Bala «pero esta vez que tenga 4 ruedas… con las mismas medidas que están ahora guardadas en el triciclo».

**Decision: one optional field, not a new `disposicion`.**
- `tTraseras: 'una' | 'dos'` (missing = `'una'`) and `tViaTras`.
- A saved Triciclo without `tViaTras` gets its own `tVia` (in `deDiseno` and in `camposTriciclo`). The page also copies the front track when the selector switches to `'dos'`.
- Every other `t…` measure carries over, which is exactly «las mismas medidas».
- Rejected: **a new `disposicion: 'cuatro-bala'`.** It would duplicate ~70 slider rows, the model, the page panel and the scripts, and the two would drift apart.
- With `'una'`, `scripts/triciclo-disenos.ts` now also checks every mesh of the whole vehicle against main, vertex for vertex.

**Rear pods through a view of the shape (`formaTrasera`).**
- All the pod code (`podDe`, `brazosDe`, `carenadoCuerpo`, `neumaticoCarenado`, the 3D `carenados`) reads the «wheel in a pod» from `F.X_LAT`, `F.R_LAT`, `F.ANCHO_NEU_LAT`, `F.VIA_LAT` and `F.D`.
- The rear pods are that same code, handed `{ ...F, X_LAT: −batalla, R_LAT: rTras, … }`. The body's closures are shared, so the view sees the same body.
- One addition to `DimBala`, `vientreBrazos`: the tail sweeps up at the rear axle, so an arm meets the body at least 5.6 cm above the belly there. The Cuadriciclo never sets it, and `bala-huella` stays IGUAL.
- Rejected: **a second copy of the pod builder for the rear.** Same numbers, twice the code.
- Rejected: **stretching the front pods' parameters.** They steer, and the rear ones must not. The rear pods are named `carenado-trasero`, with no `lado`, so the viewer never turns them.

**Numbers.**
- **Rollover:** `SSF = (tF·b + tR·(1−b)) / 2h`, where `b` is the front axle's load share. This is the track under the centre of gravity on the line from the front outer wheel to the rear outer wheel. With `tR = 0` it reduces to the tadpole formula, so one rear wheel gives the same number.
- **Rolling resistance:** stays `Crr·m·g`. An extra wheel only adds its mass; rolling drag is proportional to load, not to wheel count. The Cd changes because the tunnel sees two more `carenado` wheels.
- **Motors:** two hub motors at half power each, by the same kg/kW rule. The `tMMotor` slider is both together, with a range of `[2·(3 + 0.45·p/2), 2·(8 + 0.9·p/2)]`. The stored value is kept: «mismas medidas».
- **Rear track minimum:** the narrowest track whose rear pods clear the tail by 3 cm (`viaTraseraMinima`, cached per shape). It is a slider range, not a silent raise like the front's `viaSubida`. The rear pods do not steer, so nothing moves into the body.
- **Frame:** unchanged. The rear arms meet the skin at the rear axle, as the front arms meet it at the cradle. See tech debt.

## 2026-11-12 · Four-wheel Bala renamed «Cuadriciclo Bala clásico»; the rombo family «Cuadriciclo Bala en rombo»

Eugenio chose the names after being told «Cuadriciclo Bala» was already taken by the rombo family. Display names change in code (`nombreDe`, `nombreTriciclo`, tunnel bodies, page header, STL file names); stored design names change in migration 0198 for team rows only (visitor rows keep their author's names). Bare «Cuadriciclo» in Triciclo texts now reads «Cuadriciclo en rombo», since there are now two cuadriciclos. Migration 0198 also re-copies the saved Triciclo's `parametros` onto the four-wheel team row (same source rule as 0197) and drops its `tViaTras`, so it opens with rear track = front track; it reports the source row and values with `RAISE NOTICE` in the deploy log, because the production database cannot be read from the agents' containers.

## 2026-11-12 — Pension proposal: units, assumptions and the fund model

- Pension of the proposal = the 2026 minimum wage in gross terms (1.221 €), as Eugenio asked; the page says that net of the worker's 6,5 % contribution a minimum-wage worker keeps ≈ 1.142 €, and offers that as the alternative if they must match net.
- Counts are pensions (the only public breakdown); people with two pensions (pensions − pensioners ≈ 1,0 M) are shown apart, and the saving is split into «level each pension» and «one per person» so the total can be rebuilt from what is on screen.
- «Other aids that would stop being needed» has no official figure: it is a visible, editable assumption (10 % of those who gain × 100 €/month) plus the one sourced item (PNC rent supplement). Social-services help is a decision (5 % of the new payroll by default), not data.
- Fund simulator: returns are reinvested until they could pay all pensions (the switch-over year); before that pensions keep being paid as today. Chosen after the blind evaluator flagged that counting returns as both paid out and compounding was double counting. Constant real cost and return; risks behind «Más».
- Open, flagged on the page (Pensiones › «¿y cómo encaja con el impuesto único?», Impuestos › «Lo que falta por resolver»): the single tax split in eighths does not fund a 170.330 M€ pension bill; the nation's eighth is far smaller. The tax-model accounts (`cuentasPais`, `DondeEstaElDinero`) still assume no constant pensions. Eugenio has to choose: a pension tier of the tax, several scales paying, or the fund first.

## 2026-11-12 — Debt window: what the model assumes

- No scale may borrow outside the system. Loans at the CPI between scales are still allowed because they move savings that exist; the system as a whole owes nobody.
- Projects with a return are financed outside the public system (cooperatives, companies, neighbours); the public side only pays for the service under contract and never guarantees the debt. Projects with no return are saved for first, from the production third.
- Contingency box: ≥ 20 % of the free third of each of the 8 scales (≈ 39.700 M€ a year with the default reading). It is not used to pay the inherited debt.
- Inherited debt: each scale inherits its administration's debt; the payoff simulator uses today's average rate (interest 2025 / debt 2025 ≈ 2,4 %), constant. Where the yearly payment comes from during the transition is left open on the page, like the single pension.
- Luxury thresholds in «Categorías» (1.000 € a watch, 500 € a garment…) are a stated proposal for an assembly to set, not data.

## 2026-11-12 — Consciousness «Fenómenos» tab: the project's position plus the evidence, and two facts corrected

Eugenio asked for a tab that presents phenomena suggesting perception beyond the senses. He wanted it to say that science cannot yet explain them because it reduces consciousness to the traditional physical senses.

- **Chosen:**
  - That claim is shown as the project's position («desde este proyecto, siguiendo a Grinberg, planteamos…»), in his words.
  - Every phenomenon also carries a «Qué dice la ciencia hoy» box: the supportive results, the failed replications and the mainstream view.
- **Rejected:** presenting the phenomena as established facts. The page is public and is shown as a Luz & Humanidad project; a reader who later finds the failed replications would stop trusting the rest of it. The position is still stated plainly. The evidence sits next to it, not instead of it.
- **Two details corrected against sources (2026-11-12):**
  - Stargate lasted about 23 years (1972–1995, under several names), not 50.
  - Stargate used remote-viewing protocols (coordinates, relaxation and meditation), not hypnosis.
- **Detail kept, with its source:** for the age of extraocular vision, «niños de entre 5 y 13 años» is from Grinberg's own study.
- **The three phenomena added:** dream telepathy at Maimonides, Ganzfeld, and the transferred potential. Each one fits one of the three ways of feeling (asleep, and meditating twice).

## 2026-11-12 — Thirteen windows: how they were built, and what is proposal

- Built in parallel by eight agents, each restricted to its own files; the registry (`ventanas.tsx`, page) was scaffolded first so nobody touched shared files. Sources live in each window's data file (`<Fuente url titulo />`), not in the shared `FUENTES`, to avoid eight-way merge conflicts. Cost: two source mechanisms; unifying them later is a mechanical move of ~200 entries.
- Every proposal-specific number (health and justice deadlines, police pay scale, luxury thresholds, mochila extra, licence levels, Legal test) is labelled on the page as a proposal or estimate, not data.
- Open decisions surfaced on the pages for Eugenio: empty homes (default: municipal pool with guaranteed rent), rent paying 10 % where today it is VAT-exempt, justice and security getting less money in the model than today, the transition payment for inherited debt and pensions.

## 2026-11-12 · Garage cars with parts that open: pivots declared by the model, state in the viewer

Eugenio wants to click the garage Aptera and open its doors and boot. Options:
- (a) The viewer knows each car's doors (names and hinges hard-coded in `Visor3D.tsx`). Rejected: every new car would touch the frozen-in-practice viewer.
- (b) The model sets `userData` on its pivot objects and the viewer discovers them by traversal. Works, but the contract is invisible in the type.
- (c) **Chosen:** `VehiculoGaraje.pivotes?: { nombre, tipo: 'puerta' | 'maletero', eje, angulo }[]`. `construir()` returns objects with those names placed at their hinge; the viewer turns each by `angulo · fraction` about `eje` (in its parent's axes, so a left door built as the right one inside a `scale.z = −1` group mirrors correctly). Per car the viewer keeps `{ p, pObj, m, mObj }` (`st.garajeAbre`), animates it at the same pace as our own car's doors and reapplies it when the garage is rebuilt.

**Click vs drag.** A press on a garage car already starts a drag (capture listener, so the orbit never starts). The car now stays put until the pointer moves more than 6 px (the same threshold as clicking a part of our own car); a release before that is a click and picks the car. When the car cannot be dragged (alone with `?garaje=…`, or overlaid), the press reaches the ordinary click handler, which now picks garage cars too. Touch goes through the same pointer events. A click on anything else closes the card.

**Hover hint.** The pointer cursor over a car with pivots costs a raycast against the whole car (~230k triangles), so it runs at most every 120 ms and only for a mouse.

**Fixed body vs moving panels (Aptera).** The skin is one mesh built on a grid, so a hole for a door has stepped edges. The hole only takes grid cells that are entirely inside the panel (four corners tested), so it never shows outside the door line when closed; what the fixed skin keeps inside the door line is hidden by the closed panel and, when open, by a 4 cm dark frame laid inside the opening. The panels themselves are patches with exact edges. Alternative not taken: rebuilding the fixed skin from exact patches around each opening (clean, but it would duplicate the glass holes, the dark underside and the inner lining logic, about half a day).

**Tunnel calibration not refitted.** The Aptera is one of the four cars the tunnel's detail constant is fitted on. With its new shape the fit gives `DCD_DETALLES` 0.0565 instead of 0.051 and a band of ±11 % instead of ±15 %, which would move every tunnel Cd shown in the app, our own designs included (by about +0.005). That is Eugenio's call, not a side effect of fixing a garage model: `CALIBRACION` and `DCD_DETALLES` are unchanged, and `scripts/tunel-pruebas.ts` reports the mismatch until he decides. (He decided the same day: constants stay, the table is updated; see «Aptera round 2» below.)

## 2026-11-12 · Aptera round 2: panels stand proud instead of exact cuts; tunnel constants frozen by decision

- **Seams.** The moving panels sit 4 mm out of the skin with a polygon offset (`pinturaPieza`, `bandaPieza`), and the fixed skin and band lose only cells fully inside an opening (tested at each mesh's own cell size). Fixed cells that cross the door line stay under the panel and never show. The opening frame is grouped per opening and shown only while that panel is open, through a new optional `PivoteGaraje.conHueco`. Not taken: cutting the fixed skin with exact edges along the door line (clean at any distance, about half a day).
- **Tunnel.** The evaluator found that the Aptera's new shape moves the fit (DCD_DETALLES 0.051 → 0.0565, band ±15 % → ±11 %). Eugenio decided that no constant and no Cd shown for our designs changes. The calibration table stores today's rows. The fit is recorded as data (`CALIBRACION.ajusteActual`) and the tests check it there, so a silhouette that moves again still fails. The difference from the constants in use is printed as a warning, and the card's text says the band in use is the earlier, wider one.

## 2026-11-12 · Cuadriciclo Bala clásico: Aptera doors and hatch, pack along the frame, steering wheel, dashboard, lower seats, one top menu

**Largo total.** It now writes only `tBatalla` (and `tCupFin` with it).
- The shape is stretched piecewise between its anchors: nose tip, x = 0, canopy start, canopy end, rear axle, tail tip. When only the middle segment grows, the nose and tail sections stay as they were.
- Rejected: a stored «largo» field. It would have needed a migration and a second source of truth.

**Doors.** Cut into the skin in (x, t) space (`garaje/balaPuertas.ts`), not drawn as separate shells.
- Each grid cell's triangles are clipped exactly along the door's top and bottom curves: Sutherland-Hodgman against two half-planes, linear in x between the cell's two rows. Rows are added at the door's ends and corners.
- The new vertices are the skin's own points, computed identically for both sides of a cut, so there is no crack.
- Rejected: (a) per-cell classification, which gives 2 cm staircase edges; (b) separate door shells laid over the body, which z-fight and leave the body with no hole.
- Outline:
  - top: the window frame band's outer edge (the band rides with the door);
  - front edge: a straight line in side view from the pillar's foot to the bottom-front corner;
  - bottom: the sill height;
  - rear: a vertical edge with rounded corners.
- **The hinge axis is the tangent to the pillar's edge at the hinge point.** The pillar is a concave curve.
  - The first try used a straight axis through the foot, rising at 38°. It left 11 cm of door above the axis, and that part swung 11 cm into the pillar.
  - A tangent lies above a concave curve, so the whole door stays below it and swings out.
  - The «bisagra» slider moves the point along the pillar: near the foot it is a plain front-hinged door, in the middle the Aptera's butterfly, near the roof a gull wing.
  - A second slider turns the axis off the tangent; the swing check reports any penetration.
- Doors force the window frame (pillar and rail) and stop the canopy from opening.

**Hatch.** Only with doors, because it takes the canopy's rear part, which a one-piece canopy carries when it opens.
- Hinged across the roof near its highest point, and clamped so it is never ahead of that point. Ahead of the crest the roof still rises, and the hatch edge, lifting about a lower hinge, swings forward into it: 1.1 cm at the forward end of the slider with three rows.
- Its side edge is the door's top while beside a door. Behind the door it eases down over 35 cm to the tail's shoulder (section point P4, t = 0.47) and follows it to the tail ring. That stays above the rear arms (0.52 m), the charging flap and the rear vents.
- The first version followed the round-three lid's line (the canopy frame's outer edge). On this tail that line is the crown, so only a strip opened, which is not the Aptera's clamshell. It was caught in the screenshots and changed.

**Steering wheel.** If the rim does not fit with 1 cm under a low or long canopy, the hub comes down until it does (`volante.baja`), as the handlebar narrows. The knee check stays a warning, not a constraint.

**Swing checks.** 12 steps to full opening.
- The rotated door is tested against: the fixed skin outside its own opening (points within 4 cm of the axis excluded); the front pods and their arms, with the wheels straight; and the ground.
- The hatch is tested against the fixed skin.
- They are point samples (17 × 9 on the door, 25 × 9 on the hatch), not a mesh-mesh intersection.

**Battery along the frame.** The pack's size decides its capacity (litres × Wh/L), and the kWh slider is disabled in that layout.
- This matches the «disposición» sliders (length, width, height, position). The other way round, length would have been a derived number.
- Width is a % of the frame's outer width. «Sobresalga un 50 %» = 150 %, centred.
- The pack sits on the rails and is the floor where it runs: footboards, footpegs, the rows' feet and the seat posts stand on it.
- Mass and CG use its real box, so the rollover figure follows it.

**Seat floor.** The minimum is now 6 cm of seat over whatever is under it (rails or pack).
- A design saved before (no `tMando` key) is converted on load to the old floor (`asientosDeAntes`, Disenos.tsx). That reproduces the old clamp exactly.
- So saved designs build vertex-identical: `triciclo-disenos` checks five saved variants, the clásico included.

**Top menu.** The departments are the bar's tab row, as before 383754a; the sections fold into one dropdown. Eugenio's call («es más útil el otro»).

## 2026-11-12 · Cuadriciclo Bala clásico, round 2: measured on the real saved row; tail solar panel

**The real clásico is a fixture.** The evaluator rejected round 1 because every number came from the defaults, not from the row saved in production.
- `scripts/clasicoGuardado.ts` holds that row. `triciclo-disenos` compares it with main; it opens vertex-identical.
- `triciclo-rangos` («clásico real») runs it as it opens today and with the proposed migration values, every slider at both ends and every option.

**Pack on the belly.** The pack's floor is the belly skin plus 1.2 cm (`fondoPaquete`), raised until its lower edges sit 1 cm inside the skin. The rails run through it.
- Rejected: the pack on top of the rails, which lifts the seats' floor by the rails' height. On the belly, with a 10 cm pack, the seats on the real clásico go down to 0.33 m.
- The controller moved behind the pack (`finPaquete`), so the pack no longer stops at a fixed x.

**Door defaults: hinge at the foot (5 %), axis +13° off the tangent, 110°.**
- The evaluator asked for +15°. With +15° and the window height at its maximum (0.85), the door enters the body by 0.5 cm while opening. +13° clears at that maximum (checked at 10–13°) and still leaves 1.80 m of clear entry height on the real clásico.
- New check «Puerta abierta: altura libre para entrar» (≥ 1.40 m): the lowest point of the open door over the entry footprint. It is a warning, not in `triciclo-rangos`' must-pass list, because a hinge high on the pillar legitimately puts the door above the opening.
- The pod check now also runs at full lock, in the pod's own rotated frame.
- **No door stop.** A door stop (stop at the last 2° step before 4 mm into the body) was written and dropped. With the hinge halfway up the pillar the door grazes the pillar's edge by about 5 mm at 4°, so the stop held it at 2°: a door that does not open is worse than a 5 mm graze shown in red. So off-default hinge settings can make the door graze, and the check says so.
  - On the real clásico, the hinge-angle slider at −12° grazes 2.0 cm. With every new slider at its maximum and three rows on the default clásico, it grazes 0.9 cm.
  - `triciclo-rangos` lists the door swing as a warning (AVISO) in cases that move the hinge's own sliders, and requires it everywhere else.

**Steering wheel: move the column, then lower.** If the rim does not fit, the hub first moves towards the pilot in 5 mm steps (up to 25 cm, `volante.atras`), and only then lowers (`volante.baja`). Moving keeps the hands at the same height. On the real clásico it moves 21.5 cm and does not lower.

**Hatch.** The hinge never goes ahead of the roof's crest (`cimaTecho`), and the slider's range starts there. The side edge is a slider (`tMalLado`, 55°): the elevation angle seen from the section's centre, found by bisection.

**Tail solar panel (`tSolarCola`).** The panel is a separate mesh from the canopy's end to the tail ring, between the hatch's side edge (+0.04 in t) and the crest; without the hatch, t ≥ 0.66.
- It rides on whichever lid opens there: the Aptera hatch's pivot, or the old boot lid's pivot. So the split at the hinge is the hatch's own cut.
- Its area counts in the solar area, the panel mass and the energy.
- Rejected: extending `techoSolar` past the canopy. That mesh belongs to the canopy pivot, and it would have needed a third cut.

## 2026-11-12 · Calendario Arte: illustrations as movable elements (capas)

Eugenio: «que cada elemento de la ilustración puedas pinchar y arrastrarlo… y hacer clic y que se pueda agrandar o hacer más pequeña… y un botón de añadir elemento… como el Miro». First for June and May, design 4.

- **Split at drawing time, not afterwards.** `capas.py` wraps the generator's `Lienzo` in a proxy that sends every call to the real sheet and to a clean twin sheet that only holds the current element; `capas.empieza(id, nombre)` marks where each element starts. The element is then un-composited against bare paper (smallest alpha that gives it back) into a cropped RGBA WebP. Not taken: un-compositing against the picture painted so far (tried first: elements came out semi-transparent wherever they overlapped something, e.g. the grandfather's jeans over the leaf); segmenting the finished JPG (no clean edges, no hidden parts).
- **The composite must not change.** The proxy forwards drawing calls only; `guardar`, `imagen` and `vineta` go to the real sheet. The first version forwarded `guardar` too and the twin overwrote the finished picture. Checked: the composite with capas is byte-for-byte the render without them, and mean difference 0.0 against the published JPGs.
- **Manifests are embedded in the bundle** (`src/data/calendarioArteCapas.ts`, generated by `capas_a_ts.py`), not fetched: the print copy collects its `<img>` 50 ms after drawing, before any fetch would return. Sprite URLs carry `?v=<md5>` so a redrawn element under the same name never shows the old picture in a new box (static files are cached for hours by the browser and Cloudflare; the bundle arrives with the deploy).
- **What is saved:** `contenido.composicion[<illustration key>] = { capas: {id: {dx, dy, escala}}, extra: [{id, src, x, y, ancho}] }`, per illustration, so moving things in design 4 does not touch design 3. Offsets are fractions of the sheet; scaling is around the element's centre. The server validates ranges and that added images are calendar uploads.
- **Picking is by the drawing, not the box**: alpha masks ≤256 px, threshold half of each sprite's densest alpha (capped at 90) so a glow-only sun is still grabbable; a second pass with an 8 px radius for thin things (threads, gliders).
- **Still the composite JPG:** cover, thumbnails, folders, and the automatic drawer's designs. Moving elements does not change those yet. Cost to extend the cover: the cover renders 12 small images; switching it to `Composicion` is ~30 min but loads ~17 files per month instead of 1.

## 2026-11-12 · Garage: Tesla Model Y outside the tunnel fit; saved designs as runtime garage cars

**Model Y (2025 «Juniper»).** Figures from evspecifications.com (Long Range AWD), CarNewsChina (China launch, Jan 2025) and evkx.net, cited in `garaje/modeloY.ts`. Cd 0.22 is the refresh's; the earlier car's 0.23 is noted. Shape: two superelliptic bodies (`modeloYForma.ts`: lower body + greenhouse), fitted per station to target half-widths, because one superellipse per section could not give both tumblehome and a flat roof (≈45 mm error at the targets). No photos were used (image hosts are usually blocked from this environment; none was tried): the shape comes from the published figures and written descriptions. In the tunnel it gives Cd 0.201 against the published 0.22 (−9 %, inside the ±15 % band).
- **Outside the calibration** (Eugenio's decision of 2026-11-12 not to move it): `RUEDAS_GARAJE.modeloY.fueraDelAjuste` makes `scripts/tunel-pruebas.ts` leave it out of the fit and of `CALIBRACION.coches`, and print it on its own line. The tunnel shows its estimate next to the published Cd like any garage car. Alternative rejected: no wheel entry at all (it would also leave the fit, but its tunnel estimate would leave out the wheels).
- **Shown by default** at z = −15 m, also for browsers that already have `aeromovil_garaje_v5` saved (the saved list does not carry it, so the default applies; nothing else in the saved list changes).

**Saved designs in the garage.** A module-level registry (`garaje/registro.ts`) that `vehiculoGaraje(id)` also reads, so the viewer's existing garage code (placing, dragging, labels, pivots, card) handles a design like a catalogue car with no new branches. Alternatives: a `disenos` prop through Visor3D (every lookup site would need it: ~8 sites, more merge surface with the parallel Bala work); or building the designs in Aeromovil.tsx (the builders are private to Visor3D.tsx). The design is built by `construirDisenoGaraje` in Visor3D.tsx, which calls the same builders as our own car, with a separate material set (so «Rayos X» and «Corte» don't touch them). Built once per design and copied on every garage rebuild (copies share geometry; three.js re-uploads after the viewer disposes it). Designs are not in the tunnel, the overlay or the garage map (no `envolvente`). Their Cd: the editor's formula for the Gota and the A1, the tunnel's numbers-only run for the Triciclo family (at its own speed) and the Bala (80 km/h), computed in the background.

## 2026-11-12 · Cuadriciclo Bala clásico, round 3: the body (nose line, flat tail, flat roof, roof fall, belt line, hatch, fin, nose solar, second door)
- **Shape keys live in `DimBala` and are applied only when set** (`morroLinea`, `morroAlto`, `colaPlana`, `techoPlano`, `caida`, `lineaCupula`; `formaR3`). Every one is guarded by `if (v)`, never blended with 0, so a saved design is built bit for bit as before. Checked: `bala-huella` plain and `--editor` identical; `triciclo-disenos` against main shows only its three pre-existing failures (also there base vs base).
- **Widened ranges and float noise.** The real clásico stores `tMorro` 0.44999999999999996 (the slider's old minimum, less the front axle's offset). The old range clamped it to 0.45; the new one does not. `comoAntes` snaps a value within 1e-9 of an old range end onto it (tMorro, tPuntaMorro, tAlto, tCupFin, tMalIni), so the saved row is still vertex-identical.
- **Nose line / flat tail:** a superellipse plan (exponent 2 at the nose, 4 at the tail) leaving the cap joint with the body's own slope, blended with the ogive, plus a wedge in side view. The light rings move with them (`X_ARO_MORRO`, `X_ARO_COLA`) so the tail panel and the hatch reach the flat tail's edge. Alternative not taken: a separate end-cap shape per mode (two code paths for every reader of the sections).
- **Second door: B-pillar plus C-pillar.** A meeting edge without a B-pillar was tried first: with both doors opening together the two edges crossed near the sill for every hinge tried (0.3–2.7 cm, measured with the new under-surface test). Each door now shuts against a fixed 8 cm B-pillar; the rear door hangs from the C-pillar behind it (its hinges are there, coaxial knuckles drawn on the axis). Default hinge 0.85 up the rear edge, axis tilted 15° forward, 110°: on the clásico the open door clears the way in and stays 3 cm from the front door.
- **Mutual swing checks are point clouds with a proof margin:** points every ≤ 2 cm (half-diagonal under 1.3 cm), so two surfaces that cut each other always have a pair under 3 cm; along a shared edge a point fails only when it ends up more than 2 mm under the other piece's interior. Between angle steps (24 for doors, 12 for the hatch) a corner moves up to 8 cm: a graze shorter than that can fall between steps.
- **What the new hatch-vs-door check found:** the round-2 layout (hatch hinge over the door, 0209) comes within 0.6 cm of the door; at «Ventana lateral: alto» 0.85 they cross by 1.9 cm. The proposed migration moves the hatch behind the C-pillar, where they stay 3 cm apart. Not clamped: clamping would change the saved 0209 row before the migration runs.

## 2026-11-12 — How the «Otras propuestas» slider stays even-handed

- Camps mapped as: izquierda ≈ Frente Amplio (Sumar, IU, Más Madrid, Comuns) / Podemos; centro izquierda ≈ PSOE and the Government; centro derecha ≈ PP; derecha ≈ Vox. Neutral greys for every camp, no party colours; the model in emerald.
- Every card has identical fields; criticisms are always attributed, never asserted by the page; the model gets its own criticism box. Review the twelve files when the 29-N manifestos are complete (dates on the cards make stale ones visible).

## 2026-11-12 · Cuadriciclo Bala clásico, round 3 interior: Aptera buckets, white dashboard, rails to the rear axle, masses sized for the load, pack ranges

- **Seats: a third value of `tAsientos` ('butacas'), not a new key.** The seats are a layout choice like 'filas'; a separate style key would have allowed «tres filas + butacas», which nobody asked for and nothing draws. Absent/'horcajadas' is the saddle, bit-identical (checked: every saved design's meshes equal main's). The posture is the astride trunk (`puntosTriciclo`) with the legs forward: pilot's ankle at the pedals (`PEDAL_BUTACA` 0.76 m + «Pedales: hacia delante», which reuses `tPiesX`/`tPiesY`), passenger's beside the pilot's seat with its knees round the pilot's backrest, as the rear passenger of a Renault Twizy. Alternative rejected: reusing 'filas' with row 2 removed; it carries width and canopy minimums (`ANCHO_FILAS`, `ALTO_FILAS`) that a tandem two-seater does not need.
- **Dashboard: a third value of `tSalpicadero` ('blanco')**, same volume as 'si', drawn white with details. 'si' draws exactly as before. Mass 6.5 kg (estimate) against 4.5.
- **Rails: `tChLargo` ('torreta' | 'eje') and `tChSep` (m, axis to axis).** 'eje' only with two rear wheels: with one, the wheel sits in the tail between the rails. The extension kicks up with the tail's belly and closes in with it; a rear cradle reaches the rear pods' upper arms. With 'eje' the rails' beam rests on the rear axle instead of the pivot: honest (that is where the rear wheels' loads come in), but a longer span, so the safety factor drops. `tChSep` at its default (0.22) takes the old `Z_LARGUERO` path untouched; wider, the rails close in to the old spacing ahead of the front cradle (the nose is narrow there). The pack stays a percentage of the frame's width (as Eugenio asked in round 2), so widening the rails widens the pack unless its percentage comes down; the proposed migration lowers it to 115 % to keep the pack's 0.40 m.
- **Masses follow the load, sliders become floors.** Suspension per corner `3.0 + 0.045 × load`, brake `0.6 + 0.008 × load` (kg; load = static kg on that wheel at the design mass: everyone on board + 40 kg luggage). The slider stays as the lightest the part may be; the model takes the larger and the slider shows «9,0 → 18,6 kg (por la carga)». Alternatives: (a) clamp the slider ranges by the load, like the motor's power rule. Rejected: the range would need the vehicle's mass inside `rangoTriciclo`, which is called everywhere and cannot build the skin. (b) Remove the sliders. Rejected: Eugenio's saved values and the tunnel's improvement options read them. The car wheels were re-weighed on a published tyre (175/55 R15, 7.3 kg) plus a rim estimate. The frame's joints never weigh less than 15 % of its tubes.
- **The battery now bears on the rails in the frame check.** Before, only riders and seats did. On the real clásico (pack along the frame, 84 kg in the span) the factor drops from ×1.59 to ×1.13. A nose module ahead of the front cradle relieves the span (overhang), so on the default Triciclo it rises slightly (×2.44 → ×2.54). That is correct for a beam with an overhang, not a bug.
- **Pack ranges up to what fits.** `tBatLargo` up to 3.20 m and `tBatAncho` up to 400 %, clamped by `paqueteCabe`: the pack lying on the belly (at most 3 cm over its floor, since a pack that only fits lifted lifts the seats on it), 1 cm inside the skin, with the controller still fitting behind it. Never below the old ranges (2.40 m up to the controller's place, 200 %), so no saved value is clamped differently. What it runs into (the shock tower, the rear wheel, the seats) the checks say.
- **Script fix:** `triciclo-disenos.ts` now opens both sides of the old designs «as saved» (`deAntes`). Before, main got today's `PARAMETROS_TRICICLO` with `tMando` and this side did not, so «Triciclo bajo y estrecho» failed against main itself (3 failures on main's own script). It also lists every mass-derived number that changes («CAMBIA») instead of failing on them, and compares the rest strictly.
## 2026-11-13 — Scales («ámbitos») and the comments board

- A scale is a data file with an overview and, per area, «hoy» / «con el modelo» / figures; the windows themselves stay the Spain model. Cheaper than one full copy of every window per scale (5 × 14), at the cost of depth: a scale says what changes, not the whole argument. Adding a scale = one file in `src/data/ambitos/` and one line in `OPCIONES_AMBITO`.
- The scale lives in `?ambito=` (shareable) and localStorage; Spain has no entry.
- The pending-improvements board shows what is already public in `/api/buzon/:proyecto/comentarios` (text and the optional name the person typed); nothing new is exposed. `pagina` only accepts anchor-like ids.

## 2026-11-13 · Cuadriciclo Bala clásico, round 4: rear door, roof frame, height range, panel look, body colour, «Cd y consumo» labels
- **Rear door width: a check, not a hidden rule.** The passengers' door was 49 cm along the sill with the C-pillar 24 cm behind the passenger's hips and the B-pillar crowding the knees. The fix is in the values, not the code: `tPuertaTras` 1.86 → 2.10 (its slider max raised from 2.00 to 2.60, still clamped to 20 cm ahead of the canopy's end), `tPuerta2Parte` 1.33 → 1.40, and `tMalIni` 1.95 → 2.20 (the hatch hinge must be behind the C-pillar, `rangoTriciclo`). The result is 66 cm for the rear door and 56 cm for the pilot's, with each person's hips inside their door: the pilot's 23/33 cm from its edges, the passenger's 18/48. The new check «Puerta de atrás: paso abajo para el pasajero (60 cm o más)» uses 60 cm because the bucket's cushion is 52 cm long and hips and thighs pass bent. That is a design rule, not a standard. Alternatives considered: moving the split back only (rejected: it narrows the rear door further); a sliding rear door (rejected: the body has no flat side to run on). The door-against-door check (`choquesHojas`) stays ≥ 3 cm at the new values.
- **Roof frame as a cut of the panel, not a new surface.** `ventanasDe` takes `marcoTecho` (m) and moves the panel's edges inward. The leading edge goes back by the width (the windscreen header) and the side edges go up by the same width measured on the skin from the rail line. The strip in between is `ventanas.marco`, drawn in the pillars' navy laminate (`balaModelo.ts` `marcoTecho`, split at the hatch hinge like the panel). Its area is laminate: `marcoArea` counts it from above the rail band's upper half, so that band is not counted twice. The panel's area shrinks by itself because the panel's `tLow` is the inner edge. At 0 (the default) nothing changes, so every saved design builds bit for bit. The nose and tail panels sit on paint, not next to glass, so they get no frame. That is a reading of «entre el techo solar y el cristal», to confirm with Eugenio.
- **Height: the root cause was the slider's floor.** `tAlto`'s row in `FILAS` had a minimum of 1.15, raised there from 1.05 in round 3 (commit 4d73210) because at 1.05 the steering-column support poked 7 cm out of the clásico. The model followed the slider (checked: crown = `tAlto` from 1.15 to 1.90). On the saved clásico (1.262 m) the slider could only go 11 cm lower. The minimum is now 1.00, and the two internal parts that poked out under a low roof follow it: the column support's head (`min(old height, top line − 7 cm)`) and the dashboard's top (`min(old, top line 30 cm behind the windscreen's foot − 3 cm)`). Both are `min()`s that never bite on any roof that existed, so saved designs are unchanged. What a low roof really costs stays red on screen and is not clamped: heads, the tall pilot, the default Triciclo's handlebar, the rear door's swing at 1.00. `triciclo-rangos` lists those as AVISO at `tAlto`'s minimum. There is no separate «canopy height» slider: «Alto total» already scales everything above the belt line (`alturaArriba`), canopy included.
- **Panel look: the garage Aptera's, on our panels.** The Triciclo family's `texturaSolar` (balaPiezas.ts) and the A1's (Visor3D.tsx) are now close to the garage Aptera's cells (`apteraDetalle.ts`): dark navy cells on a slate backsheet, fingers at 10 % and busbars at 30 % opacity, instead of bright blue cells on a light grey backsheet with white busbars. The material is the Aptera's too: roughness 0.2, metalness 0.15, clear coat with roughness 0.02, envMapIntensity 1.4. Two darker tries read as plain glass from the 3/4 view, so the panel stopped being recognisable: a black backsheet with 6 %/18 % lines, then the Aptera's own colours with 3 px gaps. The gaps are a little wider (4 px of 128) so that, averaged at a distance, it still shows as a panel. Geometry and UVs are untouched.
- **Body colour as parameters, applied to materials only.** `colorCarroceria` and `colorAcento` are plain `#rrggbb` strings in `Parametros`, with the palette in `coloresCarroceria.ts`. The page keeps the model's input object identical when only those keys change (`Pforma` in Aeromovil.tsx), so `crearModelo` and the viewer's rebuild do not run. `Visor3D` recolours `body`/`chapa*` and `morro`/`marino*` in an effect. Garage designs get cloned materials only when their colour differs from the default; the shared ones keep the defaults. Alternative rejected: putting the colour into the model (it would rebuild a Triciclo, about 1 s, on every swatch click).
- **«Cd y consumo» labels**: the third line is the empty mass plus the frontal area the Cd refers to. For ours that is the tunnel's reference area in the Triciclo family (1.02 m² on the clásico, the body's largest section) and `res.A` for the others. Showing the «Área frontal (todo)» figure (1.48 m²) next to a Cd referred to 1.02 m² would make Cd × area wrong. For garage cars it is the published kerb mass and area; without a published Cd, the area measured on the model, marked «≈».
## 2026-11-13 — The garage as the design browser: two rows along x, the active design at the origin

- **Rows run along x (nose to tail), the second row at +z.** The default camera looks from the cars' left (−z). Lined up across z, as the reference cars used to be, each car hides the next one from that camera (a 1.3 m car 2.3 m to the camera side hides everything below ~1.06 m of the active one). Along x, the first row reads across the screen and the second row stands behind it, further from the camera: Eugenio's «la segunda fila… atrás». Cost: the front and rear views look down the row; with the tunnel on, a reference car's wake runs towards the next one, so the second row then gets a 3.5 m gap instead of 1.2 m. Spacing comes from each car's nose and tail (its length), not its width.
- **The design being edited stays at the origin; the layout moves.** The viewer builds our car at (0, 0), and its dimension lines, tunnel body, labels, overlay and camera target assume it. Moving the car instead would touch all of them, in a file two other agents are editing (~1 day). On a switch the viewer shifts the camera by the same amount as the cars (the picture does not jump) and then eases onto the new one (`seguir`).
- **Switching reuses `abrirDiseno`, the logo menu's path**, and adds what happens to the changes being left: a design with this browser's key and an owner session is saved first (the same PUT as autosave); anything else asks in the page (save / discard / cancel). The logo menu now goes through the same path while the 3D section is open.
- **Drag and the garage plan were removed.** Positions are computed; a dragged position had nowhere to live. Re-adding drag as an offset from the slot is ~2 h if he asks.
- **Builds: once per saved version, one per task, nearest first, template + clone.** The viewer's garage effect now diffs by id and version instead of emptying the garage, so a switch rebuilds two cars, not all of them. Full quality kept for garage designs.
- **`alGuardado` ignores a save of a design that is no longer the open one** (it only updates the garage). Before, an autosave landing after a switch re-opened the old design with the new design's parameters, and the next autosave would have written them over it.


## 2026-11-13 · Cuadriciclo Bala clásico: the smooth body («cubierta lisa»), a deck model that cannot draw a mound

**Request.** Eugenio, with screenshots of the clásico next to the Aptera: the tail must be as wide as the body to its end, the tail and the hatch must be one piece, and «tienes que desarrollar un sistema en el que nunca se permita que haya esos montículos». Then, the same day: a wide, raised Aptera nose with a light bar along its leading edge, more freedom on the nose, and the belly sweeping up to a thin trailing edge, all configured on his saved clásico.

**Decision: a deck model built into the shape (`balaForma.ts`), on behind one option, `tCubierta: 'lisa'`.** Every new key is read only with it on (`formaR3` writes none of them otherwise), so every saved design builds bit for bit as before (`bala-huella` IGUAL plain and `--editor`; `triciclo-disenos` against main, every mesh of the clásico as it is today included).
- **Sections.** Behind the canopy glass's end and ahead of the windscreen's start (each found where the glass line meets the plain top line, 1 cm onto the glass), the half-section above its widest point P3 is no longer the canopy's Catmull-Rom. It is a cubic Bézier from P3 (leaving straight up) to the deck's side edge, then the deck y = yC − drop·u² to the centre line. The Bézier's control polygon is convex by construction (C2 never outboard of P3, C1 never above the deck's tangent line at its edge; the edge moves outboard where the side is too short for that). Below P3, the plain curve with its next point mirrored about P3's height, so it also reaches P3 vertically. So the upper half is convex with its only maximum on the centre line, and the deck's rise over its chord is drop/4: the «bombeo» slider.
- **Lengthwise.** Each deck line at a fraction u of the deck's half-width is y = yC − drop·u², with drop = 4·bombeo·σ(κ(yC − c_end)/(4·bombeo)), σ' ≤ 1, κ = 0.35: it falls wherever the centre line falls. The centre line itself is not the hand-drawn keyframe curve any more: it is one monotone rational quadratic (Delbourgo–Gregory) from where the deck starts, with the plain top's height and slope, to the edge's top, arriving with 60 % (tail) or 25 % (nose) of its mean slope. That curve cannot overshoot or ripple for any end slopes. The end caps' tops follow it (`kUp` from the guide), so cap joints are not creases either.
- **Width in plan.** `tColaAncho`/`tMorroAncho` widen the plan behind/ahead of the widest stretch towards the full width (converging 5 % at the tail, 12 % at the nose, both with zero slope where they start), and the caps close along a superellipse (exponent 4 → 10 at the tail: a straight trailing edge with rounded corners; 2 → 4.5 at the nose: a rounded-square front).
- **Edges.** `tColaGrosor`/`tMorroGrosor`: the caps close in plan onto an edge that thick instead of to a point. The edges' heights are kept between the joint's belly and top, the tail's also below the body's widest line at the cap's joint (that keeps the belly's sweep under the widest point everywhere). The page shows the built value when it differs from the slider.
- **Belly sweep.** `tBajosIni` (where, from the rear axle) and `tBajosCurva` (how: arriving at the edge with 4× its mean slope … 1×): the belly's centre is a guide line of the same rational kind, and the section below P3 is squeezed in height to follow (affine). Ahead of it the belly is kept flat from x_ref −2.1: the drawing's own rise there, compressed by a long canopy, made a crease right before the sweep.
- **The canopy's sides.** Where the deck comes down early, P3 is kept below 55 % of the way from the end's centre to the deck's centre (a smooth minimum), and the part below follows (affine). Without it, a short canopy and a low end put the centre under the sides: the deck became a trough between two shoulders (87 mm on the all-minimum case).
- **Two creases of the old shape, removed only in the smooth body.** The x stretch between anchors was piecewise linear: a 7° crease on the roof line at the rear axle. With `lisa` it is a monotone cubic through the same anchors (C1), inverted by bisection. The canopy's scale switched on at 0.68 m put a 5° crease on the hood; with `lisa` it eases in over ±4 cm.
- **The hatch is the deck.** With `lisa`, behind the doors the Aptera hatch's side edges ease over 35 cm onto the deck's side edge (t = 0.60, where the deck begins) and run to the trailing edge's light bar (3 cm from the end with a full-width tail). The tail panel covers the deck inset by a frame (t ≥ 0.64, about 5 cm). The cut was first lower, on the rounded edge (t = 0.55); with the 0217 hinge and the canopy at its 1.90 m maximum that stretch is a near-vertical wall and the hatch's edge swung 1.5 cm into the side (`triciclo-rangos` found it), so it moved up to the deck's edge. Done by wrapping the hatch's `tLo` in `geometriaTriciclo.ts`, not inside `portonDe`, because `balaPuertas.ts` is being changed by another agent today.
- **Headlamp bar** (`tFaro: 'barra'`): a ribbon along the nose's widest line (t = T3) from 55 % of the cap round to the centre, mirrored; 0.9 kg (estimate). The round lamp stays an option.

**The proof is a script, not a claim.** `scripts/bala-cola-lisa.ts` samples the built sections (`punto(F.sec(x), t)`, what the mesh and the tunnel read) on both decks and the belly's sweep, for the clásico with the proposal, every related slider at both ends, both ends together, 40 pairs and 40 random combinations (fixed seed). Its «control» line measures today's clásico the same way and finds what Eugenio saw: 15 mm of concavity at the canopy's end, a 10° crease, a 1.5 mm ripple.

**Rejected.**
- **A check that reports mounds and a red light.** Eugenio asked for a system where they cannot happen; a check would let them be drawn.
- **Tuning the canopy's control points (P4–P7) behind the glass.** Interpolating through points cannot promise convexity, and the shoulder P4, inboard of the widest point P3, is exactly what made the ridges.
- **One cubic (Hermite) for the guide lines.** A cubic is only monotone when its end slopes satisfy Fritsch–Carlson; clamping them breaks the C1 join with the canopy. The rational quadratic is monotone for any slopes.
- **Blending the old belly towards the sweep** (the first try). The old belly's own wiggles came through at every blend value.
- **A new `disposicion` or a separate vehicle.** The same reasons as the «Bala de cuatro ruedas» (2026-11-11).

**Numbers on the real clásico** (production row + 0209 + 0212 + 0213 + 0217, then this round's proposal): see the changelog entry of the same date.

## 2026-11-13 — No hidden clamps on the canopy height with three rows

`rangoTriciclo` clamped `tAlto` to `ALTO_FILAS` (1.56 m) whenever `tAsientos === 'filas'`. Eugenio's saved clásico uses rows, so «Alto total» could not go below 1.56 and he reported it twice; agents had tested a fixture with bucket seats and saw the slider work. Removed the clamp: the head and «Hombros de la fila 2» checks already report the consequence in red. `ALTO_FILAS` stays as the documented recommendation in the UI text. Alternative kept open: the same clamp still exists for `tAncho` (`ANCHO_FILAS`, 1.16 m); not reported, so not changed. Lesson: build fixtures from the production row (the migrations' RAISE NOTICE «before» line carries it), not from an old snapshot.

## 2026-11-13 — Garage: dragged places in the rows' own frame; the design being edited is not draggable

- **A dragged car's place is stored in the rows' frame**, the layout before the shift that puts the design being edited at the origin (`colocarFilas(…, { fijas })` returns `origen`, where that design stands in the frame; a drop at screen (x, z) is stored as (x, z) + `origen`). Storing screen positions instead would move every dragged car whenever another design is opened, because the whole layout shifts. Kept per browser in `aeromovil_garaje_sitios_v1`, by garage id (`diseno-<id>` or the reference id). Alternative: a server column for positions (shared between browsers); not asked for, and it would be the first garage state on the server.
- **The design being edited cannot be dragged.** It is the viewer's own car at the origin, which the dimension lines, the tunnel body, the labels and the camera assume. If it was dragged while it was not the one being edited, its place becomes `origen` and the others are placed around it. The card says so in one line.
- **Rename = PUT with `{ nombre }` only**, the server's own route and validation (trim, 80 characters, not empty), mirrored in the field. A design's built car is now keyed by a fingerprint of its parameters instead of `updated_at`, so a rename (which bumps `updated_at`) does not rebuild it.
## 2026-11-15 — Cornering circuit: a section, a support-polygon rollover model, and its own data table

- **A section of /aeromovil (`circuito` in `SECCIONES`), not a route.** Same vehicles and garage, another view (src/pages/CLAUDE.md). The view is `lazy` so recharts loads only there (`VistaCircuito-*.js`, 61 kB, plus recharts).
- **Rollover from the support polygon**, not one formula per layout: `fisica.ts` takes the wheel contact points and the centre of gravity, and for each outer hull edge computes d / (h·nz) (d: ground distance from the CdG footprint to the edge; nz: how much the edge faces sideways). This reduces exactly to t/2h (four wheels), t·b/2hL (tadpole), t·a/2hL (delta) and the editor's `ssf4` (two tracks); `scripts/circuito-limites.ts` checks all of them, and against `umbralVuelco` in `geometriaTriciclo.ts`. It also covers the Gota's rhombus and any editor model with `ruedas`. Alternative: closed forms per `disposicion`; rejected because each new family would need a new branch.
- **Tilting**: lean φ = atan(a/g) capped at φmax; within the range the rollover limit is not reached (only grip); beyond it, a/g = d/(h·cos φ·nz) + tan φ (CdG moved inward h·sin φ about a ground-level roll axis). One formula for both; d = 0 gives a motorbike's tan φ.
- **Verdict**: first limit = min(rollover, μ); «al límite» from 85 % of it (`RESERVA` 0.15, the 10-15 % that suspension and tyre compliance remove from a rigid threshold, the same figure the Triciclo's «Vuelco» uses).
- **Own table in `circuito/datos.ts`, garage on top.** `fichaGaraje` takes wheelbase, tracks, height, width and top speed from `VEHICULOS_GARAJE` by id when the garage has them, so the Twizy/Aptera/Model Y cannot drift. The Smera's row uses `idGaraje: 'smera'`: when `nube/garaje-referencias` lands a garage Smera with that id, its dimensions take over with no change here. `nube/basculante`: `fichaDeDiseno` reads any editor model's `ruedas`, a tilt from `inclinacionMax` on the model (or the Gota's `P.tiltMax`), and a CdG from `res.triciclo.cg` or `res.cg`.
- **Unpublished CdG heights: one rule, 35 % of overall height**, shown as «estimado» with a ±cm slider. Alternative: per-vehicle guesses; rejected as harder to explain and to audit.
- **Track with no transition curves**: lean jumps at every arc entry, so a lean rate is only reported for the chicane's 10 m reversal (Smera at 90 % of its limit speed: −25° → +25° in 0.79 s ≈ 63 °/s), as information; Lumeneo never published the tilt actuator's rate.

## 2026-11-15 — Cuadriciclo Basculante: its own family and its own body

- **A new family (`disposicion: 'basculante'`, fields `q…`) with its own shape code**, not a Triciclo option. Alternatives: reuse the Bala/Triciclo body (`balaForma.ts`) with a lower canopy; rejected because `nube/clasico-sin-huevo` is changing that file and because tilting needs a body narrowed around fairings that steer AND lean, which that code does not model. Cost: a second body generator to maintain (`basculante/forma.ts`, ~300 lines).
- **The body is one closed skin of two-superellipse sections; its roof, belly and plan lines are monotone cubic splines (Fritsch–Carlson)**, so no slider can make a bump between two points. Between the front wheels the plan line is the smooth minimum of the body's own and what the fairings leave when they steer to full lock (inner wheel; Ackermann for the outer) and swing in at full lean; that limit is made non-widening going forwards and box-averaged, so the nose never bulges at the axle. `scripts/basculante-rangos.ts` checks one top per line over 374 cases.
- **Tilt kinematics: a parallelogram per axle with arms across the car pivoting on the centre line; the body rolls about the ground under its centre line.** The arms turn against the body by β = φ + asin(e·sin φ / Lk) (e: the wheel's plane outboard of the upright), which keeps all four contact patches on the road; checked by construction in `esquinaEn`. Alternative: independent tilting columns per wheel (Toyota i-Road); rejected, the Smera uses linked arms and one actuator.
- **Smera reference figures**: 2,40-2,50 m long, 0,80-0,96 m wide, 0,655 m track, 25° (Wikipedia; Caradisiac; Serious Wheels). Height 1,48 m from auto123.com's prototype sheet, the same source `circuito/datos.ts` uses; «25 % lower» = 1,10 m.
- **Default layout and its cost, measured**: reclined tandem (45°/47°) + Aptera tail = 2,90 m (Smera 2,40-2,50). Front track 0,86 m and 20° of lock: with narrower tracks or more lock the fairings' sweep leaves no room for the pilot's feet (0,80 m track gave a 23 cm wide nose); turning radius 6,5 m to the outer wheel, about twice a Twizy's. Rear track 0,62 m so the rear wheels fit inside a 0,86 m body when they rise 13 cm at full lean; at full lean the arms swing them in to 18 cm off the centre line, so the passenger's seat is a 30 cm velomobile shell.
- **Mass**: the honest estimate is 194 kg empty (carbon-flax laminate, aluminium frame, 6 kWh); Eugenio's «unos 250 kg» is the class. The heavier materials and a bigger battery bring it there; nothing was padded to reach the number.
- **Cd from the wind tunnel** (as the Triciclo), section exponent the mean of the upper and lower halves'; the front fairings enter as faired wheels. The tunnel's calibration is untouched (`tunel-pruebas` 0 FALLA).
- **For the «Circuito»** the model carries `inclinacionMax` (°) and the results `cg: {x, y, masa}`; `dinamicaBasculante(P)` returns the same figures for any other caller.

## 2026-11-15 — Smooth body: the rear deck starts at the roof's crest («ese huevo»)

**Problem.** With `tCubierta: 'lisa'`, the rear deck model started 1 cm onto the canopy glass's end (`xc1 + 0.01`). Between the roof's crest and there, the top was still the canopy's own section: round, and falling late, so it bulged and then dropped onto the deck. On Eugenio's design (canopy ending 28 cm before the rear axle) the bulge was about 30 cm long and 20 mm out of convex.

**Chosen: build the rear from the deck model, from the crest.** `zonas.detras = max(crest, xc1 + 0.01)`, the crest being the rearmost point within 2 mm of the plain top line's highest. The rear guide leaves the crest with the canopy line's own slope (nearly level). At the crest the section keeps the canopy's crown, measured at the deck's edge, and fades it as `KC·v²/(2W)` in the centre's height (`KC_LISA` = 0.6). This is one parabola whose curvature switches on once. Because `KAPPA_LISA + KC_LISA < 1`, every line still only falls. `W` is capped to the top 75 % of the fall, so the deck's own «bombeo» is all that remains on the last quarter. `tCaida` now times the guide's arrival at the edge (`0.6·e^{1.5·caida}`), matching its label: − falls early, + stays up. On a short canopy the rear deck starts no closer than two blends (0.60 m) to the windscreen's start. Without that, the two blends overlapped and the deck switched from the rear's numbers to the hood's halfway, a 51° crease on one random design. The two blend weights are now combined as `1 − (1 − wr)(1 − wf)`, which is unchanged wherever they do not overlap.

**Rejected:**
- **Constraining the sliders** (`tCupFin` and the others) so the glass ends at the crest. It takes freedom from him, and the round section remains.
- **The deck model forward to the crest as well.** It replaces the cabin's own section, which is squarer at the shoulders, with the deck's rounder one. With the hood's guide from the crest, the driver's head went 9.6 cm into the glass and the knees 27 cm into the dashboard. Without it, the shoulders over all three rows rounded off. The front stays exactly as main (verified at 0.000 mm on his design's cases).
- **The same crown fade from the windscreen's start, for the hood's join.** There the top is already falling. A fade at full slope creased the deck's edge by 15–20°; one starting level rippled it by 3–5 mm.
- **A C1 ramp, then a softplus, for the crown fade.** Their curvature switched on and off, which left a 0.4 mm counter-bend on the lines.

**Cost, measured by the editor's tunnel on his design at 1.56 m:** Cd 0.185 → 0.215, all of it in the wake term (roof separation at x −3.29 instead of −3.68). Across `tCaida` the new shape gives 0.200–0.217; the egg gave 0.185–0.229 and was lowest at his −0.6. This is Eugenio's call; it is reported to him.

**Test.** `bala-cola-lisa` measures the rear from the crest, plus «ensancha» and «redondea» (going back from the crest, the section never gets wider or rounder). It adds his real design: 19 cases, all FALLA on main and OK here. The windscreen-to-hood join, the blend into the hood, is main's code and fails in places, up to 38 mm on one random combination. It is measured separately and printed as AVISO, not counted. The hood's own deck stays counted.

## 2026-11-15 — Garage: the Lumeneo Smera, the Mercedes Vision EQXX, and the garage ordered by size

- **Which Smera.** Two inconsistent sets of figures are published: the 2008 Paris show car (2 380 × 800 × 1 450 mm, wheelbase 1 700, track 655, 350 kg, 30 kW, 130 km/h; auto-swiat.pl, seriouswheels.com, caradisiac.com agree) and the later pre-series car (2 500 × 960 mm, 550 kg, 9–10 kWh, 110 km/h; Wikipedia, techno-science.net, diariomotor.com). The garage shows the 2008 car: it is the only complete set (height and wheelbase exist only for it) and the track is the same. The 25° lean comes from Wikipedia, about the later car. Both sets are in `SMERA_DINAMICA` and in the card's source text. Eugenio asked for «unos 250 kg»: neither version weighs that. The circuit section (merged the same day, `circuito/datos.ts`) uses the later prototype from auto123.com (2 500 × 860 × 1 480 mm, 500–550 kg, 145/70 R14) and reads wheelbase, tracks and height from this garage car: wheelbase and track agree in every source, the height differs by 3 cm (1.45 here, 1.48 there), and the garage took auto123's tyre size, the only published one. Not unified further: the two pages answer different questions (the shape of the show car; the stability of the car that was sold).
- **The Smera poses itself** (`VehiculoGaraje.bascula = { angulo, poner(grupo, f) }`): the viewer only animates `f` (0…1, the doors' pace) and draws «Bascular»/«Enderezar». Alternative: a generic pivot list like `pivotes`; rejected because a parallelogram needs a solved constraint (arm angle ψ from the body's lean θ: tan θ = a·sinψ / (c − a + a·cosψ)), not independent rotations. The lean axis is the line through the tyres' round crown centres (`R_CORONA` above the road), so the tilted tyres keep touching the ground.
- **The aero four-wheeler is the Mercedes Vision EQXX**, out of Lightyear 0, Ioniq 6, Lucid Air: lowest Cd (0.17), mass between the Aptera's and the Model Y's (1 755 kg), and the only one with a published frontal area (2.12 m²; the model measures 2.06). All four candidates are longer than the Model Y, so ordered by length the EQXX stands after it, not «between the Aptera and the Model Y»; that phrase is only true of its Cd and mass. Out of the tunnel fit (`fueraDelAjuste`), like the Model Y; constants untouched. Tunnel: 0.197 against the published 0.170 (+16 %, just outside the ±15 % band).
- **Size order = length, then kerb mass, then name** (`compararTamano` in `garaje/filas.ts`). The catalogue `VEHICULOS_GARAJE` is sorted with it (the Twizy suspension stays last), and the second row sorts its cars again so it never depends on the order it is handed. Our designs are sorted by their *saved* length and empty mass, so moving a slider does not reshuffle the row while the user drags it; ties keep the per-browser order (`aeromovil_garaje_orden_v1`), so a copy still sits after its original. Dragged places (`aeromovil_garaje_sitios_v1`) still win.
- **`VehiculoGaraje.masa`** (new, optional) carries the kerb mass of reference cars without `aero` (Smera 350, Jaguar D-Type 862, AeroRider 72, NUS KRUCE 130). `masaGaraje(v)` reads it, then `aero.masaVacio`. The Bala reference and the two placeholder boxes (`tesla3`, `caterham7`) have none and show only their length.

## 2026-11-15 — `/vision` becomes the 12-sector ideal-vision site; the roadmap moves to `/hoja-de-ruta`

- Eugenio asked for the new site at `/vision`, which was already the «Visión y hoja de ruta» page (roadmap board, economy and AI-spend tabs, target of notification links). Options: (a) put the new site elsewhere (`/vision-ideal`) — rejected, he named the URL; (b) replace the old page — rejected, it would lose the roadmap and break notification links; (c) **move the old page to `/hoja-de-ruta` and redirect `?pestana=` links** — chosen. Every in-code link was updated (grep for `/vision`); links already sent (notifications rendered earlier, bookmarks) are caught twice: in the SPA route and in a one-line script at the top of `public/vision/index.html` (a full page load of `/vision?pestana=x` never reaches the SPA, because `express.static` redirects the directory first).
- Shipped as static files, like the Polarization Observatory, because it was built and reviewed as a standalone local site. Content lives in `public/vision/data.js` (Vivienda, Movilidad) and `data_otros.js` (the other ten sectors), not in the database.

## 2026-11-15 · Cuadriciclo Basculante: front wheels inside the nose (velomobile wells), teardrop plan

**Context.** Eugenio asked for the nose to wrap both front tilting wheels in one aerodynamic piece, and for a front track 20 % narrower (0.86 → 0.69 m). He read "the front track" as the subject of the sentence; the rear track (0.62 m) was left alone.

**Decision.**
- New option `qRuedasDel: 'morro' | 'carenados'`, default `'morro'`. The per-wheel fairings stay as the other option, so no code path was removed.
- With `'morro'`, `pasoDelantero` sweeps the tyre in every position: full lock either way, full lean either way, and 60 % of the bump travel. `crearForma` (basculante/forma.ts) takes an `Envuelve` list of points the skin must hold:
  - The roof and the half-width each grow to the requirement as a running maximum from the nose, so the lines stay monotone and there are no bumps.
  - Behind the widest point the plan only narrows: it is the smallest non-increasing line that still holds every point, joined by a half-cosine down to the cabin's own width at `xAncho1`.
- The skin is cut only below a low side opening (`qPasoAbre`, 6 cm over the axle by default) and outboard of an inner wall that follows the swept tyre along x.
- The nose is lengthened automatically, so the rounded tip starts ahead of the wells (`largoCapNariz`).

**Alternatives rejected.**
1. Car-like open arches up to the well's roof. Tried first: the steered wheels show and it does not "wrap" anything.
2. Holding the full nose width all the way back (a monotone plan). The cabin became 1.07–1.15 m wide and its lower corners touched the road at 25° of lean.
3. A planar inner wall at the closest tyre point. That leaves 12 cm off the centre line, so the pilot's feet would not fit. The wall that follows x leaves 21 cm at the axle.

**Cost.** Default 3.01 m long (+11 cm) and 1.04 m wide (the pods version was 1.15 m overall). The nose stands 0.92 m over the axle. Tunnel Cd at 80 km/h: 0.192 against 0.218 for the pods; frontal area 0.81 m² against 1.03. Upright roll limit 0.73 g against 0.80, from the narrower track.

## 2026-11-15 · Cuadriciclo Basculante: one concave nose-to-roof line, no bonnet of its own

**Context.** Eugenio wanted the nose, cabin and tail in one smooth line from tip to tail, as on the Aptera and the Cuadriciclo Bala.

**Decision.**
- The roof line is now three pieces, joined with no change of slope:
  - from the nose tip to the roof's start, `lineaMorro`;
  - the roof itself, flat;
  - the Aptera tail curve.
- `lineaMorro` is the least concave line over a set of points, smoothed by a monotone spline through the corners of its upper hull. The points are the design's height over the front axle (`qLineaEje`, which replaces `qCapo`) and the wheel-well requirement. Being concave, the line never turns back down, so it has no bonnet step and no dip at the windscreen's foot.
- `D.yCapo` is now an output: the line's height at the windscreen's foot.
- The power-law line `1 − (1 − s)^p` was tried first. It made the whole front too full: frontal area 0.91 m² and CdA 0.156.
- The nose's extra width now tapers out by `xAncho0`, no longer by `xAncho1`.

**Rejected for now.** An earlier roof fall (`qCaida` 1.6–1.75) together with a belly that rises sooner in the tail (`qBajosCola` 0.30) reaches tunnel Cd 0.164–0.172 and CdA ~0.12. It puts the passenger's head through the canopy (−5 to −14 cm) and leaves no room for the battery under the backrest. It needs the passenger further forward or more reclined: Eugenio's call.

## 2026-11-15 · The Smera replica is a body of the Cuadriciclo Basculante family, not a separate garage model

**Decision.** `qCarroceria: 'smera'` draws the basculante family's skin from measured lines (`basculante/smera.ts`) instead of the generated drop.
- `DimForma.perfil` carries the measured lines:
  - roof, belly and plan, through monotone splines;
  - a fixed waist height;
  - a «bathtub» lower half: the side falls as `hw − (hw − zb)·u^p` to a flat floor.
- `mapaSmera` stretches those lines piecewise: the nose, the wheelbase and the tail separately, and the height over the sill.
- The garage's Smera is built with the viewer's design builder. `registrarConstructorSmera` breaks the garage → viewer import cycle. `poner` leans an inner `bascula` group and calls `posarBasculante`.

**Why.** «Crear editable» is then just saving the replica's parameters. The replica and the copy share the linkage, the masses, the checks, the tunnel and the circuit, and the range test covers both.

**Rejected.**
1. Improving the standalone garage model (smeraForma/smeraModelo). It had no interior or doors, and the copy would have had to be a new family. Both files are deleted.
2. Separate glass patches over the skin. The windows, the windscreen, the mask and the doors are skin zones decided by height on a finer grid (twice the angles, 7 mm in x), and black trims hide the cells' steps.

**Reference data.** The outlines are traced by hand from Lumeneo's press photos (side and front) at 193.4 px/m, taken from the 1.70 m wheelbase. Only the measurements are in the repository, not the photos.

**The evaluator.** It finds edges on the photo itself (a Sobel filter) to check the outline independently of the tracing.

## 2026-11-15 · Leaning added to the Bala clásico rather than converting the design to the basculante family

- Eugenio's «Smeraptera» is a Cuadriciclo Bala clásico, and he wants it to lean.
- **Chosen:** an option on that family (`tBascula`, `tBascMax`) with the basculante's parallelogram formula, generalised to arms whose inner ends sit at the body's side: β = φ + asin((via/2 − Lk)·sin φ / Lk).
- **Rejected:** rebuilding his shape in the Cuadriciclo Basculante family. It would lose the pods, the Bala body and every setting he made.

## 2026-11-15 — `/vision` scales: stored per item, assigned by rules

- Each vision block, reto, solución and proyecto in `public/vision/data.js` carries `escalas` (a subset of the 8 scales). Options were: (a) a single scale per item — rejected, most items honestly span several (a reto measured nationally that lands on households); (b) derive the scale at render time from `ambito`/`lugar` — rejected, the rules are fuzzy and nobody could correct one item; (c) **store the list per item, filled by rules once, editable by hand** — chosen. The first fill used place names, the item's stated scope and keywords in its text; Eugenio's own projects were set by hand. Retos remain country-heavy (54 of 72) because their data are national statistics.

## 2026-11-15 · Calendario Arte: illustrations in depth planes (planos.py) and an evaluator agent

Eugenio: «a partir de ahora todas las ilustraciones… al menos entre 3 y 5 planos y capas de profundidad… detallitos ocultos en el fondo… juega con las luces… Genera un bot que evalúe tu trabajo». First done for May and June as a new design 5 (`mes-05-e`, `mes-06-e`); design 4 stays the favourite and the printed one until he chooses.

- **Composite from sprites, not sprites from the composite.** `planos.Escena` paints every element alone on a clean sheet, turns it into an RGBA sprite, applies its plane's treatment (haze toward an air colour that is warm near the light and cool away from it, foreground shade, the side away from the light darker, rim light, cast shadow clipped to its surface, blur), and lays it over the picture. The JPG and the web's movable pieces are the same sprites, so they match exactly. Not taken: painting everything on one sheet and adding haze as a global veil afterwards — far planes would be veiled in the picture but not in the movable pieces.
- **Opaque by reserve.** Minimal-alpha un-compositing (capas.py, 2026-11-12) makes anything near paper colour transparent: in the first June render the grandfather's cream cardigan and the bridge were ghosts over what was behind them. `Lienzo.TAPA` records the footprint of every reserve, gouache and collage, and that becomes alpha 1. It is `None` by default, so every existing generator re-renders byte-identically (checked on June design 4: max difference 0).
- **Reused pieces are copies, not edits.** `piezas_05.py` / `piezas_06.py` hold the design-4 blocks as functions; the design-4 scripts are untouched. Two new knobs default to the old behaviour: `figuras_v3.MIRA_FUERZA` (how far the iris turns) and `satelite(orbita=)`.
- **Fixed layers.** `capas.json` marks landscape bands, light and the paper border `fija: true`; `Composicion.tsx` neither selects nor moves them. The paper border is now a top layer instead of a vignette baked into each element, so a piece dragged to the edge still fades into the paper the same way.
- **The evaluator** is a Claude Code agent definition in the repo (`.claude/agents/evaluador-ilustraciones.md`): a blind art director with fixed criteria (planes, light, background detail, figures, watercolour, framing, the web-button zone) and a fixed answer format (scores, up to eight located improvements, what not to touch, technical defects). Not taken: a script with numeric checks — what fails in these images (a sun that disappears, a dandelion invisible against a light sky, a bulb that lights nothing) is only visible to a reader.
- **Design 5, not a replacement.** The new versions are added as a fifth design so design 4 (favourite, printed) does not change under him; he can star the new one.

## 2026-11-16 · Calendario Arte: realistic watercolour people (figuras_real.py) as design 6

Eugenio: «cambia el estilo del dibujo de ambas, para que los personajes sean más realistas, ahora parece mucho que lo ha pintado un niño, tiene que ser una acuarela realista, mantén todos los elementos, pero cambia el estilo… añádelo en un nuevo diseño y marca ese nuevo como favorito». Done for May and June as design 6 (`mes-05-f`, `mes-06-f`).

- **Procedural, not the image generator.** Gemini (Nano Banana) is in production but costs per image, gives a picture far below print resolution, and a flat picture: no movable pieces and no guarantee every element stays. The watercolour engine keeps all three.
- **Same calls, new painters.** `figuras_real.activar()` swaps the functions every figure already calls (`cabeza`, `cabeza3`, `mano`, `mano2`, `extremidad`, `brazo3`, `pierna3`, `torso`, `modelar`, the necks) for realistic ones for the length of one run. Not taken: editing acuarela.py / figuras_v3.py — designs 1-5 would have changed under him.
- **Silhouette, not only paint.** The first version kept the old outlines and repainted their insides with a lit 3D model. The evaluator gave it 3/10 for realism: mannequins with masks for faces, airbrushed. So the people whose outline was the problem are redrawn in `personajes_real.py` (the kneeling girl, the grandmother's lap and hands, the boy's legs, the hand with the phone), and the painters build elbows, knees, folds, waists and tapering limbs from the same joints.
- **Watercolour, not render.** Shadows are glazes with dried edges and granulation plus coloured-pencil hatching, as in design 5; lifted highlights were removed because they read as plastic. Faces keep the light model but with about one and a half values of shadow and lost edges.
- **Design 6 copies the scripts.** `mes-05-f.py` / `mes-06-f.py` are copies of the design-5 scripts with their changes (activation, redrawn people, the painter's canvas, the café heads, the storks, the bulb's light). Designs 4 and 5 are untouched: no shared library file changed.
- **Outcome and ceiling.** Four evaluator rounds (r3, r6, r9, r11) went from 3/10 to 5-5.5/10 in figure realism, and the evaluator marked it publishable as design 6 and favourite. It also said where the ceiling of this approach is: the figures are built on design 5's joints and simple shapes, so they read as painted wooden figures rather than as people drawn from life. Going further means drawing each figure's anatomy from reference (structure of hands, faces and joints), not more layers on the same shapes.

## 2026-11-16 · Calendario Arte: a realistic face from a 3D face mesh, not from a paid image model

Eugenio asked for realistic, non-creepy faces, then chose: no money spent, only the May dancer's face, then look at the results. Options:

- **Paid image generation (Gemini «Nano Banana»).** Most realistic, but it costs money per image and he said not to. Not taken.
- **Keep improving figuras_real's ellipsoid heads.** The design-6 evaluator had already named their ceiling: built from simple shapes, they read as painted wooden figures. Not taken.
- **A real face's 3D structure, painted by our own engine (taken).** MediaPipe's canonical face mesh (Apache 2.0, a file in the repo, no runtime dependency) gives the true positions of brow, sockets, nose, lips and jaw. `retrato.py` poses it, renders depth and normals, and paints them with the existing watercolour engine, so the face stays in the illustration's style. Cost: an engine of about 600 lines for one face, and only for adults seen from the front to three-quarters.
- **How it is wired.** `retrato.cabeza` and `retrato.cuello_natural` are swapped into `acuarela.figura` for one figure only (`personajes_real.bailarina(retrato=True)`), and design 7 is a copy of design 6's script, so no other design changes.
- **Accepted limits.**
  - The body is still design 6's: about 12 heads tall, per the evaluator.
  - The other people keep design 6's heads.
  - Extending the approach to them means calling `retrato.cabeza` for each figure and checking each one's pose and neck.

## 2026-11-16 · Plug-in hybrid: three architectures, and how the old slider maps

- **Choice:** power split (THS), series and parallel P2. P4 was left out because the front wheels steer in pods on faired arms (or in the nose), so there is no room for a driveshaft.
- **Power split:** the one efficiency is `mec·0.97 + (1−mec)·elec`. The mechanical share `mec` is a slider. Through Willis it sets the engine's rpm, `ω_c = ω_r·R/((R+S)·mec)`. So the split and the rpm figure cannot disagree; the other way round, they could.
- **Migration:** old `tRendTrans` r becomes `mec = (r−0.83)/0.14` with elec 83 %. Below 85.8 % it becomes `mec = 20 %` and elec solved. The litres are exactly equal, and `scripts/triciclo-disenos.ts` checks six values.
  - The migration lives in `camposTriciclo`. `PARAMETROS_TRICICLO` (which `deDiseno` merges under every saved design) leaves out the four new keys, so an old design can still be recognised there. `Disenos.tsx` was claimed by another bot for over two hours. Each key is migrated only while it is absent, so once Eugenio moves a hybrid slider, his value wins.
- **Defaults:** 50 % mechanical and 83 % electrical give 90 %, the old default, so an untouched hybrid is unchanged.
- **Parallel:** the engine's part-load penalty is the curve `min(1, 0.75 + 0.5·load)`, not a fuel map. Series caps the sustained petrol speed at the hub motor's rated power.
- **Placement:** parts are placed, not moved to make room. `disponerHibrido` puts the engine behind the last backrest (wheel in the tail) or behind the frame's tower (four wheels), and searches the tank's and the silencer's shape and place. When something does not fit, a check says so; nothing is clamped.
- **Code:** new code in its own files: `hibrido.ts` (pure), `hibrido3d.ts`, `FichaHibrido.tsx`. Shared files got small hooks.
## 2026-11-16 · Wide flat tail on the round body: a new key, not `tColaAncho`

Eugenio asked for the flat tail («cola plana») to reach the vehicle's full width, like the Aptera. The smooth body
(`tCubierta: 'lisa'`) already had `tColaAncho` for this; the round body ignored it. Two options:
- **Reuse `tColaAncho` in the round body too.** One slider for both bodies, but any saved design that once had the smooth
  body on with a wide tail and was switched back to the round one still carries `tColaAncho > 0`: it would silently widen
  on the next open, breaking «saved designs unchanged».
- **A new key `tColaPlanaAncho` (chosen)**, default 0, read only without the smooth body and only with `tColaPlana > 0`.
  `formaR3` maps it onto `DimBala.colaAncho`; `balaForma` reads `colaAncho × colaPlana` without `lisa`, reusing the smooth
  body's plan widening (`anchoPlan`, full width from x_ref −1.5 back, 5 % convergence) and raising the flat cap's plan
  superellipse exponent from 4 to 4 + 6·a (a straight trailing edge with rounded corners at 10).
## 2026-11-16 · Triciclo: pack width past the body, and rows 2/3 chosen row by row
- **Pack width.** `rangoTriciclo('tBatAncho')` is now the whole slider, 100–400 % (400 = twice the old 200 % top at the default rail spacing). Not taken: a metre cap, or a cap relative to the body. A fixed % is what the slider shows, and 400 % already reaches about 1.9 m with the default rails, wider than any body.
- **What still uses the old top.** The old range lives on as `paqueteAntes(T, hz)` and is now only a ceiling for:
  - the width the length's range reads, so widening the pack never shortens it;
  - `fondoPaquete`: past the old top the pack does not climb further up the belly, it sticks out sideways.
- **Saved designs.** A Triciclo saved before has no `tFila2N`, which was added the same day. `deDiseno` (`paqueteDeAntes`) writes its width down to the old top, and its length down to the old length top, which was computed from the unclamped width. The model then builds exactly what was built before. Checked against main's code: 42 cases (Eugenio's Rombo Bala, the defaults, three rows, and pack widths 100–400 % × body widths 0.70/0.85/1.10 m × rail spacings 0.22/0.30 m); every result is identical. Only the check's name changed: «Batería, paquete…: dentro de la carrocería» became «Batería dentro de la carrocería».
- **Rows row by row.** New selectors `tFila2N`/`tFila3N` ('1'|'2'|'3') and `tFila2Tipo`/`tFila3Tipo` ('coche'|'banco'|'plegable'), with the logic in `filasTriciclo.ts`.
  - The defaults rebuild today's seats exactly (z ±0.245 and 0, same sizes, same order).
  - Places sit 49 cm apart, centre to centre.
  - A bench is one `AsientoFila` with `tipo: 'banco'` and `plazas: n`.
  - Not taken: the Aptera bucket (`butaca`) as a row type. Folding it forward does not work: an 83 cm backrest with headrest would land on the seat in front. Also not taken: an astride saddle in a row, whose loft is hard-wired to the two-rider positions.
- **No body-width clamp for more places.** Fitting is checked, not clamped: «Asientos de la fila N caben de lado» (cushion and mid-backrest edge against the skin) and «Hombros de la fila N».



## 2026-11-16 · Removing reference cars from the garage: a per-browser mark, not a server list
Eugenio asked to be able to «borrar» reference cars too. They are code models shared by everybody, so removal means "out of my garage", recoverable. Stored as `quitado: true` on the car's entry of the existing `aeromovil_garaje_v5` localStorage list (helpers in `garaje/quitados.ts`), next to `visible` and the dragged places, which already live there.
- Not taken: a server list. There is no per-user garage/settings store to reuse (`ajustes.ts` is the platform's money figures; `/api/aeromovil/*` stores designs, tasks and references), and a new table + migration + write route for one list of ids was out of proportion. Cost: the phone app and the desktop keep separate lists.

## 2026-11-16 · Department masses under the top-bar tabs: one helper, not a third copy of the grouping

`kgPorDepartamento(res)` (src/components/aeromovil/PesosDepartamento.ts) sums the same pieces with the same grouping
as the two «Peso: todos los componentes» lists (`grupoPieza` for the Triciclo, `PiezaMasaB.grupo` for the Basculante),
and «Proyecto» is `res.mVeh`. Alternative: refactor both lists (Aeromovil.tsx `LadoTriciclo`, LadoBasculante.tsx) to
read their group totals from this helper too. Not done now because both files were claimed by other bots at the time;
the helper calls the very same grouping functions, so the numbers cannot diverge unless someone changes one list's
filter by hand. «Energía» shows the whole Energía group (battery + charger/wiring/12 V, + solar panels on the
Basculante), not the battery alone, so the tab matches the list's group header.
## 2026-11-16 · Interior finish: re-cover the existing seats instead of new seat models

- **Choice.** The upholstery options swap the material of the seats the cabin builder already draws (`balaPiezas.ts` `cabina`: saddle and pads, Aptera buckets, row seats) for a canvas-textured MeshPhysicalMaterial (colour, grain, stitching as texture and bump). The buckets' white shell takes the darker "side" colour.
- **Alternative rejected.** New sculpted seats with real bolsters and stitch tubes for each of the three layouts: about three times the code, and it would fight the `filas` bot's ongoing seat work in `balaPiezas.ts`.
- **Lining.** Drawn on the skin's own (x, t) sections, offset inward along the section normal, so it follows any body the sliders make; cut at the canopy glass edge and under the roof panel, split by door leaf onto each door pivot.
- **Defaults.** Every new field defaults to today's look (no lining, `serie` cover, nothing drawn), so saved designs and their masses are unchanged.

## 2026-11-16 · Bala powertrain catalogue: fixed slider values via `rangoTriciclo`

A chosen catalogue part (catalogoTren.ts) writes its published figures into the existing sliders and `rangoTriciclo` returns `[v, v]` for them while it is chosen, so every existing calculation (masses, energy, hybrid) uses them with no second code path. Alternative considered: a separate "catalogue" model overriding `limitarTriciclo` callers one by one — more places to forget. The choice is stored as four optional string keys (`tCatMotor`, `tCatCtrl`, `tCatReductora`, `tCatTermico`), absent = «A medida», so saved designs are unchanged. Controller current is compared as P = V × I with 95 % efficiency, treating an AC controller's phase RMS current as roughly its battery current (approximate; said on screen).

## 2026-11-16 · Aeromóvil code layout («ordenar»): pure moves behind the old paths, in four PRs

Eugenio asked to make future code generation on the Aeromóvil cheaper. The three hottest files (Visor3D.tsx 2,433 lines,
geometriaTriciclo.ts 2,517, pages/Aeromovil.tsx 1,930; 30–40 commits a week each) are split into folders by topic:
`visor/` (3D builders), `triciclo/` (Triciclo model), and per-family panels next to the page. Plan in the «ordenar»
study; rules:
- **Pure moves only**: cut, paste, add `export`, fix imports. No logic edited. Checked per step with tsc, the tunnel
  tests, `triciclo-disenos`, a model+results JSON diff of seven designs against the previous main, and headless
  screenshots of «Rombo Bala» before/after.
- **Old paths keep working**: `Visor3D.tsx` re-exports `CAPAS`/`CapaId`/`construirDisenoGaraje`, `geometriaTriciclo.ts`
  becomes a barrel, `geometria.ts` re-exports `TRICICLO_DEFECTO`. No importer outside the moved code changes.
- **Not done** (rewrites, not moves): folding defaults into the FILAS rows, moving the Triciclo visibility rules from
  the page into the model, unifying the 13 copies of `fmt`. Each is a later, separately verified step.
- Alternative rejected: one big PR. Four PRs, each provably equivalent, so a regression points at one step.

## 2026-11-17 · Cabin-to-tail transition: smooth the stretch, blend the tail cap in, and let saved designs move

Eugenio: «haz que esto no pueda ocurrir, este salto que hay entre la cola y la cabina». Root cause: the round body maps
the reference drawing through a piecewise-linear stretch (`tramos`); at the canopy-end and rear-axle anchors the stretch
factor jumps, creasing every line along the body (34° with a canopy ending 15 cm before the axle). The tail cap also
clipped its joint slopes to [0, 0.95] and thinned its flat-tail wedge linearly from the joint.

Chosen (garaje/transicionCola.ts, balaForma.ts, new key `tColaTrans`, DimBala `transCola`):
1. The stretch's slope changes over `tColaTrans` round those two anchors along a smootherstep. The correction integrates
   to exactly zero across each window, so outside the windows the map is the old one bit for bit.
2. Tail cap, scaled by `gamma` (0…1, continuous: the flat-tail wedge, clipped slopes, a tip moved inside the section):
   unclipped joint slopes, a wedge leaving the joint level, the top and belly as monotone guide lines, and a point-by-
   point smootherstep blend from the body's own extrapolated section into the cap over min(cap length, max(0.30,
   tColaTrans)). With gamma 0 the old cap is kept bit for bit, so the default Triciclo is still the Cuadriciclo en
   rombo's body (tunnel test and triciclo-disenos unchanged).
3. The tip height is kept 3 cm inside the cap's start section and with room for the top/belly to keep half their slope.
4. Smooth body: unchanged, except (a) with the canopy ending within 25 cm of the rear axle its monotone cubic stretch is
   blended (convexly, λ from 25 → 10 cm) into the transition map, and (b) where a short canopy forces the rear deck to
   start behind the real crest, the crown fade becomes a smoothstep (by `mu`, 0 at the crest … 1 from 5 cm). Both are
   0, bit for bit, on designs that did not need them (bala-cola-lisa.ts all OK).

Rejected: re-fitting the shape with one global spline (rewrites every design and the garage model); clamping tCupFin
or tPuntaCola to dodge the creases (Eugenio asked for more range, not less).

Saved designs (tunnel Cd at «media», frontal area A m², wetted = body + glass m², solar m²), main → this change:
- Triciclo por defecto: identical (0.1344, 1.137, 9.508, 0.630).
- Rombo Bala: Cd 0.2128 → 0.2129, A 1.1675 → 1.1674, wetted 9.812 → 9.850, solar 1.677 → 1.676.
- Modelo 1-like (Rombo Bala, round canopy, flat tail 100 %, full width, solar tail): Cd 0.2131 → 0.2210, A 1.1739 →
  1.1742, wetted 10.344 → 10.385, solar 1.803 → 1.826 (the tail keeps the body's slopes into the cap: a fuller tail).
- The real clásico (0217, round body): A 1.4755 → 1.4764, solar 1.8362 → 1.8381, every change < 1 %, no check changes
  colour (triciclo-disenos with main's folder lists them as CAMBIA).
Evaluator (scripts/cola-continuidad.ts, 759 designs): main 278 FALLA (worst 49.7° top, 51.5° shoulders) → COLA OK
(worst 3.9° top, 7.9° shoulders, limit 8°).

## 2026-11-17 · Short tails, the panel's «pico», and the smooth deck off its crest

After PR #1086 the independent evaluator, on an unseen seed (2027), found 5 kinks inside 30 cm tails (up to 18.7°).
Chosen (balaForma.ts, transicionCola.ts):
- The tail cap's joint fix is now a tangent correction d·u·(1 − u/L)³ added to the cap, not a blend with the body's
  section carried on in a straight line (on a short, steep tail that line ran below the tip and pulled the roof down).
- The cap's old terms keep the old clipped slopes; the unclipped ones enter only through `gamma` (before, a cap with
  gamma < 1 used the unclipped slope in its "old" part too, which piled the bend at one end).
- The guides arrive with 3 / r times their mean slope (r: the slope they leave with, relative to the mean; 1.2 … 6).
- The cap is never shorter than 42 cm (`CAPA_MIN`): only tails under 50 cm, below the range before 2026-11-16,
  start their cap further forward. Raising the tail's minimum back was rejected: Eugenio asked for «súper pequeña».
- The stretch's windows are no longer narrowed by the gap between the canopy's end and the rear axle (both corners are
  rounded together; with one width, the slope is still a convex blend).
- Smooth body, only where a short canopy forces the rear deck to start behind the real crest (`muCola`): the crown fade
  starts at the real crest, and the deck blends turn into smootherstep. bala-cola-lisa.ts still all OK.
- Panel «pico» (Modelo 1): the round body's tail panel starts as wide as the canopy frame is 8 cm ahead of its tip
  (`CUELLO_PANEL`), and a navy collar patch (`cuelloPanel`) carries the frame down to that width.
Numbers (tunnel Cd «media», A m², wetted m², solar m²), main 27eb952 → this change:
- Triciclo por defecto: identical.
- Rombo Bala: Cd 0.2129 → 0.2066, A 1.1674 → 1.1674, wetted 9.850 → 9.857, solar 1.676 → 1.750 (wider panel start).
- Modelo 1-like: Cd 0.2210 → 0.2214, A 1.1742 → 1.1740, wetted 10.385 → 10.388, solar 1.826 → 1.908.
Evaluator: seeds 7 / 2027 / 31337 / 4242 all COLA OK (worst shoulders 6.1 / 6.4 / 6.6 / 7.9°, top 3.4 / 3.3 / 3.4 / 3.5°).

## 2026-11-17 · Aerodynamic study: computed what-ifs over a rule catalogue (estudioaero)
Eugenio asked for the aerodynamics inside «Carrocería» and a «Hacer estudio aerodinámico» button that lists the current
design's weak points with recommendations.
- **Where**: a new «Aerodinámica» block in the Carrocería tab (always shown for the Gota and the Bala, which have no
  tabs). The tunnel card itself still opens under the 3D view: it is 860 px wide and the side panel is 380 px. The 3D
  toolbar's tunnel button stays; both call the same `alternarTunel`. There was no «aerodinámica» tab to remove: an
  unknown remembered tab id now opens Carrocería.
- **Rules as code, gains computed**: `estudio/reglas.ts` is a catalogue of 26 rules (one weak point each, per vehicle).
  A rule proposes concrete slider changes; `estudio/estudio.ts` reruns the tunnel (`probarParametros`, the existing
  worker path) on a copy with each one and keeps the best. Alternatives rejected: (a) fixed advice text per rule — it
  would recommend changes the tunnel finds useless or harmful on a given design (on Rombo Bala, flattening the tail
  computes +0.3 %, not a gain); (b) an optimiser over all sliders — slow (≈ 0.6 s per run at «media») and it would chase
  the panel method's noise. With what-ifs, a rule whose changes gain < 1 % of CdA (`RUIDO`) is shown as «descartado»;
  1 % because «baja» vs «media» resolution flipped the sign of several ±1 % changes in a probe.
- **Honesty**: parts the tunnel does not see (mirrors, pod shape, the rear spat) give an estimate with its source and
  are never labelled «importante». Each change also reruns the checks; the ones it would newly break are listed.
- **No contradictions by construction**: a slider key belongs to one rule only (checked by
  `scripts/estudio-aerodinamico.ts`).
- **Calibration untouched**: the study only reads `CONSTANTES`/`EXPOSICION` (the rear-spat estimate uses the tunnel's
  own wheel formula). `tunel-pruebas` 0 FALLA.
- **Seam with colacorte (Kamm tail)**: colacorte's PR was not on main when this merged, so colacorte (second) adds the
  Kamm rules; the spot is marked in `reglas.ts`.
- Sources: Hucho, «Aerodynamics of Road Vehicles» (1998); Hoerner, «Fluid-Dynamic Drag» (1965); Ahmed, Ramm & Faltin,
  SAE 840300; Wickern, Zwicker & Pfadenhauer, SAE 970133 (wheels ≈ 25 % of a car's drag); Fackrell & Harvey (1975);
  SAE 2020-01-0673 «Streamlined Tails – The Effects of Truncation on Aerodynamic Drag»
  (https://saemobilus.sae.org/papers/streamlined-tails-effects-truncation-aerodynamic-drag-2020-01-0673);
  https://en.wikipedia.org/wiki/Kammback (cut at 50 % of the largest section);
  https://en.wikipedia.org/wiki/Automotive_aerodynamics (mirrors 2–7 % of drag; Honda e cameras −3.8 %).

## 2026-11-17 · Kamm (cut) tail: cut the built long tail, by section fraction

Eugenio: «estudia los cortes drásticos de las colas… sin tener que hacer una cola muy alargada, y permite seleccionarla en
el "Modelo 1"». Options considered:
- **Cut the existing shape where its section is a fraction of the largest (chosen).** `DimBala.corte` in
  garaje/balaForma.ts: the whole shape is built as before (the long, «virtual» tail sets the taper) and `X_COLA`,
  `LARGO`, the cache, `envolvente()`, `dentroPiel` read the cut as the end. Everything downstream (tunnel silhouette,
  masses, checks, 3D rows) follows without changes; with `corte` absent the code path is bit for bit the old one.
  The 3D closes the cut with a flat plate (balaModelo.ts `culote`), optional cavity walls.
- A taper-angle slider that reshapes the tail: rejected; the tail's top line comes from the canopy's fall, the
  stretch and the tail cap (three systems tuned for continuity, scripts/cola-continuidad.ts). The angle is measured and
  checked instead («Cola cortada: el aire llega pegado al corte», ≤ 15°), and the panel names the sliders that soften it.
- Cut by % of length: rejected; Kamm's rule and the literature are in section area.
- Base drag: the tunnel already charges K_BASE 0.2 × area behind separation, and it sees the cut base through the
  silhouette (its own elliptical cap closes it). No constant was touched. The cavity and the edge sharpness are invisible
  to it, so garaje/kamm.ts gives a separate, labelled literature estimate (base suction 0.15–0.20, −18 % with a cavity of
  27 % of the base height), used by the panel and by the study rule «kamm-culote».
- The long-tail ↔ cut comparison of the aerodynamic study is in rule «cola-kamm», not in «cola-corta» as the study's
  author suggested: it moves `tColaCorte`, and a key may belong to one rule only.
Numbers (tunnel «media», 80 km/h, Rombo Bala): 0.63 m pointed 3.83 m Cd 0.2066; 1.8 m long 5.00 m 0.1992; cut at
40 / 50 / 60 %: 3.49 m 0.2338 / 3.22 m 0.2510 / 3.09 m 0.2681. Sources: Wikipedia «Kammback»; Mercedes-Benz Classic
«History of aerodynamics»; SAE 2020-01-0673; Evrard, Cadot et al. (core.ac.uk 52674332); Transport Canada / NRC
trailer-based drag reduction; Hucho 1998.
## 2026-11-17 · Section weights: a derived breakdown, not a new parts list

Eugenio asked for the weight of every side-panel section and a finer chassis (tubes vs bolts). Options:
(a) split the lumps («Carrocería», «Bastidor») inside the parts list itself (`triciclo/masas.ts`), so the «Peso» list,
the centre of gravity and the MASAS tab see the pieces; (b) keep the parts list as it is and derive the pieces in a
helper (`masasSecciones.ts`) that adds up to each part exactly, checked by `scripts/pesos-secciones.ts`.
Chose (b): `masas.ts` was being changed at the same moment by another agent (the MASAS tab), (a) would move every saved
design's centre of gravity by a few millimetres (each zone at its own centroid instead of the whole skin's), and (b)
keeps one total by construction. Cost: the frame's tube formula is written twice (the parts list and the breakdown;
the check catches a drift). A block maps to a part by the part's name (regex), not by a field on the part: cheaper now,
and a part that no rule takes is shown as «sin desplegable» rather than lost.
## 2026-11-17 · Engine comparison: prices in the catalogue, consumption from the model, block renamed by display only

- **Prices.** `catalogoTren.ts` said «no prices (they change every week)». Eugenio now asks for an estimated cost, so
  electric motors and petrol engines carry `precio`: one shop's listed price as published (currency, VAT status, URL,
  date read), or `null` when no public price exists. Shown as «≈ N €» (USD at a fixed 0,86 €/$, `EUR_POR_USD`) plus
  the raw figure in «De dónde salen los precios». Rejected: an average of several shops (no reliable second source for
  most parts; it would look more precise than it is).
- **Consumption per option** comes from the model's own `energiaTriciclo`, run on a shallow copy of the model with
  `tVel = 90`, that part's power/efficiency in `phev`, and the vehicle mass changed by that part's mass only (the
  hybrid connection's mass, which in series/parallel depends on the engine's kW, is not recomputed: a full
  `crearModelo` + `calcular` per option would cost ~17 model builds per render). Electric Wh/km uses the maker's
  published efficiency with an assumed 97 % controller when published, else the model's 85 %.
- **«Híbrido enchufable» → «Motor gasolina».** Only the displayed title changes (`TITULO_BLOQUE` in
  `LadoTriciclo.tsx`); the block key in `FILAS`, `ORDEN_BLOQUES`, `zonaTriciclo` and the remembered open blocks stays
  `Híbrido enchufable`, so saved UI state and other bots' code keep working. Renaming the key everywhere: ≈ 30 min,
  6 files, plus migrating `aeromovil.bloquesAbiertos`.
- **Block mass** comes from `masasSecciones.ts` (bot «pesossecciones», merged first): `pesoSeccion(seccionesTriciclo(res,
  modelo), 'propulsion', bloque)` and its `peso` prop on `Bloque`. A first version had its own `pesoMotores.ts` with the
  same regexes; it was deleted at merge time so there is one rule for which part belongs to which block. The
  comparison's «En el coche ahora» line lists that same section's parts.



## 2026-11-17 · Wheel catalogue: one shared table, added as extra options of each vehicle's existing wheel selector

Eugenio: «permite añadir más tipos de ruedas, por ejemplo de motos de todo tipo». Alternatives considered:
- **A new «tyre type» selector next to the size selector** (size from one, type from the other): two controls that can
  contradict each other (a 21″ enduro tyre on a 13″ car rim). Rejected.
- **Replacing each vehicle's wheel table with the catalogue**: would change every saved design (masses, Crr). Rejected.
- **Chosen:** `ruedas/catalogo.ts` holds the real wheels with sources; the Triciclo (`RUEDAS_TRICICLO`) and the
  Basculante (`RUEDAS_BASCULANTE`) append them, by id, to the tables they already had, and to their selectors and option
  whitelists. Old keys keep their entries untouched; `crrMezcla` returns the vehicle's old constant (`CRR` 0.011,
  `CRR_B` 0.010) whenever no axle uses a catalogue wheel, so saved designs keep their numbers exactly.
- 3D: catalogue wheels are drawn by `visor/ruedaCatalogo.ts` (lathe with the motorcycle's round crown, spokes merged into
  one mesh, cast split spokes, disc, hub-motor drum). On the Triciclo it re-dresses the wheel groups the body builder
  already placed (`rueda-direccion`, `rueda-trasera`, `rueda-morro`), keeping their names and `userData`, so steering and
  leaning work unchanged; old sizes keep the Bala's aero-cover wheel.
- Not done: the Aeromóvil 1 and the Gota keep their own tyre lists (car tyres and bicycle sizes): a moto tyre on the A1's
  McPherson car is not a design anyone asked for. Adding them is the same three steps (≈1 h).
- Mismatch found, not changed: the Triciclo's old moped wheels roll at 0.011, while Cossalter's formula gives ≈ 0.016 for a
  moped tyre at 2.25 bar. Changing it would change every saved design; it is Eugenio's call.
## 2026-11-17 · ELA Eclipse REVO autogyro in the garage: which model, which numbers, and how an aircraft fits

- Request (Eugenio, with a photo of a copper enclosed tandem gyro): «haz un modelo 3D del autogiro de ELA Aviación, el
  ultimo modelo». Reading taken: a garage reference vehicle, like the Vision Jet.
- **Which model.** Candidates: ELA 10 Eclipse (2014), Eclipse EVO (Rotax 915 iS), Eclipse REVO (Rotax 916 iS, AERO 2024,
  in production, 2026 units listed). Chose the REVO: newest, same airframe as the photo. Sources: revo.elaaviacion.com,
  elaaviacion.com (April 2024 article), evtol.news «AERO Friedrichshafen 2024», aircraft.com 2026 REVO listing.
- **Numbers.** Published: rotor 8.53 m, propeller 1.72 m (DULV EVO type sheet 988-22). ELA's own spec sheet is a JPG
  (elaaviacion.com/wp-content/uploads/2023/03/Eclipse-EVO-Technical-specifications-scaled.jpg) and the DULV PDF
  (dulv.de/kennblatt/Tragschrauber/988-221.pdf); neither could be fetched from this session (proxy refused the hosts).
  So length, width, height, wheelbase, track and cabin width are estimated from the photo with the rotor/propeller
  as scale, and say so in `fuente`. If someone reads that JPG, replace the constants in `garaje/autogiroForma.ts`
  (≈ 10 min).
- **Aircraft vs the road tools.** Same pattern as the Vision Jet: no `envolvente`, no `aero`. The tunnel
  (`cuerpoGaraje` returns null), consumption cards, the stability circuit and `tunel-pruebas` all key on those fields
  and skip it; the aerodynamic study only runs on our design. Alternative rejected: a silhouette for the tunnel — its
  calibration is for road car bodies; a gyro's drag is dominated by the rotor, which the tunnel cannot model.
- **Rotor parked fore and aft, level.** Its blades overhang the row neighbours at 2.7 m height; row spacing still uses
  `largo` (fuselage, 5.10 m), so the garage stays compact. Alternative: spacing by rotor (8.5 m) — wastes a row slot.
## 2026-11-17 · Masses: one sum, one load split, offsets for the hybrid's parts (masas)
- **One centre-of-gravity sum** (`masasVehiculo.ts` `centroDe`) used by `cargasRueda`, the new mass checks and the
  «Masas» tab. `calcularTriciclo` keeps its own identical `momento` until its file is free (tech debt); the two give the
  same number (checked on Rombo Bala: 539.3 kg, x −1.614 m, h 0.494 m both ways).
- **Wheel loads as a rigid plane on equal springs** (`repartirCargas`): exact for three wheels, the lever rule for two
  axles, and the only defined answer for the diamond (four supports at three x positions, statically indeterminate).
  The old lever rule gave the diamond's laterals the whole weight and the tail wheel none, so the rear swing arm and
  brake were sized for 0 kg and the laterals for 2×. Alternative: per-wheel spring rates from the sliders (would need
  a stiffness per corner that the model does not have): ≈ 2 h once those exist.
- **Engine and tank positions as offsets from a searched default** (`tMotX/Y/Z`, `tDepX/Y/Z`, 0 = default), not absolute
  coordinates: a saved design that never had them opens at 0 = the new default, and the part keeps following the car
  when the seats or the swing arm move. Absolute positions would have needed a «sin fijar» sentinel in every saved design.
- **Default search** (`disponerHibrido`): rearmost and lowest (1.5 cm of height costs as much as 1 cm of length), at
  most 5 cm above what it stands on; if nothing in that band is clear, the least overlapping place, shown red. Lifting
  the engine as far as needed to be clean put it 13 cm higher on the default Triciclo, the opposite of the request.
- **«Masas» is a tab id, not a `Departamento`**: it has no tasks, suppliers or messages, so it is not in
  `DEPARTAMENTOS` (the Aeromóvil 1's eleven tabs do not change).

## 2026-11-17 · Homologation pre-check: rules as data, category chosen by the model

- **Rules as data** in `src/components/aeromovil/homologacion/normas.ts` (categories, sources, requirements with a
  per-category limit table), evaluated by `evaluar.ts` on `ficha.ts` (the design's numbers). Alternative: hard-coded
  checks in each vehicle's `comprobaciones.ts` — rejected: five vehicles would each repeat ten categories.
- **Category choice**: the first category in climbing order (art. 4.4 of 168/2013: L2e→L5e, L6e→L7e; inside L7e our
  own order CP, A2, A1; then M1) whose deciding criteria pass (wheels after the 460 mm twinned-wheel rule, mass in
  running order, seats, size, straddle/handlebar, closed cabin) and whose speed cap is not below the design's own
  «Velocidad de cálculo». Power and top speed over a limit do NOT rule a category out: they show as «se arregla
  limitando» (3/2014 annex XVIII allows limitation by design). Alternative: rule out on power too — rejected, it would
  send the Rombo Bala to M1 over 0.5 kW.
- **Mass in running order** = the «Peso» total minus the traction battery (168/2013 art. 5.2.c) minus 10 % of the fuel
  (tank at 90 %). **Power** = nominal (continuous) kW of the Motor tab, plus the petrol engine's kW for a PHEV (the
  prudent reading; to confirm with a technical service). **Top speed** = the Motor tab's own power-limited figure with
  the tunnel's Cd; gearing/rpm limits are not modelled.
- **Polycarbonate canopy outside L1e–L5e flagged «No cumple»** (3/2014 annex VII part 1 point 2.1.2 allows rigid
  plastic windscreens only on L1e–L5e). Read from legislation.gov.uk's copy; to confirm with a technical service.

## 2026-11-17 · Astride passenger: wide range plus collision checks instead of a 62 cm clamp

`tPasX` was clamped to `tPilX + 0.40…0.62` (`rangoTriciclo`, `triciclo/medidas.ts`). Eugenio asked for more. Options:
(a) raise the clamp to a fixed new number; (b) a clamp computed from what is behind (shock tower, canopy); (c) a wide
range (`SEPARACION_PASAJERO_MAX` = 1.40 m) with checks that say what is hit. Chosen (c): the project already moved this way
for the battery width and the canopy height («no lo limites»), and a computed clamp hides *why* the slider stops. The
checks live in a new file `triciclo/pasajero.ts` (`chequeosPasajeroAtras`), called once from `calcularTriciclo`. The body
does not grow with the passenger: growing the canopy/wheelbase automatically would change saved designs' bodies and the
tunnel's Cd silently. The near end (40 cm, pilot's backrest vs passenger's belly) is unchanged.
## 2026-11-17 · «Consumos» tab and the electrical system (bot consumos)

- **«Consumos» is a page-level tab id (`IdPestana` in `pages/Aeromovil.tsx`), not an `IdDepartamento`**: it has no
  department content (tasks, suppliers), like «Masas», and `departamentos/tipos.ts` was claimed. «Energía» keeps the id
  `energia` and is only renamed «Batería», so every remembered tab and every `dep: 'energia'` check still works.
- **The electrical parts split the «Varios» slider instead of adding mass.** Alternative: add them to the parts list
  (changes every saved design's mass, CG, range — `triciclo-disenos` would fail). Chosen: no result changes; a check says
  when the catalogue parts outweigh «Varios» (Rombo Bala: 16.5 kg vs 12 kg) and the split is scaled with a warning.
- **System voltage**: the chosen catalogue controller's, else 48/72/96 V by peak power (≤12 kW / ≤25 kW / above).
  Chemistry from pack density (≥170 Wh/kg → NMC). Both labelled as assumptions on screen.
- **Solar**: one string per zone (they face different ways); a zone too small for any MPPT alone joins the roof's string
  in series. At 96 V only the Elmar boost MPPT (solar-car class, no public price) fits; the Victron/Genasun ones stop at 48 V.
- **Efficiencies**: the battery-side consumption is untouched; new derived figures only (plug consumption = battery /
  charger efficiency; MPPT share of the existing 85 % solar losses; DC-DC output of the 80 W auxiliaries).
## 2026-11-17 · Aeromóvil section notes: where they live and how the author is stored

Eugenio asked for a dated, authored note on every side-panel section, «anónimo» when not logged in.
- **Own table `aeromovil_notas` (migration 0223), not inside `aeromovil_disenos.parametros`.** Saving a design is
  owner-only (2026-11-07); notes from anyone else could never be stored there, and a note would rewrite the design's
  parameters (and its autosave race). Keyed by `diseno_id` (nullable: no saved design open → the vehicle family's
  notes), `vehiculo` (`disposicion`) and `seccion` (the block's title). Not a junction table: a note is an entity.
- **Writes need a session (level 1)**; root CLAUDE.md rule 3. Anonymous notes stay in that browser
  (`localStorage` `aeromovil.notas.locales`), signed «Anónimo», editable there. Alternative rejected: an open write
  route with IP throttling like `/api/aeromovil/tareas` — it breaks rule 3 and lets anyone fill every section of
  Eugenio's design with text that the page then shows to everybody.
- **The author is `created_by` (a user id); the name is resolved by a JOIN at read time.** In a backup the table holds
  text and an opaque id, and an emptied account (`vaciarCuentas.ts` keeps the `users` row as «Usuario eliminado»)
  shows that name on its notes with nothing to clean here. Alternative rejected: copying the display name into the row —
  it would survive account deletion in every nightly backup.
- **One fetch per open design**, in a module store (`components/aeromovil/notas/almacen.ts`), not one per block (~60
  blocks). `MenuDisenos` sets where notes go, since it already receives the open design and `P.disposicion`
  (`pages/Aeromovil.tsx` was claimed by another bot; a context provider there is the cleaner home).
- Reading is public, like the tasks and the designs.
- **The notes open in a dialog portalled to `document.body`, and the header icon is a `span role="button"`.** For
  anyone but the owner the side panel is inside `<fieldset disabled>` (pages/Aeromovil.tsx), which disables every
  button and textarea inside it; inline notes worked only for the owner (caught in the headless test as an anonymous
  visitor). Alternative: carve the notes out of that fieldset in `pages/Aeromovil.tsx` — more invasive, and that file
  was claimed by another bot.

## 2026-11-17 · Checks run in GitHub Actions on every pull request

**Context.** Ten bots shared one 2-CPU / 8 GB cloud machine and ran tsc, vite build, the Aeromóvil scripts and headless screenshots one at a time behind `aeromovil-pesado.lock`. The queue reached ~10 jobs of up to 15 min each; ready PRs waited hours.
**Decision.** New workflow `.github/workflows/comprobar.yml` runs on `pull_request` to main: tsc, build, and a matrix of the Aeromóvil scripts (tunnel, triciclo-disenos, estudio-aerodinamico, pesos-secciones, homologacion, bala-cola-lisa, cola-continuidad seed 7), each job in parallel on GitHub runners. Read-only, no secrets. Bots open the PR, wait for green, then merge under the deploy lock. Local heavy work is limited to what CI cannot do (headless screenshots of the feature).
**Alternatives.** (a) Allow 2 concurrent heavy jobs locally: at most 2× and risks OOM on 8 GB. (b) Skip checks: rejected. (c) Bigger cloud machine: not in our control.


## 2026-11-17 · Cooling, intakes, hood and engine position of the Triciclo (bot «capo»)

- **Fields outside `CamposTriciclo`.** `tToma…`, `tBranq…`, `tRad…`, `tTuboD`, `tMotorPos` live in
  `triciclo/refrigeracion.ts` (`CamposRefrigeracion`, `FILAS_REFRIGERACION`, read from `m.P` with
  `camposRefrigeracion`), because `campos.ts`/`defecto.ts` were claimed by other bots all afternoon. Absent = «Ninguna»
  / «Detrás», so every saved design builds identically (checked: hash of the hybrid layout + checks + masses equal to
  main for 3 bodies × 3 architectures × 2 propulsions). Alternative: rows in `FILAS` — moving them is ≈ 30 min.
- **True holes, not decals.** The intakes remove the body mesh's triangles inside each outline (`visor/refrigeracion.ts`
  `cortarPiel`); a 12 mm black bezel hides the saw-tooth of the ≈ 1 cm skin cells; a dark duct runs to the radiator.
  Cheaper than re-gridding the skin around the outline, which would have touched `garaje/balaModelo.ts`.
- **The hood is the same triangles on a pivot**, registered as a «maletero» so the existing animation opens it; closed it
  draws exactly the old body. No extra mass (hinges ≈ 1 kg not counted, so saved designs keep their mass).
- **Cooling drag is a literature estimate added to the consumption's CdA** (`energia.ts`), never to the tunnel or its
  calibration: ΔCdA = 0,5 × intake area (Hucho, 0,3–0,7). Heat: 25 % of fuel energy (Heywood); radiator ε 0,5, fan 3 m/s,
  ΔT 70 K.
- **Engine in the nose** (`hibrido.ts` `delante`): same search (nearest the cabin, lowest), drive by a propshaft along the
  floor to the unchanged chain sprocket; tank stays behind the seats; exhaust under the floor. Masses of the propshaft
  (1,9 kg/m + 1 kg) go through `piezasRefrigeracion` (the one hook into `masas.ts`).
## 2026-11-17 · How a rider's size scales («muñecos»)

- **One length scale per rider** (`k` = stature / 1.756 m, ANSUR II's mean man, today's figure): every segment the
  model already scaled with `escala` (hip over the cushion, trunk, neck, thigh, shank) plus, in the viewer, arms, head and
  feet. Considered: separate sitting-height and leg-length ratios (women have relatively longer legs); rejected for
  now, the difference is ~1 % of stature and Eugenio asked for «más altos o más gordos».
- **Build as four classes, not free sliders** (delgado, medio, corpulento, muy corpulento): widths ×0.92–1.20 over `k`,
  belly ×0.85–1.6, BMI 21/26/31/37. Four named people read better than three sliders that interact.
- **Mass = `tMOcc` × k² × BMI/26**, with an optional typed value. `tMOcc` keeps its meaning («the average man») so
  every saved design with a changed `tMOcc` keeps its mass; the medium build at 1.756 m is exactly `tMOcc`.
- **The hip stays on the cushion and the feet on the pedals/footpegs**: a taller rider's knees rise (`rodilla()`), as
  in a real car with the seat not moved. Red = the check's clearance < 0, amber = below its minimum.
## 2026-11-17 · Central traction motor (MG2) on the power split's ring

- **Coaxial, outboard of the planetary** (engine | MG1 | planetary | MG2), as in the THS of the Prius II, rather than on
  a parallel counter-shaft (Prius IV). Coaxial is what Eugenio described («junto al motor de gasolina … conectado al
  planetario») and reuses the existing drop case and chain. The cost is width (≈ 55 cm for the row), so with two rear
  wheels the row is centred by default (`dz0` in `disponerHibrido`). A counter-shaft MG2 behind the planetary would be
  ≈ 15 cm narrower: ≈ 2 h if the single-rear-wheel car needs it.
- **Opt-in field `tMotorElec` (default 'buje')**, not «central by default for the power split»: designs 7 (Aermovil M)
  and 14 (Rombo Bala) are power-split hybrids too and would have changed silently. Eugenio selects it and saves design 16.
  No migration edits the saved design.
- **Drivetrain loss**: `REND_SALIDA = 0.97` on the electric drive (energia.ts) and on the hybrid's electrical share
  (`rendimientoHibrido`). The model's 85 % motor+controller is kept; a high-rpm central motor is often more efficient
  than a direct-drive hub, which the model does not credit (the comparator does when the maker publishes η).
## 2026-11-17 · Tyre type as a factor over the size's own tyre (bot «neumaticos»)

Eugenio asked to choose the tyre type separately from the wheel size. Alternatives: (a) absolute figures per type
(a «sport» tyre always μ 1.1, Crr X) — would change every saved design, because each catalogue size already carries its
own tyre's Crr and every vehicle's grip constant is 0.9; (b) a full matrix size × type — 27 × 10 sheets with no source
for most cells; (c) **chosen**: each size has an implied own type and construction (catalogue group → type, size code
→ radial/bias, spoked rim → tube; the older sizes are declared by each vehicle), and the chosen option applies the ratio
chosen/own to Crr, tyre mass (55 % of the wheel), grip, plus life and price. «De serie» is exactly 1, so saved designs
are untouched. Code: `ruedas/neumaticos.ts` (data, `efectoNeumatico`, `crrEjes`, `precioNeumatico`),
`triciclo/neumaticos.ts` (`neumaticosTriciclo`), `geometriaBasculante.ts` (`neumaticosBasculante`, `agarreBasculante`).
Cost of (c): grip is relative, so a road tyre on an enduro size reads 1.13 g while a sport size «de serie» reads 0.90 g
(every size's own tyre is assumed to grip 0.9 g, as before). Making grip absolute changes saved designs' 0-50 times:
a decision for Eugenio, like the moped Crr.
Price for the «precios» bot: `efectoNeumatico(...).precio` (€ per tyre), reachable per vehicle as
`neumaticosTriciclo(T).del/.tras.precio` and `neumaticosBasculante(Q).del/.tras.precio`.
## 2026-11-17 · Prices: one model on top of the mass sections, hidden editor (precios/)

- **Prices hang off `masasSecciones.ts`**, not a parallel component list: each part the sections hold gets a price by
  its name (`precios/precios.ts`). Section = its parts, department = own sections + «sin desplegable», vehicle =
  departments — the same sums `pesos-secciones` checks for kg, checked by `scripts/precios-secciones.ts`.
- **User prices keyed by part name** (`P.precios[nombre]`), labour by item id (`P.manoObra[id]`), both optional fields
  of `Parametros`: designs saved before open with the estimates and nothing else changes. Alternative rejected: a
  `t…` slider per part in `FILAS` (≈ 40 new fields, defaults to keep in step with every estimate, and 40 visible sliders).
- **UX**: no slider visible until a price is tapped (Eugenio asked for it not to be «un engorro»). The editor debounces
  250 ms because every change recalculates the vehicle.
- **«Mano de obra» is a tab id, not a `Departamento`**, like «Masas».
## 2026-11-17 · «Ocultar garaje» hides the whole 3D view, not just the other cars

**Context.** Eugenio wanted the department panels wider and centred («no tan esquinada hacia un lado»).
**Decision.** The toggle hides the whole `section[aria-label="Vista 3D"]` (display: none) and the main layout becomes a
single centred column (`max-w-3xl`). The viewer stays mounted (Planos/Exportar use its ref) and `Visor3D` skips drawing
and resizing while its canvas has zero size.
**Alternatives.** (a) Keep a small 3D of the Aeromóvil S above the panel: still takes ~40 % of a phone screen and the
garage cars would need a separate «hide others» path. (b) Unmount the viewer: loses the scene state and the ref other
sections rely on.
## 2026-11-17 · Engine parts isolated by `userData.componente`, registry in `piezasMotor.ts` (solopiezas)
- **Chosen**: one pure registry (`src/components/aeromovil/piezasMotor.ts`: groups → `componente` ids, names, which
  parts a design has, where the auxiliaries go, how the engine's mass splits). The 3D hides meshes of the «Motor» layer
  whose `componente` is not chosen (`visor/piezasMotor3d.ts`), so a part is isolatable by tagging its meshes; no new
  layer per part. **Rejected**: one `CapaId` per part (the layer menu would grow by 20 entries and every builder would
  need to know the groups) and a list reported back by the viewer at runtime (an extra callback and state round trip).
- **The engine's mass is split, not added**: the auxiliaries come out of the existing figure (15 kg + 1.4 kg/kW or the
  catalogue's dry mass), capped at 40 % of it, the block keeps the rest. Empty mass unchanged; CG of hybrids moves
  slightly because each piece sits where it is drawn.
- **Seam with bot «capo»** (radiator, coolant pipes, intakes): ids `radiador` and `tubos-refrigeracion` are already in
  the «Refrigeración» group; `piezasPresentes` shows them when the model has `radiador`. Capo must draw them in
  `G.motor` (not the body layer) for «Ver solo motor» to show them. Whoever merges second makes the join.

## 2026-11-17 · Power electronics as configuration, defaults that change nothing

**Context.** Eugenio asked for a «Electrónica de potencia» section in Motor (combined power limits, thermal start logic, maps) tied to his L7e-A2 study (hybrid category power = continuous total of the strongest mode, 134/2014 annex X app. 2.4; 901/2014 fields 1.8.3/1.8.5/1.8.7/1.8.9).
**Decision.** Fields `tEp…` in `CamposTriciclo`, model in `triciclo/electronica.ts` (pure: modes, continuous and peak totals, limiters), UI in `electronica/BloqueElectronica.tsx` (its own grouped sliders; LadoTriciclo skips that block in its generic list). `energia.ts` drives the electric speeds and acceleration with the limited power and adds `vmaxConjunta`; `ficha.ts` takes `potenciaCategoria` = continuous total. Every default (no limit = 0, strategy «libre», no sport, map «normal», engine start at 10 % SOC = the old USABLE) reproduces the previous numbers exactly.
**Alternatives.** (a) Simulate the start logic over a drive cycle (SOC over time): ≈ 1 day, and no cycle exists in the model; the start logic is shown as a speed table instead. (b) Generic sliders only: «0» would read «0,0 kW» instead of «sin límite» and the thermal start rows would need more visibility rules in LadoTriciclo.
**Not modelled.** The combined top speed and the hybrid limits are the controller's configuration, not a measurement; the regen limit is declared only (the consumption does not use it yet).

## 2026-11-17 · BWB fairing: own optional fields and own block, not FILAS

**Decision.** The blended-wing-body fairing (`triciclo/bwb.ts`) keeps its 21 fields optional (`tBwb…`, `CamposBWB`) with
defaults inside its own module (`BWB_DEFECTO`), its own slider table (`FILAS_BWB`) and its own block (`BloqueBWB.tsx`),
instead of `CamposTriciclo` / `FILAS` / `TRICICLO_DEFECTO`. Its wings are a vertex grid computed in the pure model (so
masses, width and the pods' clearance read the same geometry) and turned into a mesh in `visor/bwb.ts`. The wings' drag and
lift are textbook estimates (Raymer, DATCOM) shown in the block; the tunnel and the consumption are not touched.
**Alternatives.** (a) The FILAS recipe: needs `campos.ts`, `defecto.ts` and `explicaciones/triciclo.ts`, all held by
another bot today; and 21 rows in 4 files. (b) Add the wings to the tunnel's body: the tunnel has no lift and is calibrated
on cars without wings; it would move every calibration figure. (c) A preset saved in the database: agents must not write
production data by hand, so it is a built-in proposal with a negative id in `Disenos.tsx` `PROPUESTAS`.
## 2026-11-17 · Supplier, model and files per part: where they live (bot «proveedores»)

- **Text and links live in the design** (`Parametros.proveedores`, keyed by the part's name in the mass model — the
  same key as `Parametros.precios`). Alternative: a server table keyed like `aeromovil_notas` (design id + vehicle +
  part). Rejected: a supplier's name is part of what the design *is* (it travels with "save as", with the browser's
  unsaved copy, and with no session), and it needs no auth to type, exactly like a price.
- **Files: the platform's upload store, plus a register.** Bytes go through `uploads.ts` `guardarArchivo` (same volume
  `UPLOADS_DIR`, UUID names, served with `nosniff`, a CSP, and `Content-Disposition: attachment` for everything but
  images and PDF — PDF opens in the browser's sandboxed viewer, never as HTML). New route
  `POST /api/aeromovil/adjuntos` (`src/server/aeromovilAdjuntos.ts`): `requireLevel(1)`, its own short whitelist
  (PDF, JPG/PNG/WebP, DOCX/XLSX/PPTX, CSV, TXT — no SVG, HTML, zip, video), 10 MB, 40 files/hour per account
  (`limites` freno). Each upload writes one row in `aeromovil_adjuntos` (migration 0224): url, original name, type,
  size, part, `created_by`. Not a junction table: one row per file, no FK to a part. The design keeps
  `{ id, url, nombre, tipo, bytes, fecha }` per file. Alternative: the generic `/api/uploads` with no register —
  rejected: it accepts video, zip and SVG up to 60 MB, and leaves a file nobody can attribute or take down.
- **Removing**: «Quitar» only unlinks from this design (another saved design may hold the same file).
  `DELETE /api/aeromovil/adjuntos/:id` (uploader or admin) deletes the bytes and archives the row: the content is gone,
  the register keeps the name. The trash icon shows only on files the server says are yours (`GET …/adjuntos/mios`).
- **Backups and account deletion**: the nightly dump copies the register (original file name, type, size, opaque user
  id) — not the bytes; uploads are not in the off-site copy at all (deploy/copias/CLAUDE.md: database only). Emptying an
  account (`vaciarCuentas.ts`) does not touch these files: they are project documents attached to a shared design, like
  a supplier's quote pinned to a workshop board, and the row only holds an id. Whoever uploaded can delete their files
  before leaving. If one day a file must go with its account, `created_by` is what finds them.
- **Visibility**: anyone who can open the design sees names, links and files (the Aeromóvil and its designs are
  public). The panel says so under the fields.
- **Field declared by module augmentation** in `proveedores/datos.ts` (`declare module '../geometria'`), because
  `geometria.ts` was claimed by another bot: TypeScript merges it into `Parametros` everywhere.

## 2026-11-17 · Triciclo family: moped Crr, absolute tyre grip, «Varios» 18 kg (decided by Claude, delegated by Eugenio 2026-11-17)

Eugenio delegated these three («Me dan igual, lo que tú veas»); the coordinating Claude decided them, bot «ajustes» built them.
They change saved designs' numbers on purpose.
- **Moped tyres' rolling resistance 0.011 → 0.0165** (`triciclo/energia.ts` `CRR_CICLOMOTOR = 0.0085 + 0.018 / 2.25`):
  Cossalter, «Motorcycle Dynamics» (2006), ch. 2, static part at 2.25 bar — the same formula the wheel catalogue uses.
  Quoted from the book, not confirmed online (a web search on 2026-11-17 did not find the formula). The car sizes
  (c13–c15) keep 0.011 (`CRR_COCHE`): the decision was about moped tyres only. `CRR` stays as an alias of the moped one
  for importers; `crrTriciclo` now picks per size (`crrLegado`) instead of `crrEjes(…, CRR)`. Alternatives rejected:
  one constant for every older size (would have made the car-tyre Rombo Bala roll like a moped tyre); the speed term
  (the editor uses one Crr for every speed, as the catalogue does).
- **Absolute grip** (`ruedas/neumaticos.ts` `efectoNeumatico(…, absoluto)`, opt-in; the Basculante keeps relative):
  μ = 0.9 × the type's `seco`/`mojado` × the construction's factor. A radial road tyre is 0.90 g at any size; the older
  moped sizes (bias, tube) 0.855. The rollover check compares with `agarreTriciclo(T)` (mean over the wheels) and asks
  `objetivoVuelco(μ) = max(1.05, μ × 1.05/0.9)`; `res.triciclo.vuelco` now carries `agarre` and `objetivo` and the side
  panels read them. Alternative rejected: the axle with the most grip (more conservative for rollover, but the mean is
  how the 0–50 and the editors already average tyres).
- **«Varios» default 12 → 18 kg** (`triciclo/defecto.ts`), slider max 18 → 24. Only the default: `camposTriciclo`
  takes every stored number, and saving writes the whole `Parametros` (`aDiseno`), so every design saved before today
  (Rombo Bala, the clásico: `tMVarios: 12`) keeps 12 and its «súbelo a 18 kg» check stays red until raised by hand.

## 2026-11-18 — Política: el documento enmarcado escribe en la barra de direcciones del padre

**Context**: Eugenio wants to share a link to the geometry landing, and a link to one topic. The page is a static document inside an `<iframe>` (`ObservatorioPolarizacion.tsx`), so its own address is not the one people copy.
**Chosen**: the frame forwards the parent's `search` + `hash` to the document once, and the document mirrors its state into `window.parent.history.replaceState` (same origin only, in a `try`). React Router never sees it, which is fine: nothing in the platform reads those parameters.
**Alternatives**: `postMessage` to a listener in the TSX (cleaner boundary, one more moving part and a message contract nobody else uses); a React port of the chapter (weeks, and the document was reviewed as one file).
**Cost of switching later**: small — two functions (`guardarURL`, `enlace`) in the document and one `useState` in the TSX.

## 2026-11-19 — Geometry test: publish without an account, keep the email, publish at once

**Context**: Eugenio asked for a visual test on the geometry page. People set the ten topic sliders to draw their own figure, publish it under a name that others see without registering, and may receive their results by email. Choices he made on 2026-11-19: publish immediately with moderation by hiding; keep the email with a separate newsletter checkbox; a public gallery.

**Chosen**:
- No account. `POST /api/figuras` runs behind `guardian(db, REGLAS.formulario, () => null)`. A successful publish counts with `ritmo`; a wrong delete key counts with `anotarFallo`. The same-origin check compares `Origin` with `Host`. The honeypot field and a minimum fill time are checked in the browser and the server.
- The delete key is generated by the server, shown once, and stored only as a SHA-256 hash. Deleting needs it in the `x-clave-figura` header.
- The email is optional. The newsletter checkbox is separate and stays disabled until the legal text is loaded from the server, so the text the person accepts is the stored one.
- The publish answer says what happened to the email: `no_pedido`, `enviado`, `fallido` or `sin_proveedor`. It never reports a send that did not happen.
- Moderation: hide with `PUT /api/figuras/:id/estado` (`requireLevel(4)`).

**Alternatives considered**:
- Accounts: rejected, Eugenio asked for no registration.
- Moderation before publishing: rejected by Eugenio's choice. The `oculta` status already exists, so a review queue is a later switch of the default, not a new model.
- Hashing the email: not possible, the email has to be sent.
- Storing the IP on each figure: not done. Only the rate limiter keeps IPs, as on every route.

**Consequences**:
- `POST /api/figuras` has no `requireLevel` or `requireAdmin`. CLAUDE.md, «Forbidden» item 3, asks every new write route to have one. This route follows the public site forms (`/api/sitio/:raiz/mensaje`, `/boletin`), which also take anonymous writes behind the rate limit. The team has to decide whether that is the rule for anonymous forms or whether this route needs a different guard. Until then it is a known departure, flagged in the PR.
- Emails sit in plain text in `figuras_geometria` until the figure is deleted. Backups keep them until rotation.
- The results email is sent only when a provider is configured (`hayCorreo()`). The production provider is not verified from the sandbox.
- Cost to change later: a review queue, about 1 hour (uses `oculta`). Owned figures (edit or delete from an account), about 2 hours: the table has no owner column yet, so it needs a migration.

## 2026-11-19 — Geometry "best per aspect" view: all nine parties, ties shown as a count

**Context**: Eugenio asked to replace "Lo mejor de cada uno" with a view that, for the selected topic, shows per aspect only the party closest to the ideal circle (value 10), in that party's colour, with a hover that explains it.
**Chosen**: the candidates are all nine parties, whatever the party chips say. Per aspect the highest value wins. Ties draw a grey dot labelled with the number of tied parties; names appear on hover, tap or focus. The chips are disabled and dimmed while the view is on. The tooltip gives the value, the names and the level text, and says the 10 is this observatory's rating. The dashed line joins the best values with straight segments, so it does not read as one party's figure.
**Alternatives**: respect the selected chips (rejected: the default selection hides five parties, and the question is who is closest to the ideal); one coloured dot per tied party (rejected for now: up to nine colours on one point, about 1 h to lay out); names listed under the chart (deferred: several extra lines per topic on phones); per-party written postures (no such text exists in the data; it is content work for Eugenio, not code).
**Cost of switching later**: small. Aggregation is `mejores()` and drawing is `puntoMejor()` in the geometry IIFE of `public/observatorio-polarizacion/index.html`. A tie list under the chart is one more element.

## 2026-11-19 — Figure test: Eugenio's answers to the four open points

**Context**: the figure test (PR #1131) had four decisions left open. Eugenio answered them on 2026-11-19 and asked to publish.
**Chosen**:
1. Publishing without an account stays. The anonymous write route has the same protections as the public site forms (honeypot, minimum time, attempt limit, same-origin check) and no role check. This is an explicit exception to CLAUDE.md, forbidden item 3, approved by Eugenio.
2. An aspect the person leaves at 0 ("lo ignoro") does not count in the similarity, in either direction. If no aspect can be compared the figure shows no percentage and says so. Alternative rejected: count it as zero (a blank figure looked 33–46 % similar to every party).
3. The consent text, with "Luz & Humanidad" as responsible party, is published as it stands. Eugenio asked for it to be reviewed later.
4. The newsletter checkbox stays. It records consent and stores the email; it does not yet subscribe anyone. Alternative rejected: hide the checkbox until a newsletter is connected.
**Cost of switching later**: 1 and 4 are one line each in the route and the page; 2 is `parecido()` in `public/geometria-figura/comun.js`, shared by the page and the email.
**Known consequence of 2**: a 0 meaning "lo rechazo" is also excluded. Separating them needs a stored "ignorado" state (about 30 min).

## 2026-11-19 — Aspect order in the geometry: classic left on the left, right on the right

**Context**: Eugenio asked to order the aspects so the party lean is visible on the hexagon, without changing any opinion or data, only positions. Example given: PP and Vox lean right; PSOE, Podemos and Frente Amplio lean left. He then asked to do everything, consequences included.
**Chosen**:
1. The classification is by the content of each aspect (is its classic position left or right in the Spanish debate), never by how the parties score. Values are untouched and were verified by name after the move.
2. Rule for placement: a left-leaning aspect never sits on a right slot and the reverse; when a side is full the aspect goes top/bottom; neutral aspects fill top/bottom first. This gave zero wrong-side placements. The first version put some neutral aspects on a side by tie-break; that was found and replaced.
3. Lean measured on the hexagon (x-position weighted by value): Vox +0.26, PP +0.12, Junts +0.07, PNV −0.01, PSOE −0.12, ERC −0.15, EH Bildu −0.20, Frente Amplio −0.24, Podemos −0.30. Content-only lean: Vox +0.57 … Podemos −0.58.
4. Published figures and local drafts are stored by position, so they are converted, not left to break: a column `orden` (migration 0233, default 1) and a converter in `comun.js`. No stored row is rewritten.
**Judgement calls that remain Eugenio's to change** (edit the classification and rerun `scripts/geometria-datos.mjs`, plus the permutation tables):
- Abortion and euthanasia on the left, protection of life and support for motherhood on the right. The most contested placements.
- "Lenguas y culturas propias" on the right: it belongs to the territorial axis, not left-right.
- "Igualdad entre territorios" on the left and "Cohesión" on the right: same issue.
- Institutions and justice: almost every aspect is neutral, so the topic reads as lean-free at the top, with three neutral aspects on the sides (that is what the rule produces).
**Cost of switching later**: one permutation per topic. The page, `comun.js`, the figure page and the server each hold a copy of the table, so changing it means changing all four and the migration story would need a new `orden` value.
**Known consequence**: a party's lean now depends on this classification. The chart of content-only lean does not depend on positions and is the one to cite when discussing the classification.

## 2026-11-19 — Strategy tree: data in code, Eugenio's marks in his browser

**Context**: Eugenio asked for a «Estrategia» section to work out, with Claude, a branching plan from today to a factory, with questions he answers. The page is public; his answers are personal (savings, limits, family).
**Decision**: the tree is a typed array in `src/components/aeromovil/estrategia/arbol.ts`, edited by Claude as the conversation advances. His marks, notes and answers live in `localStorage` (`aeromovil.estrategia.v1`) and reach Claude by copy and paste.
**Alternatives**: (a) reuse `/api/aeromovil/notas` — rejected: its GET is public; (b) a new owner-only table and route — the right pattern, about half a day, postponed until he needs two devices; (c) hide the section behind login — rejected: the tree ships in a public JS chunk anyway, so it would only look private.
**Consequence**: no personal figures may be written into `arbol.ts`. Whether the strategy stays public is asked to Eugenio inside the tree itself (node `abierto`).

## 2026-11-23 — Pre-publish review of a figure: fixed rules, not a language model

**Context**: Eugenio asked for a "bot" that evaluates a figure and proposes improvements before it is published. He is not a developer, and the figure page publishes to a public server route.
**Chosen**:
1. The review is a plain JavaScript module, `public/geometria-figura/revisor.js`, with fixed rules about the shape of the figure: a topic all at 0 or all at 10, two topics with identical values, a figure flat at one value, or more than 80 % of values at the extremes. It never judges the ideas.
2. It runs on the client, once per figure state, on the first press of «Publicar mi figura». A second press with the same figure publishes. The review does not block the person.
3. The rules are pure: the same figure always gets the same review, so it can be tested in Node and cannot invent advice.
**Alternatives**: (a) an AI model on a server endpoint, which needs an API key stored on the server and a new route (a new write path under CLAUDE.md forbidden item 3, about half a day, with a per-request cost); (b) an AI model in the browser, which would send the figure to a third party from the visitor's device. Both postponed until Eugenio asks for judgement of content, which rules cannot give.
**Cost of switching later**: the module is a single `revisar(v, datos)` function with a fixed return shape; an AI reviewer would replace it behind the same return shape, about half a day for the server route plus the key.
**Known consequence**: the rules only check form. A figure that is coherent but badly argued passes without a note.

## 2026-11-24 — Aeromóvil: bicycle components as a class of the Triciclo family, not a sixth vehicle

**Context**: Eugenio asked for light four-wheelers built from bicycle parts, a mark telling bicycle parts from heavy-vehicle parts, a copy of «Vehiculo de producción» with bicycle parts, and chainless pedals for the driver.
**Decision**:
1. One field, `tClase` ('pesado' default | 'bici'), on the Triciclo family. It changes slider ranges, the sizing rules of the running gear and the standing draw; everything else (body, seats, checks, tunnel, homologation) is the same code. A design saved before has no `tClase` and computes exactly as before.
2. The bicycle fields other than `tClase` (brake, suspension, pedals) are optional fields outside `FILAS`, as the cooling's: absent means «as before».
3. The bicycle copy of design 19 is a built-in proposal with a snapshot of its numbers, as «Aeromóvil BWB».
4. Pedalling is modelled as watts added on the battery bus (legs × generator efficiency), never as a mechanical drive: Eugenio's «always chainless».
**Alternatives**: (a) a sixth vehicle with its own prefix and files: about 3 days and every later improvement of the Triciclo body done twice; (b) the proposal computed live from saved design 19: about 1 hour, but it changes whenever he edits the original.
**Cost of switching later**: splitting the class into its own vehicle would mean copying `triciclo/` (≈ 3,500 lines); the catalogue and `bici/` would move unchanged.
**Known consequence**: the heavy-vehicle checks (rollover target of 1.05 g, frame safety factor) judge a 25 km/h bicycle by a car's standard. They are left as they are and reported, not relaxed.

## 2026-11-24 — Aeromóvil: a record for every component of the 3D view (phase 1: Interior › Asientos)

**Context**: Eugenio (13:02, with a photo of red seats): inside a department the 3D should show only that department's components, and the button that used to show only the interior should become «Mostrar todo»; hovering a part shows what it is; clicking it leaves only that part in the 3D (it can be turned and moved) and opens under the 3D everything about it: supplier and alternatives, characteristics, price, stock, weight, its sub-parts (a wheel: spokes, tyre, hub), a number («interior 1, chasis 2…»), a reference image, documents — at every level, for every component of every menu.
**Decision**:
1. **One registry file, `components/aeromovil/fichas/registro.ts`.** A component is one entry: department, 3D layer(s), optional mesh tags, and the mass-model section of each vehicle kind that has it. Hover, click, number, weight, price and sub-parts all derive from it. Adding a component to another department = one entry + `npx tsx scripts/fichas.ts`. The internal number is the position among the entries of the same prefix, so entries are only ever appended.
2. **No second list of parts.** Weight, price, supplier/model/links/files and the user's own weights stay in the design (`masasSecciones.ts`, `precios/`, `proveedores/`, `P.pesos`/`P.precios`/`P.proveedores`); the record embeds the same `DesglosePeso` the side panel uses. Only what had no home goes to the new store: internal number, characteristics, stock, alternatives, reference images, documents, notes.
3. **A new table, `aeromovil_fichas` (migration 0236)**, one JSON document per (vehicle family, component path), optimistic `version` (409 returns the current one), its own rate limit, written only by the owner of the page or an admin, read by everyone — the pattern of the expediente copied, not imported (that module is not merged yet). Keyed by family (`P.disposicion`: triciclo, basculante…), not by saved design: the seats of «the Triciclo» are one record whichever design is open.
4. **Selecting a component hides the rest inside the viewer** (`visor/fichaSolo.ts`, intersected with the page's `visibles`), not by rewriting `visibles`: the page's «Mostrar todo» restore stack and the one of a component never fight.
5. **Every department opens isolated** (all vehicles with department tabs, all tabs but «Proyecto»): `soloDep` starts true and is set again whenever a department is entered; the layers before isolating are remembered in `antesSolo`.
6. **Touch**: there is no hover on a phone, so a tap on a part opens its record directly (decided, not asked). Mouse and pen get the label.
**Alternatives**: (a) store the records inside the design's parameters (`P.fichas`): rejected, designs cap parameters at 20,000 characters and are saved by hand, so a record would depend on «Guardar» and be copied into every design; (b) one table row per attribute (price row, stock row…): more queries and a migration per new attribute for what is one document that the page always reads whole; (c) key by saved design: one record per design means retyping the same seat for every variant.
**Cost of switching later**: moving the key from family to design is a column and a query (≈ 1 hour) but orphans what was typed; the registry shape (`DefFicha`) is the part to get right now and it is small.
**Known consequences**: sub-levels (the wheel's tyre as a clickable part of its own with its own record) are not built: the sub-parts are listed in the record and keep the design's weight and price, but have no record. «Pedir render» captures what is on screen, so in an isolated department the render shows only that department's layers (as it did with «Ver solo»). Uploaded files are served from public URLs (as the other Aeromóvil attachments).

## 2026-11-24 — The pedal cycle's file: one JSON document per key, drafts frozen when reviewed

**Context.** Eugenio asked for the whole pre-sale file of the pedal cycle with pedal assistance: a requirement-by-requirement conformity matrix tied to its evidence, tests he runs and signs, legal documents generated and edited, and file management, with a percentage per item.
**Decision.** (1) Store it on the server as one JSON document per key (`aeromovil_expediente`: one key per obligation, test and document, plus the maker's details and a shelf of loose files), written with the version that was read; the catalogue (obligations, tests, document generators) stays in code. (2) Marking a document section «revisada» saves the text that was reviewed. (3) The two pedal categories (L1e-A and EPAC) have separate requirement lists and separate pages.
**Alternatives.** (1) A row per obligation/attempt/document (≈ 1 day more; pays when several people edit or an audit needs history); `localStorage` only (rejected: legal evidence must not live in one browser, and Claude could not read it). (2) Keep drafts live (rejected: an approved document would change by itself when a design number changes). (3) One page with a switch (rejected by Eugenio: «son dos categorías totalmente distintas»).
**Cost to change.** Moving to rows: ≈ 1 day, the page code does not change (`almacen.ts` is the only reader). History: ≈ 3 hours (tech debt).
## 2026-11-24 — Política as cards: an app with fixed cards, pages linked as subpages

**Context**: Eugenio asked for `/politica` to show only one card per political tool, each with its own address, five in all.
**Chosen**:
1. «Política» keeps its id and address and becomes the app `politica-herramientas`, whose cards are written in code (`HERRAMIENTAS_POLITICA`). Its blocks are an intro and one `subpagina` per tool: they are what makes each tool hang from the site (`madresValidas`) and what the server HTML and sitemap read.
2. Three tools are views of the one observatory document (`?vista=observatorio|perfiles|decidir`), as the geometry already was. No new HTML files.
3. Economía pública imports the model's budgets components instead of copying them, so the «copy in each place» is one source shown twice.
**Alternatives**: (a) render the `subpagina` blocks as cards in the generic page view — rejected: they render as plain link rows today, and a card style for them affects every site; (b) one HTML file per tool — rejected: four copies of shared styles and data.
**Cost of switching later**: cards in code mean a new tool needs a block (migration or editor) and an entry in `HERRAMIENTAS_POLITICA`. Reading titles and texts from the linked pages instead is about 1 hour.
**Known consequence**: if Eugenio edits the blocks of «Política» in the editor, the cards do not change.

## 2026-11-24 — Política card pictures copy the observatory's numbers

**Context**: Eugenio asked each card of `/politica` to draw what is inside its tool.
**Chosen**: React SVG drawings in `src/components/politica/VisualesHerramientas.tsx`. The model's card reads its scales from `src/data/modeloSocioeconomico.ts`. The observatory, profiles, geometry and voting cards copy their numbers (CIS bars, Inmigración scores, measure names) from `public/observatorio-polarizacion/index.html`, which is a static file and cannot be imported.
**Alternative**: move those data into `src/data/` and have the document load them as JSON — about half a day, and it touches the document's start-up.
**Known consequence**: if the CIS figures or the Inmigración scores change in the document, the cards keep the old ones until someone edits this file.

## 2026-11-24 — Rodaje: the favourite option is a field of the design

**Context**: Eugenio wants, for each part of the running gear (wheels, brakes, steering, suspension), several options he can study and compare, one starred as the favourite; the favourite sets the project's weight and price, shows its components, and gives the plan.
**Chosen**:
1. The star writes into the design's own fields (`tBiciFreno`, `tBiciSusp`, `tRuedaDel`/`tRuedaTras`, `tDirOpc`). The model already reads the first four; steering gained `tDirOpc` in `masas.ts` and `precios.ts`. Default `'medida'` = today's car.
2. The options are code (`rodaje/direccion.ts`, the bicycle and wheel catalogues): each with its published or estimated figures and its sources. No new table.
3. Decisions («qué se eligió, cuándo, por qué») are a list inside the design, last 12 per part.
4. The plan is drawn from the favourite's numbers and the design's vía and wheelbase, not stored.
**Alternatives**: (a) a table of studies per part with its own history and several favourites per scenario — rejected for now: migration, route, store, and every reader of the mass list would read it instead of the field (≈ 1.5 days); (b) a second «favourites» object next to the design — rejected: two lists that must agree, the exact class of bug this project keeps paying for.
**Cost of switching later**: ≈ 1.5 days today; it grows with every reader that starts to rely on the design fields. Worth it when two people argue over the favourite or the favourite must differ per vehicle variant.
**Known consequence**: deleting a design deletes its decisions; copies carry them.

## 2026-11-24 — Parts of every department: one generic engine, options TRIED on a copy of the design

**Context**: after Rodaje (four parts, catalogues of options), Eugenio asked for the same in every other element of the vehicle. Rodaje's options came from tables with a mass and a price each; most other parts have no such table: their options are choices the page already has (the battery's place, the tubes' material, a door, a seat), and what each weighs or costs depends on the rest of the design.
**Chosen**:
1. One registry (`partes/subsistemas.ts`) and one generic panel; a part is a row: its lines of the mass list (regex), its 3D layers, where its options come from, which field holds the favourite. Adding a part is a row, not a screen.
2. Options of a **catalogue part** (motor, controller, reduction gear, petrol engine, plus Rodaje's) are objects with published/estimated figures; the star writes the part's `tCat…` field.
3. Options of a **model part** are the page's own choices (`SELECTORES_TRICICLO`); the option id is `field:value`; the star writes that field. Its figures are computed: the option is tried on a copy of the design through the same chain the page runs (`ajustarCarenado` → `crearModelo` → `calcular` → `costeProyecto`) and the part's lines are read from the result (`partes/alternativas.ts`), in the background, 600 ms after the design stops changing, one try per tick.
4. The petrol engine's catalogue price is split among its five mass-list lines by mass, because the five lines each carried the whole price.
**Alternatives**: (a) static tables of kg and € per option for the model parts — rejected: a second source that drifts the day someone changes a mass rule or a price rule, and wrong whenever an option interacts with the rest (a battery's place moves the centre of gravity; a material changes the frame's check); (b) one screen per department written by hand — rejected: ≈ 6 screens to keep in step, the next department would be another 300 lines; (c) one try per option computed synchronously when the panel opens — rejected: 16–19 options × 70 ms ≈ 1.2 s frozen page.
**Cost of switching later**: tries → tables ≈ 1 day per department and a drift risk; hand-written screens → generic ≈ 2 days once there are ≈ 6. Tries stop paying when a part has ≈ 60 options (≈ 4 s of background work); then precompute per design on the server.
**Known consequences**: ~~parts that share a 3D layer cannot be isolated from each other (the motor's four, the body's six)~~ (lifted the same evening: see «Selecting a part shows only its meshes» below); options of a model part carry the page's own explanation and the model's figures, not product research; «Varios» and the hybrid's planetary gear belong to no part.

## 2026-11-24 — Selecting a part shows only its meshes (and says so when the design has none)

**Context**: Eugenio, 21:46: «paneles solares pincho y no se muestran los paneles solares, o retrovisores pincho y se muestra todo el vehículo salvo la cúpula … en interior pincho en mando, salpicadero, asientos y no cambia lo que se ve». A part of the menu could only switch whole 3D layers (`capas`), and the mirrors, solar panels, doors, dashboard, seats, brakes and the motor's four parts live inside shared layers (body, cabin, wheels, motor). Selecting them showed the whole layer, or an empty one.
**Chosen**:
1. Every mesh of the body, glass, cabin and wheel layers carries `userData.componente` (`visor/partes3d.ts`, from the builders' own mesh names; the cabin's blocks tag themselves in `balaPiezas.ts`). The motor layer already had tags (`piezasMotor.ts`); the registry reads them with `delGrupo(...)`.
2. A registry entry may list `componentes`; `visor/fichaSolo.ts` hides every other mesh of the layers it names and frames what is left (`cajaDeSeleccion`). No `componentes`: the whole layer, as before.
3. When nothing of a part is drawn in the design, the viewer says so (`alVacia`) and the page writes «Este diseño no lleva …» over the window (`data-vacio-3d`); the reduction gear, the petrol engine, the dashboard and the interior finish have their own sentences (`SIN_PIEZA`). A blank window with no reason was the worst of the three behaviours Eugenio described.
4. While a part is selected the camera may come as close as its framing asks (`controls.minDistance` 1.5 m → down to 0.25 m) and goes back to 1.5 m when the camera is home. Found by the robot: a battery module stayed at 9 % of the window because the orbit stopped the camera 1.5 m away.
5. A robot (`scripts/robot-3d.ts`) opens the real page, clicks every part of every department in five designs, reads what the viewer draws and fails on: nothing drawn with no explanation, anything drawn that is not the part's, a piece of the part missing, off screen or too small, or two parts that draw exactly the same.
**Alternatives**: (a) one 3D layer per part (split `carenado`, `asientos`, `ruedas`, `motor`) — rejected: the layer switches in the «Capas» panel would multiply, and the camera, the shadows and the x-ray read the layers; ≈ 1 day and a visible change for everyone; (b) hide by position (boxes in space) — rejected: the mirrors, panels and doors move with the design; (c) tag by a table of names kept apart from the builders — rejected: drifts the day someone renames a piece; the robot's `ESPERA` table is the only second list, kept on purpose so a wrong tag is caught by a different source.
**Cost of switching later**: tags → layers ≈ 1 day today; every new mesh in a shared layer without a name or a tag lands in «cabina-varios»/«carroceria», the catch-all, and shows up under no menu entry: the robot's «se ve lo que no es suyo» finds it.
**Known consequences**: the reduction gear and the dashboard are drawn in few designs, so their entry is often empty; a hybrid's electric motor (MG2) answers to «Motor eléctrico».


## 2026-11-25 — A project's own web carries no parent bar, and its card leads to its own domain

**Context**: aeromovil.org was connected to the Aeromóvil project page (a descendant of the Luz & Humanidad site root). Because the page's nearest `config.sitio` ancestor is Luz & Humanidad, the page drew Luz & Humanidad's bar on a domain that is not Luz & Humanidad's. Eugenio asked for the bar to go, and for the project's card on luzhumanidad.com to lead to the bought domain.
**Chosen**:
1. **Bar rule** (`esWebPropiaDeProyecto`): the bar is dropped when the host's own root (`useSitio().raizId`) differs from the root of the site the page belongs to, and the host is not `*.humanity.wiki`. It reads data that already exists on both sides; nothing new is stored.
2. **Card rule**: the home asks `GET /api/dominios/propias?ids=…` once for all its project cards; a card with an active, non-redirecting, non-platform domain becomes an `<a href="https://domain/">`. The request is one per home visit, cached 60 s.
**Alternatives**: (a) a flag `sitio.sinBarra` written on the Aeromóvil page — rejected: it fixes one project and the next bought domain (four vehicles are planned, each one likely to get its own domain) would need someone to remember it; (b) hard-coding `aeromovil.org` in the card — rejected for the same reason; (c) a server-side redirect from the copy to the domain — rejected: it would also redirect people who are editing or previewing the page inside the site; (d) putting the domain in the projects list response — cleaner (no second request) but touches the shared projects-list endpoint that other screens also read, ≈ 1 hour and a regression risk.
**Cost of switching later**: (a)→(rule) was ≈ 20 minutes today; (d) ≈ 1 hour. The second request is ≈ 1 small query per home visit; at ≈ 10 000 visits/day it is still < 1 query per 8 s on average.
**Known consequences**: the card link is a full page load (a different origin), not an in-app navigation; a project whose domain is active but still showing the platform's «not ready» page would be linked anyway — `estado = 'activo'` is what guards that.

## 2026-11-25 — Geometría política: five levels, and how the old scores were carried over

**Context**: Eugenio: «hay 10 posiciones de un punto pero hay 3 niveles y eso es confuso… reevalúa todo para que los puntitos coincidan con… antisistema, básico, intermedio, avanzado… añade un 5.º nivel… ideal». He named the lowest level himself («llámalo antisistema al que está por debajo de básico»), and defined básico as «lo que es normal en los países europeos».
**Chosen**:
1. A value IS its level: 0 Antisistema, 1 Básico, 2 Intermedio, 3 Avanzado, 4 Ideal. Five rings at R/5; the outer one is the ideal. `niv` (topic and aspect) holds the five texts in that order; each aspect also has `it`/`is`, the title and address of its ideal's page.
2. **The 576 party scores were NOT re-judged.** They were converted with the thresholds the page already published (≤3 → 0, 4–6 → 1, 7–9 → 2, 10 → 3). Nothing a party was said to reach changed; only the name of the bottom band did. Result: 103 cells at Antisistema, 192 Básico, 242 Intermedio, 39 Avanzado, 0 Ideal. By party at level 0: Vox 23, EH Bildu 19, Podemos 18, Frente Amplio 14, ERC 12, PP 6, Junts 6, PSOE 4, PNV 1.
3. The bottom level merges two different things, «proposes nothing» and «proposes something that breaks the base», and a score cannot tell which. So a party's card at level 0 says «no llega a lo básico: o no propone nada, o lo que propone va contra lo básico» and does NOT print the aspect's Antisistema text as if it were that party's position. The «Cómo se lee» text says the same.
4. Stored data: figures in `figuras_geometria` with `orden` 1 or 2 hold 0–10 values and are converted on read (`comun.aNiveles`); new ones are `orden` 3. `POST /api/figuras` requires `escala: 'niveles'`, so a page left open from before cannot publish a 0–10 figure that would be misread. Browser drafts move from `geometria-figura-v2` / `politica.geo.tu.v2` to `…v3` with the same conversion.
5. The ideal of each aspect has its own static page, `public/ideal/<slug>/index.html`, generated by `scripts/geometria-ideal.mjs` from `scripts/ideal/datos/<tema>.json`. Static, not database pages: 64 pages with one template once every topic is written (50 published in phase 1; Inmigración and Territorio pending), no migration, and they open on both domains.
**Alternatives**: (a) re-score every party per aspect from its programme with sources — the right thing for a label as strong as «Antisistema», 576 judgements, not done; (b) keep 0–10 and only snap the drawing — two scales in the data; (c) ideals as database pages — 64 rows by migration and no gain.
**Known consequence**: 103 cells now read «Antisistema» because of a number that used to read «no llega a lo básico». Until each is reviewed, that label rests on the old score alone.

## 2026-11-25 — Agricultura sintrópica: a design is one module repeated, and the yield gain is a hypothesis

- **A design is a tile with numbered positions**, not a free list of trees. Eugenio asked for «la geometría que se repite»: the module is what is designed, the plot is that module laid out in blocks with paths and swales. Free placement of individual trees over the whole plot was the alternative; it gives no repeating geometry and no plan that can be staked out row by row.
- **Positions are normalised to the tile** (u, v in [-0.5, 0.5)), so resizing the module keeps the geometry. Cost: in «Líneas por estratos» the line width scales with the tile too.
- **The simulator is a teaching model.** Growth is an exponential approach to adult size, water and organic matter are yearly balances. The extra harvest of the key species is NOT derived from agronomy: it is `1 + hipAgua·(useful water ratio − 1)` × nitrogen × microclimate, capped at the irrigated yield, with the three effects as sliders labelled «hipótesis». Measuring them is the trial's purpose; the model is to be recalibrated with its data.
- **Pages read like the Arquitectura editor**: state in the browser and in a `#d=` link, no server table. A shared, saved gallery of designs (like the Aeromóvil garage) would need an API with `requireLevel`; not built until Eugenio asks for it.

## 2026-11-27 — «Compras»: the sourcing catalogue as data in code, not a table

**Context**: Eugenio asked for a purchasing department listing every option to buy the body shell, with suppliers, prices, pros and cons.
**Chosen**: one TypeScript file per purchase (`compras/carenado.ts`), the same pattern as the parts catalogues (`bici/catalogo.ts`, `catalogoTren.ts`), with a check script. Whole-page tab like «Homologación».
**Alternatives**: (a) a server table editable from the page (≈ 1 day: migration, owner-only routes, an editor) — worth it the day Eugenio or a teammate adds suppliers and quotes themselves, or wants to mark «pedido presupuesto / recibido»; (b) a Docs/Sheets artifact — editable by him at once, but outside the tool, which is where he asked for it.
**Cost of switching later**: the records already have stable ids, so moving them to a table is an import, ≈ 1 day today and about the same in a month (the cost is the editor, not the data).

## 2026-11-27 — The owner's marks on «Compras» ride on the private Aeromóvil file

**Chosen**: one key (`compras-carenado`) of `aeromovil_expediente`, the owner-only, versioned JSON store built for the pedal cycle file. Zero server code; it follows him to every device; a 409 adopts the newer copy.
**Alternatives**: (a) localStorage (one device only, and the root CLAUDE.md warns about local copies outliving fixes); (b) the public `aeromovil_fichas` store (everybody reads it: his favourites and removals are purchasing decisions, not public); (c) a dedicated `aeromovil_compras` table with a row per option and per quote (≈ 1 day) — the right home the day quotes, dates and amounts are recorded per supplier (tech debt «Quotes have nowhere to live»).
**Cost of switching later**: the value is a plain `{ id: mark }` object; moving it to a table is a 20-line import.

## 2026-11-27 — «Chasis y carrocería»: merge the tabs, not the departments

Eugenio asked to merge the two menu entries and «work as if they were one thing». **Chosen: one tab that shows two departments** (`DEPS_DE_PESTANA` in `partes/subsistemas.ts`; the page redirects `chasis` to `carroceria` and renders each side panel twice, the second with `unido="chasis"`). The alternative was one department id: rename every `dep: 'chasis'` (≈ 72 places: `FILAS`, `SELECTORES_TRICICLO`, `masasSecciones`, `grupoPieza`, checks, `SUBSISTEMAS`, prices, labour, the Basculante's tables, the A1's `Departamento` objects) and every script's expectations — ≈ half a day and a risk of moving masses between sections. The tab merge is ≈ 1 hour and changes no number. Cost of switching later: the same half day, unchanged, because nothing new depends on the two ids. Worth it the day the merged department needs one list of tasks/suppliers or one mass section.

## 2026-11-27 — «Materiales y estructura» as data in code, scores as fixed 1–5 marks

Like `compras/`: the material figures, the six architectures and their marks live in `materiales/datos.ts`, checked by `scripts/materiales.ts`. The architecture scores are hand-given 1–5 marks per criterion weighted by the reader's priorities, not computed from the design's model: the model has a tube frame and a laminate but no sandwich tub, subframes or crash boxes. A computed version (mass and price from `masasSecciones`/`precios` for each architecture on the open design) needs those parts modelled: ≈ 2–3 days. Worth it when the hybrid is chosen and its tub is drawn.

## 2026-11-27 — Three Aeromóvil projects as a lens, not three editors

Eugenio asked for three selectable projects (bicycle, car, aircraft), each with its garage, homologation, costs, plans and strategy. **Chosen: one editor, a `proyecto` that filters** (`proyectos.ts`): which designs the menu and garage list, which star opens, which reference vehicles stand, which homologation page and strategy tree show. A design's project is a field of the design from today on, inferred for older ones. Alternatives: a `proyecto` column on `aeromovil_disenos` (≈ 1 hour: migration, route, a one-off backfill; worth it when designs must be moved between projects by hand from the menu), or three pages/routes (`/aeromovil/bici`…, ≈ half a day and every shared component wired three times). Tasks, Plan, Componentes, Planos and Compras stay shared until Eugenio asks for them per project: splitting them is data work per project (≈ 1–2 hours each).

## 2026-11-28 — «Democracia orgánica moderna» as a framed static study, and its model choices

**Chosen**: one static HTML with hand-drawn SVG in `public/democracia-organica-moderna/`, framed by a DB page (`config.aplicacion`), the same pattern as the Observatorio and Democracia directa. It is a long argued document, not an interactive tool; React would add weight and nothing the reader sees.
**Model choices recorded in the page as options, not hidden**: executive A (direct election) vs B (Swiss-style collegial), the page says A conflicts with H1 and B gains weight if pilots do not confirm it; public media A (no general-news public broadcaster) vs B (automatic funding, director by contest), both with pros and cons and neither attributed to the promoter. Judges are a majority of their own council: a stated exception to principle 4, following the Council of Europe.
**Name**: kept «Democracia orgánica moderna» because Eugenio used it, with the explicit contrast to the Francoist term and the subtitle «democracia de doble raíz»; renaming is one migration line plus the page title.
**Alternatives**: (a) an interactive React tool (≈ 2 days; worth it if the model becomes editable by users); (b) a Docs-style text page without diagrams (cheaper, but he asked for schemes).
**Cost of switching later**: the content is one file; moving to React is a port of the SVG, ≈ 1 day now or later.

## 2026-11-28 — Organic democracy v2: one Cámara General instead of separate territorial and citizen chambers

Eugenio sketched a technocratic chamber, a territorial one, a citizen one and «a general one for everyone», and asked to simplify. **Chosen**: one Cámara General per scale (everyone votes) plus trade chambers per scale. Territory is represented by the scales themselves, each with its own chambers and competences, so a territorial chamber would duplicate them. **Alternative**: keep a territorial chamber at national level (protects low-population regions and languages more directly; one more chamber and one more veto). Logged as an open gap in the page's «Lagunas», not hidden. The holistic requirement for General chamber candidates is option A with option B (open candidacy + evaluation office) shown, because it limits the right to stand (art. 23.2).

## 2026-11-30 — The components gallery reads the parts registry; the marks go in the existing records store

The gallery is a view of `partes/` (one card per `SUBSISTEMAS` entry, the star = the design field, kg and € = `numerosActuales`), not a new list of components. The owner's marks (reviewed, made or bought, supplier, pictures) go in the records store of `fichas/` (key `parte/<id>`): public read, owner write, versioned, no migration.

Alternatives considered:
- A `componentes` table with one row per component and alternative: ≈ 1 day (migration, routes, store), and a second source of kg and € that would drift from the model.
- The marks in the design (`P`): they would travel with copies, but every design would need re-marking.

Cost of switching later: moving the marks is a one-off copy of `parte/*` keys. It pays the day components that are not parts of the registry (screws, cables) need cards of their own.

### 2026-11-30 — Motor radar: a missing figure scores 0, quality is our judgement
- A figure the maker does not publish (price of EA/Dana/Saietta/CMVTE, Dana's mass, most efficiencies) is drawn at 0 with a hollow mark and «sin dato», never estimated. Alternative: impute the middle of the group (prettier, but it would be inventing the very figures the comparison is for). Cost: makers who sell on quote look worse than they may be; the page says so.
- «Garantía y calidad» is a 0–10 note written in `radar15kw.ts` with its reason (warranty published, maker, IP, documentation). Only Golden Motor and the Shinegle listing publish a warranty. Alternative: leave the axis out (Eugenio asked for it explicitly).
- Eight motors maximum: the validated categorical palette has eight hues; a ninth replaces one.

### 2026-12-02 — Logging in on a site's own domain (luzhumanidad.com), and who may
Eugenio wants to edit the showcase on luzhumanidad.com itself, seeing exactly the published pages. The platform's session cookie (`COOKIE_DOMAIN`) is refused by browsers on another domain, so a login there now leaves a host-only cookie (`auth.ts`, `dominioPropioDe`).
- **Only the domain's owner and people who can edit the page it points to.** A cookie stored for a custom domain travels to whatever server that name points to tomorrow, and the domain's owner controls that. For the owner it is their own account; an editor accepts the risk by working on someone's site; anyone else is refused (403 after the password check, so no account enumeration). Alternative: any account (simpler, but turns every custom domain into a place where the platform's sessions can be harvested). Alternative not taken now: a session scoped to that one site (cleaner, a new token type and checks on every write route).
- No Google button and no sign-up there: Google's sign-in only runs on the origins registered with it; register/Google keep their old behaviour (no session on custom domains).
- Which browsers ask whether they are logged in: only those that logged in there (`sitio-sesion` in localStorage). Every other visitor makes no extra request.

### 2026-12-02 — Card title and line of the home page move from code to the table
«Título en portada» and «Frase en portada» (migration 0256) in «Proyectos», seeded with exactly what `herramientas.tsx` said, so editing in place can save them and the table shows the truth. Order: cell → code → page. Alternative: keep code and store overrides in each page's config (invisible in the table, two places to look). Cost: the code texts are now a fallback that only new rows use; removing them is ≈ 10 min once every row has its cells.

### 2026-12-05 — Planificador: open accounts on luzhumanidad.com, plans as pages, a direct loan
- **Open accounts on one domain.** 2026-12-02 allowed logging in on a custom domain only to its owner and editors, because a cookie stored for a custom domain travels to whatever server that name points to tomorrow. The planner needs anyone to sign up on luzhumanidad.com. `dominios_paginas.cuentas_abiertas` (set only by migration, never from an endpoint) opens login and sign-up there; every other custom domain keeps the 2026-12-02 rule. Accepted because the platform owns that domain. Alternative: a separate account system for the tool (two passwords, no shared team).
- **A plan is a private page with the plan in `config.plan`**, not tables. It inherits roles, e-mail invitations, the recycle bin and backups. Alternative: tables for assets, lines, tasks… (≈ 2 days more, queries per figure; nothing needs SQL over plan contents today). Cost of switching: one migration reading `config.plan` into tables.
- **The dossier is a second page** hung from the plan with a `subpagina` block (so it inherits the team) and carrying the `prestamo` blocks. Its row is never `publico`: a public row would appear in humanity.wiki's page feed, search and aggregator. Visibility is the plan's `dossier.publicado`, read by the dossier endpoint and by signing (`dossierPublicado`).
- **Loan in mode `directo`**: no supervisor; the entity is controller and the tool processor; the round cannot open without the entity's NIF and the owner's statement that a lawyer read the contract. Alternative: the supervised SolarCrowd contract (wrong: the platform would appear as supervisor of projects it never reviews).
- **Planner writes do not empty the short read cache** (`cacheCorta.ts`): it autosaves on every change and its pages are never public.

### 2026-12-05 — Planificador: risks live in the plan, private by default, filtered on the server
The register is `plan.riesgos` (no table, like the rest of the plan). Each risk carries `enDossier`, false unless explicitly true; `planParaInversores` drops the others and blanks `responsable` and `descripcion` (internal notes), so an internal risk never leaves the server, rather than being hidden by the page. Probability and severity are three steps each; their product sorts the dossier. Alternative: a free 1–5 score (finer, but people do not agree on what a 3 means). The register is not re-sorted while editing (a card would jump away from whoever types in it); the dossier shows the most serious first.

### 2026-12-05 — Planificador: independent investments in their own list, not a `null` asset
`plan.inversiones` holds investments tied to no asset, each with its own `vidaUtil`; asset lines stay inside their asset. Alternative: one flat list of lines with an optional `activoId` (one place to edit, but every asset page and the engine would filter it, and the useful life would have to be copied onto each line). Moving a line between the two is `moverPartida`, which also re-points its tasks. Cost of switching later: a migration of `config.plan` (≈ 1 hour).

### 2026-12-05 — Planificador: rewards and membership live in the contract, interest is the lender's choice
- **Rewards are a voluntary redemption clause**, not a second product: capital is repaid in money by default; the lender may ask to offset outstanding capital with services at values fixed in the contract for its whole life. Interest runs on the capital left after each redemption. Alternative: rewards as a separate promise outside the contract (simpler, but unenforceable and invisible to a lawyer reviewing the round).
- **Membership** is a clause of the same contract: member while the loan lasts, no annual fee, a discount on services paid in money (not on redemption values, which are already a price). The lender may resign; the loan does not change. Requires the entity to be an association or cooperative; the round's page says so.
- **Interest options** reuse the loan block's existing `intereses[]` (the lender picks at signing). The plan's figures assume the highest option: prudent, and the plan cannot know what each lender will choose.
- Both new clauses exist only in `directo`; `limpiarConfig` drops them for a supervised block, so SolarCrowd's contract cannot change by accident.
- The dossier's rounds no longer embed the signing form: one call to action, one page for it. The form page keeps the platform's form untouched apart from starting open.

### 2026-12-05 — The weekly improvements agent answers notes through a file in the repository, not through a token
The agent is a scheduled cloud session: it has GitHub but no platform session, no Hormiguero token and no network route to humanity.wiki. It reads the pending list from the log of a GitHub Actions job (`mejoras-pendientes.yml`, the `MEJORAS_JSON` line; the artifact download is refused by its network) and records what it answered in `src/server/mejorasAtendidas.ts`, in the same PR as the change; the server applies that list on start. Alternatives: (a) an agent token stored as a secret of the scheduled task, which would need a credential created in production and kept in a place that is not private (prompt or repository); (b) leaving the state to Eugenio by hand, which defeats the tracking he asked for. Guards: entries carry `cuando`, so a note changed by hand after it is never overwritten; only `area = 'general'`; only `hecha` and `bloqueada` (with `necesita`). Cost of moving to a token later: ≈ 30 min (the PUT route already accepts agents).

### 2026-12-05 — Planner invitation links are signed (HMAC), not stored tokens
The link carries `<invitationId>.<HMAC(SESSION_SECRET, id:email)>`. Alternatives: a random token stored hashed in a new `invitaciones_acceso` column (works without the secret, but needs a migration and re-inviting would have to rotate it, killing older e-mails), or the bare id (enumerable: it would reveal who was invited to which plan). The link proves nothing new about identity — sign-up has no e-mail verification today, so anyone could already register with the invited address — it only saves typing it. If `SESSION_SECRET` is missing, invitations fall back to the old link instead of signing with a guessable fallback.
On the invitation page the terms are accepted by creating the account (a sentence under the button) instead of a checkbox, because Eugenio asked for name and password only. The normal sign-up keeps its checkbox.

### 2026-12-11 — The renewable-heating simulator: what it models and what it does not
One thermal zone for the house (C, H), a two-layer buffer tank (top for radiators and wood, bottom for the heat pump), radiators by EN 442 (exponent 1.3), a COP corrected by air and water temperature, a 10-minute step and three repeated days to settle. Alternatives: a room-by-room model (needs walls between rooms Eugenio does not have, and per-room numbers would look more exact than the inputs are) or a monthly degree-day balance (cannot show the tank, the hour the sun comes or the stove cycling, which is the whole point). The controller is a rule set written to let the sun come first (postpone wood while the next three hours of sun can carry the house; charge the tank in the evening only with what the night needs). Its results depend on those rules: they are a plausible operation, not the optimum. Parallel = both sources into the tank; series = heat pump on the radiator return, stove boosting the supply. Prices are suggested from the design and editable; nothing is a quote.

## 2026-12-12 — Pyramid pages: content in the page's own config, edited in place, saved by a dedicated route

Eugenio wants to edit the texts and colours of «La pirámide del amor» and «La escalera de la consciencia» from his account, «viendo el formato del front».

- **Rejected: a new table.** One JSON blob per page, read only with that page, which the page data already carries. A table would add a fetch and a migration for nothing.
- **Rejected: editing through `PUT /api/windows/:id`.** It replaces the whole `config`, and on a collaborative page it goes through Yjs. Saving the pyramid must never touch the page's blocks (the card, SEO) or its other settings.
- **Chosen:**
  - `PUT /api/piramides/:pagina` writes only `config.piramide`, with `jsonb_set`.
  - It uses the same permission as page editing (`puedeEditarPagina`: owner, admin, or edit access).
  - It caps size, length and depth.
  - The front completes what was saved with the defaults in code (`fusionar`) and checks the colours against a pattern. Empty content means the defaults, so «Volver al contenido original» needs no code on the server.
- **Cost:**
  - There is no version history of the pyramid content. If he wants to undo a save, it has to be done by hand or by restoring a backup.
  - Two people editing at the same time would overwrite each other, which is acceptable with one editor.
- **Two things written for him to review, not taken from him:**
  - the answers, lists and questions that complete his six questions;
  - the mirror layout of the love pyramid, which converges at the waist (each block climbs towards the centre).

  His own texts were kept, with only obvious typos fixed («PLaneta», «átmos»). Two repeats in his staircase («Agradecimiento» twice, «¿A dónde quiero llegar?» twice) were kept as he drew them.

## 2026-12-12 — Joining «Bicicleta Solar» into «Activismo energético» keeps the Activismo page

- **Context:** Eugenio asked to join the two projects as «Vuelta a España en bicicleta solar».
- **Chosen:** keep the Activismo page and row (`KWMVDXKJP37DNE` / `BDFMVDXKJOXKN8D`), rename them, and copy into them the technical section of «Bicicleta Solar». Then archive «Bicicleta Solar» and point its address to the joined page with a 301.
- **Why this one:**
  - The Activismo page already held the trip itself: route, press, the campaign against the sun tax.
  - The two pages shared nine texts.
  - Only the bike's build details were missing.
- **Alternatives:**
  - Keep the Bicicleta page instead: it would have lost the campaign half.
  - A new page: it would have lost both histories of edits and comments.
- **Cost:** the archived page still exists, so anything only it said can be recovered by hand.

## 2026-12-12 — Diseño 3 groups people by their biggest project, then by area

- **Context:** Eugenio asked for the people «por clusters según el proyecto en el que trabajan». Most people are in one or two projects, and one person (Eugenio) is in nearly all of them.
- **Chosen:**
  - Each person goes to the project of theirs that has the most people.
  - A project left with a single person gives way to its area («Vivienda», «Energía»), so there are no groups of one under a long project name.
  - People with no project form «En el laboratorio».
  - Anyone in 6 or more projects goes on their own, first.
- **Alternatives:**
  - One group per project: a person in two projects would appear twice, and most groups would hold one person.
  - Group by area only: «Plataforma de Inversión Solar» and «Aeromóvil» are real teams, and they would disappear.
  - Put the person in every group: same duplication.
- **Cost:** someone in two teams is shown in one. Hovering them rings the other team's group instead.

## 2026-12-12 — Diseño 4's purple page is a theme switched on by the home page

- **Context:** Eugenio wanted the whole page in the logo's purple with Diseño 4, header and footer included. The header and footer live outside the home page's component, and the footer takes its colours from the site's configuration.
- **Chosen:**
  - A tiny store (`disenoCuatro/tema.ts`) that the home page switches on while Diseño 4 shows.
  - It adds a class to `<html>`, which the stylesheet uses to repaint the page background and the footer (with `!important` over the configured inline colours).
  - The header reads the store and switches its own classes. The sections get an `oscuro` prop.
- **Alternatives:**
  - A theme field in the site's configuration: it would turn every page purple, not just the home page in Diseño 4.
  - CSS overrides of `text-slate-*` everywhere: they would also hit the text inside the white cards.
- **Cost:** a new section on the home page has to take `oscuro` too, or it shows dark text on purple.

### 2026-12-12 — /redes: official APIs only, no scraping; people are really deleted
- **Instagram scraping declined.** Eugenio proposed scraping followers and the likers of each post with a weekly bot.
  Not built: it breaks Instagram's terms, needs a bot signed in with the account's password, Instagram restricts
  accounts that do it, Meta sues scrapers, and filing people from scraped data has no GDPR basis. Built instead: the
  people who comment on our posts or mention us (official API, weekly), with notes. Followers stay a count.
- **Facebook Login with Page keys**, not Instagram Login: one connection brings the Page and its Instagram, and a Page
  key obtained from a long-lived user key does not expire. App in development mode is enough for the association's own
  accounts (no App Review).
- **Third-party people are deleted for real** (`DELETE /api/redes/personas/:id`), against the archive-by-default rule:
  an archived row of someone who asked to be forgotten would still travel in every nightly backup.
- **Approval is the only door out.** Editing an approved post returns it to draft. A version left «publicando» for 15
  minutes becomes an error that says it may have gone out, rather than being retried (retrying could post twice).
- **E-mail campaigns will go through Cloudflare Email Sending** (Eugenio, 18:40), in growing daily batches, opt-in only,
  from a dedicated sender (proposed boletin@lighthumanity.org). Phase 2.

### 2026-12-12 — «Acuerdo» lives in the private file, not in a public page
- The terms of a negotiation with a named person (price, hours, royalty) are not public: the tab shows a lock to visitors and the values go to the owner-only `aeromovil_expediente` (key `acuerdo-prototipo`), the same store as Compras' marks. Alternative: a public calculator with values in localStorage (anyone could play with it, but one device only and nothing Claude can read). The defaults in the code are generic starting points.
- The document is markdown sections rendered by `homologacion/epac/exportar.ts` (`paginaHtml`): one renderer for every exported paper of the Aeromóvil. It is a draft to negotiate, and both the page and the document say to have a lawyer read it.
- Defaults chosen so the balance meter reads «Equilibrado» (30 % at signing, 40 % in 3 milestones, 25 % at delivery, 5 % retained; IP to Luz & Humanidad compensated by a 3 % royalty for 5 years and 3 years of right of first refusal; 5 % handling on materials). The meter is ours, not a legal measure.

## 2026-12-12 — The six questions open from «Entendimiento propio», not from the base

- **Context:** Eugenio first hung the six questions («ser consciente de quién, cómo, cuándo, dónde, con quién y para qué eres») from «cuestionamiento propio», the base. That evening the base became «crítica propia», «a darker step», and an understanding step was added.
- **Chosen:** they open from «Entendimiento propio».
- **Why:** they are questions to understand oneself, and criticism is the step to leave behind.
- **Alternative:** keep them on the base. One constant in `amor.ts` (`ENTENDIMIENTO_PROPIO`) moves them back, if Eugenio prefers.

### 2026-12-12 — Diseño 5 is drawn in code, and its words live in code
- Every piece is a few boxes and cones (`disenoCinco/piezas.tsx`), not the Kenney models of `components/juego`: one
  look across both maps, nothing to download, and each hotspot is exactly the shape it names. Alternative: reuse the
  game's glb houses and trees (richer, ~1–3 MB more on first load, and two art styles side by side).
- The solutions, their texts and their 3D pieces are in `disenoCinco/escalas.ts`; the projects, links, pictures and
  people come from the tables. A solution is «En marcha» only if a project's title matches its pattern, so nothing is
  shown as done by hand. Alternative: a «Soluciones» table in the platform (editable by Eugenio, ≈ half a day).
- Wheel left to the page (zoom on buttons and pinch); one finger turns sideways and scrolls up and down. A view offset
  moves the picture's centre left on wide screens so the panel never covers what the camera flies to.

### 2026-12-12 — Diseño 5 v2: a still camera and a view offset
- Eugenio found the idle turn and the flights dizzying: the camera now only moves when the visitor drags or zooms, and
  a scale change places it without travelling. A click lights the piece and its area (outline and yellow labels).
- The right column (circle or panel, one width so the picture does not jump) covers the right of the canvas; a
  `setViewOffset` of exactly its measured width moves the picture's centre into the free part. Alternative: a narrower
  canvas beside the column (simpler, but the world would stop at the column instead of running under it).
- The planet is a displaced icosahedron coloured by a fixed sum of waves (no texture to download); its pieces sit on the
  hemisphere the camera first sees, and their markers hide on the far side.

### 2026-12-13 — Diseño 5 labels laid out in screen space, not in 3D
- One `<Html>` marker per piece could not stop two names from landing on each other. Now the pieces only register
  where their top is; a single component projects the 11 anchors every frame and separates overlapping rectangles
  along the shorter axis (≤ 60 rounds, deterministic, so a still camera gives a still layout). Alternative: drei
  `Html` with `occlude` (hides labels instead of moving them, and costs a raycast per label per frame).
- drei `SoftShadows` was tried and dropped: its shader chunk does not compile with three 0.185 (`unpackRGB…`).
  PCF shadows with `shadow.radius` give the soft edge instead.

### 2026-12-13 — Diseño 5 on phones: a shorter map, not a sheet over it
- A fixed bottom sheet over the canvas made Chrome stop drawing a band of the canvas above it (reproduced with the
  sheet portalled to <body>, without shadow, with an opaque canvas: the band showed the section's background). The
  map now shrinks to 52svh while an area is open and the panel follows in the page; the camera re-frames once when the
  map's shape changes. Alternative: keep the sheet and render the canvas into an offscreen buffer (heavier, untested).

## 2026-12-15 · Red de Intercambio: test points are not the platform's points

- **Decision**: the demo's wallet is its own table (`red_carteras`), not `puntos`. The platform's points can be bought with Stripe; a demo that spent or granted them would let a «test purchase» move value people paid for. Nothing converts between the two, and the page says so.
- **Prices are computed on the server** with the same functions the page uses (`src/data/redIntercambio.ts`); the browser only sends the product and the number of lots.
- **The reference values are saved by an administrator; anybody can try others in the page** without saving (Eugenio: «que estos valores de referencia se puedan ajustar»).
- **Bank values are shown at market price, not as points × the point's average value.** With Eugenio's four references the point is 1,50 € through kWh and 12 € through acorn flour; multiplying stock points by the 4,63 € average would show 355.550 € of backing where the stock is worth 124.200 €. The page warns when the references differ by more than 1,5×.
- **Banner placement**: above the site's menu, as «arriba del todo, arriba del menú» says; the message also mentioned «está el menú y luego pon un mensaje», read as the order of the page as a whole.

## 2026-12-15 · Diseño 5: the knowledge lives in markdown files, read by a small parser of our own

- **Decision**: each text is a markdown file in the repository (`disenoCinco/saber/<escala>/<area>/<nivel>.md`), loaded
  with `import.meta.glob` as its own chunk and parsed by `saber.ts` into plain data that React draws. No markdown
  library and no `dangerouslySetInnerHTML`: the format is a fixed subset (nine `##` sections, `###`, lists, tables,
  one `>` key idea, links, `[n]` citations), so nothing in a file can inject HTML.
- **Why files and not pages of the platform**: the format and the design were being validated with two texts; agents
  write and check files directly; a review is a diff. Alternative: one platform page per scale × area × level, editable
  from the site by Eugenio and the community (≈ 1 day for the page type and a migration script; the markdown converts
  mechanically, so the cost of switching later grows only with the review workflow, not with the number of texts).
- **The reader replaces the map instead of opening on top of it**: a fixed layer over the canvas is what made Chrome skip
  drawing a band of it on phones (2026-12-13). The map stays mounted and hidden, so going back is instant.
- **One URL parameter, `saber`**: `?area=` already belongs to the home page of other sites (`VistaProyectosSitio`).
- **Lakabe as the aldea's example for every area**, like Spain for the country: one place the reader gets to know,
  real, documented, governed in assembly and off the grid for four decades. World references (Feldheim, the Valencia
  water tribunal, Swiss communal assemblies) go in «Lo que funciona en el mundo».

## 2026-12-15 · Educación is its own innovation sector

- The area Educación existed in Sistemas but belonged to «Innovación en Cultura», whose icon was «Educación». The new
  sector takes the area and the icon; the Cultura sector gets the icon «Cultura». `areaDeIcono` now asks the title
  first (cultura → conciencia) and then the icon (educa → educacion), so both read right before and after 0275 runs.
  Alternative: keep the old icon on Cultura and give Educación another one (no data change, but an icon name that lies).

### 2026-12-13 — Alberche: fixed parcel data in code, live official layers, notes in the page
- What the public maps say about each parcel is computed once and shipped in `components/alberche/datos.ts` (29 kB),
  because the side panel needs numbers (zone %, forest %, montes preservados) that a WMS image cannot give. The layers
  themselves are shown live from their owners (IDEM, Catastro, IGN), so the picture is always current. Alternative:
  query WFS from the browser (IDEM has no CORS headers for us to rely on, and the panel would wait on a 1.4 MB request).
- Team notes go in `config.alberche` (the pattern of `config.piramide`), which makes them public with the page. Chosen
  for speed and because every Luz & Humanidad project is public; the editor warns on screen. Making them private means
  either a «solo miembros» rule on the page (`sitio_restricciones`, no code) or moving the notes out of `config`.
- Leaflet, not Mapbox: it is already a dependency, needs no token, and WMS layers are first-class.

## 2026-12-15 — An application as the home page of a custom domain

Eugenio: «Esto en realidad va a ser solarcrowd.com». Options: (a) a block that embeds the app inside the site page,
(b) a per-root map in `AplicacionDeDominio.tsx` that renders the app at `/` only. Chose (b): no new block type, the
site's subpages keep working, and undoing it is one line. Cost: the map lives in code, not in the site's settings;
moving it to a `config` field of the root page is ~1 h once a second site wants it.
The Google rating (4,8 ★, 409) is hard-coded with its date in `SOCIOS`; it goes stale and must be refreshed by hand.
## 2026-12-15 · Utilidad pública: a shared access code instead of accounts

Eugenio asked for a page anyone with a code can read and write («solo se pueda acceder con un código… permite al que
meta la contraseña borrar documentos o subir documentos»), so María can manage it without an account.

- **Chosen**: a code whose scrypt hash lives in `up_ajustes`, set only by a level-4 admin from the page; a random session
  token (SHA-256 stored) in an httpOnly, SameSite=Strict cookie scoped to `/api/utilidad-publica`, 30 days; wrong codes
  go through the house limiter (`frenos`, 3 free tries, then 10 s doubling to 1 h, per IP); files under
  `/uploads/privado/` served only through the gated route; deletes go to a bin first. Admins enter without the code.
- **Rejected**: the code in an environment variable (no way to set GitHub secrets from here, and changing it would need
  a deploy); the code in the repository (CLAUDE.md rule 4); requiring an account (what Eugenio explicitly did not want).
- **Known weakness, stated to Eugenio**: the code he chose has two digits. With the limiter a single IP needs hours to
  try all 100; many IPs need much less. The page tells the admin, and the code can be changed from it in one step
  (changing it closes every open session).
### 2026-12-15 — Diseño 5: each scale holds copies of the previous one (the Russian doll)
Eugenio, 12:13: «haz que una escala esté dentro de la siguiente, como si fuese una muñeca rusa… en el perímetro aparece
la escala anterior… en el centro cosas nuevas». `disenoCinco/munecas.tsx`.
- **The centre stays, the ground grows.** Each scale's scene is unchanged; its island (or its land, for country and
  continent) grows by a ring (`Ampliar` context, read by `Isla`, `Tierra` and `Agua`) and the copies stand on it. The
  camera, zoom limits, shadow box and haze move out by `alejamiento()` (0.85 of the growth, so the centre keeps most of
  its size). Rejected: shrinking the centre to fit the copies inside the old island — the centre's pieces already reach
  its edge, and the labels were tuned for them.
- **One level deep.** The copies are the previous scale's own scene, not its ring: a doll inside a doll would be a few
  pixels across and would multiply the cost again.
- **Drawn once, repeated by instancing.** Mounting the copies as real scenes cost 13,900 draw calls a frame in the town
  and 15,300 in the city (251 for a plain map), measured in the harness. Now the previous scene is mounted once,
  invisible, as a template; two frames later its meshes are merged by material and repeated with `InstancedMesh`, one
  instance per copy (`repetir()`). Measured after: 666 (hogar), 2,136 (aldea), 2,384 (pueblo), 1,409 (ciudad), 972
  (país), 1,292 (continente) — most of it the scale's own scene. Cost: the copies are still (no smoke, no moving bus).
- **Miniature mode** (`EnMiniatura`): a `Punto` inside a copy registers no label and takes no pointer; `Isla` becomes a
  plot (`Parcela`) with a light rim; `Agua` and `Nube` draw nothing; a country inside its continent gets its coast as
  a border line. A copy is coloured as its own scale is (`enMarchaEn`), so pending pieces stay white models.
- **A copy is one clickable thing**: an invisible drum takes the pointer (testing every instanced triangle on each move
  would be slow), a yellow ring marks it on hover (the outline effect would light every copy at once, since they share
  meshes), the note says «Un hogar · entrar», and a click goes to that scale.
- What stood at sea in the country and continent (port, boats, offshore wind, cables) follows the wider coast.

### 2026-12-15 — Diseño 5: an area as a system (Energía en la aldea first)
- **Data, not code, per system**: `disenoCinco/sistemas.ts` holds, per scale and area, the camera's focus, the
  components (piece → name), the flows (ground points and a type) and the suppliers (ids of `PROVEEDORES` in
  `src/data/redIntercambio.ts`). The next area is a new entry, not a new component. Flow endpoints are copied from the
  pieces' positions in `Escenas.tsx`: if a piece moves, its flows must be moved by hand (there is no lookup by id yet).
- **Labels by key**: `ColocarEtiquetas` takes `claves` (areas, or `c:<pieza>` for components) instead of iterating
  `ORDEN_AREAS`, so the same overlap-free layout names the components.
- **Camera**: a second effect in `Camara` travels to `enfoque` (scaled by the portrait factor) and back to the map's
  view when the mode ends; it runs after the map's own reset, so it wins when the map's shape changes on a phone.
- **Videos and press** come from `/api/sitio/noticias/:raizId` (cached 5 min, also fetched by the news section below),
  filtered by the area's projects' urls. `raizId` is a new prop of `PortadaDisenoCinco`.

## 2026-12-15 — Alberche regulations as pictures in the repo, defaults only until the first save

**Decision:** the underlined regulations are JPEG captures in `public/alberche/normativa/` plus a metadata file
(`normativa.ts`), not text extracted into the database. **Why:** Eugenio wants to *see* the official page with the
underlining, the way the architects present it, so the team knows exactly which document and which lines. The
alternative (text + highlight spans rendered by us) would be searchable but would no longer look like the
official source, and the NNSS are a scan anyway.

**Decision:** documents resolved by public research are marked through `defecto` in `documentos.ts`. `limpiarNotas`
only uses a default when nothing has been saved for that document; the first save writes every state. So any
later change of defaults does not reach a page that has been saved — that is intended (the team's record wins), and
a future «this is now resolved» must be done by editing the page, not the defaults.

## 2026-12-15 — Alberche: soil classes are a fixed snapshot, the map layer is live

The class of each parcel is stored in `datos.ts` (read once from the SIT WFS and crossed on a 10 m grid) because the
panel, table and dashboard need numbers; the map shows the same layer live from the Comunidad's WMS. If the
municipality modifies its planning, the map changes and the numbers do not: re-run the crossing. The architect's
notes are paraphrased and checked on the public page without his name.
### 2026-12-15 (13:34) — Russian doll at one scale: size by proportion, stand-ins, trimming
Replaces the 12:13 layout (copies shrunk to fit a ring). `munecas.tsx`:
- **`s` is a proportion, not a fit.** The scenes were each drawn at their own zoom (a house is 9 wide in the hogar,
  3.6 in the aldea, 5 in the town; people are ~1.6 everywhere). Each copy's factor makes its people and houses match
  the scene round it; the ring is then placed as far out as the copies need (`sitiosDe`).
- **Stand-ins.** What a scene draws to represent the scale below (the aldea's homes, the town's houses, the city's
  residential blocks, the country's city clusters, the continent's frontiers, regional mountains, forests and fields)
  is drawn only `EnMiniatura`: on its own map the real copies take its place; as a copy, its ring is not drawn (one
  level deep), so the stand-ins show what it is made of.
- **Trimming** (`recorte`): `repetir()` keeps only meshes and instances whose centre is within the copied scene's own
  place, and its `Isla` becomes a plot of that radius (`Recorte` context).
- **Labels of replaced pieces** (`piezas` in the settings) are registered on the nearest copy; their area lights the
  ring through one `<Select>` round the instanced copies.
- **Country and continent use fixed places** (`sitios`), not a ring: on a map the cities and countries stand inside.

### 2026-12-15 (13:39) — Scale menu in the site bar through a portal; the system as an SVG circle
- `CabeceraSitio` exposes an empty `<section data-ranura-barra>` in the middle of the showcase bar (a `<section>`, not a
  `<div>`, so the bar's `zoom: 0.75` on its divs does not shrink what a page puts there). Diseño 5 renders its scale
  menu into it with `createPortal` when its two-column layout is on (≥ 1024 px, `useRanuraBarra`). Alternative: lift
  the scale to a context shared by the bar and the map; rejected for now, since only one page uses the slot.
- The menu in the bar uses explicit colours: `--morado` is defined by the map's container, not by the bar.
- `PanelSistema` draws the system as one SVG (480 units): flows from `sistemas.ts` (piece to piece as a curve, piece
  to the middle as a straight arrow, one per pair and kind), CSS-animated dashes (off with reduced motion). The detail
  under the circle reuses `BloqueAprender` (cloned with `abierto`) and the panel's people chips.

## 2026-12-15 · Contabilidad: the code is the second key, not the only one

**Superseded the same day: see «Contabilidad: the code alone opens it», at the end.**

- Eugenio asked for a page that opens with a short code. `/utilidad-publica` (same day) opens with a code alone. This one
  asks first for an account: an administrator, or a verified e-mail an administrator has put on the list. Why the difference:
  it holds the tax numbers and bank accounts of lenders, it issues invoices, and a short code with a limiter per IP
  does not hold. For whoever is already signed in the experience is the one he described: type the code, and in.
- The code is not in the repository (public). An administrator types it the first time.
- Alternative kept open: a long code alone, as in `/utilidad-publica` (≈ 30 min: a session table instead of `autorizado`).

## 2026-12-15 · Contabilidad: forms are filed on the AEAT's site; only VERI*FACTU is an API

- The AEAT publishes no API to file a 303, 111 or 200 from a third-party programme. What exists: its web form, importing a
  file with the official layout, or software that signs with the client's certificate imitating the browser. We compute
  every box and link to the form. Writing the BOE file for the 303 is the next step (≈ 1 day per form, and the layout changes
  every year); automating the browser with the association's certificate on the server was rejected: that certificate signs
  anything before any administration.
- VERI*FACTU has a web service. The client is built, off by default, and «real» only opens after the test environment has
  accepted a record. In law the duty starts on 2027-01-01 for the association's economic activity; the postponement to
  October 2028 was announced on 2026-10-05 and was not in the BOE on 2026-12-03.
- Money in integer cents, never floats. Shared pure functions (`src/utils/contabilidad/`) so the screen and the server cannot
  disagree. The books are append-only: a mistake is undone with the opposite entry.
- Google Drive through an Apps Script of the association, not our OAuth app: reading folders people already use needs the
  restricted `drive` scope, which requires a paid security assessment.
- Bank by statement file, not by API: PSD2 access goes through licensed aggregators; the free tiers exclude continued
  business use.

### 2026-12-15 (17:17) — Every area as a system: derived by default, hand-drawn where it matters
- `derivarSistema(escala, area, donde)` builds a system from the area's solutions that have a piece registered on the
  map (`posiciones`): no flows, the solution's title and text, suppliers only for Energía. `SISTEMAS` entries win.
  Cost: the derived system is computed when the area is chosen, from anchors already registered; an area chosen
  before the map has drawn (none today: the area is not in the URL) would get none.
- The camera's framing for a derived system: the mean of its pieces, distance `0.3·d0 + 1.6·r` clamped to
  0.58–0.9 of the map's own distance (closer, one piece alone hid behind its neighbours), along the map's own direction (no turn, so nobody loses their bearings).
- Grey-out: a grey twin per material, cached (`gris`), swapped in an effect whose cleanup restores it, so it composes
  with the pending-model swap (cleanups run before the effects run again).

## 2026-12-15 · Contabilidad: the code alone opens it

- Eugenio, hours after the first version: «haz que no tenga que entrar con la cuenta, solo con el código». His call. The list
  of allowed accounts is gone (the table `conta_accesos` stays, empty and unused).
- What still needs an administrator's session: creating or changing the code, the settings, the Drive connection and the
  certificate. A stolen code can read and write the books, not point them at another bank account or sign with the certificate.
- Wrong codes are counted per address and, for everyone who is not an administrator, TOGETHER: eight free a day, then one
  minute, two, four… up to an hour. Attempts of strangers go one at a time (advisory lock), because a burst would be checked
  before its first failure was counted. A right code does not clear the shared count. Price: whoever fails on purpose makes
  everybody without an account wait up to an hour; an administrator's session is not affected.
- The limit this cannot fix: at about one attempt an hour, a very short code falls in days; six digits hold for decades.
- Rejected: remembering each device after one sign-in (it still asks for the account the first time).

## 2026-12-18 — Repairable devices in Informática borrow pieces from other areas

- A derived system shows one component per 3D piece, and the first solution on a piece names it. Informática has one
  piece at most scales, so a new solution on it would have been listed but never drawn.
- Chosen: the new solution stands on a piece of another area that already has projects running (home workshop, market,
  university, parliament, common market, trade), so it gets its own component and lights no piece that was idle before.
  The label of Informática still stands on its own piece: an area's label takes its first free piece in order.
- Rejected: drawing new 3D pieces for it at seven scales (hours, for a solution that fits places already on the map).
