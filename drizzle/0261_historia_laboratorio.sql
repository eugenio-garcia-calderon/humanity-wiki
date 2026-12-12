-- 2026-12-12 (Eugenio), «Cómo ha crecido el laboratorio» in luzhumanidad.com:
--   «Se empezó en 2017 por un proyecto que falta, en el ámbito de la energía: 60 días sin electricidad viviendo con
--   energía solar… cogió la mochila, un panel solar de 20 vatios, y recorrió miles de kilómetros cargando su teléfono
--   con la energía del sol, haciendo autostop a través de Brasil, Argentina, Chile y Bolivia…» / «De la Vuelta a España
--   en bicicleta solar: mételo en el proyecto de pedaleo solar e integra el proyecto de bicicleta solar con el de
--   activismo energético, ya que están unidos. Llámalo Vuelta a España en bicicleta solar.» / «…empezando también en
--   2018 con el proyecto de Luz del Amazonas».
--
--  1. A new project «60 días sin electricidad viviendo con energía solar» (2017, area Energía, team Eugenio): its page
--     `KW60DIASSINELE` at `energia/60-dias-sin-electricidad`, with his video and his story, and its row. State and type
--     copied from «Activismo energético», a finished project of the same kind; area Energía from «Luz para Kenia».
--  2. «Activismo energético» (page `KWMVDXKJP37DNE`, row `BDFMVDXKJOXKN8D`) becomes «Vuelta a España en bicicleta
--     solar»:
--     - its page gets the video of the trip after the first paragraph and a line on where the idea came from;
--     - it takes the technical section of «Bicicleta Solar» («Cómo funciona la bicicleta solar…», up to before
--       «Decenas de exposiciones locales…»), so nothing about the bike is lost;
--     - its address becomes `vuelta-a-espana-en-bicicleta-solar`;
--     - its row is renamed, starts in 2017 (drawn that year, ridden in 2018, as Eugenio said; 0249 had already put
--       the bike in 2017), and also gets the area of «Bicicleta Solar» (Movilidad).
--     «Bicicleta Solar» (page `KWMUVNM5V1518I`, row `BDFMUVNM5UY0H12`) is archived, not deleted, and its address
--     and the old one of «Activismo energético» answer with a 301 to the joined page.
--  3. «Luz del Amazonas» starts in 2018 (it said 2019). Only the year of its Fecha Inicio changes, and only if it
--     still says 2019.
--  4. (12:57) «Enlace YouTube al proyecto de Villabosque»: the video goes into «Comunidad y Ecoaldea Villabosque»
--     (`KWNT69W7O4ZXH2P`) after its first paragraph.
--  5. (12:57) A new project «Baterías de segunda vida para instalaciones solares» (area Energía, team Eugenio): EV
--     batteries reused for home solar storage, with Second Life Battery, E13 Batteries, Lucía Valverde, Karim and
--     Mohamed Said. Year 2024: Eugenio gave none, and his video of the project was published in June 2024 — the
--     earliest date we have. Page `KWBATERIASEGVID` at `energia/baterias-segunda-vida`, row `BDFBATERIASEGVI`.
-- Every step checks what it touches, and can run twice.
DO $$
DECLARE
  raiz      text := 'KWMUO4S4V663';
  tabla     text := 'BDTMUOOFFNGJIEG';
  col_nom   text := 'BDCMUOOFFNJE1A5';
  col_est   text := 'BDCJ64F1ASLAPH';
  col_tipo  text := 'BDCTIPOPROYECT1';
  col_fec   text := 'BDCMUR28JC1UKN9';
  col_area  text := 'BDCMUVNOEH62ZFF';
  col_eq    text := 'BDCMUVMW1GFJEIW';
  persona   text := 'BDFMVDVHJK2BBSN';
  kenia     text := 'BDFNTUT0U667BPC1';  -- «Luz para Kenia», whose area is Energía (as 0204 and 0258)
  -- 1
  p60       text := 'KW60DIASSINELE';
  f60       text := 'BDF60DIASSINELE';
  ruta60    text := 'energia/60-dias-sin-electricidad';
  tit60     text := '60 días sin electricidad viviendo con energía solar';
  -- 2
  pa        text := 'KWMVDXKJP37DNE';   -- Activismo energético → Vuelta a España en bicicleta solar
  fa        text := 'BDFMVDXKJOXKN8D';
  pb        text := 'KWMUVNM5V1518I';   -- Bicicleta Solar (archived)
  fb        text := 'BDFMUVNM5UY0H12';
  rutaA     text := 'vuelta-a-espana-en-bicicleta-solar';
  titA      text := 'Vuelta a España en bicicleta solar';
  -- 3
  pamazonas text := 'KWNTLH4E2OCT1W9';
  -- 4
  pvilla    text := 'KWNT69W7O4ZXH2P';
  bl_v jsonb; iv int;
  -- 5
  pbat      text := 'KWBATERIASEGVID';
  fbat      text := 'BDFBATERIASEGVI';
  rutaBat   text := 'energia/baterias-segunda-vida';
  titBat    text := 'Baterías de segunda vida para instalaciones solares';
  u text; pub boolean; proy text; dueno text;
  col_tit text; col_fra text;
  bl_a jsonb; bl_b jsonb; nuevo jsonb;
  i0 int; i1 int; im int; n_a int;
  vieja text; n int;
