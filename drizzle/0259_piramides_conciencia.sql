-- 2026-12-12 (Eugenio): «Crea un nuevo proyecto dentro de la rama de innovación en conciencia, con su propia URL
-- dentro de luzhumanidad.com, que sea sobre la "Pirámide del Amor"…» and, the same morning: «También crea un proyecto
-- que sea la escalera de la consciencia… también en Luz y Humanidad, dentro de innovación de la consciencia… quiero
-- poder editar el contenido desde mi cuenta».
--
-- Two projects of the area «Conciencia» (`BDFMVSECNUE13`, the same area and team as the theory, 0181):
--  1. The pages, owned like the site's root page (so its owner edits them, PUT /api/piramides/:pagina), with their
--     app (`config.aplicacion`, SubpaginaSitio.tsx, under the site bar) and a two-part slug that `porRuta` resolves on
--     the site's domain: `conciencia/piramide-del-amor` and `conciencia/escalera-de-la-consciencia`. Their content
--     starts empty: the pages show their defaults (components/piramides/*.ts) until he edits them, which writes
--     `config.piramide`. Their blocks are what the project card, the server-rendered HTML and search engines read.
--  2. Other spellings of each address, answered with a 301.
--  3. A row in «Proyectos» for each, area Conciencia and team Eugenio, state «En curso», type «Invento o modelo»,
--     with the card's title and line («Título en portada», «Frase en portada», 0256).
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
      ('KWPIRAMIDEAMOR', 'conciencia/piramide-del-amor', 'La pirámide del amor', 'piramide-amor',
       'Del cuestionamiento a la aceptación y al amor, hacia uno mismo y hacia el otro: dos pirámides en espejo que se encuentran en el centro.',
       'https://humanity.wiki/piramide-amor/portada.webp', 'https://humanity.wiki/piramide-amor/portada.jpg',
       'BDFPIRAMIDEAMOR', 'BDEPIRAMIDEAM1', 'BDEPIRAMIDEAM2',
       'La pirámide del amor', 'Amor propio y amor al prójimo, en espejo: qué hace falta para subir cada escalón.',
       ARRAY['piramide-del-amor', 'pirámide-del-amor', 'conciencia/pirámide-del-amor', 'conciencia-del-ser-humano/piramide-del-amor', 'piramide-amor'],
       jsonb_build_array(
         jsonb_build_object('id', 'Bpiramor01', 'tipo', 'parrafo', 'texto',
           'Una pirámide como la de Maslow, pero del amor y en espejo. Abajo, el amor propio, en tres escalones: cuestionamiento propio, aceptación propia y amor propio. Arriba, el amor al prójimo, con los mismos tres escalones hacia el otro. Los dos amores se encuentran en el centro, porque para amar al prójimo tienes que amarte a ti mismo, y para amarte a ti mismo tienes que amar al prójimo.'),
         jsonb_build_object('id', 'Bpiramor02', 'tipo', 'titulo1', 'texto', 'Qué hace falta para subir'),
         jsonb_build_object('id', 'Bpiramor03', 'tipo', 'lista', 'texto', 'Del cuestionamiento a la aceptación: compasión y entendimiento. Hacia el otro, además, conocer su historia, porque el bien y el mal son relativos.'),
         jsonb_build_object('id', 'Bpiramor04', 'tipo', 'lista', 'texto', 'De la aceptación al amor: admiración y reconocimiento.'),
         jsonb_build_object('id', 'Bpiramor05', 'tipo', 'parrafo', 'texto',
           'En la base, las seis preguntas del cuestionamiento propio: ser consciente de quién, cómo, cuándo, dónde, con quién y para qué eres.')
       )),
      ('KWESCALERACONC', 'conciencia/escalera-de-la-consciencia', 'La escalera de la consciencia', 'escalera-consciencia',
       'Quince escalones de los sentidos a la transformación: lo que cada uno revela, la pregunta que lo abre y la virtud que lo sube.',
       'https://humanity.wiki/escalera-consciencia/portada.webp', 'https://humanity.wiki/escalera-consciencia/portada.jpg',
       'BDFESCALERACONC', 'BDEESCALERACO1', 'BDEESCALERACO2',
       'La escalera de la consciencia', 'De los sentidos a la transformación: pasado, presente, potenciales y espíritu.',
       ARRAY['escalera-de-la-consciencia', 'conciencia/escalera-de-la-conciencia', 'escalera-de-la-conciencia', 'conciencia/piramide-de-la-consciencia',
             'piramide-de-la-consciencia', 'pirámide-de-la-consciencia', 'escalera-consciencia'],
       jsonb_build_array(
         jsonb_build_object('id', 'Bescons01', 'tipo', 'parrafo', 'texto',
           'Quince escalones, de los sentidos a la transformación: sentidos, estudios, conocimiento, principios, hábitos, estrategia, mapa, abundancia, responsabilidad, sentir, misión, amor, acción, perdón y transformación. Cada uno parte de algo, revela algo, se abre con una pregunta y se sube con una virtud.'),
         jsonb_build_object('id', 'Bescons02', 'tipo', 'parrafo', 'texto',
           'Abajo, lo que somos por el pasado (ego, identidad, persona); en medio, lo que decidimos en el presente y nuestros potenciales; arriba, el espíritu. Y debajo de todo: vibración, tiempo, energía, materia y espacio.')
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
    RAISE NOTICE 'Conciencia: página %, fila %', p.pagina, p.fila;
  END LOOP;
END $$;
