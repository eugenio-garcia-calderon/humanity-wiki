-- 2026-12-15 (Eugenio, 13:20): «completa misiones para que no haya tantas… unifica las misiones con los papeles también,
-- como que para que se pueda directamente desde una misión ya subir el papel necesario».
--
-- 1. A paper can belong to one mission (`tarea_id`). A mission shows its papers and uploads them in place.
--    One mission, several papers: a column on the paper, not a junction table (src/db/CLAUDE.md).
-- 2. 35 missions become 24: the ones that were two steps of the same errand are merged into one. The merged-away rows
--    are archived (never deleted) and only while nobody has ticked them.
-- 3. Two paper slots that really held several documents are split, so each file has its own slot.
-- Idempotent: every statement can run twice.

ALTER TABLE up_documentos ADD COLUMN IF NOT EXISTS tarea_id integer REFERENCES up_tareas(id);
CREATE INDEX IF NOT EXISTS up_documentos_tarea_idx ON up_documentos (tarea_id) WHERE tarea_id IS NOT NULL;

-- ── MERGES: the survivor takes the wording of both ──────────────────────────────────────────────────────
UPDATE up_tareas SET detalle = 'Balance, cuenta de resultados y memoria económica de 2025, en el modelo de entidades sin fines lucrativos (Real Decreto 1491/2011). En el mismo correo, acordar que DHA cierre también 2026 antes del 20 de enero. Pregunta si el patrimonio neto es positivo: si es negativo no se puede conceder la utilidad pública.', updated_at = now()
 WHERE semilla = 'f1-dha-2025';
UPDATE up_tareas SET titulo = 'Ayuntamientos y colegios: acuerdos de cesión y cartas de colaboración',
       detalle = 'Villalbilla (CEIP Gregorio Canella y CEIP Salvador Dalí) y Nuevo Baztán (Nave Municipal y CEIPSO Juan de Goyeneche): copia del acuerdo de cesión de cubiertas y una carta de colaboración. Y una línea de cada colegio con el que hemos trabajado (también Corpus Christi e Hipatia-FUHEM): qué hicimos y cuándo.', updated_at = now()
 WHERE semilla = 'f2-villalbilla';
UPDATE up_tareas SET titulo = 'Pedir a Comunidad Solar los datos de las comunidades energéticas',
       detalle = 'De 2025 y de 2026, por comunidad (Villalbilla, Nuevo Baztán, Ibeas de Juarros, San Adrián de Juarros): cubiertas, potencia, estado, cuántos vecinos participan, cuántos no eran socios y cuánta energía se cedió a cada ayuntamiento.', responsable = 'Eugenio', updated_at = now()
 WHERE semilla = 'f2-participantes';
UPDATE up_tareas SET titulo = 'DHA cierra la contabilidad de 2026 y comprobamos el patrimonio neto',
       detalle = 'Balance, cuenta de resultados y memoria económica de 2026. Después, mirar en el balance de 2025 y de 2026 el bloque «Patrimonio neto»: si sale negativo, avisa a Eugenio antes de seguir.', updated_at = now()
 WHERE semilla = 'f3-cierre2026';
UPDATE up_tareas SET titulo = 'Certificados de Hacienda y Seguridad Social, y el IAE',
       detalle = 'Estar al corriente con la Agencia Tributaria y con la Seguridad Social, y el alta en el IAE por la venta de productos solares y la consultoría (art. 4.11 y 4.12 de los estatutos), o una nota de por qué no hace falta. Los certificados no son obligatorios si la solicitud autoriza al Ministerio a pedirlos.', puntos = 20, updated_at = now()
 WHERE semilla = 'f3-aeat';
UPDATE up_tareas SET detalle = 'Primero descarga los modelos oficiales del Ministerio del Interior: solicitud (Word), memoria de actividades (Word) y cuadro de costes (Excel). El texto de 2025 está casi entero en el documento «Memoria de actividades 2018–2026»: copiar la hoja 2025 ficha por ficha y rellenar lo que va entre corchetes.', updated_at = now()
 WHERE semilla = 'f4-mem2025';
UPDATE up_tareas SET titulo = 'Celebrar la Asamblea General y firmar su acta',
       detalle = 'Aprueba las cuentas de 2025 y 2026, las memorias y el acuerdo de pedir la utilidad pública. Después, la secretaria redacta el acta y el certificado del acuerdo, con el visto bueno del presidente.', updated_at = now()
 WHERE semilla = 'f5-asamblea';
