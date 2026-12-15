-- 2026-12-13 (Eugenio): «Proyecto Alberche… crea un proyecto dentro de la aplicación de Light Humanity, de Luz
-- Humanidad, que se llame Alberche, y agrega aquí la información de estas referencias catastrales. Haz un mapita
-- mirando el catastro, todas las 9 parcelas… y hazlo en un mapa interactivo donde podamos agregar la información de
-- interés de este proyecto. Para poder saber qué tipo de documentación podemos ir recopilando.»
--
-- The same two rows 0241 wrote for «Agricultura sintrópica»: a page and its row in the projects database of
-- luzhumanidad.com («Proyectos», `BDTMUOOFFNGJIEG`, shown by the site's root page `KWMUO4S4V663`).
--
--   · slug 'alberche': luzhumanidad.com/alberche. A one-part address opens because the page is the page of a row
--     of a table the root page shows (`madresValidas`, first branch; the lesson of 0231).
--   · config.aplicacion = 'alberche': the page shows the map of the estate (`APLICACIONES` in
--     src/pages/SubpaginaSitio.tsx). Its blocks are what the project card, the server HTML and search engines read.
--     The team's notes are saved later in `config.alberche` (src/server/alberche.ts).
--   · Public like the other projects of the site (it takes the project's visibility, as 0241 did). The page holds
--     only public data (Catastro, Comunidad de Madrid); the editor warns not to write prices or personal data.
--   · area: the row of the areas table whose name starts with «Vivienda», looked up by name. No such row → no area
--     link; nothing else changes. Team: Eugenio.
--
-- Guarded like 0241: on a database without that table, page or columns it does nothing, and it never runs twice
-- (page id, row id or address already present).
DO $$
DECLARE
  tabla        text := 'BDTMUOOFFNGJIEG';
  raiz         text := 'KWMUO4S4V663';
  col_nombre   text := 'BDCMUOOFFNJE1A5';
  col_estado   text := 'BDCJ64F1ASLAPH';
  col_fecha    text := 'BDCMUR28JC1UKN9';
  col_areas    text := 'BDCMUVNOEH62ZFF';
  col_equipo   text := 'BDCMUVMW1GFJEIW';
  op_en_curso  text := 'OPT4E5WTHWLKCV';
  area_ref     text := 'BDFMVSECNUE13';
  persona      text := 'BDFMVDVHJK2BBSN';
  pagina       text := 'KWALBERCHE0001';
  fila         text := 'BDFALBERCHE0001';
  ruta         text := 'alberche';
  u            text;
  area         text;
  col_tit      text;
  col_fra      text;
  t            record;
BEGIN
  SELECT b.*, p.publico AS proyecto_publico INTO t
  FROM bd_tablas b LEFT JOIN proyectos p ON p.id = b.proyecto_id
  WHERE b.id = tabla AND b.deleted_at IS NULL;
  IF NOT FOUND THEN RETURN; END IF;

  SELECT creator_user_id INTO u FROM knowledge_windows WHERE id = raiz AND deleted_at IS NULL;
  IF u IS NULL THEN RETURN; END IF;

  IF (SELECT count(*) FROM bd_columnas WHERE tabla_id = tabla AND archived_at IS NULL
        AND id IN (col_nombre, col_estado, col_fecha, col_areas, col_equipo)) < 5 THEN RETURN; END IF;

  IF EXISTS (SELECT 1 FROM knowledge_windows WHERE id = pagina)
     OR EXISTS (SELECT 1 FROM bd_filas WHERE id = fila)
     OR EXISTS (SELECT 1 FROM knowledge_windows WHERE creator_user_id = u AND slug = ruta) THEN RETURN; END IF;

  INSERT INTO knowledge_windows (id, title, kind, config, publico, creator_user_id, is_ai_generated, created_by, updated_by, proyecto_id, slug)
  VALUES (
    pagina, 'Alberche', 'pagina',
    jsonb_build_object(
      'aplicacion', 'alberche',
      'subtitulo', 'Una finca de nueve parcelas y 119 hectáreas en Aldea del Fresno, junto al río Alberche, dentro de la Red Natura 2000: el mapa, lo que dice cada parcela y la documentación que hay que reunir',
      'bloques', jsonb_build_array(
        jsonb_build_object('id', 'Balberche01', 'tipo', 'parrafo', 'texto',
          'El proyecto Alberche estudia una finca de nueve parcelas catastrales en Aldea del Fresno (Madrid), en los parajes Hernán V., Dehesa H. y Barranca, junto al río Alberche. Toda ella está dentro de la Zona Especial de Conservación «Cuencas de los ríos Alberche y Cofio» y de la Zona de Especial Protección para las Aves «Encinares del río Alberche y río Cofio».'),
        jsonb_build_object('id', 'Balberche02', 'tipo', 'titulo1', 'texto', 'Qué hay en esta página'),
        jsonb_build_object('id', 'Balberche03', 'tipo', 'lista', 'texto', 'Un mapa con la foto aérea, las nueve parcelas del Catastro y las zonas del plan de gestión de Red Natura 2000, más capas oficiales de la Comunidad de Madrid: terreno forestal, montes preservados, hábitats, arroyos y vías pecuarias.'),
        jsonb_build_object('id', 'Balberche04', 'tipo', 'lista', 'texto', 'Una ficha por parcela: superficie, cultivos y construcciones según el Catastro, zona de Red Natura, mapa forestal y cada afección encontrada.'),
        jsonb_build_object('id', 'Balberche05', 'tipo', 'lista', 'texto', 'La lista de documentos que hay que reunir antes de comprar, con quién los da, a qué parcelas afectan y en qué estado está cada uno.'),
        jsonb_build_object('id', 'Balberche06', 'tipo', 'lista', 'texto', 'Puntos de interés y notas que el equipo va añadiendo sobre el mapa.')
      )
    ),
    CASE WHEN t.proyecto_id IS NOT NULL THEN COALESCE(t.proyecto_publico, false) ELSE false END,
    u, false, u, u, t.proyecto_id, ruta
  );

  SELECT id INTO col_tit FROM bd_columnas WHERE tabla_id = tabla AND archived_at IS NULL AND lower(btrim(nombre)) = 'título en portada' LIMIT 1;
  SELECT id INTO col_fra FROM bd_columnas WHERE tabla_id = tabla AND archived_at IS NULL AND lower(btrim(nombre)) = 'frase en portada' LIMIT 1;
  INSERT INTO bd_filas (id, tabla_id, valores, orden, pagina_id, created_by, updated_by)
  VALUES (
    fila, tabla,
    jsonb_build_object(col_nombre, 'Alberche', col_estado, op_en_curso, col_fecha, '2026')
      || CASE WHEN col_tit IS NOT NULL THEN jsonb_build_object(col_tit, 'Finca del Alberche') ELSE '{}'::jsonb END
      || CASE WHEN col_fra IS NOT NULL THEN jsonb_build_object(col_fra, 'Nueve parcelas en Red Natura junto al río: el mapa, cada parcela y la documentación que reunir.') ELSE '{}'::jsonb END,
    (SELECT COALESCE(max(orden), -1) + 1 FROM bd_filas WHERE tabla_id = tabla),
    pagina, u, u
  );

  SELECT f.id INTO area FROM bd_filas f
  WHERE f.tabla_id = (SELECT tabla_id FROM bd_filas WHERE id = area_ref) AND f.deleted_at IS NULL
    AND EXISTS (SELECT 1 FROM jsonb_each_text(f.valores) v WHERE v.value ILIKE 'Vivienda%')
  ORDER BY f.orden LIMIT 1;
  IF area IS NOT NULL THEN
    INSERT INTO bd_enlaces (id, columna_id, fila_origen, clase, destino_id, orden, created_by)
    VALUES ('BDEALBERCHE001', col_areas, fila, 'fila', area, 0, u)
    ON CONFLICT DO NOTHING;
  END IF;
  IF EXISTS (SELECT 1 FROM bd_filas WHERE id = persona AND deleted_at IS NULL) THEN
    INSERT INTO bd_enlaces (id, columna_id, fila_origen, clase, destino_id, orden, created_by)
    VALUES ('BDEALBERCHE002', col_equipo, fila, 'fila', persona, 0, u)
    ON CONFLICT DO NOTHING;
  END IF;
  RAISE NOTICE 'Alberche: página %, fila %, área %', pagina, fila, coalesce(area, '(ninguna)');
END $$;
