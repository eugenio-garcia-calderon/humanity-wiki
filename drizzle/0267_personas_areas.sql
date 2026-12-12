-- 2026-12-12 17:55 (Eugenio), luzhumanidad.com, «Equipo humano Luz & Humanidad»: «Mete a Mohamed Said y a Tomás Ben Sadón
-- en Energía, junto con Paco y Pablo. Y a Sebastián Plugins, mételo en Movilidad.»
--
-- The people are grouped by their own area first (the Áreas relation of Personas, `PersonasDisenoTres.tsx`). This links
-- Mohamed Said and Tomás Bensadón to «Energía» and Sebastián Plubins (as the table spells them) to «Movilidad», in
-- Personas (`BDTMUR01Z33IJ3N`) → Sistemas (`BDTMUO8UV0QOPLO`). Rows are found by the title of their page (one letter
-- of slack for the accents, and «Ben Sadón» or «Bensadón»); the area rows by their name. A person who already has that area is left alone. Can run twice.
DO $$
DECLARE
  personas text := 'BDTMUR01Z33IJ3N';
  sistemas text := 'BDTMUO8UV0QOPLO';
  col_sis  text := 'BDCMUO8UV0UYRNB';
  col_area text;
  u        text;
  r        record;
  area     text;
  n        int := 0;
BEGIN
  -- «Áreas» of Personas is BDCMVDVN5CHMH69; if it ever moved, the first live relation from Personas to Sistemas.
  SELECT id INTO col_area FROM bd_columnas
   WHERE tabla_id = personas AND archived_at IS NULL AND tipo = 'relacion' AND config->>'tabla_destino' = sistemas
   ORDER BY (id = 'BDCMVDVN5CHMH69') DESC, orden LIMIT 1;
  IF col_area IS NULL THEN RAISE NOTICE 'Personas: no hay columna de áreas'; RETURN; END IF;
  SELECT creator_user_id INTO u FROM knowledge_windows WHERE id = 'KWMUO4S4V663';

  FOR r IN
    SELECT f.id AS fila, v.area_nombre
      FROM (VALUES ('mohamed said%', 'Energía'), ('tom_s ben%sad_n%', 'Energía'),
                   ('sebasti_n plubins%', 'Movilidad')) AS v(persona, area_nombre)
      JOIN knowledge_windows k ON lower(btrim(k.title)) LIKE v.persona AND k.deleted_at IS NULL
      JOIN bd_filas f ON f.pagina_id = k.id AND f.tabla_id = personas AND f.deleted_at IS NULL
  LOOP
    SELECT id INTO area FROM bd_filas
     WHERE tabla_id = sistemas AND deleted_at IS NULL AND lower(btrim(valores->>col_sis)) = lower(r.area_nombre) ORDER BY orden LIMIT 1;
    CONTINUE WHEN area IS NULL;
    -- The group is taken from a person's first area, so the new one goes first and the others move down one.
    IF NOT EXISTS (SELECT 1 FROM bd_enlaces WHERE columna_id = col_area AND fila_origen = r.fila AND destino_id = area) THEN
      UPDATE bd_enlaces SET orden = orden + 1 WHERE columna_id = col_area AND fila_origen = r.fila;
      INSERT INTO bd_enlaces (id, columna_id, fila_origen, clase, destino_id, orden, created_by)
      VALUES ('BDE' || upper(substr(md5(r.fila || area), 1, 12)), col_area, r.fila, 'fila', area, 0, u)
      ON CONFLICT DO NOTHING;
      n := n + 1;
    END IF;
  END LOOP;
  RAISE NOTICE 'Personas: % área(s) asignada(s)', n;
END $$;