BEGIN
  SELECT creator_user_id, publico, proyecto_id INTO u, pub, proy FROM knowledge_windows WHERE id = raiz AND deleted_at IS NULL;
  IF u IS NULL THEN RETURN; END IF;
  SELECT id INTO col_tit FROM bd_columnas WHERE tabla_id = tabla AND archived_at IS NULL AND lower(btrim(nombre)) = 'título en portada' LIMIT 1;
  SELECT id INTO col_fra FROM bd_columnas WHERE tabla_id = tabla AND archived_at IS NULL AND lower(btrim(nombre)) = 'frase en portada' LIMIT 1;

  -- ── 1. 60 días sin electricidad ─────────────────────────────────────────────────────────────────────────────
  IF NOT EXISTS (SELECT 1 FROM knowledge_windows WHERE id = p60)
     AND NOT EXISTS (SELECT 1 FROM knowledge_windows WHERE creator_user_id = u AND slug = ruta60) THEN
    DELETE FROM direcciones_anteriores WHERE duenyo_user_id = u AND slug = ruta60;
    INSERT INTO knowledge_windows (id, title, kind, config, publico, creator_user_id, is_ai_generated, created_by, updated_by, proyecto_id, slug)
    VALUES (p60, tit60, 'pagina', jsonb_build_object(
      'subtitulo', 'Una mochila, una tienda de campaña y un panel solar de 20 vatios: miles de kilómetros haciendo autostop por Brasil, Argentina, Chile y Bolivia.',
      'portada', 'https://humanity.wiki/sesenta-dias-sin-electricidad/ilustracion.webp',
      'imagenCompartir', 'https://humanity.wiki/sesenta-dias-sin-electricidad/ilustracion.jpg',
      'bloques', jsonb_build_array(
        jsonb_build_object('id', 'B60dias01', 'tipo', 'parrafo', 'texto',
          'En 2017, Eugenio García-Calderón se puso un reto: vivir 60 días sin electricidad, solo con energía solar. Cogió la mochila, una tienda de campaña y un panel solar de 20 vatios, y recorrió miles de kilómetros haciendo autostop por Brasil, Argentina, Chile y Bolivia, cargando su teléfono con la energía del sol.'),
        jsonb_build_object('id', 'B60dias02', 'tipo', 'medio', 'medio', 'youtube', 'medioId', 'q1Bh64-tmYc',
          'url', 'https://youtu.be/q1Bh64-tmYc', 'pie', 'El reto de los 60 días sin electricidad, haciendo autostop por Latinoamérica.'),
        jsonb_build_object('id', 'B60dias03', 'tipo', 'titulo2', 'texto', 'El reto'),
        jsonb_build_object('id', 'B60dias04', 'tipo', 'lista', 'texto', 'Cuándo: en 2017, durante 60 días.'),
        jsonb_build_object('id', 'B60dias05', 'tipo', 'lista', 'texto', 'Dónde: Brasil, Argentina, Chile y Bolivia, haciendo autostop.'),
        jsonb_build_object('id', 'B60dias06', 'tipo', 'lista', 'texto', 'Con qué: una mochila, una tienda de campaña y un panel solar de 20 vatios.'),
        jsonb_build_object('id', 'B60dias07', 'tipo', 'lista', 'texto', 'La energía: el teléfono, cargado con el sol. Los días nublados redujo el consumo; algunos días, por necesidad, tuvo que cargarlo en la red.'),
        jsonb_build_object('id', 'B60dias08', 'tipo', 'parrafo', 'texto',
          'Con esa energía pudo seguir compartiendo en redes sociales su experiencia: vivir en una tienda de campaña, hacer autostop y conocer a cientos de personas.'),
        jsonb_build_object('id', 'B60dias09', 'tipo', 'titulo2', 'texto', 'Lo que encontró en el camino'),
        jsonb_build_object('id', 'B60dias10', 'tipo', 'parrafo', 'texto',
          'El viaje le inspiró y le reconectó con la humanidad, con toda la gente que le ayudó en el camino: hacer autostop es un filtro de buenas personas.'),
        jsonb_build_object('id', 'B60dias11', 'tipo', 'parrafo', 'texto',
          'En 2017 conoció a Lanna Sanches Dogo, periodista y activista brasileña, que le guió por el Amazonas y por toda Latinoamérica con su alegre forma de ser y su gran corazón, y le inspiró a volcar su conocimiento en ese continente.'),
        jsonb_build_object('id', 'B60dias12', 'tipo', 'titulo2', 'texto', 'Lo que nació de ahí'),
        jsonb_build_object('id', 'B60dias13', 'tipo', 'parrafo', 'texto',
          'Aquel viaje le cambió la vida. Decidió crear Luz & Humanidad y seguir con las aventuras solares:'),
        jsonb_build_object('id', 'B60dias14', 'tipo', 'lista', 'texto', 'Vuelta a España en bicicleta solar: la dibujó por primera vez en 2017 y se hizo realidad en 2018.'),
        jsonb_build_object('id', 'B60dias15', 'tipo', 'lista', 'texto', 'Luz del Amazonas: desde 2018, energía solar para comunidades del Amazonas sin acceso a la electricidad.'),
        jsonb_build_object('id', 'B60dias16', 'tipo', 'parrafo', 'texto',
          'De ahí viene también el nombre del laboratorio: llevar luz a la humanidad, y también en el sentido literal, llevando la energía solar a las comunidades de Latinoamérica que todavía viven sin electricidad.')
      )),
      pub, u, false, u, u, proy, ruta60);
  END IF;
  IF EXISTS (SELECT 1 FROM knowledge_windows WHERE id = p60 AND deleted_at IS NULL) THEN
    FOREACH vieja IN ARRAY ARRAY['60-dias-sin-electricidad', 'energía/60-días-sin-electricidad', 'energia/60-dias-sin-luz', '60-dias-sin-luz', 'sesenta-dias-sin-electricidad'] LOOP
      IF NOT EXISTS (SELECT 1 FROM knowledge_windows WHERE creator_user_id = u AND slug = vieja AND deleted_at IS NULL) THEN
        INSERT INTO direcciones_anteriores (duenyo_user_id, slug, pagina_id) VALUES (u, vieja, p60) ON CONFLICT DO NOTHING;
      END IF;
    END LOOP;
  END IF;
  IF EXISTS (SELECT 1 FROM bd_tablas WHERE id = tabla AND deleted_at IS NULL)
     AND EXISTS (SELECT 1 FROM knowledge_windows WHERE id = p60 AND deleted_at IS NULL)
     AND NOT EXISTS (SELECT 1 FROM bd_filas WHERE id = f60)
     AND NOT EXISTS (SELECT 1 FROM bd_filas WHERE tabla_id = tabla AND pagina_id = p60 AND deleted_at IS NULL) THEN
    INSERT INTO bd_filas (id, tabla_id, valores, orden, pagina_id, created_by, updated_by)
    SELECT f60, tabla,
      jsonb_build_object(col_nom, tit60, col_fec, '2017')
        || CASE WHEN a.valores ? col_est THEN jsonb_build_object(col_est, a.valores->col_est) ELSE '{}'::jsonb END
        || CASE WHEN a.valores ? col_tipo THEN jsonb_build_object(col_tipo, a.valores->col_tipo) ELSE '{}'::jsonb END
        || CASE WHEN col_tit IS NOT NULL THEN jsonb_build_object(col_tit, '60 días sin electricidad') ELSE '{}'::jsonb END
        || CASE WHEN col_fra IS NOT NULL THEN jsonb_build_object(col_fra, 'Una mochila y un panel solar de 20 W, haciendo autostop por Latinoamérica: donde empezó todo.') ELSE '{}'::jsonb END,
      (SELECT COALESCE(max(orden), -1) + 1 FROM bd_filas WHERE tabla_id = tabla), p60, u, u
    FROM (SELECT COALESCE((SELECT valores FROM bd_filas WHERE id = fa), '{}'::jsonb) AS valores) a;
    INSERT INTO bd_enlaces (id, columna_id, fila_origen, clase, destino_id, orden, created_by)
    SELECT 'BDE60DIASAREA1', col_area, f60, 'fila', e.destino_id, 0, u
    FROM bd_enlaces e WHERE e.columna_id = col_area AND e.fila_origen = kenia ORDER BY e.orden LIMIT 1
    ON CONFLICT DO NOTHING;
    IF EXISTS (SELECT 1 FROM bd_filas WHERE id = persona AND deleted_at IS NULL) THEN
      INSERT INTO bd_enlaces (id, columna_id, fila_origen, clase, destino_id, orden, created_by)
      VALUES ('BDE60DIASEQUI1', col_eq, f60, 'fila', persona, 0, u) ON CONFLICT DO NOTHING;
    END IF;
  END IF;

  -- ── 2. Vuelta a España en bicicleta solar ───────────────────────────────────────────────────────────────────
  SELECT config->'bloques', creator_user_id INTO bl_a, dueno FROM knowledge_windows WHERE id = pa AND deleted_at IS NULL;
  IF bl_a IS NOT NULL AND jsonb_typeof(bl_a) = 'array' AND NOT bl_a @> '[{"id": "Bvuelta-video"}]' THEN
    SELECT config->'bloques' INTO bl_b FROM knowledge_windows WHERE id = pb AND deleted_at IS NULL;
    n_a := jsonb_array_length(bl_a);
    -- The technical section of «Bicicleta Solar»
    IF bl_b IS NOT NULL AND jsonb_typeof(bl_b) = 'array' THEN
      SELECT min(o) INTO i0 FROM jsonb_array_elements(bl_b) WITH ORDINALITY e(b, o) WHERE b->>'texto' LIKE 'Cómo funciona la bicicleta solar%';
      SELECT min(o) INTO i1 FROM jsonb_array_elements(bl_b) WITH ORDINALITY e(b, o) WHERE o > COALESCE(i0, 0) AND b->>'texto' LIKE 'Decenas de exposiciones locales%';
    END IF;
    -- Where it goes in the joined page: before «En los medios», or at the end
    SELECT min(o) INTO im FROM jsonb_array_elements(bl_a) WITH ORDINALITY e(b, o) WHERE b->>'tipo' LIKE 'titulo%' AND b->>'texto' LIKE 'En los medios%';
    SELECT jsonb_agg(x ORDER BY k) INTO nuevo FROM (
      SELECT b AS x, o::numeric * 10 AS k FROM jsonb_array_elements(bl_a) WITH ORDINALITY e(b, o)
      UNION ALL SELECT jsonb_build_object('id', 'Bvuelta-video', 'tipo', 'medio', 'medio', 'youtube', 'medioId', 'oAlWiGRR5pw',
                         'url', 'https://youtu.be/oAlWiGRR5pw', 'pie', 'La Vuelta a España en bicicleta solar (2018).'), 25
      UNION ALL SELECT jsonb_build_object('id', 'Bvuelta-origen', 'tipo', 'parrafo', 'texto',
                         'La idea nació en 2017, durante el reto de los 60 días sin electricidad viviendo con energía solar: Eugenio dibujó entonces la bicicleta solar por primera vez, y la vuelta se hizo realidad en 2018.'), 26
      UNION ALL SELECT b || jsonb_build_object('id', 'bs-' || COALESCE(b->>'id', o::text)), COALESCE(im, n_a + 1)::numeric * 10 - 5 + o::numeric / 1000
        FROM jsonb_array_elements(COALESCE(bl_b, '[]'::jsonb)) WITH ORDINALITY e(b, o)
        WHERE i0 IS NOT NULL AND o >= i0 AND (i1 IS NULL OR o < i1)
    ) t;
    UPDATE knowledge_windows SET config = jsonb_set(config, '{bloques}', nuevo), title = titA,
      version = version + 1, updated_at = now()
    WHERE id = pa;
    RAISE NOTICE 'Vuelta a España: % bloques (antes %), técnica de Bicicleta Solar: %', jsonb_array_length(nuevo), n_a, COALESCE(i1, 0) - COALESCE(i0, 0);
  END IF;

  IF dueno IS NOT NULL THEN
    -- Archive «Bicicleta Solar» (page and row), freeing its address
    UPDATE knowledge_windows SET archived_at = now(), slug = NULL, updated_at = now()
     WHERE id = pb AND archived_at IS NULL AND deleted_at IS NULL;
    -- Its areas join the joined row first (Movilidad)
    INSERT INTO bd_enlaces (id, columna_id, fila_origen, clase, destino_id, orden, created_by)
    SELECT 'BDEVUELTA' || substr(md5(e.destino_id), 1, 6), col_area, fa, 'fila', e.destino_id,
           (SELECT COALESCE(max(orden), -1) + 1 FROM bd_enlaces WHERE columna_id = col_area AND fila_origen = fa), u
    FROM bd_enlaces e
    WHERE e.columna_id = col_area AND e.fila_origen = fb
      AND EXISTS (SELECT 1 FROM bd_filas WHERE id = fa AND deleted_at IS NULL)
      AND NOT EXISTS (SELECT 1 FROM bd_enlaces x WHERE x.columna_id = col_area AND x.fila_origen = fa AND x.destino_id = e.destino_id)
    ON CONFLICT DO NOTHING;
    UPDATE bd_filas SET archived_at = now(), updated_at = now() WHERE id = fb AND archived_at IS NULL AND deleted_at IS NULL;

    -- The joined row: its name, and 2017
    UPDATE bd_filas
       SET valores = valores
             || jsonb_build_object(col_nom, titA)
             || CASE WHEN col_tit IS NOT NULL AND valores ? col_tit THEN jsonb_build_object(col_tit, titA) ELSE '{}'::jsonb END
             || CASE WHEN substring(valores->>col_fec from '\m\d{4}\M') = '2018'
                     THEN jsonb_build_object(col_fec, regexp_replace(valores->>col_fec, '\m2018\M', '2017')) ELSE '{}'::jsonb END,
           updated_at = now()
     WHERE id = fa AND deleted_at IS NULL AND valores->>col_nom IS DISTINCT FROM titA;

    -- The joined page's new address, and the old ones of both pointing to it
    IF NOT EXISTS (SELECT 1 FROM knowledge_windows WHERE creator_user_id = dueno AND slug = rutaA AND id <> pa AND deleted_at IS NULL) THEN
      DELETE FROM direcciones_anteriores WHERE duenyo_user_id = dueno AND slug = rutaA;
      UPDATE knowledge_windows SET slug = rutaA, updated_at = now() WHERE id = pa AND slug IS DISTINCT FROM rutaA;
    END IF;
    FOREACH vieja IN ARRAY ARRAY['activismo-energetico', 'bicicleta-solar', 'pedaleo-solar', 'vuelta-a-espana-bicicleta-solar', 'vuelta-espana-bicicleta-solar'] LOOP
      IF NOT EXISTS (SELECT 1 FROM knowledge_windows WHERE creator_user_id = dueno AND slug = vieja AND deleted_at IS NULL) THEN
        INSERT INTO direcciones_anteriores (duenyo_user_id, slug, pagina_id) VALUES (dueno, vieja, pa)
        ON CONFLICT (duenyo_user_id, slug) DO UPDATE SET pagina_id = EXCLUDED.pagina_id;
      END IF;
    END LOOP;
  END IF;

  -- ── 3. Luz del Amazonas, 2018 ───────────────────────────────────────────────────────────────────────────────
  UPDATE bd_filas
  SET valores = jsonb_set(valores, ARRAY[col_fec], to_jsonb(regexp_replace(valores->>col_fec, '\m2019\M', '2018'))),
      updated_at = now()
  WHERE tabla_id = tabla AND pagina_id = pamazonas AND deleted_at IS NULL
    AND substring(valores->>col_fec from '\m\d{4}\M') = '2019';
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE 'Luz del Amazonas: % fila(s) pasan de 2019 a 2018', n;
  -- ── 4. Villabosque: its video ───────────────────────────────────────────────────────────────────────────────
  SELECT config->'bloques' INTO bl_v FROM knowledge_windows WHERE id = pvilla AND deleted_at IS NULL;
  IF bl_v IS NOT NULL AND jsonb_typeof(bl_v) = 'array' AND NOT bl_v @> '[{"id": "Bvillabosque-video"}]'
     AND NOT bl_v @> '[{"medioId": "p5Kmzir_lGo"}]' THEN
    SELECT min(o) INTO iv FROM jsonb_array_elements(bl_v) WITH ORDINALITY e(b, o) WHERE b->>'tipo' = 'parrafo';
    SELECT jsonb_agg(x ORDER BY k) INTO nuevo FROM (
      SELECT b AS x, o::numeric * 10 AS k FROM jsonb_array_elements(bl_v) WITH ORDINALITY e(b, o)
      UNION ALL SELECT jsonb_build_object('id', 'Bvillabosque-video', 'tipo', 'medio', 'medio', 'youtube', 'medioId', 'p5Kmzir_lGo',
                         'url', 'https://youtu.be/p5Kmzir_lGo', 'pie', 'Comunidad y Ecoaldea Villabosque.'), COALESCE(iv, 0)::numeric * 10 + 5
    ) t;
    UPDATE knowledge_windows SET config = jsonb_set(config, '{bloques}', nuevo), version = version + 1, updated_at = now() WHERE id = pvilla;
  END IF;

  -- ── 5. Baterías de segunda vida ─────────────────────────────────────────────────────────────────────────────
  IF NOT EXISTS (SELECT 1 FROM knowledge_windows WHERE id = pbat)
     AND NOT EXISTS (SELECT 1 FROM knowledge_windows WHERE creator_user_id = u AND slug = rutaBat) THEN
    DELETE FROM direcciones_anteriores WHERE duenyo_user_id = u AND slug = rutaBat;
    INSERT INTO knowledge_windows (id, title, kind, config, publico, creator_user_id, is_ai_generated, created_by, updated_by, proyecto_id, slug)
    VALUES (pbat, titBat, 'pagina', jsonb_build_object(
      'subtitulo', 'Baterías de vehículos eléctricos reutilizadas para guardar la energía solar en casa de familias vulnerables.',
      'portada', 'https://humanity.wiki/baterias-segunda-vida/ilustracion.webp',
      'imagenCompartir', 'https://humanity.wiki/baterias-segunda-vida/ilustracion.jpg',
      'bloques', jsonb_build_array(
        jsonb_build_object('id', 'Bbat01', 'tipo', 'parrafo', 'texto',
          'Las baterías de los coches eléctricos todavía guardan mucha energía cuando dejan el coche. En este proyecto les dimos una segunda vida: las convertimos en baterías para instalaciones solares en viviendas.'),
        jsonb_build_object('id', 'Bbat02', 'tipo', 'medio', 'medio', 'youtube', 'medioId', 'V2nJHaZdBs8',
          'url', 'https://youtu.be/V2nJHaZdBs8', 'pie', 'Baterías reutilizadas: Second Life Battery y Light Humanity.'),
        jsonb_build_object('id', 'Bbat03', 'tipo', 'titulo2', 'texto', 'Por qué'),
        jsonb_build_object('id', 'Bbat04', 'tipo', 'lista', 'texto', 'Baterías a menor precio para familias vulnerables.'),
        jsonb_build_object('id', 'Bbat05', 'tipo', 'lista', 'texto', 'Una segunda vida para materiales tan valiosos como los que llevan las baterías, para no tener que fabricar otras nuevas.'),
        jsonb_build_object('id', 'Bbat06', 'tipo', 'titulo2', 'texto', 'Quién lo hizo'),
        jsonb_build_object('id', 'Bbat07', 'tipo', 'lista', 'texto', 'Second Life Battery: proveedor de las baterías reutilizadas.'),
        jsonb_build_object('id', 'Bbat08', 'tipo', 'lista', 'texto', 'E13 Batteries: proveedor de la electrónica.'),
        jsonb_build_object('id', 'Bbat09', 'tipo', 'lista', 'texto', 'Lucía Valverde: diseño de la carcasa de las baterías recicladas.'),
        jsonb_build_object('id', 'Bbat10', 'tipo', 'lista', 'texto', 'Eugenio García-Calderón: ingeniería, integrando los componentes de Victron y el BMS de las baterías.'),
        jsonb_build_object('id', 'Bbat11', 'tipo', 'lista', 'texto', 'Karim y Mohamed Said: montaje de los componentes electrónicos e instalación de las baterías en las viviendas.')
      )),
      pub, u, false, u, u, proy, rutaBat);
  END IF;
  IF EXISTS (SELECT 1 FROM knowledge_windows WHERE id = pbat AND deleted_at IS NULL) THEN
    FOREACH vieja IN ARRAY ARRAY['baterias-segunda-vida', 'energia/baterias-de-segunda-vida', 'energia/second-life-battery', 'second-life-battery', 'energia/baterias-recicladas'] LOOP
      IF NOT EXISTS (SELECT 1 FROM knowledge_windows WHERE creator_user_id = u AND slug = vieja AND deleted_at IS NULL) THEN
        INSERT INTO direcciones_anteriores (duenyo_user_id, slug, pagina_id) VALUES (u, vieja, pbat) ON CONFLICT DO NOTHING;
      END IF;
    END LOOP;
  END IF;
  IF EXISTS (SELECT 1 FROM bd_tablas WHERE id = tabla AND deleted_at IS NULL)
     AND EXISTS (SELECT 1 FROM knowledge_windows WHERE id = pbat AND deleted_at IS NULL)
     AND NOT EXISTS (SELECT 1 FROM bd_filas WHERE id = fbat)
     AND NOT EXISTS (SELECT 1 FROM bd_filas WHERE tabla_id = tabla AND pagina_id = pbat AND deleted_at IS NULL) THEN
    INSERT INTO bd_filas (id, tabla_id, valores, orden, pagina_id, created_by, updated_by)
    SELECT fbat, tabla,
      jsonb_build_object(col_nom, titBat, col_fec, '2024')
        || CASE WHEN a.valores ? col_est THEN jsonb_build_object(col_est, a.valores->col_est) ELSE '{}'::jsonb END
        || CASE WHEN a.valores ? col_tipo THEN jsonb_build_object(col_tipo, a.valores->col_tipo) ELSE '{}'::jsonb END
        || CASE WHEN col_tit IS NOT NULL THEN jsonb_build_object(col_tit, 'Baterías de segunda vida') ELSE '{}'::jsonb END
        || CASE WHEN col_fra IS NOT NULL THEN jsonb_build_object(col_fra, 'Baterías de coche eléctrico reutilizadas para guardar el sol en casa de familias vulnerables.') ELSE '{}'::jsonb END,
      (SELECT COALESCE(max(orden), -1) + 1 FROM bd_filas WHERE tabla_id = tabla), pbat, u, u
    FROM (SELECT COALESCE((SELECT valores FROM bd_filas WHERE id = fa), '{}'::jsonb) AS valores) a;
    INSERT INTO bd_enlaces (id, columna_id, fila_origen, clase, destino_id, orden, created_by)
    SELECT 'BDEBATERIAREA1', col_area, fbat, 'fila', e.destino_id, 0, u
    FROM bd_enlaces e WHERE e.columna_id = col_area AND e.fila_origen = kenia ORDER BY e.orden LIMIT 1
    ON CONFLICT DO NOTHING;
    IF EXISTS (SELECT 1 FROM bd_filas WHERE id = persona AND deleted_at IS NULL) THEN
      INSERT INTO bd_enlaces (id, columna_id, fila_origen, clase, destino_id, orden, created_by)
      VALUES ('BDEBATERIEQUI1', col_eq, fbat, 'fila', persona, 0, u) ON CONFLICT DO NOTHING;
    END IF;
  END IF;
END $$;
