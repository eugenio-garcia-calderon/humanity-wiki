-- 2026-12-15 (Eugenio): «créame una web en humanity.wiki que sea utilidad pública, que solo se pueda acceder con
-- un código… ahí metes toda la documentación que tenemos ya, la documentación que nos hace falta, las tareas
-- pendientes y permite ahí subir documentos, hacer checks… el calendario… como un videojuego… la gincana de
-- María Roca para conseguir la utilidad pública».
--
-- Four tables, all private (read only through `src/server/utilidadPublica.ts`, behind the access code):
--   up_ajustes    the access code, hashed (scrypt). Never in this file: an admin sets it from the page.
--   up_sesiones   who has typed the code: the SHA-256 of a random token, never the token itself.
--   up_tareas     the missions of the gincana, by phase (1–7), with date, owner and points.
--   up_documentos the papers: the ones still missing (no file yet) and the uploaded ones (private files).
-- Seeds carry a `semilla` key and ON CONFLICT DO NOTHING, so re-running changes nothing and María's edits stay.

CREATE TABLE IF NOT EXISTS up_ajustes (
  clave      text PRIMARY KEY,
  valor      text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS up_sesiones (
  token_hash text PRIMARY KEY,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS up_sesiones_expira_idx ON up_sesiones (expires_at);

CREATE TABLE IF NOT EXISTS up_tareas (
  id          serial PRIMARY KEY,
  fase        smallint NOT NULL CHECK (fase BETWEEN 1 AND 7),
  titulo      text NOT NULL,
  detalle     text NOT NULL DEFAULT '',
  responsable text NOT NULL DEFAULT '',
  fecha       date,
  puntos      smallint NOT NULL DEFAULT 10 CHECK (puntos BETWEEN 0 AND 100),
  orden       integer NOT NULL DEFAULT 0,
  hecho       boolean NOT NULL DEFAULT false,
  hecho_at    timestamptz,
  semilla     text UNIQUE,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now(),
  archived_at timestamptz
);
CREATE INDEX IF NOT EXISTS up_tareas_fase_idx ON up_tareas (fase, orden) WHERE archived_at IS NULL;

CREATE TABLE IF NOT EXISTS up_documentos (
  id          serial PRIMARY KEY,
  categoria   text NOT NULL,
  titulo      text NOT NULL,
  detalle     text NOT NULL DEFAULT '',
  -- falta (no file yet) · subido · firmado (signed, or final and checked)
  estado      text NOT NULL DEFAULT 'falta' CHECK (estado IN ('falta', 'subido', 'firmado')),
  borrador    text,               -- key of a draft to sign (utilidadPublicaBorradores.ts), if it has one
  url         text,               -- /uploads/privado/…, only served through the API
  nombre      text,
  tipo        text,
  bytes       integer,
  orden       integer NOT NULL DEFAULT 0,
  semilla     text UNIQUE,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now(),
  deleted_at  timestamptz          -- in the bin: restorable until it is emptied
);
CREATE INDEX IF NOT EXISTS up_documentos_cat_idx ON up_documentos (categoria, orden) WHERE deleted_at IS NULL;

-- ── THE MISSIONS ──────────────────────────────────────────────────────────────────────────────────────
-- Target: hand in the application before 1 March 2027. The two financial years it must show are 2025 and
-- 2026, so 2026 has to be closed in January and the General Assembly (15 calendar days' notice, art. 9 of
-- the statutes) held on 11 February.
INSERT INTO up_tareas (semilla, fase, orden, fecha, puntos, responsable, titulo, detalle) VALUES
 ('f1-dha-2025', 1, 1, '2026-12-18', 30, 'María', 'Pedir a la gestora DHA el cierre de cuentas de 2025',
  'Balance, cuenta de resultados y memoria económica de 2025, en el modelo de entidades sin fines lucrativos (Real Decreto 1491/2011). Pregunta también si el patrimonio neto es positivo: si es negativo no se puede conceder la utilidad pública.'),
 ('f1-dha-2026', 1, 2, '2026-12-18', 20, 'María', 'Acordar con DHA cerrar 2026 antes del 20 de enero',
  'Mismo modelo que 2025. Sin las cuentas de 2026 cerradas no se puede presentar en febrero.'),
 ('f1-rna', 1, 3, '2026-12-19', 20, 'María', 'Comprobar que los estatutos de 2025 están inscritos en el Registro',
  'Busca la resolución del Registro Nacional de Asociaciones en el correo o en la DEHú. Si no aparece, pídela por la sede electrónica del Ministerio del Interior.'),
 ('f1-nif', 1, 4, '2026-12-19', 5, 'María', 'Corregir el NIF en Notion: es G88040563',
  'Una página interna escribe G88050563. El bueno es el de la tarjeta: G88040563.'),
 ('f1-notion', 1, 5, '2026-12-22', 20, 'María', 'Subir aquí los papeles que ya tenemos en Notion',
  'Estatutos de 2025, resoluciones del Registro de 2018, 2021 y 2024, tarjeta del NIF, actas del 17/03/2025 y cuentas de 2022 y 2023. Están en Notion, en la página «Estatutos Asociación Light for Humanity».'),
 ('f1-socios', 1, 6, '2026-12-22', 10, 'María', 'Contar los socios a 31/12/2025 y a 31/12/2026',
  'Personas físicas y jurídicas, por separado. Lo pide el modelo oficial de memoria.'),
 ('f1-dehu', 1, 7, '2026-12-23', 10, 'Eugenio', 'Comprobar que el certificado digital de la asociación funciona y entrar en la DEHú',
  'El Ministerio solo notifica por la Dirección Electrónica Habilitada Única (dehu.redsara.es).'),

 ('f2-villalbilla', 2, 1, '2027-01-12', 20, 'María', 'Ayuntamiento de Villalbilla: copia del acuerdo de cesión de cubiertas y carta de colaboración',
  'La carta puede decir que la asociación impulsa la comunidad energética municipal en el CEIP Gregorio Canella y el CEIP Salvador Dalí, y que el municipio recibe el 10 % de la energía.'),
 ('f2-nuevobaztan', 2, 2, '2027-01-12', 20, 'María', 'Ayuntamiento de Nuevo Baztán: copia del acuerdo de cesión de cubiertas y carta de colaboración',
  'Nave Municipal y CEIPSO Juan de Goyeneche.'),
 ('f2-juarros', 2, 3, '2027-01-12', 10, 'Eugenio', 'Datos de las comunidades de Ibeas de Juarros y San Adrián de Juarros',
  'Ayuntamiento, cubiertas, potencia y estado a 31/12/2026.'),
 ('f2-colegios', 2, 4, '2027-01-15', 15, 'María', 'Cartas de los colegios',
  'Gregorio Canella, Salvador Dalí, Juan de Goyeneche, Corpus Christi e Hipatia (FUHEM). Una línea basta: qué hicimos con ellos y cuándo.'),
 ('f2-contratos', 2, 5, '2027-01-08', 15, 'Eugenio', 'Reunir los contratos con Comunidad Solar Power y con la Comercializadora Eléctrica Comunidad Solar',
  'Los ratificó la Asamblea del 17/03/2025. Van con la declaración sobre entidades vinculadas.'),
 ('f2-participantes', 2, 6, '2027-01-12', 15, 'Eugenio', 'Pedir a Comunidad Solar los participantes de cada comunidad y la energía repartida',
  'De 2025 y de 2026: cuántos vecinos, cuántos no eran socios antes de entrar y cuánta energía se cedió a cada ayuntamiento.'),
 ('f2-voluntariado', 2, 7, '2027-01-15', 10, 'María', 'Lista de voluntariado de 2025 y 2026',
  'Número medio de personas y en qué actividades.'),
 ('f2-idae', 2, 8, '2027-01-15', 10, 'Eugenio', 'Aclarar la subvención del IDAE de Tercio Terol',
  'Quién la recibió, en qué convocatoria y por cuánto. Si fue la asociación, hay que declararla.'),

 ('f3-cierre2026', 3, 1, '2027-01-20', 30, 'DHA', 'DHA cierra la contabilidad de 2026',
  'Balance, cuenta de resultados y memoria económica de 2026, modelo de entidades sin fines lucrativos.'),
 ('f3-patrimonio', 3, 2, '2027-01-20', 20, 'María', 'Comprobar que el patrimonio neto es positivo en 2025 y en 2026',
  'Está en el balance, en el bloque «Patrimonio neto». Si sale negativo, avisa a Eugenio antes de seguir.'),
 ('f3-cuadro', 3, 3, '2027-01-22', 20, 'DHA', 'Cuadro de costes y financiación por actividad de 2025 y de 2026',
  'Modelo en Excel del Ministerio. Las actividades son las mismas fichas de la memoria.'),
 ('f3-aeat', 3, 4, '2027-01-22', 10, 'DHA', 'Certificado de estar al corriente con Hacienda', ''),
 ('f3-ss', 3, 5, '2027-01-22', 10, 'DHA', 'Certificado de estar al corriente con la Seguridad Social', ''),
 ('f3-iae', 3, 6, '2027-01-22', 10, 'DHA', 'Alta en el IAE, o explicación de por qué no hace falta',
  'Por la venta de productos solares y la consultoría (art. 4.11 y 4.12 de los estatutos).'),

 ('f4-modelos', 4, 1, '2027-01-12', 5, 'María', 'Descargar los modelos oficiales del Ministerio',
  'Solicitud (Word), memoria de actividades (Word) y cuadro de costes (Excel), en la web del Ministerio del Interior.'),
 ('f4-mem2025', 4, 2, '2027-01-29', 30, 'María', 'Rellenar la memoria de actividades de 2025 en el modelo oficial',
  'El texto está casi entero en el documento «Memoria de actividades 2018–2026»: copiar la hoja 2025 ficha por ficha y rellenar lo que va entre corchetes.'),
 ('f4-mem2026', 4, 3, '2027-02-03', 30, 'María', 'Rellenar la memoria de actividades de 2026 en el modelo oficial',
  'Igual que la de 2025, con la hoja 2026.'),
 ('f4-informe', 4, 4, '2027-02-05', 15, 'Eugenio', 'Revisar el informe justificativo de la solicitud',
  'Está en el borrador «Solicitud de declaración de utilidad pública».'),

 ('f5-junta', 5, 1, '2027-01-26', 20, 'Junta Directiva', 'Junta Directiva: formular las cuentas de 2025 y 2026 y aprobar las memorias',
  'Hay un borrador del acta en «Papeles para firmar».'),
 ('f5-convocatoria', 5, 2, '2027-01-27', 15, 'María', 'Enviar la convocatoria de la Asamblea General del 11 de febrero',
  'Por correo a todos los socios, con al menos 15 días naturales de antelación (art. 9 de los estatutos).'),
 ('f5-asamblea', 5, 3, '2027-02-11', 40, 'Todos', 'Celebrar la Asamblea General',
  'Aprueba las cuentas de 2025 y 2026, las memorias y el acuerdo de pedir la utilidad pública.'),
 ('f5-acta', 5, 4, '2027-02-12', 15, 'María Concepción Huerta', 'Redactar y firmar el acta de la Asamblea', ''),

 ('f6-firmas', 6, 1, '2027-02-17', 30, 'Junta Directiva', 'Firmar todos los papeles de la lista «Para firmar»',
  'Certificados y declaraciones: secretaria con el visto bueno del presidente. Las memorias las firman todos los miembros de la Junta.'),
 ('f6-subir', 6, 2, '2027-02-19', 15, 'María', 'Subir aquí cada papel firmado y marcarlo en verde', ''),
 ('f6-revision', 6, 3, '2027-02-22', 20, 'María y Eugenio', 'Revisión final: toda la lista en verde', ''),

 ('f7-presentar', 7, 1, '2027-02-26', 50, 'Eugenio', 'Presentar la solicitud en la sede electrónica del Ministerio del Interior',
  'Con el certificado digital de la asociación, dirigida a la Secretaría General Técnica (Registro Nacional de Asociaciones).'),
 ('f7-justificante', 7, 2, '2027-02-26', 10, 'Eugenio', 'Guardar aquí el justificante de registro', ''),
 ('f7-dehu', 7, 3, '2027-03-05', 10, 'María', 'Revisar la DEHú cada semana mientras se resuelve',
  'El Ministerio tiene seis meses para resolver y puede pedir que se complete algo con un plazo corto.')
ON CONFLICT (semilla) DO NOTHING;

-- ── THE PAPERS ────────────────────────────────────────────────────────────────────────────────────────
INSERT INTO up_documentos (semilla, categoria, orden, titulo, detalle, borrador) VALUES
 ('d-estatutos', 'La asociación', 1, 'Estatutos vigentes (17/03/2025)', 'Original firmado.', NULL),
 ('d-rna2025', 'La asociación', 2, 'Resolución del Registro que inscribe los estatutos de 2025', 'Si no existe todavía, hay que pedirla.', NULL),
 ('d-rnahist', 'La asociación', 3, 'Resoluciones del Registro de 2018, 2021 y 2024', 'Inscripción como ZIMA PROJECT y cambios de nombre.', NULL),
 ('d-nif', 'La asociación', 4, 'Tarjeta del NIF G88040563', '', NULL),
 ('d-actas2025', 'La asociación', 5, 'Actas de la Asamblea y de la Junta del 17/03/2025', '', NULL),
 ('d-cuentas2025', 'Las cuentas', 1, 'Cuentas anuales de 2025', 'Balance, cuenta de resultados y memoria económica. Las pide DHA.', NULL),
 ('d-cuentas2026', 'Las cuentas', 2, 'Cuentas anuales de 2026', 'Mismo modelo.', NULL),
 ('d-cuadro2025', 'Las cuentas', 3, 'Cuadro de costes y financiación de 2025', 'Modelo Excel del Ministerio.', NULL),
 ('d-cuadro2026', 'Las cuentas', 4, 'Cuadro de costes y financiación de 2026', '', NULL),
 ('d-mem2025', 'La actividad', 1, 'Memoria de actividades de 2025 (modelo oficial)', 'Firmada por toda la Junta Directiva.', NULL),
 ('d-mem2026', 'La actividad', 2, 'Memoria de actividades de 2026 (modelo oficial)', 'Firmada por toda la Junta Directiva.', NULL),
 ('d-cesiones', 'La actividad', 3, 'Acuerdos de cesión de cubiertas con los ayuntamientos', 'Villalbilla y Nuevo Baztán.', NULL),
 ('d-cartas', 'La actividad', 4, 'Cartas de ayuntamientos y colegios', '', NULL),
 ('d-contratos', 'La actividad', 5, 'Contratos con Comunidad Solar', 'Comunidad Solar Power y Comercializadora Eléctrica Comunidad Solar.', NULL),
 ('d-solicitud', 'Para firmar', 1, 'Solicitud de declaración de utilidad pública', 'Firma: el presidente.', 'solicitud'),
 ('d-acta-junta', 'Para firmar', 2, 'Acta de la Junta Directiva que formula las cuentas', 'Firma: la secretaria, con el visto bueno del presidente.', 'acta-junta'),
 ('d-convocatoria', 'Para firmar', 3, 'Convocatoria de la Asamblea General', 'Firma: el presidente.', 'convocatoria'),
 ('d-acta-asamblea', 'Para firmar', 4, 'Acta de la Asamblea General', 'Firma: la secretaria, con el visto bueno del presidente.', 'acta-asamblea'),
 ('d-cert-acuerdo', 'Para firmar', 5, 'Certificado del acuerdo de solicitar la utilidad pública', 'Firma: la secretaria, con el visto bueno del presidente.', 'certificado-acuerdo'),
 ('d-cert-junta', 'Para firmar', 6, 'Certificado de la composición de la Junta Directiva', 'Firma: la secretaria, con el visto bueno del presidente.', 'certificado-junta'),
 ('d-no-retribucion', 'Para firmar', 7, 'Certificado de cargos no retribuidos en 2025 y 2026', 'Firma: la secretaria, con el visto bueno del presidente.', 'no-retribucion'),
 ('d-vinculadas', 'Para firmar', 8, 'Declaración del presidente sobre Comunidad Solar', 'Firma: el presidente.', 'vinculadas'),
 ('d-aeat', 'Certificados oficiales', 1, 'Certificado de estar al corriente con Hacienda', '', NULL),
 ('d-ss', 'Certificados oficiales', 2, 'Certificado de estar al corriente con la Seguridad Social', '', NULL),
 ('d-iae', 'Certificados oficiales', 3, 'Alta en el IAE (o explicación de por qué no procede)', '', NULL),
 ('d-justificante', 'La entrega', 1, 'Justificante de registro de la solicitud', 'El último papel de la gincana.', NULL)
ON CONFLICT (semilla) DO NOTHING;
