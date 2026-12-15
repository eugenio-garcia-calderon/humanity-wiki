-- 2026-12-15 (Eugenio, 14:10): «crea un botón que sea de feedback… abajo a la derecha flotante para que María pueda
-- decir, arréglame esto, gestióname aquello… cada 24 horas revises si María ha puesto alguna cosa… la haces y lo
-- publicas. Y lo marcas como hecho.»
-- María's requests about the tool itself. A scheduled agent reads the pending ones every day, builds them, deploys
-- and writes back what it did (`respuesta`) with `estado = 'hecho'`.
CREATE TABLE IF NOT EXISTS up_feedback (
  id          serial PRIMARY KEY,
  texto       text NOT NULL,
  autor       text NOT NULL DEFAULT '',
  -- pendiente · hecho · descartado (with the reason in `respuesta`)
  estado      text NOT NULL DEFAULT 'pendiente' CHECK (estado IN ('pendiente', 'hecho', 'descartado')),
  respuesta   text NOT NULL DEFAULT '',
  created_at  timestamptz NOT NULL DEFAULT now(),
  hecho_at    timestamptz,
  archived_at timestamptz
);
CREATE INDEX IF NOT EXISTS up_feedback_estado_idx ON up_feedback (estado, created_at) WHERE archived_at IS NULL;
