# Accepted technical debt

> **What this is**: the list of things we know are wrong and have decided to leave
> alone for now. Every line is a decision, not an oversight.
>
> **How to use it**: when something can be done fast or done right and fast wins, log
> it here with its future cost. When it gets fixed, move it to "Resolved" with the
> date. Never delete an entry.
>
> This replaces a migration plan: a plan expires, this list does not.

Seeded on 2026-08-06 from the audit. **None of these have been decided by Eugenio
yet.** They are here so the decision can be explicit.

---

## Urgent: active risk, not debt

### Google API key exposed in the public repository — needs an action in Google Cloud
- **What**: `firebase-applet-config.json` carried the API key and OAuth client id of the Google project `inteligencia-colectiva-489419`. It arrived with the AI Studio scaffold in the initial commit (2026-08-01) and **nothing in the app ever imported it**. The file was removed on 2026-08-06.
- **Why deleting the file is not the fix**: this repository is **public**, and the key was readable for five days. It remains in the git history. Bots that scrape GitHub for keys will already have it.
- **Severity, honestly**: Firebase web API keys are designed to be public and identify a project rather than authorise access, so by itself this is low severity. The real risk is if the key is **unrestricted**, because then it reaches any other Google API enabled on that project. `metadata.json` declared `MAJOR_CAPABILITY_SERVER_SIDE_GEMINI_API`, so a Gemini quota or billing charge is the plausible abuse path.
- **Action required, and only Eugenio can do it** (it is his Google account): in the Google Cloud console, delete or restrict that API key, and check the project's billing for unexpected usage.
- **Status**: file removed from the repo. **Key rotation pending.** This entry stays here until that is confirmed.

*(The unauthenticated-writes hole was fixed on 2026-08-06 — see "Resolved".)*

---

## Telecommunications (2026-08-22)

### ~~No TURN server~~ — closed the same day, waiting only on two keys
- **What it was**: calls used STUN only, so the 10-15% of attempts behind a symmetric NAT never found a path.
- **How it was closed** (2026-08-22, Eugenio chose Cloudflare): `GET /api/telecom/hielo` mints short-lived Cloudflare credentials server-side — two hours of life, cached one hour, never written into client code. Falls back to STUN-only on any failure, so an outage at Cloudflare costs the hard calls, not all of them.
- **What is still pending, and it is not code**: `CLOUDFLARE_TURN_KEY_ID` and `CLOUDFLARE_TURN_API_TOKEN`. Both travel to `.env.production` as GitHub secrets, same pattern as `TOGETHER_API_KEY`. Until they exist the platform behaves exactly as before and says so in the Teléfono page — to administrators only.
- **What it will cost**: Cloudflare gives 1,000 GB/month of egress and charges $0.05/GB after that (checked 2026-08-22). A relayed video call is roughly 1 GB/hour, a voice call 45 MB/hour, and only ~1 call in 10 gets relayed. `GET /api/telecom/gasto` counts the real ones instead of guessing.

### Nothing checks the deploy script's syntax until it runs in production
- **What**: the `script:` block inside `.github/workflows/deploy.yml` is bash, but nothing parses it as bash. YAML validity says nothing about it. Three of us now write env vars into `.env.production` from that one block, each with the same `if … fi` shape.
- **How it bit** (2026-08-22): merging prog6's R2 keys next to prog8's TURN keys dropped one `fi` — both blocks ended with the same line, so git kept a single one as common context and left an `if` unclosed. Valid YAML, readable diff, green everything. It would have failed in bash, on the server, in the step that is already touching production.
- **The fix is one step, ten seconds per deploy**: extract the `script:` block and run `bash -n` on it before the `ssh-action` step. Turns "breaks in production halfway through" into "the PR goes red".
- **Whose**: the workflow belongs to Programador 6 (infrastructure). Found and worked around by Programador 8, not fixed — the missing `fi` is back and verified, the check that would have caught it is not there yet.

### Nobody has ever run a call through a real TURN server
- **What**: every path in the credential code is tested — including a stubbed Cloudflare, a 401, a 4-second timeout and a dead host — and the classification of the three paths has its own test with nine cases (`scripts/probar-camino-llamada.ts`). But no call has actually been relayed, because that needs the keys and two machines on hostile networks.
- **How it will be known**: the first relayed call writes `retransmitida` into `llamadas.via` and shows up in `GET /api/telecom/gasto`. If a month passes with keys configured and that counter stays at zero, either nobody is on a hard network or the wiring is wrong — and both are worth knowing.
- **Decided by**: Programador 8.

### A phone number is declared, not proven
- **What**: `PUT /api/telecom/mi-numero` takes your word for it. There is no SMS provider contracted, so nothing stops somebody from claiming a number that is not theirs and receiving the calls meant for its owner.
- **What limits it today**: the number is unique across the platform (a database index), so whoever claims it first holds it, and it takes a logged-in account — it is not anonymous.
- **What it costs to fix**: an SMS provider and a six-digit code. Cents per message.
- **Where it is said out loud**: on the Teléfono page itself, in an amber box. It is not hidden.
- **Decided by**: Programador 8, not yet by Eugenio.

### A call does not survive a server restart, and that is on purpose
- **What**: live calls are held in memory (`vivas` in `src/server/telecom.ts`), not in the database. A deploy drops every call in progress.
- **Why it is not worth fixing**: the open connections die with the process anyway and both browsers find out immediately. Persisting the state would buy nothing, and it would cost a database round trip on every one of the ~30 signalling messages a call negotiation fires in its first two seconds.
- **What does get persisted**: the `llamadas` row — who called whom, when, how long, how it ended.

### Group calls are not built
- **What**: one to one only. Three people in a call needs either a mesh (every browser sends to every other, which stops working above four) or an SFU — a server that receives one stream and fans it out, which is real infrastructure and real money.
- **Why now**: nobody asked for it yet, and the one-to-one path is what replaces WhatsApp for the thing Eugenio described.

## Data integrity

### 17.421 fabricated observations flagged as not AI-generated
- **What**: objective scores cloned down to indicator level so the weighted average would add up. One municipality has 97 rows and 9 real values.
- **Cost now**: reseeding at objective level (2.506 honest rows) needs the fact table from the target schema.
- **Cost later**: grows with every new territory, and every visualisation built on top inherits the false number.
- **Minimum mitigation without the redesign**: flag those rows with their real provenance and `is_estimated = true`, keeping the current model. One afternoon, and it saves principle 12.

### `territories.geometry` and `centroid` empty in all 242 rows
- **What**: PostGIS installed and unused. Polygons live in `public/geo/*.json`. `/api/geo/tiles` returns 0 bytes.
- **Cost later**: anything needing a territory's centre has to read `src/data/seed.ts`, which already forces special-case rules documented in `memory/02_DATABASE.md`.

---

## Architecture

### 43 of 92 tables are fixed-pair junctions
- **Cost later**: every new entity kind multiplies tables. See `01_TARGET_SCHEMA.md`, decision 3.
- **Rule until fixed**: do not create more. To relate two things, use `graph_entity_links`, which is already generic.

### `server.ts` is 1.891 lines of raw SQL with no authorisation
- **Cost later**: the only part of the backend not following the modular pattern. Every new line there is a line that will have to be moved.
- **Rule until fixed**: frozen. Everything new goes into a module under `src/server/`.

### Two new endpoints were added to the frozen `server.ts` (2026-08-06)
- **What**: `GET /api/db/tables` and `GET /api/db/tables/:name`, for the Base de Datos page, went into `server.ts` — which `src/server/CLAUDE.md` says is frozen ("new endpoints go in a module here"). They belong in a small `src/server/database.ts`.
- **Why it happened**: they read the `pg_class` catalogue, which felt like it belonged next to the other raw-SQL routes. That is not a reason, it is a habit.
- **Cost to fix**: ~15 min. They are self-contained: two handlers, two constants (`SENSITIVE_COLUMNS`, `HIDDEN_TABLES`) and the `requireAdmin` guard, plus one `registerDatabaseRoutes(app, db)` line.
- **Cost later**: `server.ts` grows past 1.900 lines and the "frozen" rule loses its force — the next person reads it as advisory.
- **Note**: the same day, `getSolutionsForChallenges` inside `server.ts` was extended with `challenge_ids`. That one is a fix in place to existing code, which the rule allows.

### `schema.ts` declares 39 of the 92 tables
- **What**: everything social, marketplace, initiatives and AI exists only as raw SQL, untyped.
- **Cost later**: queries have no types, and `drizzle-kit generate` does not know those tables exist.

### `memory/02_DATABASE.md` stopped tracking reality around Fase 8
- **What**: it documents the original scientific/territory schema only. Everything from knowledge graphs onward — `knowledge_graphs`, `knowledge_windows`, `graph_windows`, `graph_edges`, `graph_entity_links`, `publications`, `user_maps`, `proyectos`, `roadmap_items`, `publicacion_meta`, `carpetas`, `carpeta_publicaciones`, the `ai_*` tables, `products`/`demands`/`needs` — is undocumented there, even though every migration since has followed the "update `memory/02_DATABASE.md` in the same change" rule for the *new* tables only, on top of an already-stale base.
- **Why it happened this time (2026-08-08)**: adding 0023/0024's three tables to this file would have made it look current when the other ~30 tables added since Fase 9 still aren't in it — a partial patch would have been more misleading than useful.
- **Cost to fix**: a real afternoon — walk every migration since 0012 and reconcile. `drizzle/` is the source of truth in the meantime; `01_TARGET_SCHEMA.md` documents where the model is *heading*, not what exists today.
- **Rule until fixed**: don't trust `02_DATABASE.md`'s table list. Read the migrations, or query `information_schema.tables`.

### `PORT` is hardcoded to 3000
- **What**: `server.ts:59`. The `PORT` variable in `.env.production` is ignored.
- **Cost**: trivial to fix, but it surprises anyone trying to change the port.

---

## Frontend

### Zero design tokens
- **What**: `src/index.css` is a single line. 117 bare `<button>` elements, 24 hex colours, `ui/core.tsx` with 3 primitives used by 10 of 34 pages.
- **Cost now**: creating the `@theme` block and lifting 12 primitives is one afternoon.
- **Cost later**: grows with every page. The 4 newest files already added 22 more hex values.
- **2026-08-06 update**: `Inicio.tsx` adds 33 more and `BaseDeDatos.tsx` 7 (plus 2 bare `<button>`). Most of `Inicio`'s are inside hand-drawn SVG miniatures, where a Tailwind class does not apply — but the 7 family colours in `BaseDeDatos` and the 3 accents in `Inicio` are the same palette declared for the fourth time in the repo. That palette is the cheapest token to extract first.

