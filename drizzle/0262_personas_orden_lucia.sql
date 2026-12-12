-- 2026-12-12 13:11 (Eugenio), «Personas que han contribuido en el laboratorio de Luz & Humanidad»:
--   «pon más arriba a la Visque junto a María y Vicente. Y también más arriba a Arturo Rubio. También añade a Lucía
--   Valverde… Y Eugenio, quítale lo de coordinador…» (the projects and the role under each photo are removed in
--   VistaProyectosSitio.tsx).
--
-- «la Visque» is Gala Bischke, read as it sounds. Personas (`BDTMUR01Z33IJ3N`) is shown in the table's row order:
--  1. The order starts Eugenio, María Roca, Gala Bischke, Vicente Cano, Arturo Rubio; everybody else keeps their
--     relative order after them. Rows are found by the title of their page, so a renamed row is simply left in place.
--  2. Lucía Valverde: a person page (`KWLUCIAVALVERD`, address `lucia-valverde`, with the photo Eugenio sent) and
--     her row (`BDFLUCIAVALVERD`), right after Mohamed Said, her teammate in «Baterías de segunda vida». She also goes
--     into that project's team (`BDFBATERIASEGVI`, created by 0261).
--  3. Eugenio's «Rol» cell is emptied, only if it still holds the text 0253 put there.
-- Every step checks what it touches, and can run twice.
DO $$
DECLARE
  raiz       text := 'KWMUO4S4V663';
  personas   text := 'BDTMUR01Z33IJ3N';
  col_nombre text := 'BDCMUR01Z37GLYB';
  col_eq     text := 'BDCMUVMW1GFJEIW';   -- «Equipo» of the projects table
  baterias   text := 'BDFBATERIASEGVI';
  eugenio    text := 'BDFMVDVHJK2BBSN';
  plg        text := 'KWLUCIAVALVERD';
  flg        text := 'BDFLUCIAVALVERD';
  nom_lucia  text := 'Lucía Valverde';
  primeros   text[] := ARRAY['Eugenio García-Calderón Huerta', 'María Roca', 'Gala Bischke', 'Vicente Cano', 'Arturo Rubio'];
  u text; pub boolean; proy text; col_rol text; ord_mohamed int; n int;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM bd_tablas WHERE id = personas AND deleted_at IS NULL) THEN RETURN; END IF;
  SELECT creator_user_id, publico, proyecto_id INTO u, pub, proy FROM knowledge_windows WHERE id = raiz AND deleted_at IS NULL;
  IF u IS NULL THEN RETURN; END IF;

  -- 2. Lucía Valverde: her page and her row
  IF NOT EXISTS (SELECT 1 FROM knowledge_windows WHERE id = plg)
     AND NOT EXISTS (SELECT 1 FROM knowledge_windows WHERE creator_user_id = u AND slug = 'lucia-valverde' AND deleted_at IS NULL)
     AND NOT EXISTS (SELECT 1 FROM bd_filas WHERE tabla_id = personas AND deleted_at IS NULL AND btrim(valores->>col_nombre) = nom_lucia) THEN
    DELETE FROM direcciones_anteriores WHERE duenyo_user_id = u AND slug = 'lucia-valverde';
    INSERT INTO knowledge_windows (id, title, kind, config, publico, creator_user_id, is_ai_generated, created_by, updated_by, proyecto_id, slug)
    VALUES (plg, nom_lucia, 'pagina', jsonb_build_object(
      'portada', 'https://humanity.wiki/personas/lucia-valverde.webp',
      'imagenCompartir', 'https://humanity.wiki/personas/lucia-valverde.jpg',
      'bloques', jsonb_build_array(
        jsonb_build_object('id', 'Blucia01', 'tipo', 'parrafo', 'texto',
          'Diseñadora. En Luz & Humanidad diseñó la carcasa de las baterías recicladas del proyecto «Baterías de segunda vida para instalaciones solares»: baterías de coche eléctrico reutilizadas para guardar la energía solar en casa de familias vulnerables.')
      )),
      pub, u, false, u, u, proy, 'lucia-valverde');
  END IF;
  IF EXISTS (SELECT 1 FROM knowledge_windows WHERE id = plg AND deleted_at IS NULL)
     AND NOT EXISTS (SELECT 1 FROM bd_filas WHERE id = flg)
     AND NOT EXISTS (SELECT 1 FROM bd_filas WHERE tabla_id = personas AND pagina_id = plg AND deleted_at IS NULL) THEN
    SELECT f.orden INTO ord_mohamed FROM bd_filas f JOIN knowledge_windows w ON w.id = f.pagina_id
     WHERE f.tabla_id = personas AND f.deleted_at IS NULL AND btrim(w.title) = 'Mohamed Said' LIMIT 1;
    INSERT INTO bd_filas (id, tabla_id, valores, orden, pagina_id, created_by, updated_by)
    VALUES (flg, personas, jsonb_build_object(col_nombre, nom_lucia),
      COALESCE(ord_mohamed, (SELECT COALESCE(max(orden), -1) + 1 FROM bd_filas WHERE tabla_id = personas)), plg, u, u);
    -- in the team of «Baterías de segunda vida»
    IF EXISTS (SELECT 1 FROM bd_filas WHERE id = baterias AND deleted_at IS NULL) THEN
      INSERT INTO bd_enlaces (id, columna_id, fila_origen, clase, destino_id, orden, created_by)
      VALUES ('BDEBATERIEQUI2', col_eq, baterias, 'fila', flg,
              (SELECT COALESCE(max(orden), -1) + 1 FROM bd_enlaces WHERE columna_id = col_eq AND fila_origen = baterias), u)
      ON CONFLICT DO NOTHING;
    END IF;
  END IF;

  -- 1. The order: the five first, then everybody else as they were (Lucía right after Mohamed Said)
  WITH filas AS (
    SELECT f.id, f.orden, f.created_at,
           array_position(primeros, btrim(w.title)) AS arriba,
           CASE WHEN f.id = flg THEN 1 ELSE 0 END AS despues
    FROM bd_filas f LEFT JOIN knowledge_windows w ON w.id = f.pagina_id
    WHERE f.tabla_id = personas AND f.deleted_at IS NULL
  ), nuevo AS (
    SELECT id, (row_number() OVER (ORDER BY arriba NULLS LAST, orden, despues, created_at) - 1)::int AS o FROM filas
  )
  UPDATE bd_filas f SET orden = nuevo.o, updated_at = now()
  FROM nuevo WHERE f.id = nuevo.id AND f.orden IS DISTINCT FROM nuevo.o;
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE 'Personas: % fila(s) cambian de sitio', n;

  -- 3. Eugenio, without «Coordinador»
  SELECT id INTO col_rol FROM bd_columnas WHERE tabla_id = personas AND archived_at IS NULL AND lower(btrim(nombre)) = 'rol' ORDER BY orden LIMIT 1;
  IF col_rol IS NOT NULL THEN
    UPDATE bd_filas SET valores = valores - col_rol, updated_at = now()
    WHERE id = eugenio AND tabla_id = personas AND valores->>col_rol = 'Coordinador del Laboratorio Luz & Humanidad';
  END IF;
END $$;