UPDATE up_tareas SET titulo = 'Firmar los certificados y la declaración',
       detalle = 'Certificados: la secretaria, con el visto bueno del presidente. La declaración sobre Comunidad Solar: el presidente. Las memorias las firman todos los miembros de la Junta. Sube cada papel firmado en cuanto esté.', updated_at = now()
 WHERE semilla = 'f6-firmas';
UPDATE up_tareas SET titulo = 'Revisión final: todos los papeles en dorado', updated_at = now()
 WHERE semilla = 'f6-revision';
UPDATE up_tareas SET titulo = 'Presentar la solicitud en la sede electrónica del Ministerio del Interior',
       detalle = 'Con el certificado digital de la asociación, dirigida a la Secretaría General Técnica (Registro Nacional de Asociaciones). Sube aquí la solicitud firmada y el justificante de registro.', puntos = 60, updated_at = now()
 WHERE semilla = 'f7-presentar';

UPDATE up_tareas SET detalle = 'Estatutos de 2025, las resoluciones del Registro de 2018, 2021 y 2024, la tarjeta del NIF y las actas del 17/03/2025. Están en Notion, en la página «Estatutos Asociación Light for Humanity».', updated_at = now()
 WHERE semilla = 'f1-notion';

UPDATE up_tareas SET archived_at = now()
 WHERE semilla IN ('f1-dha-2026', 'f2-nuevobaztan', 'f2-colegios', 'f2-juarros', 'f3-patrimonio', 'f3-ss', 'f3-iae',
                   'f4-modelos', 'f5-acta', 'f6-subir', 'f7-justificante')
   AND hecho = false AND archived_at IS NULL;

-- ── SPLIT SLOTS: one file each ─────────────────────────────────────────────────────────────────────────
UPDATE up_documentos SET titulo = 'Resolución del Registro de 2024 (estatutos de Light for Humanity)', detalle = '', updated_at = now()
 WHERE semilla = 'd-rnahist' AND url IS NULL;
UPDATE up_documentos SET titulo = 'Acta de la Asamblea General del 17/03/2025', detalle = 'Aprobó los estatutos de 2025 y la nueva Junta Directiva.', updated_at = now()
 WHERE semilla = 'd-actas2025' AND url IS NULL;
INSERT INTO up_documentos (semilla, categoria, orden, titulo, detalle) VALUES
 ('d-rna2018', 'La asociación', 3, 'Inscripción en el Registro (2018, como ZIMA PROJECT)', ''),
 ('d-rna2021', 'La asociación', 3, 'Resolución del cambio de nombre de 2021 (Soberanía Energética)', ''),
 ('d-actajd2025', 'La asociación', 5, 'Acta de la Junta Directiva del 17/03/2025 (comunidades energéticas)', '')
ON CONFLICT (semilla) DO NOTHING;

-- ── WHICH PAPER EACH MISSION BRINGS ────────────────────────────────────────────────────────────────────
UPDATE up_documentos d SET tarea_id = t.id
  FROM (VALUES
    ('d-estatutos', 'f1-notion'), ('d-rna2018', 'f1-notion'), ('d-rna2021', 'f1-notion'), ('d-rnahist', 'f1-notion'),
    ('d-nif', 'f1-notion'), ('d-actas2025', 'f1-notion'), ('d-actajd2025', 'f1-notion'),
    ('d-rna2025', 'f1-rna'),
    ('d-cuentas2025', 'f1-dha-2025'), ('d-cuentas2026', 'f3-cierre2026'),
    ('d-cuadro2025', 'f3-cuadro'), ('d-cuadro2026', 'f3-cuadro'),
    ('d-aeat', 'f3-aeat'), ('d-ss', 'f3-aeat'), ('d-iae', 'f3-aeat'),
    ('d-cesiones', 'f2-villalbilla'), ('d-cartas', 'f2-villalbilla'), ('d-contratos', 'f2-contratos'),
    ('d-mem2025', 'f4-mem2025'), ('d-mem2026', 'f4-mem2026'),
    ('d-acta-junta', 'f5-junta'), ('d-convocatoria', 'f5-convocatoria'),
    ('d-acta-asamblea', 'f5-asamblea'), ('d-cert-acuerdo', 'f5-asamblea'),
    ('d-cert-junta', 'f6-firmas'), ('d-no-retribucion', 'f6-firmas'), ('d-vinculadas', 'f6-firmas'),
    ('d-solicitud', 'f7-presentar'), ('d-justificante', 'f7-presentar')
  ) AS v(doc, tarea)
  JOIN up_tareas t ON t.semilla = v.tarea
 WHERE d.semilla = v.doc AND d.tarea_id IS NULL;
