-- 2026-12-12 18:08 (Eugenio): «créame una aplicación con la URL humanity.wiki/redes que me permita gestionar todas las
-- redes sociales de Luz y Humanidad… dándole a la aprobación… se publiquen… track… engagement… seguidores… planificando
-- en un calendario… se vayan agregando la experiencia de lo que funciona y lo que no… Empecemos por la de Instagram y
-- Facebook.» Module `src/server/redes.ts`, screen `src/pages/Redes.tsx`. Admin only.

-- One row per connected profile: a Facebook Page, an Instagram professional account (and later LinkedIn, X, YouTube,
-- WhatsApp, e-mail). The key that lets us publish is encrypted with the master key (`seguridad/cifrado.ts`), never
-- stored in the clear: these rows travel in the nightly backup.
CREATE TABLE IF NOT EXISTS redes_cuentas (
  id            text PRIMARY KEY,
  red           text NOT NULL,
  externo_id    text NOT NULL,
  nombre        text,
  usuario       text,
  foto          text,
  pagina_id     text,
  token_cifrado jsonb,
  token_llave   jsonb,
  datos         jsonb NOT NULL DEFAULT '{}'::jsonb,
  conectada_por text REFERENCES users(id) ON DELETE SET NULL,
  conectada_at  timestamptz NOT NULL DEFAULT now(),
  rota_desde    timestamptz,
  rota_porque   text,
  UNIQUE (red, externo_id)
);
CREATE INDEX IF NOT EXISTS redes_cuentas_conectada_por_idx ON redes_cuentas (conectada_por);

-- A post: one idea and one picture, and one version of the text per network (below). Nothing goes out while it is a
-- «borrador»; «aprobada» goes out at `programada_at` (or at once if it has none).
CREATE TABLE IF NOT EXISTS redes_publicaciones (
  id            text PRIMARY KEY,
  idea          text NOT NULL DEFAULT '',
  imagen        text,
  estado        text NOT NULL DEFAULT 'borrador',
  programada_at timestamptz,
  aprobada_por  text REFERENCES users(id) ON DELETE SET NULL,
  aprobada_at   timestamptz,
  created_by    text REFERENCES users(id) ON DELETE SET NULL,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now(),
  archived_at   timestamptz
);
CREATE INDEX IF NOT EXISTS redes_publicaciones_programada_idx ON redes_publicaciones (programada_at) WHERE archived_at IS NULL;
CREATE INDEX IF NOT EXISTS redes_publicaciones_aprobada_por_idx ON redes_publicaciones (aprobada_por);
CREATE INDEX IF NOT EXISTS redes_publicaciones_created_by_idx ON redes_publicaciones (created_by);

-- The text of a post for one network, and what happened when it went out there (its id on that network, its link,
-- the error if any, and the latest numbers read back from it).
CREATE TABLE IF NOT EXISTS redes_versiones (
  id             text PRIMARY KEY,
  publicacion_id text NOT NULL REFERENCES redes_publicaciones(id) ON DELETE CASCADE,
  cuenta_id      text REFERENCES redes_cuentas(id) ON DELETE SET NULL,
  red            text NOT NULL,
  texto          text NOT NULL DEFAULT '',
  activa         boolean NOT NULL DEFAULT true,
  estado         text NOT NULL DEFAULT 'pendiente',
  externo_id     text,
  enlace         text,
  publicada_at   timestamptz,
  error          text,
  intentos       int NOT NULL DEFAULT 0,
  tomada_at      timestamptz,
  metricas       jsonb NOT NULL DEFAULT '{}'::jsonb,
  metricas_at    timestamptz,
  UNIQUE (publicacion_id, red)
);
CREATE INDEX IF NOT EXISTS redes_versiones_cuenta_idx ON redes_versiones (cuenta_id);
CREATE INDEX IF NOT EXISTS redes_versiones_pendientes_idx ON redes_versiones (estado) WHERE estado IN ('pendiente', 'publicando');

-- One photo per profile and day: followers and posts, so growth can be drawn over time.
CREATE TABLE IF NOT EXISTS redes_metricas (
  cuenta_id      text NOT NULL REFERENCES redes_cuentas(id) ON DELETE CASCADE,
  dia            date NOT NULL,
  seguidores     int,
  publicaciones  int,
  datos          jsonb NOT NULL DEFAULT '{}'::jsonb,
  PRIMARY KEY (cuenta_id, dia)
);

-- What works and what does not, written by Eugenio or proposed by the AI after reading the numbers. The AI reads the
-- live ones before proposing a new post.
CREATE TABLE IF NOT EXISTS redes_aprendizajes (
  id             text PRIMARY KEY,
  tipo           text NOT NULL DEFAULT 'idea',
  texto          text NOT NULL,
  red            text,
  publicacion_id text REFERENCES redes_publicaciones(id) ON DELETE SET NULL,
  autor          text NOT NULL DEFAULT 'humano',
  created_by     text REFERENCES users(id) ON DELETE SET NULL,
  created_at     timestamptz NOT NULL DEFAULT now(),
  archived_at    timestamptz
);
CREATE INDEX IF NOT EXISTS redes_aprendizajes_publicacion_idx ON redes_aprendizajes (publicacion_id);
CREATE INDEX IF NOT EXISTS redes_aprendizajes_created_by_idx ON redes_aprendizajes (created_by);

-- 2026-12-12 18:39 (Eugenio): «examine una vez a la semana los seguidores que tenemos y los que más interactúan, para
-- establecer una amistad más cercana hacia ellos». Through the official API, never scraping (decision in
-- memory/03_DECISIONS.md): the people who comment on our posts or mention us, with a public handle and counts.
-- Third-party personal data: only what they made public on our own posts, and a real delete when someone asks to be
-- forgotten (not an archive: an archived row still travels in every nightly backup).
CREATE TABLE IF NOT EXISTS redes_personas (
  id          text PRIMARY KEY,
  red         text NOT NULL,
  externo_id  text NOT NULL,
  usuario     text,
  nombre      text,
  comentarios int NOT NULL DEFAULT 0,
  menciones   int NOT NULL DEFAULT 0,
  primera_at  timestamptz,
  ultima_at   timestamptz,
  notas       text NOT NULL DEFAULT '',
  UNIQUE (red, externo_id)
);
CREATE TABLE IF NOT EXISTS redes_interacciones (
  id          text PRIMARY KEY,
  persona_id  text NOT NULL REFERENCES redes_personas(id) ON DELETE CASCADE,
  cuenta_id   text REFERENCES redes_cuentas(id) ON DELETE SET NULL,
  tipo        text NOT NULL,
  publicacion text,
  enlace      text,
  texto       text,
  fecha       timestamptz
);
CREATE INDEX IF NOT EXISTS redes_interacciones_persona_idx ON redes_interacciones (persona_id);
CREATE INDEX IF NOT EXISTS redes_interacciones_cuenta_idx ON redes_interacciones (cuenta_id);
