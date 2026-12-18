-- 2026-12-18 (Eugenio): «Crea una nueva página dentro del área de innovación de consciencia que sea el mapa mental de
-- Jung, donde está ese famoso esquema que habla del self, del ego, de la persona, del ánima, del animus, del
-- inconsciente colectivo, y crea un esquema animado donde al hacer hover se explica la conexión entre uno y otro…
-- Publícalo cuando termines.»
--
-- A project of the area «Conciencia» (`BDFMVSECNUE13`), built like the pyramids of 0259:
--  1. The page `KWMAPAJUNGPSIQ`, owned like the site's root page, with its app (`config.aplicacion` = 'mapa-jung',
--     components/jung/MapaJung.tsx, under the site bar) at `conciencia/mapa-de-jung`. Its blocks are what the project
--     card, the server-rendered HTML and search engines read.
--  2. Other spellings of the address, answered with a 301.
--  3. A row in «Proyectos» (`BDFMAPAJUNGPSIQ`), area Conciencia and team Eugenio, «En curso», «Invento o modelo», 2026,
--     with the card's title and line.
-- Every step checks what it touches exists, and can run twice.
DO $$
DECLARE
  raiz     text := 'KWMUO4S4V663';
  tabla    text := 'BDTMUOOFFNGJIEG';
  col_nom  text := 'BDCMUOOFFNJE1A5';
  col_est  text := 'BDCJ64F1ASLAPH';
  col_tipo text := 'BDCTIPOPROYECT1';
  col_fec  text := 'BDCMUR28JC1UKN9';
  col_area text := 'BDCMUVNOEH62ZFF';
  col_eq   text := 'BDCMUVMW1GFJEIW';
  area     text := 'BDFMVSECNUE13';
  persona  text := 'BDFMVDVHJK2BBSN';
  u text; pub boolean; proy text;
  col_tit text; col_fra text;
  p record; vieja text;