### The nav is hardcoded JSX and now has 5 entries
- **What**: `Layout.tsx` repeats the same `<Link>` + `cn(...)` block five times (Inicio, Geolocalización de Datos, Red de Datos, Base de Datos, Universo). `src/pages/CLAUDE.md` says the 4th entry is the moment to turn it into an array; we passed it at the 5th.
- **Cost now**: ~20 min to lift it to `const NAV = [{ to, label, icon, match }]` and map over it.
- **Cost later**: every rename touches 5 places and the active-state logic drifts. This renaming round already proved it: three labels changed and one of them (the page's own header pill) was missed until it was seen in the browser.

### Single 3.17 MB bundle (893 KB gzipped)
- **What**: no code splitting. Mapbox, React Flow, Recharts and react-simple-maps all land in the first chunk even though the landing page uses none of them.
- **Cost to fix**: low. Vite config plus dynamic `import()` on the map and graph pages.

### Dead dependencies
- **What**: `leaflet`, `react-leaflet`, `d3-geo`, `motion` with 0 imports. AI Studio scaffold leftovers.
- **Cost**: install weight and confusion. They do not affect the bundle, because code that is never imported is never bundled. Removing them is 10 minutes.
- **Partly done 2026-08-06**: `firebase`, `firebase-admin` and `@google/genai` removed, along with `firebase-applet-config.json` and `metadata.json`. The remaining four are still here because `react-simple-maps` (which *is* used) is the reason `--legacy-peer-deps` exists, and untangling that deserves its own pass.

### Two lockfiles
- **What**: `bun.lock` and `package-lock.json` coexist. The Dockerfile uses `npm ci`.
- **Risk**: local and production installing different versions.

### Loose scripts in the repo root
- **What**: `fix_layout.cjs`, `fix_map2.cjs`, `fix_map_continents.cjs`, `fix_server.cjs`, `fix_server2.cjs`, `update_map.cjs`, `make_continents.cjs`, `create_planet.cjs`, `test_comp.tsx`.
- **Cost**: no technical cost, but nine files nobody knows are safe to delete.

---

## Operations

### Zero tests
- **What**: not a single test file, with 92 tables and payment flows.
- **Cost later**: the biggest maintenance risk. Every refactor is blind.
- **Minimum viable**: 20 smoke tests, including one asserting that writes require a session.

### The compose image does not run on Apple Silicon
- **What**: `postgis/postgis:17-3.5` publishes no arm64 build. Irrelevant on the x86 Hetzner box.
- **Known workaround**: use `imresamu/postgis:17-3.5` locally.

### `npm run dev` does not load `.env`
- **What**: no `dotenv.config()` in `server.ts`. Must start with `node --env-file=.env node_modules/.bin/tsx server.ts`.
- **Cost**: trivial, but it is the trap that costs newcomers the most time.

---

## Accepted legal risk

### Mapbox attribution removed
- **What**: explicit decision recorded in `memory/03_DECISIONS.md` on 2026-08-02, taken knowing it breaches the Mapbox Terms of Service.
- **Risk**: Mapbox account suspension, which would blank every map in production.
- **Logged here** to keep it visible, not to reopen the decision.

---

## Resolved

### Unauthenticated writes on `/api/data/:entity` — fixed 2026-08-06
- **What it was**: `POST`, `PUT`, `DELETE` and `.../restore` across 14 core tables with no session and no role check. Found by Javier in PR #23, reproduced live (anonymous POST returned 200 and created the row; anonymous DELETE archived it).
- **Fix**: `requireAdmin()` on the four endpoints — 401 without a session, 403 below ADMIN. No capability was removed: editing from the UI was already admin-only.
- **Verified after the fix**: anonymous → 401 on all three verbs, nothing created; admin with a session → 200. Checked locally and against production.
- **What it left behind**: `server.ts` still has no authorisation *pattern*, only this guard. See "server.ts is 1.891 lines of raw SQL with no authorisation" above — new endpoints added on 2026-08-06 (`/api/db/tables`) had to call `requireAdmin` by hand.

### Juego Vital F1 shortcuts — 2026-08-18
- **World layout lives in code, not in the DB**: the village is rebuilt from a seeded PRNG on
  every visit (`src/components/juego/paleta.ts` + `Aldea.tsx`). Fine while nothing is editable;
  becomes real debt the moment the Builder (F2) ships. Cost to fix now: the `game_worlds` /
  `game_objects` tables planned in `memory/10_JUEGO_VITAL.md` (~half a session).
- **3D palette is hex-in-file**: three.js needs raw colour strings, so the "no hex in pages"
  rule is honoured by centralising ALL world colours in `paleta.ts` (outside `src/pages/`).
  If the UI tokens ever move to `index.css` variables, the game palette should read them.
- **Sign text loads its font from the network** (drei `<Text>`/troika default): offline or
  behind a strict CSP the project-building signs would render blank. Bundling a woff and
  passing `font=` fixes it in ~15 min when it matters.
- **`react-simple-maps` still pins React ≤18** (install needs `--legacy-peer-deps`; npm now
  reports every React 19 consumer as "invalid"). Harmless today, but each new dependency
  install repeats the warning noise. Replacing it is an old entry above; the game install
  bumped React 19.0.1 → 19.2.8 without incident.

### Juego Vital: mobiliario sin instanciar — 2026-08-18
`Detalles.tsx` dibuja cada banco, farola, puesto y oveja como mallas sueltas: la escena
pasó de 135 a ~400 draw calls. En escritorio no se nota; en un móvil de gama media es el
primer sitio donde mirar si va a tirones. Arreglo: `InstancedMesh` por tipo de objeto
(como ya hace `Vegetacion`), ~1 hora. No se hizo ahora para no retrasar la verificación
visual de lo que el usuario pidió.

### `public/` y las rutas de la app comparten espacio de nombres — 2026-08-18
Cualquier carpeta creada en `public/` se sirve como estática y **gana** a la ruta del
mismo nombre: `public/juego/` hizo que `/juego` devolviera un 301 a `/juego/` en
producción. Hoy hay `geo/`, `illustrations/`, `knowledge/` y `modelos-juego/`, y
ninguna colisiona. No hay nada que impida repetirlo: la salvaguarda sería una
comprobación en el build que compare los nombres de `public/*` con las rutas de
`App.tsx` (~30 min). Mientras tanto, la regla vive comentada en `Modelos.tsx`.

## Navegador remoto (Chromium) — 2026-08-20
- **Chromium corre sin su sandbox interno** (`chromiumSandbox: false`): dentro del
  contenedor Alpine no hay espacios de nombres de usuario y no arrancaría. El
  aislamiento real es el del contenedor. Camino correcto: imagen con seccomp de
  Playwright o user namespaces; ~half a day cuando el navegador tenga uso real.
- **El filtro anti-red-interna solo mira las NAVEGACIONES** (documentos), no cada
  subrecurso: comprobar DNS en cada imagen sería un peaje enorme y un subrecurso
  interno no es legible desde la página. El rebinding de DNS queda como riesgo
  teórico aceptado.
- **La pantalla viaja sin sonido** (el screencast son JPEG). Los vídeos van por el
  embed oficial, que sí suena. Audio de verdad = WebRTC (fase futura, tipo neko).
- **Las sesiones no guardan cookies**: cada ventana nueva es un Chromium virgen
  (consentimientos y logins se repiten). Mitigable con un perfil persistente por
  usuario (`userDataDir`) — decisión de producto pendiente, tiene implicaciones de
  privacidad y disco.

## Lienzos.tsx: fichas como `<button>` sueltos — 2026-08-20
`ui/core.tsx` exporta `Button`, pensado para acciones (relleno, redondeado). Una
ficha de 4:3 con portada no es eso, así que la página usa 6 `<button>` con clases
propias (las dos del conmutador, la ficha de crear, el enlace del estado vacío, cada
ficha y el cierre del modal). El patrón correcto sería un primitivo `CardButton` en
`ui/core`: ~20 minutos hoy, y crece con cada rejilla nueva (Explorar y Mercado ya
tienen la suya). No se hizo ahora para no mezclar un refactor de primitivos con una
página nueva. Sin colores a mano: todo son clases de la paleta.

## Archivos: tres consultas en una ruta, sin paginar — 2026-08-20
`GET /api/archivos` lanza tres SELECT (ventanas, muro, mundo 3D) con LIMIT 300 cada
uno y ordena en memoria. Con las 61 filas de hoy sobra; a partir de ~1.000 por
usuario habrá que paginar de verdad (cursor por fecha sobre una vista UNION). Se
hizo así para no crear una vista ni una tabla nueva antes de saber cómo se usa la
página. Coste de cambiarlo: ~1 hora, y no antes de que alguien note la espera.

## Buscador: `ILIKE '%…%'` sin índices, y a partir de cuántas filas deja de valer — 2026-08-23
`GET /api/search` recorre las **20 tablas del grafo** con `ILIKE '%…%'` y, desde el
«buscador primero» (#290), también busca **mientras se teclea**: una tanda de
consultas por cada pausa al escribir, no una por pulsar enviar. Ningún índice sirve
para eso — un `%algo%` no puede usar un B-tree — y `pg_trgm` **no está instalado**.

Con los datos de hoy sobra de lejos: 83 publicaciones en producción y 78 filas
sumando las otras 19 tablas. Por eso no se hace ahora: instalar una extensión en la
base de datos para eso sería pagar hoy una complejidad que no se cobra hasta dentro
de mucho.

**El disparador, medido y no estimado** (Postgres local, caché caliente, tablas
temporales; en el servidor será del mismo orden, no el mismo número):

| Forma de la consulta | Filas | Tiempo |
|---|---|---|
| Un título corto, una palabra | 200.000 | 135 ms |
| Un título corto, **tres palabras** (`ILIKE ANY`, que es como busca hoy) | 200.000 | 421 ms |
| Un cuerpo de publicación de ~2 KB, una palabra | 50.000 | 679 ms |
| Un cuerpo de ~2 KB, **tres palabras** | 50.000 | **2,6 s** |

Un desplegable que se pinta mientras escribes deja de parecer instantáneo por encima
de **~200 ms**. Con eso:

- **Las publicaciones son las que se rompen primero, y con mucha diferencia**, porque
  `body ILIKE` recorre texto largo: ~50 µs por fila y palabra. **A partir de unas
  4.000 publicaciones** una búsqueda de tres palabras se sale del presupuesto. Ése es
  el número que hay que vigilar; es alcanzable en un año normal.
- Las otras 19 tablas, que buscan sobre títulos cortos, aguantan hasta **~100.000
  filas sumadas** con la misma cuenta.

**Cuando se cruce cualquiera de los dos**: `CREATE EXTENSION pg_trgm` + un índice GIN
`gin_trgm_ops` por cada columna que se busca. Eso convierte el recorrido completo en
una búsqueda por índice y aguanta dos órdenes de magnitud más. Es trabajo de quien
lleve escalabilidad, no del buscador: mete una extensión en la base.

**Cómo saber en qué punto estamos**, sin adivinarlo:

```sql
SELECT (SELECT count(*) FROM publications WHERE archived_at IS NULL) AS publicaciones,
       (SELECT sum(n_live_tup) FROM pg_stat_user_tables
         WHERE relname IN ('challenges','solutions','products','users','territories',
           'organizations','initiatives','knowledge_graphs','knowledge_windows','user_maps',
           'indicators','objectives','markers','metrics','causes','needs','demands',
           'success_cases','projects')) AS filas_del_grafo;
```

## Dos rutas públicas que no llama nadie: `/api/graphs/resolve` y `/api/publications/resolve` — 2026-08-23
En `src/server/knowledge.ts`. Eran el camino rápido del chat para abrir un grafo o
una publicación sin gastar IA. **Nadie las llama desde el 2026-08-20**: su único
cliente quedó inalcanzable con `99446b3` («One assistant everywhere»), que puso la
llamada detrás de `mode !== 'dock'` con `mode` ya fijado a `'dock'`. El código
muerto del cliente se retiró en la #330. No se buscó más: en todo `main` no queda
ni una llamada, y no hay app nativa que empaquete una versión vieja del JavaScript
—lo que llamamos «la app instalada» es la PWA, cuyo service worker toma el control
al instante desde el 22-08 y recarga las pestañas ocultas—.

**Son públicas y sin sesión**, como han estado siempre: no comprueban `req.user`.
Queda dicho aquí para que salgan en la lista el día que alguien revise qué hay
abierto sin autenticar, en vez de descubrirlas desde cero.

**Por qué no se borran ya**: `docs/12_KNOWLEDGE_GRAPHS.md` nombra
`GET /api/graphs/resolve` como el «Fast-path sin IA», y `docs/` es la
especificación. Que la promesa se siga cumpliendo por otro camino —`/api/search`,
desde la #290— es lo que convierte el borrado en algo seguro, y está razonado en
`03_DECISIONS.md` (2026-08-23).

**Criterio de borrado, para no volver a discutirlo**: se van **el día que alguien
toque `knowledge.ts` por otro motivo**. Coste de dejarlas mientras tanto: cero —
son dos manejadores registrados que nadie invoca. Coste de borrarlas hoy: el
riesgo pequeño de romperle la pantalla a un cliente rezagado a cambio de ningún
ahorro.

**Y lo que no sirve para decidir esto**: la medición por ruta (`medicion.ts`) vive
en memoria y se pierde en cada reinicio; cada despliegue reinicia. Responde «qué
se está pidiendo ahora», nunca «desde cuándo no lo pide nadie».

## Carpetas: tools that still attach non-page things to a folder (2026-09-30)

A folder holds pages only, but these still write `proyecto_id` on other rows,
which then do not show inside the folder: creating a task/diagram/map from the
bottom rail while standing in a folder (`RailInferior`, `POST
/api/proyectos/:id/herramienta`), «Añadir a un proyecto» in Personas, product →
project in Mercado, web saves in the Navegador, events and budgets
(Calendario, Finanzas), and the 3D world's project buildings. Each needs a
product decision (drop the link, or turn it into a page). Until then they work
as before and their data is safe.

## 2026-09-30 — Inherited visibility scans page JSON (prog8)

`sitios.ts` finds «which page holds this table» with
`config->'bloques' @> [{tabla_id}]` over every `pagina` window, with no index,
and only for top-level blocks (a database inside `columnas` or `desplegable`
is not found). Fine at today's few thousand pages; the right shape is a
`tabla_en_pagina(tabla_id, pagina_id)` link written on save. Cost: ~2 h now,
plus a backfill later.

## Dictation cost is not counted (2026-10-02, prog8)
`server/voz.ts` checks `hayPresupuesto` before opening a session, but does not add the transcription cost to `ai_usage_charges`, so dictating never moves the spending counter. Same gap as image generation (see the note in `assistant.ts`). Bounded today by one session per person, 5 minutes max and 20 s of silence closing it. Fix: charge per audio second when the session closes (16 kHz PCM → seconds = bytes / 32000).

## Chat data entry: what the free path does not do yet (2026-10-02)

`rellenarPorChat.ts` covers adding and editing one entry with plain values.
Not yet: several entries in one sentence, images (an attached photo still goes
to the paid path), link/file/person columns, deleting entries, and databases
inside subpages (only `basedatos` blocks of the open page). The rules parser is
heuristic Spanish; every miss falls to the local model, so the cost of a gap is
seconds of CPU, not a wrong row. Measure the hit rate from real use before
adding more rules.

## Theme feed: counts from two sources, people by profile only (2026-10-05)

`GET /api/feed-tema` and the menu count a branch the same way now, but
`/api/agregador/temas/cuantos` and the old wheel (`/temas/:id`) count
differently (external items, all states). One count function for all three
would end the «64 / 62 / 57» question. People in `todos` are only users whose
profile lists the theme; `game_agents` cannot be linked to a theme at all. The
wheel page has no link back to the feed. Duplicate-looking cards (two folders
named «Inversiones») cannot be told apart without a path or a date.

## Bottom bar unmounted, not deleted (2026-10-05)

`RailInferior.tsx`, its rising panel (`panelAbierto`) and the «+» create sheet
(`HojaCrear`, `circulo === 'crear'`) are no longer reachable from the global
layout: Eugenio asked for only the floating AI button. Creating now goes
through the left menu (Nueva carpeta, Todas mis páginas → Nueva página) and
each tool's own page. If nobody misses the bar in a few weeks, delete the
component and the dead state in `Layout.tsx` (~200 lines).

## 2026-10-06 — Database shop: product copy on read

`bd/tienda.ts` syncs `products` from rows when the table is read. Right for
now (one place, every edit path covered). When shop tables grow to thousands
of rows or are read very often, move the sync to the write paths
(`escribirCeldas`, file upload, row create/delete) behind one helper — about
half a day today, more once more write paths exist. Comercio does not yet
mark database-backed products as «se edita en su base de datos».

## 2026-10-18 — Site search scans with LIKE (Wikiproducts W2)

`GET /api/sitio/buscar` (`src/server/buscadorSitio.ts`) walks the site tree
recursively and matches titles, row values and block text with `LIKE '%q%'`
over `translate(lower(...))`. No index can serve it. Fine for the MVP (a few
hundred products: one query, milliseconds). **Switch when a site passes
~10,000 rows or search p95 > 300 ms:** a `pg_trgm` GIN index on a per-page
search column kept up to date on write (or Postgres full-text with a Spanish
config). About half a day now; the same later, plus a backfill.

## 2026-10-18 — A product sheet reads its whole table (Wikiproducts W1)

`fichaDePagina` reads the row's entire table through `GET /api/bd/tablas/:id`
(the comparator and «best per criterion» need the siblings), on every
published row page and once more from the browser (`/api/bd/ficha/:id`) when
the page was not preloaded. Fine for the MVP (tens to a few hundred products
per category: one read, tens of ms). **Switch past ~2,000 rows per table or
sheet p95 > 300 ms:** precompute per-column rankings on write and read only
the current row plus the rows the comparator shows. About a day now, more
once other blocks depend on the full table.

## 2026-10-18 — Product breadcrumbs guess the parent's path (Wikiproducts W1)

The sheet's `BreadcrumbList` names the parent page as `/{slug}` (or `/p/{id}`)
and lets `sitios.ts` resolve it against the canonical origin. Right on a
subdomain; on a custom domain whose root IS that parent, the right path is
`/`. Fix by passing the parent's canonical into the ampliación (W2) — half
an hour — once W2's readable-URL follow-up (R2) lands, since it changes the
paths anyway.

## 2026-10-18 — Client-side links to rows still use `/p/:id` (Wikiproducts W2, R2)

The server HTML, sitemap and canonical use a row's readable URL, but the React
gallery/table link with `enlacePagina(id)` → `/p/:id`, so in-app navigation shows
`/p/BDF…` in the address bar (a hard load of it 301s to the readable one).
Fixing it means passing the row page's slug to the reading components
(`Rejilla`, `Galeria`) and an `enlaceRuta` in `ContextoSitio`: about an hour
today, touching files other threads edit often. Do it when the product sheet
(W1) settles.

**Paid 2026-10-18 (W2).** Rows carry `pagina.ruta`; `rutasLegibles.ts` keeps the
known id → path map, seeded from the server HTML (`__SITIO__.legibles`) and from
each table load, and `enlacePagina` uses it. What remains: on the casa form
(`humanity.wiki/@quien/…`) the server sends no `__SITIO__`, so React re-renders
`/p/:id` links there (the server HTML is already rewritten). Readable paths use
the site's handle, not the page creator's; a row page created by a collaborator
on someone else's site would get a path that does not resolve. That is the same
assumption the server HTML and sitemap already make.

## 2026-10-18 — Offers block reads the whole offers table (Wikiproducts W5)

`ofertasDeProducto` (`src/server/ofertas.ts`) reads every row of the offers
table to show one product's offers, because `sincronizarTienda` archives any
product it is not handed. Fine for hundreds of offers. With thousands, give
`sincronizarTienda` a «these rows only, do not archive the rest» mode (about
1 hour today) or move the sync to the write paths (see 2026-10-06 above).

Also found, not fixed: sending a shop table to the bin leaves its `products`
rows for sale. The merchant feed filters them out; checkout does not.

Both integrations are wired: the server HTML (W2) and the distributor
attention score (W4, `notaAtencionDistribuidores`; null under the voter
threshold, checked only on that null path here).

## 2026-10-18 — Expert consultations and support chat (Wikiproducts W6)

- **The site's commission goes to the platform account.** With Stripe
  Connect, `application_fee` lands in humanity.wiki's account, not the site
  owner's. For Wikiproducts they are the same person. For other creators'
  sites it needs a split (owner Connect account as a second transfer) —
  about half a day now, more once sites with experts exist.
- **Visitors poll every 8 s** while the chat is open (site sessions do not
  get the `telecomHub` live connection). Fine for a help chat; a live
  channel for site sessions is the right pattern if traffic grows.
- **Paid booking verified only up to Stripe.** No Stripe test key in the
  environment where it was built: the session creation, the webhook branch
  and `/confirmar` against a real Stripe session are untested. First thing to
  run once a test key exists.
- **No server-rendered HTML fallback yet** for the two blocks (W2's
  `registrarHtml` was not merged when this was written).

## 2026-10-18 — Published-site contrast and text size by CSS override (W2)
- **What:** `.sitio-lectura` in `src/index.css` repaints `text-slate-300/400` (and gray/zinc/neutral 400) as slate-600 and raises `text-[15px]` and `text-sm` paragraphs/cells to 16 px, inside the content of a published site only. It wins because it is unlayered CSS over Tailwind's utilities layer.
- **Why:** the evaluator counted 124–162 low-contrast elements per sheet, spread over blocks owned by W1, W4 and W5; one rule fixed all of them today without touching four teams' files.
- **Cost:** a block that *wants* a light grey on a published site cannot have it (a `hover:` colour on those elements is also overridden). The right fix is to stop using slate-300/400 for text in reading components; that is a grep-and-replace over ~30 files (about an hour now, more as blocks multiply). When that is done, delete the rule.
### 2026-10-18 — Order e-mail picks the seller's site by "exactly one active domain" (W5)
- `correosDelPedido` links to the seller's site only when they own exactly one active domain; with several it falls back to the main domain, because the order does not record which site the buyer was on. Right fix: store the checkout's return host on `pedidos` and link back there; ~30 min (column + webhook + e-mail).

## Shop shipping rule is shown, not counted (W5, 2026-10-18)
- `textoEnvioTienda` shows «Envío 4,99 €, gratis desde 50 €» when an offer has no `envio` of its own, but `totalOferta` and `ordenarOfertas` still treat that offer's shipping as unknown (counted as 0, sorted after known ones). Accepted because the order rule is the ethics code's and changing it deserves its own PR and test.
- Right fix: derive `envio_centimos` server-side from the shop rule and the price, flagged as derived, and let the cart use the same value. About 1 h today; grows with every place that reads `envio_centimos` (today 4).
- Update (W5, round 3 fix 1): the cart now counts the shop rule in each shop's total (`envioCompraTienda`, shared by the cart quote). The sheet's `totalOferta`/`ordenarOfertas` still do not; that half of the debt stands.

## Calendario Arte: no edit history (2026-11-04)
- ~~No edit history~~ — resolved 2026-11-05 with `calendario_arte_historial` (migration 0162), required once editing opened to anyone. It is its own table, not `entity_history`: snapshots are whole months, at most one per 10 minutes while editing.
- Open editing (2026-11-05): anonymous uploads go to the same `uploads/` disk as everything else, braked at 40 images per hour per IP but with no global cap and no sweep of images nobody references. If it gets abused: a daily global cap (~20 min) and a sweep of calendar uploads not referenced by any month or history row (~1 h).
- The day phrases, datos clave and iniciativa candidates are drafts produced by bots and were not verified one by one by a person; the «Una enseñanza cada día» principle is the checklist for that review before printing.
- Calendario Arte on phones (2026-11-05): in Chrome's mobile emulation the game lists in the 25 % box render larger than printed (text autosizing), despite `text-size-adjust: 100%` and the max-height trick in `CalendarioArte.tsx`. Print/PDF and desktop are correct. Not verified on a real Android/iOS device; if it shows there, render the sheet as a fixed-size layer (e.g. `zoom` instead of `transform: scale`) — ~1 h.

## Aeromóvil Gota (2026-11-05)
- Geometry duplicated in TS (viewer, drawings) and Python (STEP). A change in one without the other makes the STEP disagree with the drawings. Unifying means running the TS model server-side to emit the section points the script lofts (~3 h), or porting the STEP build to opencascade.js in the browser (~1-2 days, ~10 MB of wasm).
- Hex colours for 3D materials and drawing canvases live in `src/components/aeromovil/` (Visor3D, planos), not as tokens: they are material and print colours, not UI. ~20 values.
- The published STEP/STL are for the default parameters only; changing a default in `geometria.ts` requires re-running the script and replacing `public/aeromovil/*.zip` (5.7 MB + 2.4 MB in the repo).
- Performance estimates (Cd, energy, solar, beam stress) are first-order formulas, labelled as estimates on screen. Replace with CFD and FEA results when stage 1 of the plan is done.

## Arquitectura (2026-11-05)
- Two DXF writers now exist: `src/components/aeromovil/planos.ts` (mm, entities only) and `src/components/arquitectura/exportar.ts` (R12 with layer table, metres). Rule of two: lift one `src/utils/dxf.ts` both use — ~30 min today, more with a third.
- Hex colours for 3D materials and plan layers live in `src/components/arquitectura/paleta.ts` (~60 values), same precedent as `juego/` and `aeromovil/`: material and print colours, not UI tokens.
- The building programme (m², functions per scale) is the design sheet's proposal, shown as orientative; it is not an architectural brief. City size follows the ring rule literally (≈28 km across with the defaults); the "Separación" and "Radio de la comunidad" sliders are the levers.
- `detalle: ciudad` draws ~240 000 instanced trees; fine on a desktop GPU, heavy on phones. If phones need the whole city, add distance-based LOD (~2 h).
- Other velomobiles (2026-11-05): the AeroRider and Quatrevelo curves are a generic teardrop fitted to published length/width/height/wheelbase, not traced from drawings; the Quatrevelo wheelbase and tracks are estimates. The photo cutter only works on plain backgrounds (corner colour + threshold); busy photos need manual masking (~2 h for a brush tool) or a segmentation model (~1 day, ~20 MB in the browser). Catalog entries are code, so adding one is a PR, not a click; move them to the table if Eugenio wants to curate them himself (~30 min).
- Chopper bar (2026-11-05): the viewer draws the bar straight ahead; it does not turn with the front wheel when «Simular curva» is on. The fairing check rotates it ±15°, but nobody sees the swing. Animating it with the fork: ~30 min.
- Curved tubes in the STEP are overlapping straight segments (16 per tube), not a swept spline: good for looking and for printing a template, not for a CAM bender. A real swept tube: ~1 h, with the risk of OCC sweep failures on tight bends.
- /arquitectura animation (2026-11-05): agents do not see each other, do not stop at the roundabout or at crossings, and open lanes restart from their beginning (a car vanishes at the community edge and reappears at the other). Linking routes into a graph with turns is ~half a day if it is ever needed.
- /arquitectura: the per-scale services in the pop-up for nest and family (`servicios.ts`) are my proposal, not from sheet J; community/village/city reuse sheet J. Eugenio should read them once.

## Aeromóvil 1 (2026-11-06)
- Component costs and supplier links in `src/components/aeromovil/componentes.ts` are November-2026 estimates typed by hand from public catalogues (Twizy spares, Motenergy, BloombergNEF pack prices ×3 for a prototype). Nobody asked a supplier. A price changes without the code knowing; moving the catalogue to a table Eugenio can edit is ~1 h, and a yearly check of the links is the cheaper fix.
- Choosing an alternative patches parameters (e.g. `mMotor: 8`); moving the same slider afterwards keeps the alternative marked while the number no longer matches it. Clearing `variantes[id]` when its sliders move: ~20 min.
- The A1 STEP is ~90 thickened B-spline patches (22 MB raw) instead of one lofted skin; opens fine but is heavy to edit. Lofting the exported `cuadernas` in the script: ~2 h.
- Elliptical wheel-arch edges are cell-stepped in the viewer (refined to ~1 cm) and in the STEP; the band edge is mesh-aligned. Exact trimming of the arches: a per-cell polygon clip, ~2 h.
- Steering lock is 22° (turning circle ≈ 9 m) so the steered, compressed tyre clears the arch lip by ≥ 2 cm; the Twizy's lock is larger. A wider nose plan or a deeper wheel well would allow more.
- The Gota keeps its hand-written CadQuery script (`aeromovil_cad.py`); the A1 uses the exported-geometry script. Two export paths until the Gota is ported to `cad.ts` (~1 h).
- Mannequin head clearance to the canopy is 12 cm at the default; the SZEmission's pilot sits lower in a tighter cockpit. Lowering the hip (battery module under the seat is 16 cm thick) would need the second module to grow: a slider for the under-seat module thickness, ~30 min.
- Garage models share skin helpers through `apteraPiel.ts`/`apteraDetalle.ts` (AeroRider, SZEmission, and since 2026-11-09 `referencias.ts`): a change made for the Aptera moves three other cars. Moving `estacion`, `piel`, `barrido`, `torno` and friends to a neutral `garaje/piel.ts`: ~20 min, cheaper before a fourth model imports them.
- `VehiculoGaraje` only carries mass and seats inside `aero`, which exists only with a published Cd; the AeroRider puts its 72 kg and one seat in the `fuente` text instead, and the Jaguar's ~862 kg is not used at all. Moving `masaVacio`/`plazas` up to the vehicle: ~15 min plus the tunnel's reads.
- Wind tunnel overlays set `isLine2 = true` on their meshes so the viewer's GTAOPass skips them (otherwise the translucent wake rendered as a black band). It works because GTAOPass happens to skip Line2; a proper fix is a render layer excluded from the AO pass, ~30 min in `Visor3D.tsx`.
- The tunnel's dense LU tops out around 3,000 panels (high mesh ≈ 2.5 s per car). A fast multipole or iterative solver would allow finer meshes: about a day.
- `scripts/tunel-pruebas.ts` is not run in CI; the stored calibration can go stale silently when a garage silhouette changes. Adding it to the deploy workflow: ~15 min (it takes ~10 s).
- The «calculado» tag on an improvement option means its direction was checked on the default A1 and Gota on 2026-11-09 (`tunel/explicaciones.ts`). No script re-checks it, so a later change to the defaults or the tunnel can flip a direction while the tag still says «calculado». Adding the check to `scripts/tunel-pruebas.ts` (one «Probar» per option on each default design, with the sign asserted) costs ~45 min plus ~30 s of run time.
- The «El aire empieza a frenarse» point is the last speed maximum that reaches 90 % of the highest one. It can jump by a metre for a 0.6 % change in Cd. A smoother rule, such as the start of the longest adverse stretch, takes ~30 min in `tunel/calculo.ts`.
- In the all-cars «Cd y consumo» view the car labels overlap each other (e.g. the Twizy's covers the XL1's). The tunnel's screen-space label layout (`tunelViento.ts`) only runs with the tunnel on. Running the same pass for the consumption labels: ~30 min in `Visor3D.tsx`.
- The Cuadriciclo Bala is a fixed garage model, not an editor design: no sliders, no «Probar», no tilting lateral wheels (the Gota's lean in curves). Turning it into a parametric family is days of work in `geometria*.ts`.
- The wind tunnel's improvement options carry their own copy of the slider labels, sections and ranges (`A1`, `GOTA` in `tunel/explicaciones.ts`), taken from `src/pages/Aeromovil.tsx`. A renamed slider keeps its old name in the tunnel. Exporting one slider table from a shared module and reading it in both places: ~40 min; a text check in `scripts/tunel-pruebas.ts` that every copied label still appears in the page: ~15 min.
- `garaje/balaModelo.ts` keeps the shape being built in module variables (`F`, `L`) for one synchronous build, so it is not reentrant. Passing a context through ~15 functions: ~1 h today.
- The A1 and Gota slider tables in `tunel/explicaciones.ts` are still copies of the page, while the Bala's reads `DESLIZADORES_BALA`. Doing the same for the other two: ~1–2 h (their sliders are JSX in `Aeromovil.tsx`).
- The editor's slider widget recentres on the default value and cuts the longer side of an asymmetric range, so the range in the code is not always the range on screen. The Bala's ranges were made symmetric to match. Making the widget honour `min`/`max`: ~30 min, plus a check of every A1/Gota slider.
- The Bala has no chassis, motor, battery or suspension design: no mass, no consumption, no STEP and no planos.
- The consciousness map (`/conciencia`) carries its colours as data: `PALETA` and every node and arrow in `src/data/concienciaMapa.ts`, plus the night-sky paint in `MapaSintergico.tsx` (`NOCHE`, `TINTA`, `HALO`, gradient stops). These are the picture's colours, chosen per concept by whoever edits, so they cannot be Tailwind tokens. The page chrome itself uses no hex. If a token set for «artwork» colours ever exists, moving the eight night-sky constants: ~10 min.
- `/conciencia` draws text in SVG and wraps it by an estimated glyph width (`EM` 0.53 for Josefin Sans, `EM_TITULO` 0.68 for Cinzel in `geometria.ts`). Long words in a narrow concept can still overflow by a few units. Measuring with `getComputedTextLength` after the fonts load: ~45 min. The PNG export cannot load web fonts (an SVG drawn as an image), so it uses system serif/sans; embedding the two fonts as base64 in the export: ~30 min.
- `/conciencia` walkthroughs (`Animacion.tsx`) find concepts by fixed ids (`persona-a`, `vibra`, `hipercampo`…). If someone renames or deletes one in the editor, that piece of the animation silently stops drawing. A small «this concept drives an animation» lock or warning in the panel: ~30 min.
- Migration 0181 hard-codes production ids of the luzhumanidad.com projects table (read 2026-11-10). It is guarded and idempotent, but any future «add a project to a site» need should get an admin endpoint instead of SQL: ~1 h.
- **Triciclo Bala frame of reference**: computed in the Cuadriciclo's frame (x = 0 is the Cuadriciclo's front wheel, not the Triciclo's front axle). Sliders shift for display; «Superponer» and the garage alignment use x = 0, i.e. 0.30 m ahead of the Triciclo's real axle. Fix: translate the whole model by `tEjeDel` (the hand-placed cockpit coordinates in balaPiezas.ts must go through `F.X`): ~2 h now.
- **Triciclo Bala Cd is optimistic**: the tunnel sees pods, arms, fin and rear spat only as «wheel in a pod» exposure; consumption and range inherit that. The spat changes nothing in the tunnel.
- **Triciclo Bala rollover and frame checks are static and simplified**: rigid-body static stability factor; only the two rails as a beam (×2.5 dynamic factor, as the A1). The 0.9 / 1.05 g thresholds are an engineering choice, not a norm.
- **Triciclo Bala steering drawn half-way**: pods and wheels turn; uprights and tie rods stay straight-ahead.
- **Phone framing** of the 3D view crops the Bala-family vehicles at 390 px wide (the Cuadriciclo did it before the Triciclo).

### 2026-11-10 — Triciclo Bala round two

- **Triciclo battery placement is a fill order of boxes, not a packaging solver.** Five fixed-shape modules filled in order; what does not fit is not drawn but its mass is counted at the drawn modules' centroid. A proper layout (cells as a volume in the body, minus occupants and frame) would be ~1 day; until then the "cabe en su sitio" check is the truth.
- **Hub-motor power limit per wheel is a rough table** (`RUEDAS_TRICICLO.kWBuje`), and there is no swing-arm/belt drive option. Adding it is a drive selector, a motor box on the swing arm and its mass; ~3 h.
- **The solar panel and frames are overlays over glass that is still there underneath.** Areas are subtracted analytically, but the glass mesh under them is still built and drawn (hidden). Cutting the glass to the window outlines is alternative (b) in DECISIONS; ~1 day, worth it if windows must open on their own.
- **Car tyres keep the moped rolling resistance (0.011)** in the consumption estimate; a car tyre is closer to 0.008–0.009.
- **Pod width for car tyres** is a heuristic (1.8 × the extra half-width), giving 33–35 cm wide pods at 15″; no aerodynamic check of the wider pods (the tunnel sees pods only as faired wheels).
- **The 3D view does not zoom out for long Triciclos**: at the 5.40 m extreme of «Largo total» the default 3/4 framing crops the car. The camera distance should follow the vehicle's length; ~30 min.
- The loan contract's wording lives in code (`src/components/bloquesDatos/prestamo/contrato.ts`): a lawyer's change to a clause needs a deploy. The block already lets the publisher set every term that varies per loan. Moving the clause text into an editable template: ~3 h, plus deciding how a template change is versioned against the hashes already signed.
- The loan form's anti-abuse brakes (`Freno` in `src/server/prestamos.ts`) live in memory: they reset on every deploy and are per process. Same debt as the site forms; a table-backed limiter: ~1 h for both.
- Signed loans hold ID numbers, IBANs and addresses, and they travel in the nightly backup. «Borrar sus datos» wipes the row and the files on the server, but a copy of the deleted data survives in older backups until they rotate out (`deploy/copias/copias.sh`: monthly copies, `COPIAS_MESES`, 6 by default and set outside the repo). The privacy text (`textoDatos`) says «unos meses» and deliberately gives no number. Encrypting those columns with a key kept outside the backup: ~half a day.

- The Aeromóvil and consciousness mailboxes still have their own tables. Moving them into `buzon_proyectos` (data copy plus pointing two components at `/api/buzon/:proyecto`): ~1 h.
- Migration 0184 repeats 0181's hard-coded luzhumanidad.com project ids. A third project should get the admin endpoint noted above instead of a third migration.
- `/modelo-socioeconomico` computes today's tax burden with fixed 2026 rules (contribution rates, Madrid and state IRPF scales, ≈ 12 % indirect taxes) in `src/data/modeloSocioeconomico.ts`. When the rules change, the comparison goes stale silently. Pointing to an official calculator or a yearly check: ~20 min a year.
- The scheme exists twice: `EsquemaFlujos` (SVG, wraps text by character count) for tablets and desktops, `EsquemaVertical` (HTML list) for phones. A change to the flows has to be made in both; deriving both from one description of the flows: ~2 h.

### 2026-11-11 — Observatorio de Polarización shipped as a framed static HTML document
The observatory is one self-contained HTML file (`public/observatorio-polarizacion/index.html`, ~190 KB, inline CSS/JS, Google Fonts) framed by `ObservatorioPolarizacion.tsx`, not React components like the socio-economic model. Chosen because it was built and evaluated as a standalone document. Cost: it does not share the platform's UI primitives, tokens or translations, and its text is invisible to the site's search and SEO except for the page blocks. Porting it to components is roughly a day; worth it only if it must be translated or edited from the platform.

### 2026-11-11 — Triciclo Bala round three: shortcuts
- The rigid lift is threaded by hand: every consumer of `F.dSuelo` that means "on the floor" adds `F.elevar`. There are 10 sites today, in `balaMedidas`, `balaPiezas`, `balaModelo` and `geometriaTriciclo`. A new part placed "on the floor" that forgets it will float 19 cm low at 35 cm clearance, and no script catches that. Folding the lift into one helper (`F.piso(y)`) is about 30 min today and grows with every part.
- The wind tunnel still treats the rear wheel as `dentro` (inside the tail). Above 15.8 cm more of it shows below the tail, so the Cd there is somewhat optimistic. Modelling the exposed fraction is about 1 h in `tunel/nuestro.ts` plus recalibration.
- Seat dimensions, the car-seat mass factors (1.5× and 1.2× the saddle slider) and the minimums `ANCHO_FILAS`, `ALTO_FILAS` and `CUPULA_TRAS_FILA3` are measured on this model with the default rows. They are constants, not solved, so moving other sliders can still turn a check red (it says so).
- The explanation texts in `explicaciones/triciclo.ts` quote default-design numbers: 0.82 g at 35 cm, about 850 → 1400 L and +300 L for the boot, about 4.4 m long. They live in the model. If the defaults change, grep for them.
- The boot volume is computed four times per calculation (every state, about 4 × 5 ms). Caching it on the model is cheap if it ever shows in a profile.

### 2026-11-11 — Bala de cuatro ruedas: shortcuts
- **The frame is not extended to the rear arms.** With two rear wheels the tube frame is the Triciclo's: rails to the swing-arm pivot and the shock tower. The rear pods' arms meet the tail skin at the rear axle, about 0.5 m behind the frame's last tube. On a real car they need a rear subframe or a cross tube there. Its mass is not counted, and the boot does not subtract it. Drawing a rear cradle like the front one is about 1 h, plus range checks across tail shapes.
- **No new mass for the second motor.** `tMMotor` keeps the stored value: «mismas medidas». The default 13 kg sits near the bottom of the two-motor range (10.5–25 kg at 10 kW). Keeping its place in the one-motor range would give about 18.9 kg. Whether the team design should carry that is a product call: the migration can set it.
- **Controller and traction.** One controller (`tMInversor`) is assumed to drive both motors. The 0–50 km/h traction limit keeps the Triciclo's 40 % of the weight on the driven wheels. Both are rough.
- **The rear pods carry the front ones' amber indicator strip.** It reads as a side marker. The lens is not drawn differently at the rear.
- **The tunnel sees the rear pods only as two more `carenado` wheels**, as it does the front ones. Their arms, which are longer at the rear (narrow tail, 1.80 m track), are not shapes in the tunnel. The real Cd will be somewhat higher than 0.157.
- **`viaTraseraMinima` keeps a single-entry cache** keyed on the shape's measures, because `rangoTriciclo` is called on every slider read. A new body field that changes the tail must be added to its key, or the minimum goes stale.

### 2026-11-12 — Aptera doors and boot: shortcuts
- **Panels are shells.** Doors and hatch are a painted skin with a dark lining on the back faces; they have no thickness, inner trim, hinges, gas struts, handles or seals. From the side an open door is a sheet. Adding a 2–3 cm return along the edges and two struts is about 2 h.
- **The opening has no jamb.** The cut is hidden by a flat 4 cm dark frame on the fixed skin, not a modelled door aperture with depth. Fine at garage distances; close up it reads as a painted frame.
- **Hinge lines and angles are estimates** from photos with the doors open (Gamma in the desert, Launch Edition render from the front, a 2020 render with the hatch up). Aptera publishes neither. The door check (`choque` sweep in the creator's scratch, every 5 % of the opening, every third vertex) finds no penetration of the fixed body or the pods; the two open doors do not meet. Round 2 replaced it with the evaluator's finer sweep, now `scripts/aptera-puertas.ts`.
- **`construir()` grew** from about 200 to about 270 ms in Node (door and hatch patches, the corner test on every skin cell). It runs once per garage change.
- **The cursor hint raycasts the whole car** every 120 ms while a mouse moves over the viewer with garage cars shown. A bounding-volume tree for garage meshes would make it free; not worth it until it shows in a profile.
- **`CUERPO` and `CARENADO` are exported** from `aptera.ts` only so a check script can read the shape.

### 2026-11-12 — Aptera round 2: shortcuts
- **Panels stand 4 mm proud** of the skin instead of the fixed skin being cut exactly along the door line. From very close the fixed skin's stepped edge can show inside an open opening, under the dark frame. An exact cut is about half a day.
- **`scripts/aptera-puertas.ts` imports `three-mesh-bvh`**, which reaches the repo only through `@react-three/drei`. If drei goes, the script needs it added as a dev dependency.
- **The phone card measures the page's toolbar** from the viewer's box (siblings anchored at the bottom). If the toolbar stops being a bottom-anchored sibling of the canvas, the card falls back to 8 px from the bottom and can cover it.
- **The interior is three flat dark planes** (two floors and a bulkhead). There are no trim panels, cargo walls or a sill.

### 2026-11-12 — Cuadriciclo Bala clásico: doors, hatch, pack, wheel, dashboard (shortcuts)
- **Door and hatch skins have zero thickness**: skin plus the dark inner pass, like the canopy. There is no door inner panel, and no seals, hinges or struts are drawn. Their masses are flat estimates: 3 kg for the doors, 2 kg for the hatch.
- **Swing checks are point samples**, not a mesh intersection.
  - Samples: 153 points on a door, 225 on the hatch, plus the mirror's extremes, each at 12 angles. A thin feature between samples could still touch.
  - The pods are checked with the wheels straight only.
- **The tunnel ignores the mirrors** and open doors, so the Cd with mirrors is optimistic.
- **The pack along the frame stops 2 cm short of the controller, at a fixed x (1.64 m)**, because the controller does not move. If the controller is ever made movable, `FIN_PAQUETE` must follow it.
- **Three rows with the pack under the pilot's seat leave no room for row 2's feet under that seat**, and the check goes red. The fixes are moving the pack back or lowering it. Nothing resolves this automatically.
- **The cut regions add about 100 rows near the doors and hatch**, and every door and hatch mesh is compacted (`compactar`).
  - Build time, measured in node on this machine while it was loaded: about 1.2 s with everything on, against 0.7 s without.
- **«Rodillas del piloto al volante» depends on where the feet are.** If the pack runs under the footboards, they rise and the knees meet the rim. The default pack starts 40 cm behind the front axle, behind the heels, so at the defaults it does not happen.

### 2026-11-12 — Cuadriciclo Bala clásico round 2: shortcuts
- **The tail panel without the Aptera hatch starts at a fixed t = 0.66.** The old boot lid's edge eases down to t = 0.62, so the panel should stay inside it, but nothing checks that: if the lid's band moves, the panel can hang past the lid when it opens.
- **The clear-entry check is one number**: the lowest point of the open door over a box beside the seat. It does not model a person getting in.
- **Off-default hinge settings can make the door swing through the body.** Examples: the hinge-angle slider at −12° (2.0 cm on the real clásico), or the hinge halfway up the pillar (0.5 cm). The check goes red, but the door is not stopped. The right fix is a door stop that tells an edge graze at the start of the swing apart from a real collision. The first try at a stop could not tell them apart, and held a grazing door at 2°.
- **The controller moves with the pack**, behind it, and its old fixed place under the passenger is used only without the pack.

### 2026-11-12 — Garage: Model Y and our designs (shortcuts)
- **The garage registry is module-level mutable state** (`garaje/registro.ts`). It works because the page registers a design during render, before the viewer's effect reads it. A second viewer on the same page would share it. Moving it into React state is about 1 hour today (a prop through Visor3D and its 8 lookup sites).
- **Our designs are not in the tunnel, «Superponer» or the garage map** (they do get the «Cd y consumo» label). They have no `envolvente`. Adding one from `envolventeModelo` (tunel/nuestro.ts) is ~30 min. Superponer would also need a legend entry.
- **A design in the garage is a snapshot of what was saved when the list loaded.** If someone saves a new version, the garage shows the old one until the page reloads.
- **Model Y: drawn without photos.** The overhangs, the side-view lines and the position of the light bars are estimates from the figures and written descriptions. A pass against real side, front and rear photos with solved cameras (as for the Aptera and the XL1) is the next step.

### 2026-11-12 — Cuadriciclo Bala clásico round 3 (body): shortcuts
- **The door/hatch collision checks cost ~0.25 s per calculation** with the hatch on (13 × 25 positions per leaf, point clouds in a hash grid). They run on the main thread with the other checks. Moving the check list to the tunnel's worker is the fix (~2 h now, more once more checks depend on it).
- **The tunnel does not see the headlamp, the mirrors or the fin**, so «Sin aleta» and the headlamp do not change the Cd shown.
- **The flat tail's Cd rise is the tunnel's superellipse sections' reading** of a wide, thin tail; a real truncated (Kamm) tail behaves differently. Same caveat as every tunnel figure.
- **The hinge knuckles are drawn, not modelled:** their mass is in «Montantes B y C: refuerzos…» (2.0 kg, estimate). There is no door stop, as for the front door.
- **Pilot's view and mirror visibility** have no check in this model; the belt-line slider moves the glass edge and the mirrors with it, but nothing measures what the driver sees.

### 2026-11-12 — Cuadriciclo Bala clásico round 3 interior: shortcuts
- **The running-gear masses are rules of thumb fitted through three vehicle classes** (`masaEsquina`, `masaFreno`), not parts from a catalogue. They follow the static load only: no braking or cornering load case. A real sizing would pick a shock, a disc and a caliper from datasheets for the design mass and 120 km/h.
- **Moped tyre load ratings are approximate** (150-170 kg, load index 41-46). The size alone does not fix the index.
- **The frame check is still one beam of two rails.** Torsion, the body's share and the crash case are not modelled. Adding the battery made it honest about the vertical load only.
- **The rear cradle is not subtracted from the boot volume.** Its tubes cross the boot at the rear axle; the boot still counts that space as free (a few litres).
- **The bucket's passenger posture is a fixed spread** (feet 31 cm, knees 33 cm off the centre line, closing in only where the body is too narrow). A shorter or taller passenger does not change it.
- **`paqueteCabe` tests the box at its four corners per station.** A belly that bulges between them could still touch; the in-body check samples the same corners.
## 2026-11-13 — Reference silhouettes left without a section

Removing «Otros velomóviles» leaves the comparison ghost (`referencia`/`modoRef` state, `TablaComparacion`, `Referencia` in `referencias.ts`) with no way in, and `GET/POST/DELETE /api/aeromovil/referencias` plus the `aeromovil_referencias` table with no screen. Kept on purpose for this change (removal was the ask, not a refactor); deleting the ghost branch is about 1 h now. The table's rows, if any, are untouched.

### 2026-11-13 — Cuadriciclo Bala clásico round 4: shortcuts
- **The rear door's 60 cm floor is a rule of thumb** (bucket cushion 52 cm plus room to bend). No ergonomic study, no standard, no ingress simulation with the manikin.
- **The roof frame's width is measured from the rail line**, so the visible dark strip between the side window and the panel is the frame plus the lower half of the rail band (about 2 cm more). Measuring from the glass edge would need the band's varying width inside `ventanasDe`.
- **Under a very low roof only two parts follow it** (column support, dashboard). The handlebar, the steering wheel's reach and the door hinges do not adapt; the checks say so in red. A real low-roof variant would need the seats and the steering to be redesigned.
- **The body colour applies to the paint and accent materials only**: the stripes, the red details, the frit and the interior keep their colours. Garage designs in a non-default colour clone 8 materials each, and nothing disposes them when the design leaves the garage (a few kB of GPU state per design).
- **`Pforma` (Aeromovil.tsx) compares every key shallowly on each change of P** to decide whether only colour changed. That is cheap today (about 300 keys), but it is one more place to remember if a key ever holds a nested object that is rebuilt on each edit.
## 2026-11-13 — Garage as design browser: shortcuts

- **Every saved design is built in full and kept in memory** (template + one clone on screen). Measured with 7 designs + 3 reference cars: ~2.4 M triangles, JS heap ~170 MB (headless SwiftShader). No level of detail: `construirDisenoGaraje` with `'rapida'` for the Bala family would roughly halve both; a cap on how many are built is the other option. ~1 h either way.
- **A design's place is recomputed from the list order on every change**, and the active one's length moves the row while a slider is dragged (the neighbours slide). A fixed slot per design would avoid it; ~1 h.
- **The tunnel and «Superponer» still ignore our garage designs** (as before): only the reference cars and the active design go through them.
- **`window.__visorAeromovil`** is exposed on the dev server only (`import.meta.env.DEV`), so the browser checks can find cars on screen.
- **The old key `aeromovil_garaje_disenos_v1`** (positions of «Mis diseños», PR #1031) is no longer read and stays in browsers that had it.


### 2026-11-13 — Cuadriciclo Bala clásico, the smooth body: shortcuts
- **The deck zones find the canopy glass's ends with a copy of `contornoCupula`'s crossing** (inside `crearForma`, on the plain top line, because the shape cannot call the outline that is computed from it). If the crossing's brackets in `balaMedidas.ts` change, change the copy too; both carry a comment.
- **The hatch's side edge on the deck is set by wrapping `porton.tLo` in `geometriaTriciclo.ts`**, not inside `portonDe`, because `balaPuertas.ts` was being changed by another agent the same day. Moving it into `portonDe` (an option `borde`) is ~15 min once that work has merged.
- **The guarantee is a construction plus a sampling script**, not a proof checked by a machine: `bala-cola-lisa.ts` covers each related slider at both ends, both ends together, 40 pairs and 40 random combinations. A combination it does not sample is covered by the construction only.
- **The widest point's cap on the decks (`LAMBDA_LISA`) is a smooth minimum**, so it lowers the widest point by up to about 0.3 % even where it does not bind (in the smooth body only).
- **The nose's underside has no guide line.** The hood and the tail's top and belly do; under the nose the plain cap closes onto the edge's bottom (it is monotone, but not checked by the script).
- **The light bar is a ribbon on the skin**: the tunnel does not see it, as it does not see the round lamp or the mirrors.
- **The tunnel's reading of the trailing edge is sensitive**: on the proposed clásico a 3, 4 and 5 cm edge give Cd 0.2159, 0.2147 and 0.2130; with the edge's centre at 0.62 m instead of 0.59 (a value tried on the way), 3 cm gave 0.2265 against 0.2130 for 4 cm. The tunnel reads the body through superellipse sections every 5 cm; a real blade tail needs a finer model before any number this close is trusted. Constants unchanged, by decision (2026-11-12).
## 2026-11-13 — Garage drag and rename: shortcuts

- **Dragged places are per browser** (`localStorage`), not shared: Eugenio's phone and computer each have their own garage arrangement.
- **A dragged place is absolute in the rows' frame.** When a design is added before it in the list, the cars in the row move along and a dragged car does not, so they can end up overlapping. There is no overlap check on drop.
- **The drag snaps to 5 cm and has no grid or alignment guides**; «Volver a su fila» is the way back to a tidy row.
## 2026-11-15 — Cornering circuit: shortcuts

- **Quasi-steady rigid body.** No suspension roll, tyre deflection, load-transfer dynamics, transients, combined braking-cornering grip, banking or aero. A 15 % reserve stands in for compliance. A transient model (chicane, tilt actuator lag) would need a 3-4 DOF model like Rajamani et al. 2003.
- **CdG heights of the table cars are estimated** (35 % of height). The Smera's tilt is 25° per Wikipedia/Caradisiac; auto123's prototype sheet says 20°.
- **The «apurar» lap uses the same longitudinal limits for every car** (accelerate min(2.5 m/s², 0.5·μ·g), brake 0.7·μ·g), not each car's power: lap times compare cornering only.
- **Editor designs other than the Triciclo/Cuadriciclo have no CdG**: the circuit estimates it (35 % of height, equal load per wheel) until those families compute one. The Bala has no masses and is not offered.
- **Recharts colours are `var(--color-…)` strings** that exist only because the same colours are used as classes in the legend swatches (Tailwind 4 emits only used variables). Removing a swatch class could silently blank a line; a shared chart palette in `src/components/ui/` would fix it (~30 min).
## 2026-11-15 — Cuadriciclo Basculante: shortcuts

- **No click-to-sheet components, no drawings (Planos) and no STEP**: STL only, as the Bala family. Cost to add the plan sheets: the skin is sections, so `planos.ts` could cut it (~half a day).
- **Rigid-body tilt**: the lean is drawn and checked at its maximum and at rest; no tilt-actuator dynamics, no suspension roll; the steering follows the lean in «Bascular» only for show (35 % of full lock at full lean).
- **The rear wheel arches are cells left out of the skin**, their stepped edge hidden by a rubber trim, and a black half-cylinder liner inside: not a real wheel-well surface (STL of the body has those holes).
- **The tunnel's «Probar» options do not know the `q…` sliders**: for this family the explanations show without «Probar» (`tunel/explicaciones.ts`).
- **Materials and helpers come from Visor3D through `ayudasVisor`** (an object of functions): a cheap seam, but the builder depends on the viewer's helper signatures. Moving those helpers to a module of their own (~1 h) would let both import them.
- **The shape grid is fixed at ~1 cm along the car**: fine for the viewer (≈60 ms), coarse for a mould.
- **Default turning radius 6,5 m** (pods steer with the wheels in a narrow nose). A wider front track or shorter fairings trade width or drag for it; noted, not solved.

### 2026-11-15 — Smooth body, the egg fix: shortcuts
- **The windscreen-to-hood join is not guaranteed.** The blend from the canopy's section into the hood's deck (`LARGO_MEZCLA`, main's code) shows sub-millimetre ripples in many cases. Some slider combinations make bumps of 5–38 mm on the deck edge's line, and creases of up to 1.3°. `bala-cola-lisa` reports these as 44 AVISO lines out of 152 cases, not as failures. The front is identical to main, to 0.0000 mm, on 89 cases of the clásico and 11 of his design. A fix needs its own round: the two crown fades tried here made it worse (see the decisions log).
- **The crest is "the rearmost point within 2 mm of the top"**, a threshold rather than a property of the shape. A long flat roof that dips by 2.1 mm is cut there.
- **A very short canopy keeps a little of the egg.** When the crest is within 0.60 m of the windscreen's start, the rear deck starts 0.60 m back from it, and the canopy's own section stays between the crest and there. The check starts where the deck does, so it does not see that stretch.
- **The Cd cost of removing the egg is a tunnel reading on a part of the body the tunnel reads poorly.** On his design the wake term varies by 0.017 across `tCaida` with no clear trend. See the 2026-11-13 note on the trailing edge.


## 2026-11-15 — Garage Smera and EQXX: shortcuts

- **Both bodies were modelled without looking at a single photo** (image hosts are blocked from the build environment). Proportions follow the published figures; every line, the Smera's mudguards and linkage, and the EQXX's tracks and overhangs are estimates written down in `smeraForma.ts` / `eqxxForma.ts`. A pass with photos would change the shapes, not the figures.
- **The Smera does not steer and its tilt is a toy animation**: the same lean on both axles, no steering, no suspension travel. The cornering simulation must read `SMERA_DINAMICA`, not the mesh. Its centre of gravity (0.48 m kerb, 0.55 m with a driver) is an estimate; its tyres (145/70 R14) come from auto123.com via the circuit's table, a page this branch did not fetch.
- **The Smera has no `aero`** (no published Cd), so it is out of «Cd y consumo» and the tunnel shows only its own estimate.
- **`tesla3` and `caterham7` are still grey placeholder boxes** (4.0 × 1.8 × 1.4 m, hidden by default but listed as reference cars), and they now sit in the size order by that invented 4.0 m. The Model 3 is not modelled. 20 minutes to drop them from the list today; a real Model 3 is a Model Y-sized job.
- **The EQXX's tunnel estimate is 16 % high** (0.197 against 0.170). Not tuned: shaping a reference car to agree with the tunnel would hide the method's error, and it stays out of the fit.

## 2026-11-15 — `/vision` content is static JS, not data

- The 12-sector vision site (`public/vision/`) keeps all its content in two JS files, so editing a reto or a proyecto means a commit and a deploy; nobody can edit it from the platform and its text is invisible to the site search. Moving it to a table (sector, pillar, item, source) with an admin editor is about a day today; it gets worse with every sector filled in by hand. Worth doing once Eugenio's team starts adding content themselves.
- Same caveat as every static page: the service worker caches each navigation as the `/` shell, so after visiting `/vision/` an offline launch of the app can open the vision site instead of the app. Pre-existing for `/observatorio-polarizacion/`; not fixed here.
- (2026-11-15) The sector artworks in `/vision` are fixed paths to the calendar's `mes-XX-d` design (the one marked for print). If Eugenio changes a month's illustration or favourite on `/calendario-arte`, `/vision` keeps the old picture: the calendar's choices live in the database (`calendario_arte_meses`), which a static page cannot read. Reading them through a public endpoint is about an hour.

## 2026-11-15 · Smera replica: cell-based cuts and a few aero-only pieces of the model

- **Cut edges.** The door, the windows and the wheel-well openings are cut on the skin's cells. Their steps are hidden by 6.5 mm trims, but on the open door and on the nose between the wells some still show. The fix is a door and well patch with its own grid, mapped to the outline: about a day.
- **Battery.** The replica's battery is 3 kWh, which is what fits in the generic battery boxes with the Smera's high floor and upright seats. The real car carried 9–10 kWh under the driver's seat. The fix is a dedicated under-seat box with a raised cushion: about 2 hours.
- **Unused aero fields.** `DimForma` still carries the aero body's fields when a `perfil` is given (`xCaida`, `curvaCola`…). They are ignored there.
- **Upper section.** The front-view width at 1.04 m is 7 cm too wide: the upper half is still a superellipse, and the real glass has tumblehome.

## 2026-11-15 · Elbows are kept inside by the viewer, not checked by the model

- `PuntosOcupante.codoZ` comes from sampling the body's half-width around the arms. The viewer then bends the elbow down until it fits. Nothing in the basculante checks looks at the arms, so a design whose arms cannot fit at all still shows green.
- The right shape is an «Brazos dentro» check, using the same elbow the viewer draws. That needs the elbow solver (`articulacion`, now in Visor3D) moved to `geometria.ts`: about 1 hour.

## 2026-11-15 · The Bala clásico's lean is geometry only

- `tBascula` moves the pods on an ideal parallelogram whose arm length is the upper arm's (`ejeBascula`). The lower arm turns by whatever angle brings its outer end along, so the two arms are not a real four-bar linkage.
- The tilt actuator, its mass, and the lean in the rollover, mass and consumption figures are not modelled. Making the rollover lean-aware means adding the basculante family's `basculacion` block, about 2 hours.
- The viewer finds the pods, wheels and arms by name and by position (`inclinarBala`). A rename in balaPiezas.ts would silently stop them moving.

## 2026-11-15 · The diamond layout reuses the front pods as the laterals

- `tRuedas: 'rombo'` moves the Bala clásico's front pods (`X_LAT`, `tEjeLat`) back and adds a nose wheel at x = 0.
- **Simplifications in the numbers:**
  - The tail wheel does not steer, so the turning radius assumes it counter-steers.
  - The frame beam ignores the laterals' cross-member.
  - The nose wheel's swept width at full lock is an approximation: its width plus 0.7 × its diameter × sin(lock).
- **Battery.** The battery pack is assumed to run under the laterals' cross-member.
- **Steering in the viewer.** The fork turns as a group. The steering column is a fixed tube to the fork crown, with no joint drawn.

## 2026-11-15 · The plug-in hybrid has numbers but no parts

- `m.phev` adds masses at a fixed point ahead of the rear axle, and fuel figures from one combined efficiency. Nothing is drawn, and nothing checks that the engine, the planetary gear and the tank fit.
- Charge-sustaining mode is modelled as constant-speed cruising, with no engine on/off map.
- Drawing a box per part and adding `cajaDentro` checks: about 2 hours.
- (2026-11-16) `/vision` country models are static JSON baked into `public/vision/paises.js`; indicator values age (each says its year) and nothing flags a stale one. A yearly refresh job, or moving indicators to a table with a «last checked» date, is the fix; about a day either way.

## 2026-11-16 · The tilt system is sized by rules of thumb

- `basculacion.ts` sizes parts from one design moment, built from the static lean moment × margin, plus inertia.
- **Fixed assumptions:** efficiencies (55 % electric, 60 % pump), voltage (48 V), pressure (120 bar) and mass rules.
- **Not modelled:** the dynamic tilt controller, the lean in the rollover, consumption and range figures, and the pod-to-body clearance with the rods drawn.
- **Hidden coupling:** the hydraulic flow passes between parts through a number formatted inside a text line.
- **Next step:** a typed field for the flow, and a lean-aware rollover check. About 2 hours.
- (2026-11-16) Calendario Arte design 7 (`mes-05-g.py`) is a whole copy of design 6's script (`mes-05-f.py`, ~680 lines) that changes one call (`PR.bailarina(retrato=True)`), the same copy-per-design pattern as designs 5 and 6. Chosen so no published design can change by accident. Cost: a fix to the shared scene has to be made in each copy, now 3 for May. Making `mes-05-f.py` take a `--retrato` flag and dropping the copy is about 15 minutes today; it grows with every design that copies a script.

## 2026-11-16 · The hybrid is drawn, but its engine's place is fixed

- **Resolved:** the 2026-11-15 entry «The plug-in hybrid has numbers but no parts». The parts are drawn, checked and weighed where they are.
- **Engine position:** there is no slider for it. With three rows it collides with the shock tower and only a red check says so. A position slider (x, y), plus moving the tower, is about 2 hours.
- **Fuel model:**
  - Charge-sustaining is still constant-speed cruising with no on/off map.
  - The parallel part-load curve is one line, not a BSFC map: a real map per engine class would take about half a day.
  - The P2's load-point shifting is not modelled.
- **Drawn but not checked:** the chain, the half-shafts (four wheels) and the exhaust headers. Neither do they move with the suspension or the tilt. The half-shafts pass through the arm fairings without a cut-out.
- **Not in the CAD export or the planos.** `cad.ts` does not export the hybrid's parts: about 1 hour.
## 2026-11-16 · Two tail-width sliders for one idea

`tColaAncho` (smooth body) and `tColaPlanaAncho` (round body with a flat tail) both widen the tail through the same
`DimBala.colaAncho`. Kept apart so that no saved design changes (see 03_DECISIONS, same date). Merging them would need a
data migration that zeroes `tColaAncho` in every saved design without `tCubierta: 'lisa'`, then one slider shown with
either body: about 1 hour today (migration + `triciclo-disenos` check), more once designs multiply. No slider either for
where the full width starts (fixed at the body's widest point, x_ref −1.5): about 30 minutes to add one if asked.

## 2026-11-16 · Triciclo rows: one-off shortcuts
- **Old pack top kept as a ceiling.** `paqueteAntes` keeps the pre-2026-11-16 pack range alive only so saved designs build identically and the length/height do not jump. Two options: retire it with a one-time data migration of stored designs (about 1 h with a script against the API), or keep it.
- **Rows checked at one seat only.** The knee/foot/head checks use each row's outermost right place, plus the centre one for heads. The left side is a mirror. With three places, the centre passenger's feet are not checked separately. Checking every place: about 1 h.
- **Frame posts ignore the seats.** The frame's seat posts for row 2 stay at ±24.5 cm (±10 cm with one seat) whatever the seats. Row 3's stay at ±10 cm. Following each seat: about 30 min.



## 2026-11-16 · Garage preferences only per browser
The garage's per-car state (shown/hidden, removed, dragged place) lives in localStorage (`aeromovil_garaje_v5`, the designs' places key). Eugenio sees a different garage on his phone than on his desktop. Moving the three into one per-user JSON on the server (a column or a row in an existing per-user table, one GET + one PUT with `requireLevel`) is about 2 hours today, including merging what each browser already has.

## 2026-11-16 · Department mass totals computed in three places from the same grouping

The «Peso: todos los componentes» lists in `LadoTriciclo` (Aeromovil.tsx) and `LadoBasculante.tsx` still sum their
group totals inline; the top-bar tabs use `kgPorDepartamento` (PesosDepartamento.ts). All three call the same grouping
(`grupoPieza` / `PiezaMasaB.grupo`), so they agree today. Making both lists read from the helper: ~15 minutes, once
both files are free of other bots' claims.
## 2026-11-16 · Interior finish shortcuts

- **Door edges are stepped.** The door's part of the lining is chosen per 1 × 2 cm cell, so its edge follows the shut line in small steps instead of the exact curve. Clipping the band to the door outline: about 2 hours.
- **Floor ignores what pokes through.** The carpeted floor is one flat board on the rails; seat posts, the battery cradle and a battery pack along the frame go through it instead of having trimmed openings or a tunnel. About 3 hours.
- **Seats are re-textured, not re-shaped.** Stitching is a texture; the cushion shapes are the old ones (see 03_DECISIONS). Sculpted seats per layout: about 1 day.
- **Belts are not load-checked.** Belts anchor on the seats (as in the Vision Jet) but no check covers the seat-to-frame anchorage in a crash. About 2 hours for a first static check.
- **Interior materials are a module singleton** (`materialesInterior`), shared by every Visor3D instance; fine with one editor viewer, wrong if two editors ever show different finishes side by side. About 30 minutes to make it per viewer.

## 2026-11-16 · Catalogue figures are a snapshot

`catalogoTren.ts` holds figures copied by hand on 2026-11-16 with their source URLs; nobody re-checks them, and several sources are shop listings, not datasheets. Inboard motors are not drawn in 3D and their placement is not checked (the 3D still shows a hub motor). Re-verifying the 34 entries: ~2 h; drawing an inboard motor plus chain/gear: ~4 h.

## 2026-11-16 · Aeromóvil layout refactor: what was moved but not yet rewritten

The «ordenar» refactor (PRs #1081, #1082, #1084) only moved code. Still open, each a separate, verified rewrite:
- **Triciclo visibility rules live in the page component** (`LadoTriciclo.tsx`: `visible`, `hibridoVisible`, the `fichas`
  and `sels` filters). Moving them to `triciclo/campos.ts` beside each row: ≈40 lines, ~1 h with an old-vs-new filter
  comparison over every field × option combination. After it, a new slider touches no `.tsx` file.
- **The 60-case `mostrar` switch** (value text per field) also lives in `LadoTriciclo.tsx`: ≈70 lines to `triciclo/`, ~30 min.
- **Defaults are separate from the `FILAS` rows** (`triciclo/defecto.ts`): folding them in rewrites 150 rows, ~2 h,
  `triciclo-disenos` catches any slip.
- **`fmt` is defined 13 times** across the Aeromóvil files (one now in `controles.tsx`), `suave` 6 times: unifying is ~20 min
  but touches files other bots edit often.
- **The barrel exports more than before**: `geometriaTriciclo.ts` uses `export *`, so 49 formerly private helpers are now
  importable from it. Harmless today; an explicit export list is ~15 min if it ever matters.
- **Tail cap has two models blended by `gamma`** (balaForma.ts `tapa`, 2026-11-17): the old ogive cap and the guided,
  blended one, so the default Triciclo stays the garage body bit for bit. Moving the garage Bala to the new cap too and
  dropping the old one is ~1 h plus re-baselining bala-huella and two tunnel/disenos assertions.
- **The worst shoulder bend in the evaluator's sweep is 7.9° against an 8° limit** (a random design): the margin is thin;
  a new tail slider can tip it. Run `scripts/cola-continuidad.ts` after any tail/canopy change (~6 min).
- **Edge-line warnings in the tail (AVISO «arista» > 35°, ~18–28 cases per evaluator sweep, 2026-11-17)**: not fixed.
  The evaluator does not list the cases individually, and the ones seen are the flat tail's superellipse corners and
  the smooth body's thick trailing edge, both drawn on purpose. Listing them (a `--avisos` print) and deciding per
  family is ~1–2 h.
- **The canopy-to-panel navy collar is an overlay patch** (balaModelo.ts `cuelloPanel`), not part of the skin's frame
  band; it does not open with the canopy and its area is not in `marcoArea`. Folding it into `bandas` is ~1 h (the
  hatch split and the frame mesh read the same bands).
- **Seed 4242's worst shoulder bend is 7.9° (limit 8°)**, a smooth-body design with a very short canopy where the two
  deck blends meet head to head (only 60 cm between the windscreen's start and the deck's). Lengthening those blends
  means re-placing the deck zones: ~2 h, and it moves every smooth-body design.

## 2026-11-17 · Aerodynamic study: changes tried one at a time, pod estimates by hand (estudioaero)
- Each proposed change is computed alone; the gains do not add up when several are applied (the screen says so).
  Trying the best changes together at the end would be ≈ 1 h and +1–3 tunnel runs per study.
- The pods' own shape is outside the tunnel's silhouette, so «carenados grandes» and «cola de carenado corta» use
  order-of-magnitude formulas (Hoerner) in `reglas.ts`, not a computation. Adding the pods as extra bodies to the tunnel
  would make them computed, but it touches the method and therefore the calibration: a decision for Eugenio, ≈ 1 day.
- The A1 and Gota slider labels and ranges come from `tunel/explicaciones.ts` (`A1`, `GOTA`, now exported), still a
  copy of what their panels draw (third reader of that copy). Moving both panels to a table like `FILAS`: ≈ 2 h.

## 2026-11-17 · Kamm tail: what the tunnel cannot see

- **Base cavity and edge sharpness are not in the tunnel.** It sees the silhouette only, closes the cut with its own
  elliptical cap (0.6 × the smaller half-axis, ≤ 15 cm) and charges K_BASE 0.2 × the area behind separation. The cavity's
  −18 % is a literature estimate shown apart (garaje/kamm.ts). Making the tunnel take a per-body base-suction factor
  is ~3 h plus a recalibration Eugenio has to approve («tranqui con lo de los CD»).
- **The tunnel may favour short, steep pointed tails.** Rombo Bala's 63 cm tail closes ~35° on top yet the tunnel finds
  only 0.048 m² behind separation; a literature reading would separate it earlier. Cut tails of the same length then look
  worse by comparison. Checking the separation model against a published steep-tail case (Ahmed body 25°/35°) is ~4 h.
- **The cut is clamped 15 cm behind `cupFin`**, not behind the glass's real end (`contornoCupula`): crearForma does not
  know the canopy outline. On designs where the glass ends further back the clamp could be short; ~1 h to pass it in.
- **The base cavity is not checked against the parts inside the tail.** On the Rombo Bala with the tail cut at 40 % and
  a 6 cm cavity, an unnamed part of the «Suspensión» layer (rear, at x −3.009 m, the plate at −2.976) shows through the
  plate as a red disc inside the hollow. The cavity is drawn only; nothing reserves its volume. A check «hueco del culote
  libre» (sample the cavity's volume against the parts' boxes, as `dentroPiel` does for the skin) is ~1.5 h.
## 2026-11-17 · Section weights map parts to blocks by name

`masasSecciones.ts` assigns each part of the parts list to a side-panel block with a regex on its name, and recomputes
the frame's tube masses (same formula as `piezasBase`/`piezasBasculante`). Renaming a part silently moves it to
«sin desplegable» (visible, and `scripts/pesos-secciones.ts` still adds up). Proper fix: a `seccion` field on
`PiezaMasa`/`PiezaMasaB` set where the part is created, and the tube breakdown returned by the parts list itself:
≈ 2 h now (≈ 45 parts in 3 files), more as parts are added. The Gota's blocks (inline in `pages/Aeromovil.tsx`) and
the Basculante's (`LadoBasculante.tsx`) get their numbers from the helper already; see the changelog for which are shown.
- (2026-11-17, motores) The engine comparison's L/100 km per option changes the mass by the engine only, not by the
  connection whose mass follows the engine's kW in series/parallel (a few kg; < 1 % of the figure). Running the full
  model per option: ≈ 2 h plus a cache, and ~17 model builds per render.
- (2026-11-17, motores) The engine comparison table is 10 columns in a ~380 px side panel: it scrolls sideways (the
  name column stays fixed). On a phone the consumption and price columns need a swipe. A card layout per engine for
  narrow screens: ≈ 1 h. Prices exist for 11 of 19 engines/motors; the rest sell on request (≈ 2 h of asking shops).
- (2026-11-17, pending) Section weights not shown yet on the Gota (`pages/Aeromovil.tsx`, 3 blocks: «Chasis y ruedas»,
  «Asientos», «Carenado aerodinámico») and the Basculante (`basculante/LadoBasculante.tsx`, whose `ui.Bloque` type needs
  `peso`): the numbers already come from `seccionesGota`/`seccionesBasculante`; ≈ 20 min to wire both. Also: in a
  diamond Triciclo the nose wheel («Rueda delantera, freno y horquilla») falls into Carrocería in `grupoPieza`
  (`triciclo/masas.ts`, the name does not match `^Ruedas`), so the Carrocería tab is 10,7 kg too heavy and Rodaje too
  light on that layout; one regex, ≈ 5 min, changes those two tab totals on purpose.
- (2026-11-17) `src/components/aeromovil/CLAUDE.md`, «The weight of a section», last line is stale: the engine blocks
  DO show their weight now (`seccionDe` in `LadoTriciclo.tsx`; their parts are in `ComparadorMotores`), there is no
  `sinPeso`. Not fixed then because another agent held that file; 1 min.


- **Mixed-axle rolling resistance counts wheels, not load** (2026-11-17, `ruedas/catalogo.ts` `crrMezcla`): Σ nᵢ·Crrᵢ / Σ nᵢ
  as if every wheel carried the same load. Weighting by `cargasRueda` (Triciclo) and `repartoDel` (Basculante) is ~30 min.
- **Catalogue wheel masses are estimates** (a typical tyre of the size plus a rim of its class, anchored on three weighed
  rims); no tyre in the catalogue was weighed. Replacing them with manufacturer weights is ~1 h of searching.
- **The garage's drawing of a saved Triciclo design** (`construirDisenoGaraje`) still shows the old aero-cover wheel for a
  catalogue wheel: only the editor's builder re-dresses them. ~15 min.
- **The Triciclo's consumption note still says «rodadura 0,011 (neumático de ciclomotor)»** (`LadoTriciclo.tsx`, the line
  that prints `CRR`) when a catalogue wheel is chosen: the file was held by another bot and Eugenio asked to publish now.
  The numbers are right (`crrTriciclo`); only that sentence is stale. Fix: print `crrTriciclo(T)` and the sheet of each
  chosen wheel in «Ejes y ruedas», as `basculante/LadoBasculante.tsx` already does. ~15 min.
## 2026-11-17 · Garage aircraft: copied aerofoil helpers, no «aircraft» flag

- `garaje/autogiroModelo.ts` carries its own copy of `rejilla`/`perfil` (≈ 25 lines) that `garaje/visionJet.ts` also
  has privately. Moving both to `garaje/forma.ts` and importing: ≈ 15 min today, ≈ 30 min once a third aircraft copies
  them.
- Garage aircraft are recognised only by having no `envolvente`/`aero`; the consumption card still labels them «Cd sin
  publicar» instead of «aeronave, fuera del túnel». A `aeronave?: true` field in `garaje/tipos.ts` read by that card in
  `pages/Aeromovil.tsx`: ≈ 15 min (the page was claimed by another bot when this was written).
## 2026-11-17 · Masses and the hybrid's placement (masas)
- **Resolved**: 2026-11-16 «The hybrid is drawn, but its engine's place is fixed» (position sliders added; the seats of
  all three rows, the swing arm and the wheel's travel are checked). Not resolved: with three rows the engine still
  collides (≈ 10–12 cm with the tower, the arm and row 3) because there is no room behind row 3; moving the shock tower
  is a frame change, ≈ 3 h.
- **The hub and central electric motors are not placeable**: a hub motor lives in the wheel; a catalogue «central»
  motor is still not drawn and its mass counts at the rear axle. Drawing and placing it like the petrol engine: ≈ 2 h.
- **The nose wheel's fork (rombo) is a fixed 5 kg**, not sized by its load (it carries ≈ 170 kg on Rombo Bala): ≈ 20 min.
- **Dead branches**: `LadoBasculante.tsx` still has its `dep === 'proyecto'` blocks (weight, rollover, performance,
  all checks), unreachable since «Proyecto» is `LadoResumen.tsx` (the file was held by another bot): ≈ 15 min.
- **The Basculante's occupants count as one mass in «Masas»** (its results give the centre with them, not each seat):
  exposing its places as the Triciclo does, ≈ 30 min.
- **The engine search costs ≈ 15–20 ms per model build** with the hybrid on (300 places tried, memoised body widths).
  A coarser first pass would halve it: ≈ 30 min.
- **Engine still drawn upright**: a laid-down engine (cylinders forward, as on scooters) would be ≈ 15 cm lower;
  ≈ 2 h in `hibrido.ts`/`hibrido3d.ts`.
- **Pending, second step (≈ 20 min, code ready in the bot's patch)**: the six sliders `tMotX/Y/Z`, `tDepX/Y/Z` in
  `triciclo/campos.ts` + `defecto.ts` + their explanations + their `mostrar` in `LadoTriciclo.tsx` (those files were held
  by other bots). Until then `modelo.ts` reads the offsets if a design carries them (`mov`). Also pending: the unified
  centre-of-gravity sum inside `calcularTriciclo` (it still has its own identical `momento`), the «Proyecto» lema in
  `LEMAS_TRICICLO`, removing `LadoTriciclo.tsx`'s now-unreachable `proyecto` blocks, and the `CLAUDE.md` section on masses.
- **The new mass checks are appended in `geometria.ts` `calcular`** (`conMasasTriciclo`), not inside `calcularTriciclo`,
  for the same reason: moving them in is ≈ 10 min.

## 2026-11-17 · Homologation pre-check: what the first version leaves out (Eugenio: «publish a first version asap»)

- **Not read on EUR-Lex itself**: 168/2013 and 3/2014 were read on legislation.gov.uk (EU text as of 31-1-2020); 134/2014,
  2018/858, 2019/2144 and RD 750/2010 are cited, not reread (`FUENTES[x].leido: false`). Re-check every limit against
  the consolidated EUR-Lex texts, especially Euro 5/5+ and OBD dates (2019/129) and the Euro 5 noise column: ~3 h.
- **Rombo layout**: front-axle share and per-tyre load are «no se puede comprobar» (the model does not share the load
  among four diamond supports): ~2 h with a 4-support static solve.
- **Tyre speed symbol, headlamp heights (500–1200 mm), plate space, R-point ≥ 400 mm**: the model knows some of these
  (lamp positions, seat hip) but they are not wired: ~3 h.
- **The Cuadriciclo Bala has no masses/motor** (body only): mass, power and speed rows read «no se puede comprobar».

## 2026-11-17 · Astride passenger far back (bot «ahorcajadas»)

- **No straddle seat type for rows 2/3.** Eugenio's straddle layout is `tAsientos: 'horcajadas'` (pilot + one passenger).
  A «a horcajadas» option in `OPCIONES_TIPO_FILA` (`filasTriciclo.ts`) for three rows would need a straddle figure per
  row in `ocupantes.ts`/`modelo.ts` and its checks: ≈ 3 h.
- **The long saddle just stretches** between the two hips (`cabina`, `garaje/balaPiezas.ts`, `w(x)`): at 1.40 m it is one
  very long bench. Two separate saddles with a gap (and a mass that grows with the length) would be more honest: ≈ 1 h.
  The seat mass (`tMAsiento`) does not grow with the saddle's length either.
- **The Aptera buckets' backrest/headrest is not checked against the skin** (`pasajero.ts`): in the default body the
  headrest corner is already 0.9 cm outside at today's 62 cm, so a check would turn untouched designs red. The headrest's
  geometry vs the canopy needs a look first: ≈ 45 min.
- **Seam with «masas» (checked, no debt):** the hybrid's engine and tank collide-check against «los asientos» in
  `hibrido.ts` `choques`, shown by `centroMasas.ts`, which reads the seats from the same model; the passenger's mass is
  `m.sillines` → `ocupantesTriciclo`, so the centre of gravity follows the passenger with no second copy.
## 2026-11-17 · Electrical system v1 (bot consumos): what is left

- **No per-part choice**: each part is the first catalogue item that fits; letting Eugenio pick one (a `tCat…` key per
  part, like the motor's) needs fields in `triciclo/campos.ts` + defaults: ~1.5 h.
- **System voltage is inferred**, not a slider: a «Tensión del sistema» selector (48/72/96/144 V) ~45 min.
- **Several masses are estimates** (DC-DC, contactors, inlet, Daly, generics): read datasheets and replace: ~1 h.
- **«Varios» vs catalogue parts**: the check fails on every Triciclo design (parts ≈ 14–17 kg, slider 12 kg). Raising
  the default changes every saved design: Eugenio's call; 5 min once decided.
- **`tVel` lives in Motor's FILAS row and is drawn a second time in «Consumos»**: moving the row's `dep` needs a
  `DepTriciclo` 'consumos' (touches ~6 Records): ~30 min.
- **Basculante, A1, Gota, Bala: no «Consumos» tab** (legacy since 2026-11-17).
## 2026-11-17 · Masses, second step (masas)
- **Resolved**: the six engine/tank sliders and the «Proyecto» lema (pending in «Masses and the hybrid's placement»).
- **Still pending**: the sliders show the move in metres, not where it puts the part («a 1,14 m del eje trasero»);
  the `mostrar` cases in `LadoTriciclo.tsx` were ready but that file was held by another bot: ≈ 10 min. Also still
  pending from step one: `calcularTriciclo`'s own CG sum (≈ 10 min), `LadoTriciclo.tsx`'s unreachable «proyecto»
  blocks (≈ 15 min), the CLAUDE.md section on masses (≈ 10 min), and `modelo.ts` reading the offsets with its own
  clamp (`mov`, same ranges) instead of `limitarTriciclo` (file held by another bot, ≈ 5 min).
## 2026-11-17 · Aeromóvil section notes (`components/aeromovil/notas/`)

- **A section is its block's title.** Renaming a block leaves its notes behind (still in the table, not shown), and the
  blocks that share a title across departments («Comprobaciones de este departamento») share their notes. A stable
  `seccion` id per block (dep + bloque from `LadoTriciclo`/`LadoBasculante`, passed to `Bloque`): ≈ 45 min plus a
  one-off rename migration of existing rows.
- **The destination is set from `MenuDisenos`** (a menu publishing page state). A `NotasProvider` in
  `pages/Aeromovil.tsx` with `actual?.id` and `P.disposicion`: ≈ 10 min once that file is free.
- **«Guardar como nuevo» does not copy the notes** to the new design; they stay on the original. Copying on create in
  `POST /api/aeromovil/disenos` (an `origen` id in the body): ≈ 20 min.
- **Anonymous notes never leave the browser** (by design, rule 3). If Eugenio wants visitors' notes shared, they would
  go through moderation like the tasks: ≈ 1 h.


## 2026-11-17 · Cooling and engine position (bot «capo»)

- **Cooling fields outside `campos.ts`**: no `Explicacion` per slider (the block has one paragraph) and the study's
  `ficha()` does not know them (its rule's test is `tunel: false`). Moving them into `FILAS`/`SELECTORES_TRICICLO` +
  `explicaciones/triciclo.ts`: ≈ 45 min.
- **Pipes and radiators only check the skin and a few boxes** (engine, tank, battery, nose wheel), not the seats, feet,
  frame tubes or the battery pack along the frame: ≈ 1 h with `hibrido.ts`'s `choquesDe`.
- **Radiator is always vertical**; in a low nose it may not fit (check says «asoma»). A tilted core: ≈ 1 h.
- **The propshaft and the engine in the nose are drawn by `visor/refrigeracion.ts`**, not `hibrido3d.ts` (claimed);
  the front engine has no specific check for the pilot's pedals or the front suspension cradle. ≈ 40 min.
- **Hood hinge/latch mass (≈ 1 kg) not counted**, and the nose solar panel (`tSolarMorro`) does not lift with the hood:
  ≈ 20 min each.
- **Blocked by claims on 2026-11-17 (both held by bot capo the whole session), ~20 min together once free:**
  (1) `LadoTriciclo.tsx` still draws its own «Rendimiento» block in Motor and Batería: change
  `(dep === 'propulsion' || dep === 'energia' || dep === 'proyecto') && rendimiento` to `dep === 'proyecto'` and add a
  one-line pointer to «Consumos» (the block now lives in `electrico/LadoConsumos.tsx`);
  (2) `masasSecciones.ts` `seccionesTriciclo`: give «Varios» its `hijos: desgloseVarios(p.kg, sistemaElectrico(m, res))`
  (`electrico/sistema.ts`, already exact to the part) so the «Varios» section lists the electrical parts and «precios» /
  «proveedores» pick them up; then `scripts/pesos-secciones.ts` must stay «Todo OK».
## 2026-11-17 · Occupant size («muñecos»): fields outside `CamposTriciclo`

- **The six size fields (`tTallaPil/Pas`, `tComplPil/Pas`, `tMPil/Pas`) live in `triciclo/talla.ts` `CamposTalla`, not
  in `CamposTriciclo` / `FILAS` / `TRICICLO_DEFECTO`** (those files were held by other bots). The model reads them from
  the raw `Parametros` (`cuerpoDe(P, …)`), the panel block is its own component (`TallasOcupantes.tsx`), and absent
  means today's figure. Consequences: no `Explicacion` popover for them, the aerodynamic study and `camposTriciclo`
  do not see them, and `scripts/triciclo-disenos.ts` does not round-trip them. Moving them into the recipe's five
  places: ≈ 30 min.
- **Two knee checks are computed twice**: «Rodillas del piloto al volante / al salpicadero» stay inline in
  `calcularTriciclo` and `ajusteOcupantes.ts` repeats the same formula only to paint the knees red. Making
  `calcularTriciclo` emit them from `ajustePlaza`: ≈ 15 min.
- `pages/Aeromovil.tsx` (garage card text, «dos ocupantes de N kg») still quotes `tMOcc`, not each rider's mass: 5 min.
- Also still quoting `tMOcc` rather than each rider's mass: `electrico/LadoConsumos.tsx` (the consumption note, a copy
  of the one fixed in `LadoTriciclo.tsx`) and `homologacion/ficha.ts` (`masaOcupante`, `masaMaxima` without the wheel
  loads in a diamond). 10 min together.
- **(2026-11-17, mgplanetario) Central MG2**: the previous entry («a catalogue central motor is not drawn») is done for
  the power split only. Still pending: a central motor for the pure electric car and for series/P2 (≈ 2 h, the same
  `CilZ` next to the controller with a chain); with one rear wheel the coaxial MG2 sticks out of the narrow tail (4–5 cm
  in tests): a counter-shaft MG2 is ≈ 2 h; the MG2's size is a rule from mass and power, not the catalogue motor's own
  diameter and length (≈ 30 min: add `diametro`/`largo` to `MotorCatalogo`); `tMMotor`'s range is still the hub rule for
  «two motors of half power» with two rear wheels (≈ 20 min to give the central motor its own range).
## 2026-11-17 · Tyre type (bot «neumaticos»)

- **Triciclo rollover check still uses the fixed `AGARRE` 0.9** (`triciclo/comprobaciones.ts`, held by another bot):
  the tyre type changes the Triciclo's 0-50 traction but not «Vuelco». Swap in `max(neumaticosTriciclo(T).del/.tras.muSeco)`
  and the panel texts «Un neumático de ciclomotor agarra unos 0,9 g» in `LadoTriciclo.tsx`: ≈ 15 min.
- **`pages/Aeromovil.tsx` (comparison card «fuente») still says «rodadura 0,011 (neumático de ciclomotor)»** (file was
  held): use `crrTriciclo(camposTriciclo(P))` as `LadoTriciclo.tsx` now does: ≈ 5 min.
- **Grip is relative to the size's own tyre** (`memory/03_DECISIONS.md`): absolute grip per type ≈ 30 min plus Eugenio's
  OK, since saved designs' acceleration would change.
- **Price is a rule by width and diameter, ±40 %, not checked in shops**; life is one figure per type (×1.5 front, ×2.5
  car, ×0.4 bicycle). A real price per catalogue size: ≈ 1 h of shop lookups for 27 sizes.
- The 3D does not draw the tread (knobs, slicks): ≈ 1 h in `visor/ruedaCatalogo.ts`.
- **The Triciclo's four tyre fields are optional and get their defaults by `Object.assign(TRICICLO_DEFECTO,
  NEUMATICOS_DEFECTO)` in `triciclo/campos.ts`**, because `triciclo/defecto.ts` was held by bot «masas2» while that bot
  waited for `campos.ts`, held by this one. Move the four `'serie'` into `defecto.ts`, make the fields required, delete
  the `Object.assign`: ≈ 5 min.
## 2026-11-17 · Prices (precios/), first version

- **Estimates are code, not data** (`estimar` in `precios/precios.ts`, ~45 rules by part name). A table Eugenio could
  edit, with a source per row, is ≈ 2 h now. Part names are the keys of user prices: renaming a part in the parts list
  drops its saved price silently (≈ 30 min to add a rename map when it first happens).
- **Only the Triciclo family shows prices inside its sections.** The Basculante's sections are priced and counted in
  «Proyecto» and «Mano de obra», but `LadoBasculante.tsx` shows no breakdown yet (≈ 30 min once it shows `DesglosePeso`).
  The Gota, the Aeromóvil 1 (which has its own component costs in `componentes.ts`) and the Bala: no prices (≈ 1 h).
- **Catalogue prices only for motors and petrol engines**: controllers and reduction gears publish none, so they are
  estimated; the tyres from bot «neumaticos» are not wired yet (≈ 20 min once its catalogue has prices).
- `aeromovil/CLAUDE.md` has no recipe for prices yet (file held by another bot): ≈ 10 min.
## 2026-11-17 · Engine parts one by one (solopiezas)
- **Only the Triciclo family** (Eugenio focuses on the Aeromóvil S). The Basculante, A1 and Gota motor layers have no
  `componente` tags and show no parts list. ≈ 30 min each if ever needed.
- **The oil is not counted** (a dry engine figure leaves it out; ≈ 2 kg on a 25 kW twin). Adding it changes every
  hybrid's empty mass on purpose: 10 min plus a changelog line.
- **Two coolant hose stubs** (piezasMotor.ts `auxiliaresMotor`) still leave the thermostat and the pump forward 15 cm
  even though capo's `refrigeracion-tubos` now run from the engine to the radiator: two hoses where one belongs. Start
  capo's lines at the stubs' ends (or drop the stubs when `refrigeracionDe(m)` has tubes): ≈ 15 min.
- **Label spacing assumes a camera ~2 m away** (`aplicarPiezasMotor(…, distancia = 2)`); Visor3D was claimed when the
  framing distance was to be passed in. Passing `d` from the framing effect: 3 lines, ≈ 10 min.
- **Labels are placed on the top of each part's box and stacked when they collide**; on a crowded engine two can still
  overlap on screen from some angles. Screen-space de-overlap ≈ 1 h.
- **The clicked-part card sits top left over the 3D**, where a garage car's card also opens; both could show at once
  if a garage car is clicked while «Ver solo motor» is on. Moving it into the viewer's card slot ≈ 20 min. Not checked
  on a phone.
- **Power electronics: thermal start logic is descriptive** (2026-11-17, electronica). `tEpArrKW`, `tEpArrVel`, `tEpHist`, `tEpCalent` only drive a table of which motor runs at each speed; only `tEpArrSoc` acts (electric range of a hybrid). A drive-cycle SOC simulation (WMTC) that uses them for litres and range: ≈ 1 day. The regen limit `tEpRegen` does not reduce consumption yet: ≈ 2 h with a stop-and-go share per speed. The HCU (hybrid control unit) has no part in any parts list (consumos' electrical system or Motor): ≈ 30 min once a product is chosen.
- **Power electronics, not seen in a browser before merging** (2026-11-17, electronica). Eugenio asked to publish at once; everything passed tsc, build and every Aeromóvil script in CI and the «Motor › Electrónica de potencia» block was seen in a headless browser with the Aeromóvil S, but the «Homologación › Estudio L7e / Ensayos» sections were not (the screenshot run timed out). Also: the block says «Energía › Sistema solar y de carga», and that tab is now labelled «Batería». Check them on humanity.wiki (`?sw=off`) with the Aeromóvil S: ≈ 15 min.
- **The power electronics ignore the e-motor position option `tMotorElec`** (merged the same day by mgplanetario): with the central MG2 on the planetary, the e-motor's power still reaches the wheels as before; whether the HCU limits apply differently there is not modelled: ≈ 1 h.
- **BWB fairing (2026-11-17) shortcuts**: (1) its fields are not in `CamposTriciclo`/`Parametros` (cast `Parametros &
  CamposBWB`), and its sliders have no «¿qué es?» explanation (`explicaciones/triciclo.ts` was held): ≈ 30 min. (2) The
  wings' drag is not added to the Energía consumption, and the lift check lives in the block, not in
  `comprobaciones.ts` (held by another bot): ≈ 20 min. (3) A click on a wing in the 3D does not open its block
  (`zonaTriciclo`): ≈ 10 min. (4) The wing root ring sits on the skin at a fixed height; a wing much thicker than the
  body at the tail falls back to the centre plane (no gap, but a visible joint): a true surface-surface fillet ≈ 1 day.
## 2026-11-17 · Supplier/model/files per part: shortcuts of the first version (bot «proveedores»)

- **`Parametros.proveedores` is declared by module augmentation** in `proveedores/datos.ts`, not in `geometria.ts` next
  to `precios` (the file was claimed). Moving the 4 lines: ~5 min.
- **Keyed by the part's name** (like `precios`): renaming a part in `triciclo/masas.ts` orphans its supplier and files
  in saved designs. A stable part id across the mass model: ~2 h, shared with prices.
- **No sweep for files no design references**: «Quitar» unlinks, the bytes stay on disk until the uploader or an admin
  deletes them. A nightly job that deletes files no saved design mentions after 15 days (recycle-bin rule): ~2 h.
- **Uploaded files are not in the off-site backup** (database only, platform-wide, not just these): adding the uploads
  volume to `copias-remoto`: ~1 h for prog6/servidores.
- **Triciclo family only** (Eugenio, 2026-11-17: focus on the «Aeromóvil S»); the Basculante's and A1's parts lists do
  not show it. Same component in `LadoBasculante`: ~15 min if ever wanted.
- **Not seen in a browser** (bot «proveedores», 2026-11-17): typing a supplier while logged OUT. The anonymous run saw the
  «inicia sesión» notice, no upload button and the catalogue suggestion, but the scripted `fill` into the wheels line's
  field never completed under a loaded machine, so the save itself was only seen logged in (same code path: no session
  check on typing). One headless rerun: ~10 min.

- **Geometry test data exists twice** (2026-11-19): `public/geometria-figura/datos.json` is generated from the party and topic arrays in `public/observatorio-polarizacion/index.html` by `scripts/geometria-datos.mjs`. `--verificar` fails when they drift. The source stays in the page because Eugenio edits it there. Unifying into one JSON read by both the page and the server: about 2 hours now. Cost grows with each new party or aspect edit; 9 parties × 64 aspects today.
- **Newsletter checkbox stores consent, does not subscribe** (2026-11-19): `quiere_novedades` is saved with the exact legal text, but nobody is added to `sitio_suscriptores`. Connecting it through the double opt-in the site already uses (`/boletin/confirmar`) is about 1 hour. Needs Eugenio's decision on which list and which legal holder.
- **Anonymous write route without a role check** (2026-11-19): `POST /api/figuras` departs from «Forbidden» item 3, the same way the public site forms do. See the decision of that date. Closing it with a guard is about 1 hour, but it breaks the no-account requirement.
- **Geometry test: ignored aspects count as 0 in the similarity** (2026-11-19): «lo ignoro» is stored as 0 and compared like any figure, so an all-zero figure scores 33–46 % against every party (simulation by UX review). The copy now says so. Decision for Eugenio: exclude ignored aspects from the comparison, or keep them. Changing it touches `comun.js`, which the observatorio rules mirror: about 2 hours including the check.
- **Geometry test: the level texts come from the observatorio** (2026-11-19): unglossed acronyms (AIReF, IRPF, IPC, PIB) and loaded words in the advanced level («evalu…» 14 times, none at basic). Rewording lives in the observatorio page, so it is a copy decision for Eugenio and Javier: about half a day.
- **Geometry test: radar not readable on phones** (2026-11-19): the drawing scales from 480 units, so 13 px labels are about 9 px at 390 px. A bigger label or a shorter label set on mobile: about 1 hour, needs a screenshot pass.
- **Geometry test: published figure has no text alternative** (2026-11-19): no axis names or values on the radar. A per-topic table under each radar: about 1 hour.
- **Geometry test: live regions missing** (2026-11-19): «Te faltan N aspectos» and «Se ha borrado» appear with `hidden` toggling, which screen readers may skip. A persistent live region: about 1 hour, untested with a real reader.
- **Geometry test: small accessibility leftovers** (2026-11-19): focus lost when the delete confirmation hides the focused button (~15 min); required fields without «(obligatorio)» (~10 min); slider track colours 1.4–2.3:1 as non-text contrast (~30 min if the team reads it as required); topic chips do not wrap on desktop and have no scroll cue (~30 min).
- **Geometry test: colour rule** (2026-11-19): the page is static and defines its own colour variables; CLAUDE.md «Forbidden» item 5 names `src/components/ui/`. Needs a decision on whether static test pages are in scope.
- **Geometry test: consent wording order** (2026-11-19): the legal text starts with the privacy policy and puts the newsletter in the middle. Changing its order changes the stored legal text, so it needs Eugenio's approval and a new `texto_consentimiento` version.

## 2026-11-19 — Geometry "best per aspect" view: shortcuts taken

- **Tie names were visible only on hover, tap or focus (resolved 2026-11-19).** Two and three tied parties now show their names in their colours next to the point, and the dot is split into their colours. Four or more still read "N empatan" and need the same treatment or a list.
- **Per-aspect party postures are not in the data (2026-11-19).** Hovering a party's vertex now shows its score, the level it reaches, what the basic level asks for in that aspect (the same for every party), and the party's topic-level posture. The data has no text per party and per aspect that justifies the score, so the card says so. 9 parties × 64 aspects = 576 texts; they need sources and Eugenio's review, not code.
- **No written posture per party.** The tooltip shows the party's value and the generic text of the level it reaches, labelled as such. Showing what a party says needs one written posture per party and aspect (9 × 64): content work for Eugenio.
- **Role conflict in the new points.** The points use `role="button"` inside an SVG with `role="img"`, the same pattern the aspect controls already use. Not tested with NVDA or VoiceOver: ~1 h to check.
- **The view is not in the shared link.** `guardarURL` keeps topic and party selection, not this view: ~15 min.
- ~~**The name is hard to read at first glance.**~~ Resolved 2026-11-19: Eugenio chose "Ver lo mejor de cada partido" and it now has a gold star. The old label is gone from the page.
- **Two phrases for the same idea** ("todos los aspectos" in the level list, "todo el tema" in the topic list). Unify: ~10 min.

## 2026-11-19 — Figure test: shortcuts taken

- **Legal text not reviewed.** The consent text names "Luz & Humanidad" as responsible party and was published as it stands, at Eugenio's request. Review it before any mailing: owner Eugenio.
- **Newsletter checkbox stores consent and the email, but subscribes nobody.** Connecting it to the list: depends on the newsletter setup (not yet scoped).
- **"Lo rechazo" and "lo ignoro" are the same zero.** Both are excluded from the similarity. A separate stored state: ~30 min.
- **The figure dataset mirrors the observatorio page.** Regenerate `public/geometria-figura/datos.json` (`scripts/geometria-datos.mjs`) whenever the observatorio's topic or aspect order changes, or saved figures will read the wrong axes.
- **Anonymous write route** accepted as an exception to CLAUDE.md, forbidden item 3 (Eugenio, 2026-11-19). Recorded here so the next review does not reopen it silently.

- **Aspect order is copied in four places.** The observatorio page (`ORDEN_ANTERIOR`, saved-figure migration), `public/geometria-figura/comun.js` (`PERMUTACION_V2`, used by the figure page and the server), and `datos.json` (generated). Changing the order again means updating the permutation tables and the classification together. Fix: derive the permutation from one file, ~45 min. Until then, `probar-figuras.ts` checks the converter only, not that the two tables agree.
- **Offline copy of the old order.** The service worker serves network-first, so an online visitor gets the new order at once. A visitor who opened the figure test offline may still see the previous `datos.json` until they are online. Not measured on a phone.
- **Figures published before 2026-11-19 keep `orden` 1 forever.** They are converted on read, not rewritten. Once no `orden` 1 row remains, the converter can go, but that needs a count in production first (not checked from here).

## 2026-11-19 — Strategy tree: shortcuts taken

- **Eugenio's marks are per browser.** `localStorage` only: a second device starts empty and Claude cannot read them. A private per-account store: about half a day (migration, owner-only route, a store like `notas/almacen.ts`).
- **The tree's legal content is a snapshot.** 7 of the 10 legal routes are «por confirmar»: the Manual de Reformas section for category L, INTA's categories and fees, and whether the sandbox office is running were not readable from here. Each has its next step written in the node.
- **No CI check for the tree.** `fallosArbol()` exists and returns `[]` today, but no script runs it in CI. Adding one: about 15 minutes.
- **On a phone the tree shows about one column at a time.** It scrolls to the chosen box on its own; a stacked layout for narrow screens was not built.

## 2026-11-24 — Bicycle components: shortcuts taken

- **Estimated prices and masses.** Of the bicycle parts, the shop price was read for the wheels' tyres and rims, the two drum hubs, the TRP caliper and the three Grin parts; the Shimano brake, the two air shocks and both pedal generators carry estimates (no shop showed a price that day; no maker sells the generator alone). Each says so on screen.
- **The generator's efficiency (82 %) is an estimate.** No maker publishes one.
- **Checks are a car's.** Rollover and frame targets are not adapted to a 25 km/h vehicle; a bicycle-class target would need a source (EN 17860-3 for multi-track carrier cycles was not read).
- **No knee check for the handlebar**, only for the steering wheel.
- **Four hydraulic calipers need a splitter per lever**: not counted in mass or price (the brake's note says so).
- **`triciclo-rangos.ts` does not sweep the bicycle ranges** beyond the `tClase` option; `scripts/bici.ts` checks the preset and the built-in design only. A sweep: about 1 hour.
- **Slider ranges by class live in `bici/clase.ts`, apart from `FILAS`.** If a third class appears, the range should move into each `FILAS` row (the pending rewrite already listed for defaults).

## 2026-11-24 — Bicycle-class cost leaves fabrication out (Eugenio's decision)

By his instruction the bicycle-class labour is assembly only. The project total of such a design therefore has the materials of the frame and the body but not the hours to weld the one or mould and laminate the other. It is said on the «Mano de obra» panel; it is not said under the «Proyecto» tab's figure. A switch «incluir fabricación» would be about 1 hour.

## 2026-11-24 — The pedal cycle's file (conformity matrix, tests, documents): shortcuts taken

- **No edit history.** A save replaces the key's value (`aeromovil_expediente.valor`); only `updated_by` and `updated_at` of the last save remain. For a legal file an inspection may ask who changed a test result and when. A history table (key, version, value, who, when) written in the same transaction: ≈ 3 hours. Until then a signed test is protected only by the page («reabrir» removes the signature) and by Eugenio's own copies of the downloaded reports.
- **Uploaded files are public by an unguessable URL and «quitar» does not delete bytes.** It reuses the Aeromóvil's attachment route (≤ 10 MB). Anyone who has the link can open the file; taking a file out of a list leaves it on the server. Private files behind the owner's session: ≈ 4 hours (route, storage, a signed link).
- **One JSON key per test holds every attempt.** The server refuses more than 80,000 characters per key; the page warns from 60,000. Six attempts with every text box full could pass it. Attempts as their own keys: ≈ 1 hour.
- **Reports and documents are HTML made in the browser**, not stored PDFs. The signed copy is the scan Eugenio attaches. A server-side PDF with a hash at signing time: ≈ 1 day.
- **The documents' texts are drafts.** The generators write from the design and the maker's details; nobody with legal training has reviewed the wording, and the page says so on every document. A review by a lawyer or the technical service before the first sale is a decision for Eugenio, not code.
- **Claims not verified** (each flagged «por confirmar» on screen): the EN 15194 / EN 17860 full texts (paid), EN 17860-6, the Commission's 11-2-2025 statement, the date and the internal-control claim of Regulation 2023/1230, Regulation 2023/1542 (batteries), the year of manufacture on the plate (Directive 2006/42/CE annex I 1.7.3), whether the GPSR applies, the DGT and insurance statements.
- **Lights and reflectors are not in the 3D design**, so those obligations read «a comprobar» and their test (EN-13) is the only proof.
- **No per-unit registry.** The matrix says what every unit must pass (`porUnidad`), but there is no table of serial numbers with their end-of-line checks; with 100 units a year it is needed: ≈ 1 day.
- **Matrix, tests and documents look at the design of the open vehicle.** If Eugenio opens another design, the numbers in a draft change; a frozen (reviewed) section does not.
## 2026-11-24 — Política cards: shortcuts taken

- **Two lists that must match.** The cards of `/politica` live in `HERRAMIENTAS_POLITICA` (PoliticaHerramientas.tsx); the pages that hang from it are the `subpagina` blocks written by migration 0235. A sixth tool needs both. Reading the cards from the blocks: about 1 hour.
- **`humanity.wiki/politica` assumes the handle `luz`**, as `/humanidad` does. If the owner's handle differs, the route shows «Esta página no está aquí».
- **The migration was tested on a hand-built copy of five tables**, not on a dump of production.

## 2026-11-24 — Aeromóvil: records of the components in the 3D (phase 1)

- **One component, one level.** A sub-part (a wheel's tyre, a spoke) is a row in the component's «Piezas» list with the design's weight, price and supplier, not a record of its own. The store takes any `id`, so a sub-part needs an entry and its own clickable mesh tag: ≈ 2 hours for the first, then one entry each.
- **Only Interior › Asientos so far**, and only in the vehicles with department tabs that have a mass model for it (the Triciclo family and the Basculante). The Aeromóvil 1 isolates by default but has no records; the Gota and the Bala have neither.
- **No edit history.** The server keeps the latest copy and who/when; a text overwritten is gone (the 409 protects against two sessions, not against a regretted edit). A history table is ≈ 2 hours; it would also be in the nightly backup, with whatever was typed.
- **Public files.** Reference images and documents are uploaded through `/api/aeromovil/adjuntos` and served from public URLs, like the other Aeromóvil attachments: nothing confidential should be attached there.
- **Records keyed by vehicle family, not by design**: the same seat is one record for every Triciclo design. Switching to per-design is ≈ 1 hour but orphans what was typed.
- **«Pedir render» captures what is on screen**, so with a department isolated by default the render shows only that department's layers; a «render with everything» switch would be ≈ 30 minutes.
- **Duplicate React key in the «Proyecto» tab** (`legislation.gov.uk/eur/2013/168/annexes/adopted?view=plain` used as a key twice): seen in the browser console while testing this; it comes from the homologation sources list, not from the records. Not fixed here.

## 2026-11-24 — Rodaje submenu: shortcuts taken

- **Plans only for the steering.** Brakes, wheels and suspension have no drawing; the steering's is a layout view (dimensions, arm angle, rack or rocker), not a workshop drawing (no tolerances, bushings, knuckle). Another part's plan: ≈ 3 hours each; a real workshop drawing needs a CAD pass.
- **«Frenos» shares the wheels' 3D layer**, so isolating a brake needs a layer of its own in the 3D. The per-component records (`fichas/`, merged the same day, today only for Interior › Asientos) are the natural way: one entry in `fichas/registro.ts` and a named piece in the 3D, ≈ 2 hours.
- **Brakes/suspension are multiplied by the number of wheels** in «En el vehículo» — right for 4 wheels, approximate for 3.
- **Steering prices are estimates** for three of four options (published only for the Gemini rack and the tie rods); the cited geometry values come from builders' forums (IHPVA, bkhome), not standards. Heavy-class wheels are not among the bicycle wheel options.
- **Unopened sources** (Magickart, igus, AZUB, university references) are flagged `leido:false` on screen; opening them is ≈ 30 minutes and may change prices.
- **Decisions live inside the design** (12 per part, no author): deleted with it, no history of who. A table: ≈ 3 hours.
- **The option lists are code** — a new option needs a deploy (≈ 10 minutes with the checks); editing them from the page would need a table.

## 2026-11-24 — Parts of every department: shortcuts taken

- **Model parts' options are the page's own choices, with no product research**: no battery-cell catalogue, no upholstery or seat suppliers; their prices are the price rules' estimates (`precios/precios.ts`). A real catalogue per part is ≈ 1 day each, like the motor's.
- **Tries cost ≈ 70 ms each**, 16–19 on the busiest parts (≈ 1.2 s in the background). Fine until ≈ 60 options per part (≈ 4 s); then precompute.
- **«Varios», the pedals, the hybrid's planetary gear and generator (12 kg) and the tilt system are in no part.** «Varios» (the bolt-ons) sits in department Batería by the name rule `grupoPieza`; the others show under their department's summary (`sinParteDe`) and `scripts/partes.ts` checks parts + them = the department's mass. Giving each a part of its own is ≈ 30 minutes.
- **Colour and stitching choices are options too** and get a try each although their kg and € do not change (the lining's four colours and the stitching's three styles: 7 of the 73 model-part options, ≈ 0,5 s of background work). A flag that skips the try for them is ≈ 20 minutes.
- **Interior › Asientos exists twice**: the part's tab (seats + upholstery + belts) and the record under the 3D (`fichas/`, seats only). They do not add up the same; unifying them is ≈ 1 hour.
- **Few hand-written pros and cons**: they are written for the catalogue parts and a few choices only; the rest of the model parts' options show the page's own text and the model's numbers.
- **A part of a department is isolated in the 3D by mesh tags inside shared layers** (2026-11-24, `visor/partes3d.ts`, `partes/subsistemas.ts` `componentes`). **Pattern used:** tag the meshes and filter them (`visor/fichaSolo.ts`). **The right one, if it grows:** one 3D layer per part, which the «Capas» panel, the x-ray and the shadows would read directly. Switching now is ≈ 1 day (the layer list, the camera presets, the robot's table); in a month, with ≈ 10 more parts, ≈ 2 days. What it costs while it stays: two catch-all tags (`carroceria` for the body, `cabina-varios` for the cabin): a new mesh without a name lands there and shows under no menu entry, except under «Carrocería». The robot finds it («se ve lo que no es suyo»).
- **The 3D robot is not in CI** (`scripts/robot-3d.ts`). It takes ≈ 7 minutes per design under software WebGL on two cores (≈ 35 minutes for the five designs), too long for every pull request. Running it before shipping a change to the viewer or the part registry is a habit, not a gate. A short CI version (one design, the six departments, no phone size) is ≈ 2 hours and ≈ 8 minutes per pull request.
- **The robot's table `ESPERA` repeats the registry's motor tags** (`hibrido-mg2`, `hibrido-planetario`…): the motor layer's meshes have no names, so the tags are all there is to tell them apart. It is a second list on purpose (a wrong tag fails against a different source) but it must be edited when a part is added to `piezasMotor.ts` `GRUPOS_MOTOR`: ≈ 5 minutes, forgettable.
- **Wheels with a hub motor draw no brake** (`visor/ruedaCatalogo.ts`): «Frenos» shows an explanation instead of a disc. A disc beside the drum, with the spokes in the way, is ≈ 30 minutes.

## Own domain of a project (2026-11-25)

- **The card's own-domain lookup is a second request**: `VistaProyectosSitio` asks `/api/dominios/propias` after the projects list. Until it answers (or if it fails) the card opens the in-site copy, so a very fast click can still go there. Folding the domain into the list response is ≈ 1 hour and touches an endpoint other screens read.
- **The «no parent bar» rule is decided on the client from `window.location.hostname`**: it works because the platform's own hosts all end in `humanity.wiki`. A project served from a second platform-owned domain (a staging host, say) would lose its bar; the day that exists the constant `PLATAFORMA` in `barraDelSitio.ts` needs a second entry (≈ 5 minutes).

## 2026-11-25 — Geometría, five levels: shortcuts taken

- **103 «Antisistema» cells rest on a converted score, not on a reviewed judgement** (see 03_DECISIONS, same date). Reviewing them with a one-line reason each: about 1 day with sources.
- **The ideal pages were drafted by ten agents in one afternoon** and their references were only partly opened one by one (the owner was being asked for permission on every site, so fetching was stopped mid-way). Each page says it is a working draft. Published in phase 1: 8 topics, 50 pages. A second pass on those 50 pages' sources: about 1 day.
- **Party reasons come from headline searches, not from reading the programmes (2026-11-25).** The 103 level-0 cells were reviewed by six agents that could only use WebSearch, which returned titles and URLs without page text. Result: 9 cells say what the party proposes and clash with the basic level (with source), 5 rose to Basic, 89 say «no proposal located». 23 findings that agents themselves doubted were downgraded to «no proposal located» to keep one ruler for every party; the left-wing parties keep almost no `contra` as a result, which reflects the evidence we could read, not a verdict. Programme PDFs for the 29-N were located but not opened (links in the agents' reports: Vox, PP, PSOE, PNV, Frente Amplio, Podemos). Reading them: about 1 day, and would turn many `vacio` into `contra`/`sube`. Data: `scripts/razones/datos/*.json`, applied with `node scripts/geometria-razones.mjs --aplicar`.
- **Second pass on the ideal pages' sources (2026-11-25).** 64 pages (all ten topics) were drafted by agents; references were only partly opened. About 1 day.
- **Three copies of the level names** (`NIVEL_CORTO` in the observatory page, `NOMBRE_NIVEL` in `comun.js`, `NIVELES` in `scripts/geometria-ideal.mjs`) and two of the 0–10 → level thresholds. One shared file: about 1 hour.
- **The Política card picture on the home page** (`public/politica/tarjetas/geometria.webp`) is a rendered image of the Inmigración figures; it has to be re-rendered by hand when scores change.

## 2026-11-25 — Agricultura sintrópica: shortcuts taken

- **Species data is in code** (`src/components/agriculturaSintropica/especies.ts`, 79 rows). Eugenio wants it to become «la base de datos de referencia»; when the team starts correcting values, move it to a table with an edit screen (≈ half a day today; more once other pages read it).
- **The advisor only checks the central module and its 8 neighbours**, not the edges of the plot or the paths. Good enough while every module is identical; it misses edge effects.
- **Crown colours and plan colours are hex values** in `paleta.ts` and `especies.ts` (3D/CAD data, same precedent as `components/arquitectura/paleta.ts`).
- **Values not reviewed**: water needs, frost limits, zones and yields per plant are literature-level references written on 2026-11-25. Each card says so.

## 2026-11-25 — Geometría: new measures vs party levels (seam)

- Party levels (`TEMAS[k].v`) and the reasons were assigned against the old one-line level texts. The new bullets (`scripts/medidas/datos/`) raise several Básico/Intermedio bars (e.g. Básico «cumplir lo que ya obliga» → verifiable instruments). Nobody has re-checked whether each party still sits on the same level under the new measures. Re-running the review agents against `medidas.json` is roughly one batch of 10 agents.
- The evaluator also proposed structural changes that were **not** applied (they change what parties are scored on): renaming «Bajar impuestos y competir» and «Contención del gasto», splitting overlapping aspects (ins: igualdad/convivencia; der: vida/autonomía; inm: cupos counted three times; viv: impago counted twice), and new aspects (tra: paro/autónomos/seguridad; der: libertades civiles y privacidad; amb: residuos, aire, biodiversidad, adaptación). Decision pending with Eugenio. Details in each file's `evaluacion.problemas`.

## 2026-11-25 — Service worker stores any navigation as the app shell

- `public/sw.js` (navigate branch) does `c.put("/", copy)` for **every** navigation response. Visiting a static page (`/medidas/…`, `/ideal/…`) with the app installed replaces the cached shell with that page; offline, the app would open on it. Pre-existing (affects `/ideal/` since phase 1). Fix: only store when the response is the SPA (`pathname === "/"` or a header the server sets on `index.html`), ~15 min plus a cache-name bump.

## 2026-11-25 — /medidas/ pages are a static copy of party positions

- Party levels and reasons are copied into 320 static pages at generation time. Nothing fails if someone edits `TEMAS`/`RAZONES` in the geometry page and forgets `geometria-datos.mjs` + `geometria-medidas.mjs --aplicar`. A CI step that regenerates and fails on diff: ~20 min.

## «Compras» catalogue (2026-11-27)

- **Prices and listings go stale and nothing re-checks them.** 139 options with the price each page showed on 2026-11-27; 34 were only seen in a search result. A link checker (open each URL, flag 404 / «sold») is ≈ 2 hours; without it the page's date is the only warning.
- **Quotes have nowhere to live.** The next step is asking for quotes; there is no field for «asked / received / amount». Logged in `03_DECISIONS.md` as the trigger to move the catalogue to a table.

## 2026-11-27 — «Chasis y carrocería»: two side panels share one «open blocks» memory

The merged tab mounts `LadoTriciclo` (or `LadoBasculante`) twice. Each keeps its own open/closed blocks and both write `localStorage['aeromovil.bloquesAbiertos']`, so a block opened in one half may come back closed after a reload if the other half was toggled later. A convenience only (it may come back empty anyway). Fix: lift `abiertos` to the page (≈ 30 min).

## 2026-11-27 — «Materiales y estructura» figures are literature ranges and estimates

No datasheet of a chosen fabric/resin, no shop price opened, no source page opened (read by search-engine title only, on Eugenio's request not to be asked for web permissions). Before a mould is made, replace the chosen material's row with its datasheet values and a quote. The architecture masses are hand estimates (`comoMasa`), not the model's.

## 2026-11-27 — Projects: inferred membership and an unread aircraft homologation

Saved designs from before 2026-11-27 have no `parametros.proyecto`: `proyectoDeDiseno` places them by id, class and a regex on the name («alad|avión|volador»). Renaming the «Aeromovil Alado» to something without those words keeps it in the aircraft only because it is the star (id 17). The aircraft homologation (`homologacion/avion.ts`) and its strategy tree were written from search-engine titles: read RD 765/2022, RD 141/2025 and AESA's pages and move each row to «leído». The editor computes no wings, lift or stall speed: the aircraft page checks mass only.

## 2026-11-30 — Gallery: no product pictures, marks per vehicle family, Triciclo family only

- **Pictures.** Every card shows an icon until the owner uploads a picture: no product photos were copied from shops.
- **Marks per vehicle family.** They are keyed by family (`P.disposicion`), as the records are: the bicycle and the car designs of the Triciclo family share «OK» and made/bought marks for the same part. Splitting them per project is a key change (`parte/<proyecto>/<id>`), ≈ 30 min plus moving existing marks.
- **Coverage.** The A1, Gota, Bala and Basculante have no parts registry, so no gallery.
- **«Añadir»** a component that is not in the registry is not possible yet: it needs its own mass and price lines.

### 2026-11-30 — Motor radar fed by search-engine snippets
- The six motors added that day were read from search results, not from opened pages (Eugenio's standing rule: no web-permission prompts, so no WebFetch). Before buying, open each datasheet and correct `catalogoTren.ts`; prices for EA-193-120, Dana IPM 200-66, CMVTE and Golden HPM15KW need a quote. The radar's scales (15 kW, 30 kW, 150 N·m, 15–55 kg, 500–3.000 €, 85–96 %) are constants in `radar15kw.ts`, not linked to the design's needed power: ≈ 30 min to read them from `necesidad` instead.

### 2026-12-02 — Editing on the site covers texts only
- On luzhumanidad.com the team edits in place: card titles, lines and states, area visions and key words, a project page's title, subtitle, state and the text of its text blocks. Pictures (covers, illustrations), buttons, adding/removing/moving blocks and the communities' cards are still done in the platform editor (humanity.wiki/paginas/…), whose home shows the *old* sector layout, not Diseño 1/2. Making that editor render Diseño 1 is ≈ 1 h; picture upload on the site ≈ 2 h (reuse `SoltarImagen` + `/api/uploads`).
- Block texts are edited raw: a paragraph with `**bold**` or a `[link](…)` shows those marks while its box is open. A rich inline editor is the platform's (`Documento`), ≈ half a day to bring here.
- A block inside a synced block or a page shown inside another is not found in this page's config: the save says it failed instead of writing somewhere else.

### 2026-12-05 — Planificador: what is simplified on purpose
- **Tax** is one rate on positive profit with losses carried forward; no VAT, no limits for large companies, no reduced rate for new companies by year (the field explains which rate to choose).
- **Rounds** are simple interest paid in one go at maturity, as the contract says. Instalment rounds need the contract and the engine at once (≈ half a day).
- **PDF** is the browser's print of the dossier page. A server-made PDF (pdfkit, already used by loans) would give the same file to everyone (≈ 1 day).
- **Same-field edits by two people**: the last save wins, and the other sees a notice. Field-level merge is not planned.
- **One `config.plan` per page, up to 4 MB.** Fine for hundreds of lines; a plan with thousands of tasks would want tables (see `03_DECISIONS.md`).
- **The contract base has not been read by a lawyer.** The tool says so and blocks opening a round until the owner states it; it cannot check it.

### 2026-12-05 — Improvement tracking: two pieces live outside the code
- **The weekly agent is a scheduled task in Claude, not in the repository.** If it is deleted or stops, nothing here says so; pending notes just stop moving. The pop-up makes no promise about how often they are reviewed, on purpose.
- **The list is matched by title prefix** (`[Planificador económico de proyectos]`). Renaming the tool's `contexto` in `AppPlanificador.tsx` splits the history in two, and the workflow's URL has the same string. A `contexto` column on `incidencias` would fix it (≈ 1 hour with the migration).
- **`mejorasAtendidas.ts` grows forever** (entries are never removed; re-applying is a no-op). At a few hundred entries, prune those older than a year (5 min).

### 2026-12-05 — Deploys delete the previous build's chunks
Each deploy builds an image with only the new `dist/`, so a tab opened before it cannot load any lazy chunk it had not loaded yet. Today's fix is client-side (`utils/recargaPorVersion.ts`: reload once on `vite:preloadError`). The server-side fix is to keep the last two or three builds' `dist/assets` on a volume and serve the union (≈ 1–2 hours, Dockerfile + compose + a cleanup step); with it a stale tab keeps working without reloading at all.

### 2026-12-11 — Calefacción renovable: bare buttons and its own small UI kit
`src/components/calefaccion/ui.tsx` (Tarjeta, Indicador, Selector, Interruptor, Numero, Barra, Aviso) and about 25 bare `<button>` across the panels, styled with Tailwind classes; colours are palette variables (`var(--color-…)`) and HSL computed from temperatures, no hex. The same pieces exist in slightly different form in AgriculturaSintropica and the planner. Lifting Selector, Interruptor and Indicador into `src/components/ui/` and pointing the three apps at them is ≈ 2 hours today; each further app that copies them adds ≈ 30 min.

### 2026-12-12 — Diseño 3 (the flower) has no in-place editing and fixed pairs of areas
- The team edits titles, phrases and visions in Diseño 1 or 2; the flower only reads them. Adding the editors there is ≈ 1 hour (the same `EdicionPortada` as Diseño 2, in the corner caption).
- The pairs of affinity are a constant in the code (`RAMILLETES`). A new area gets a place of its own automatically, but pairing it with another means editing that constant (2 minutes), or moving the pairs to `sitio.ramilletes` in the root's config so Eugenio can change them without a deploy (≈ 30 minutes).

### 2026-12-12 — Diseño 3's map, path and people: three hand-tuned layouts
- **The map** (`MapaComunidades.tsx`) places the Spain lens and the world's downward shift by hand (`DISPOSICION`), so the lens never covers a community abroad *today*. A community in North Africa or southern Europe would land under the lens. Checking that in code is ≈ 30 minutes (move the lens up, or flag the pin). A place on a community page can only be set by a migration: there is no field for `config.lugar` on screen. Adding one to the page editor is ≈ 1 hour.
- **The path** (`SenderoDisenoTres.tsx`) measures each year in the page and lays the bends out from those heights. It is one SVG for the whole history. With far more years (40 or more), a lighter drawing per year would be worth it (≈ 2 hours). Today: 11 years.
- **The people** (`PersonasDisenoTres.tsx`): «someone in 6 or more projects goes on their own, first» is a fixed rule (`EN_TODO`). Hand-placed positions for groups of 1 to 4, a sunflower beyond. A group of 12 would be tall on a phone. Fine with today's largest group (4).

### 2026-12-12 — Diseño 4 (the circles) repeats Diseño 3's data handling
- `PortadaDisenoCuatro.tsx` builds the areas the same way as `PortadaDisenoTres.tsx`: grouping, ordering, the URL hash and the principles' hover timing are copied, about 60 lines. If both designs stay, moving that into a shared hook takes ≈ 40 minutes today, and keeps them from drifting apart. If Eugenio keeps only one, delete the other instead.
- No in-place editing either: the texts are still edited in Diseño 1 or 2.

### 2026-12-12 — The purple footer overrides the configured colours with `!important`
- With Diseño 4 the footer's background and text are forced from `index.css` («Diseño 4»), over the inline colours that come from `sitio.pie`. If Eugenio changes the footer colours in the site settings, Diseño 4's home will not show them. A `pie.fondoOscuro` setting read by `PieSitio` would remove the override (≈ 30 minutes).
- Video dates: only videos whose YouTube data was fetched (`scripts/videos-youtube.ts` → `config.sitio.videos`) have their real upload date. The rest are ordered by their news item's date or their project's start year.

### 2026-12-12 — Which outlets reach the press carousel is a list in the code
- `AparicionesSitio.tsx` decides by outlet name with two regular expressions (general and specialised) plus a pinned list
  of the four appearances Eugenio named. A new outlet does not reach the carousel until someone edits that file. The
  right place is a «relevancia» field on each news block (or a setting in `config.sitio`), editable by Eugenio. Cost now:
  about 2 h (field + editor + migration of the 25 outlets); later it grows only with the number of outlets.

### 2026-12-12 — /redes reads numbers by polling, and only accepts uploaded pictures
- Numbers every 6 h and community every 7 days by polling the Graph API (an hourly check against the database, so
  restarts do not reset it). Meta webhooks (comments, mentions, messages in real time) are the right pattern for the
  CRM and for WhatsApp; they need a public verified endpoint and a subscription per Page. About half a day.
- A post's picture must be an upload (`/uploads/…`); external image URLs are refused rather than fetched (fetching
  arbitrary URLs from the server is an SSRF door). Video and carousels are not supported yet.
- The AI model for texts is `claude-sonnet-5` (`REDES_MODELO` to change it). Its cost goes through `apuntarGasto` like
  the rest; there is no per-feature budget.

### 2026-12-12 — Production has no SESSION_SECRET
- Seen through /redes («Falta en el servidor: SESSION_SECRET»). Consequences found by reading: `google.ts` signs its
  OAuth pass with the hardcoded fallback `'sin-secreto-en-desarrollo'` (so that pass can be forged in production);
  `planificador.ts` refuses to sign invitation links without it (the signed links of 2026-12-05 are off in production
  unless they were checked another way); `navegador.ts` makes a random one per start (its signatures die on every
  deploy). `/redes` derives its key from CLAVE_MAESTRA instead. Fix: a `SESSION_SECRET` GitHub secret plus its `if` line
  in `deploy.yml`, then remove the fallback in `google.ts`. About 15 minutes, and it needs Eugenio to create the secret.

### 2026-12-12 — «Acuerdo»: one agreement, no history
- One key holds one agreement: a second maker or a second prototype would overwrite it (≈ 30 min to key it by name, `acuerdo-<slug>`). A save replaces the value with no history, so there is no record of who changed a term and when; the day it is signed, export it and keep the file.
- The legal requirements repeat in prose what `homologacion/normas.ts` says of the EPAC; if a rule changes there, change `acuerdo/exigencias.ts` too (no shared source yet: ≈ 1 h to read the texts from `REQUISITOS`).

### 2026-12-12 — Diseño 5: solutions in code, projects found by title
- The texts of `disenoCinco/escalas.ts` can only be changed in code; the team cannot edit them from the site. Moving
  them to a «Soluciones» table with a link column to Proyectos is ≈ half a day today, more once ciudad/país have maps.
- A project is tied to a solution by a pattern on its title (`/calefacci/i`…): renaming a project to words the pattern
  does not know turns its solution back to «Pendiente de trabajar» with no warning. The link column above fixes it too.

### 2026-12-15 — The knowledge texts live in the repository
- Only someone with the code can correct a figure in «Energía en la aldea»; the «¿Sabes de esto? Ayúdanos a mejorarlo»
  button leads to Participa, not to an editor. Moving the texts to platform pages is ≈ 1 day today (see 03_DECISIONS);
  the cost grows with the review workflow built around the files, not with the number of texts.
- The two Esencial texts were checked by the same session that wrote them; the `verificador-saber` agent (an
  independent check) has not run on them yet. Running it is ≈ 30 min per area.

### 2026-12-13 — Alberche page
- Like the other project pages (CalefaccionRenovable…), it uses bare `<button>` (≈ 25) and Tailwind colour classes,
  and `components/alberche/colores.ts` holds 18 hex colours for Leaflet. Moving the buttons to `ui/core` is ≈ 40 min.
- `documentos.ts` quotes figures from `datos.ts` in prose (119,2 ha, 18 ha, 17 ha, 2.495 m², 12 ha, 35 ha). If the data
  is regenerated, the texts must be read again by hand (≈ 15 min to template them from `datos.ts`).
- The parcel geometry is a snapshot of 2026-12-13. A cadastral change (segregation, regrouping) is not picked up.

### 2026-12-15 — Diseño 5 Russian doll
- The copies are merged once and never animate. If a still copy ever looks wrong (a bus frozen mid-road), the fix is to
  leave moving pieces out of the template (≈ 30 min: a `quieto` flag on `EnRuta`).
- The template mounts the whole previous scene, including its `useFrame` animations, every frame, invisibly. Cheap on
  CPU today; unmounting it after the merge would save it (≈ 20 min, but the merge must be redone when the projects load).
- `MUNECAS` in `munecas.tsx` holds hand-picked sizes and angles per scale (e.g. clear of the country's port at 8°). A
  piece added later near a scale's edge can land under a copy: check the eight maps with
  `scripts/diseno5/capturar.py … --escalas`.

## 2026-12-15 — Alberche: 6.6 MB of images and a PDF in the repository

`public/alberche/` holds 21 JPEG captures (~3.8 MB) and the NNSS chapters 7-10 PDF (2.8 MB). Fine at this size;
if more projects attach source documents this way, move them to object storage (the platform's uploads) — about an
hour per project today, no code change beyond the paths in `normativa.ts`. The conclusions in `Situacion.tsx` and
`documentos.ts` quote figures (99 ha zone B, 17 ha burnt, 120 m², 1 %) by hand: if `datos.ts` changes they must be
re-read. The new cards add more bare `<button>` elements (chips, filters, gallery), as in the rest of the page.

## 2026-12-15 — Alberche: 11 MB under public/alberche, and law dates written into sentences

`public/alberche/` is now ~11 MB (28 captures and two NNSS PDFs). Moving them to object storage is about an hour.
Sentences on the page quote «4 de enero de 2027» (Ley LIDER entry into force) and say what Ley 9/2001 allowed «hasta
el 3 de enero»: after that date they should be reread and the past-tense ones rewritten (~20 minutes).

## 2026-12-15 — SolarCrowd gallery hotlinks comunidadsolar.es

The Comunidad Solar logo and the Torrontera / Fuente Álamo photos load from comunidadsolar.es: the sandbox could not
reach that host to copy them into `/uploads`. If that site renames a file, the card shows a grey box. Copying the three
files is 10 minutes from a browser session. The «más de 7 millones» figure is an estimate, see `TOTALES_CERRADOS`.

### 2026-12-15 — Contabilidad
- `xlsx` 0.18.5 is the last version on npm and has two published advisories (prototype pollution, ReDoS) when opening a
  hostile file. It runs only in the browser, on files the person chooses. The fixed versions are only on SheetJS's own
  server. Replacing it means a reader for the old binary `.xls` CaixaBank sends: ≈ 1 day.
- The holidays of the filing calendar are not computed, only weekends (≈ 1 h with a yearly list).
- Form 347 does not include rents, grants received nor cash over 6.000 €; 390 is shown with the boxes of the 303.
- The estimate of the 200 puts interest, bank fees and anything without an invoice on the exempt side, which overstates the
  taxable base. An adviser files the real one.
- The new write routes are not declared in `seguridad/politica.ts` (like the other ≈ 175 the audit already lists). All of them
  sit behind one gate in `contabilidad/index.ts`. Declaring them is ≈ 20 min.