BEGIN
  SELECT creator_user_id, publico, proyecto_id INTO u, pub, proy FROM knowledge_windows WHERE id = raiz AND deleted_at IS NULL;
  IF u IS NULL THEN RETURN; END IF;
  SELECT id INTO col_tit FROM bd_columnas WHERE tabla_id = tabla AND archived_at IS NULL AND lower(btrim(nombre)) = 'título en portada' LIMIT 1;
  SELECT id INTO col_fra FROM bd_columnas WHERE tabla_id = tabla AND archived_at IS NULL AND lower(btrim(nombre)) = 'frase en portada' LIMIT 1;

  FOR p IN
    SELECT * FROM (VALUES
      ('KWMAPAJUNGPSIQ', 'conciencia/mapa-de-jung', 'El mapa de la psique de Jung', 'mapa-jung',
       'Persona, ego, sombra, complejos, ánima y ánimus, arquetipos y Self: qué está dentro de qué, quién ordena a quién y cómo nos sirve para navegar el mundo exterior y el interior.',
       'https://humanity.wiki/mapa-jung/ilustracion.webp', 'https://humanity.wiki/mapa-jung/ilustracion.jpg',
       'BDFMAPAJUNGPSIQ', 'BDEMAPAJUNGPS1', 'BDEMAPAJUNGPS2',
       'El mapa de la psique de Jung', 'De la máscara al centro: un esquema animado de la psique según Carl Gustav Jung.',
       ARRAY['mapa-de-jung', 'mapa-jung', 'conciencia/mapa-jung', 'conciencia/jung', 'jung', 'conciencia/mapa-mental-de-jung',
             'mapa-mental-de-jung', 'conciencia/mapa-de-la-psique', 'mapa-de-la-psique', 'conciencia-del-ser-humano/mapa-de-jung'],
       jsonb_build_array(
         jsonb_build_object('id', 'Bjung01', 'tipo', 'parrafo', 'texto',
           'Para Carl Gustav Jung, la psique es una esfera de capas, una dentro de otra. En el borde, la persona: la máscara con la que salimos al mundo. Dentro, la consciencia, con el ego en su centro. Más adentro, el inconsciente personal, donde viven la sombra y los complejos. En el umbral, el ánima y el ánimus. En lo más hondo, el inconsciente colectivo, con los arquetipos que compartimos todos los seres humanos. Y en el centro, el Self: el centro de la psique entera, que es también el círculo completo.'),
         jsonb_build_object('id', 'Bjung02', 'tipo', 'titulo1', 'texto', 'Cuatro formas de leerlo'),
         jsonb_build_object('id', 'Bjung03', 'tipo', 'lista', 'texto', 'El mapa: qué está dentro de qué, y cómo se conecta cada figura con las demás.'),
         jsonb_build_object('id', 'Bjung04', 'tipo', 'lista', 'texto', 'Quién supervisa: el Self lo ordena todo; el ego, solo la consciencia.'),
         jsonb_build_object('id', 'Bjung05', 'tipo', 'lista', 'texto', 'Hacia fuera: cómo la psique sale al mundo exterior, con la persona, y qué proyecta en él.'),
         jsonb_build_object('id', 'Bjung06', 'tipo', 'lista', 'texto', 'Hacia dentro: el camino de individuación, de la máscara a la sombra, al ánima y al ánimus, a los arquetipos y al Self.')
       ))
    ) AS t(pagina, ruta, titulo, app, subtitulo, portada, compartir, fila, enlace_area, enlace_eq, tit_portada, fra_portada, viejas, bloques)
  LOOP
    -- 1. The page
    IF NOT EXISTS (SELECT 1 FROM knowledge_windows WHERE id = p.pagina)
       AND NOT EXISTS (SELECT 1 FROM knowledge_windows WHERE creator_user_id = u AND slug = p.ruta) THEN
      DELETE FROM direcciones_anteriores WHERE duenyo_user_id = u AND slug = p.ruta;
      INSERT INTO knowledge_windows (id, title, kind, config, publico, creator_user_id, is_ai_generated, created_by, updated_by, proyecto_id, slug)
      VALUES (p.pagina, p.titulo, 'pagina', jsonb_build_object(
        'aplicacion', p.app, 'subtitulo', p.subtitulo, 'portada', p.portada, 'imagenCompartir', p.compartir, 'bloques', p.bloques),
        pub, u, false, u, u, proy, p.ruta);
    END IF;

    -- 2. Other spellings of the address
    IF EXISTS (SELECT 1 FROM knowledge_windows WHERE id = p.pagina AND deleted_at IS NULL) THEN
      FOREACH vieja IN ARRAY p.viejas LOOP
        IF NOT EXISTS (SELECT 1 FROM knowledge_windows WHERE creator_user_id = u AND slug = vieja AND deleted_at IS NULL) THEN
          INSERT INTO direcciones_anteriores (duenyo_user_id, slug, pagina_id) VALUES (u, vieja, p.pagina) ON CONFLICT DO NOTHING;
        END IF;
      END LOOP;
    END IF;

    -- 3. The row in «Proyectos», area Conciencia, team Eugenio
    IF EXISTS (SELECT 1 FROM bd_tablas WHERE id = tabla AND deleted_at IS NULL)
       AND EXISTS (SELECT 1 FROM knowledge_windows WHERE id = p.pagina AND deleted_at IS NULL)
       AND NOT EXISTS (SELECT 1 FROM bd_filas WHERE id = p.fila)
       AND NOT EXISTS (SELECT 1 FROM bd_filas WHERE tabla_id = tabla AND pagina_id = p.pagina AND deleted_at IS NULL) THEN
      INSERT INTO bd_filas (id, tabla_id, valores, orden, pagina_id, created_by, updated_by)
      VALUES (p.fila, tabla,
        jsonb_build_object(col_nom, p.titulo, col_est, 'OPT4E5WTHWLKCV', col_tipo, 'OPTTIPOINVENTO1', col_fec, '2026')
          || CASE WHEN col_tit IS NOT NULL THEN jsonb_build_object(col_tit, p.tit_portada) ELSE '{}'::jsonb END
          || CASE WHEN col_fra IS NOT NULL THEN jsonb_build_object(col_fra, p.fra_portada) ELSE '{}'::jsonb END,
        (SELECT COALESCE(max(orden), -1) + 1 FROM bd_filas WHERE tabla_id = tabla), p.pagina, u, u);
      IF EXISTS (SELECT 1 FROM bd_columnas WHERE id = col_area AND archived_at IS NULL)
         AND EXISTS (SELECT 1 FROM bd_filas WHERE id = area AND deleted_at IS NULL) THEN
        INSERT INTO bd_enlaces (id, columna_id, fila_origen, clase, destino_id, orden, created_by)
        VALUES (p.enlace_area, col_area, p.fila, 'fila', area, 0, u) ON CONFLICT DO NOTHING;
      END IF;
      IF EXISTS (SELECT 1 FROM bd_columnas WHERE id = col_eq AND archived_at IS NULL)
         AND EXISTS (SELECT 1 FROM bd_filas WHERE id = persona AND deleted_at IS NULL) THEN
        INSERT INTO bd_enlaces (id, columna_id, fila_origen, clase, destino_id, orden, created_by)
        VALUES (p.enlace_eq, col_eq, p.fila, 'fila', persona, 0, u) ON CONFLICT DO NOTHING;
      END IF;
    END IF;
    RAISE NOTICE 'Mapa de Jung: página %, fila %', p.pagina, p.fila;
  END LOOP;
END $$;
