-- 2026-12-02 (Eugenio): «Añade como proyecto de innovación dentro de las herramientas políticas el proyecto de "mapas
-- de los retos sociales" con los indicadores y ese mapa del mundo donde introdujimos a España y sus comunidades
-- autónomas, rescátalo, ordénalo en una página y permite abrirlo con un botón grande dentro de la página, saca capturas
-- de pantalla y añádelas a la página de proyecto.»
--
-- The map is humanity.wiki/mapa (src/pages/Map.tsx): territories, challenges (objetivos) and indicators. Same three
-- steps as 0251 («Democracia orgánica moderna»):
--  1. Page «Mapas de los retos sociales» (`KWMAPASRETOS01`, slug `mapas-de-los-retos-sociales`, the one its title
--     gives), owned like the other tools. What it is, a big button (`boton.tamano = 'grande'`) that opens the map on
--     Spain, five screenshots taken on 2026-12-02 (`public/mapas-retos/`), how it works, and which data are real. The
--     text does not list which figures are real: it explains the map's own «Medido»/«Simulado» marks
--     (src/utils/origenDelDato.ts), so it cannot drift when a figure changes origin. Water indicators of Spain and
--     its communities are the named example (INE, MITECO…); per OrigenDelDato.tsx, 20,499 of 20,557 observations
--     were simulated on 2026-08-22, hence «hoy son la mayoría».
--  2. «Política» (`KWMOBSPOLARIZ01`) links it as its seventh `subpagina` block and adds it to the list in its text. Its card is in
--     src/pages/PoliticaHerramientas.tsx.
--  3. A row in «Proyectos» (`BDFMAPASRETOS01`), in «Política», built from the «Democracia directa» row; its card
--     picture is VisualMapasRetos.
-- Every step checks what it touches exists, and can run twice.
DO $$
DECLARE
  hub     text := 'KWMOBSPOLARIZ01';
  pagina  text := 'KWMAPASRETOS01';
  ruta    text := 'mapas-de-los-retos-sociales';
  titulo  text := 'Mapas de los retos sociales';
  tabla   text := 'BDTMUOOFFNGJIEG';
  col_cat text := 'BDCMUVNOEH62ZFF';
  col_nom text := 'BDCMUOOFFNJE1A5';
  cat_pol text := 'BDFMUZDLMG4BBYL';
  fila    text := 'BDFMAPASRETOS01';
  hermana text := 'BDFDEMODIRECT01';
  img     text := '/mapas-retos/';
  mapa    text := 'https://humanity.wiki/mapa?territorio=espana';
  u       text;
  cfg     jsonb;
  pub     boolean;
  proy    text;
  base    record;
BEGIN
  SELECT creator_user_id, config, publico, proyecto_id INTO u, cfg, pub, proy
  FROM knowledge_windows WHERE id = hub AND deleted_at IS NULL;
  IF u IS NULL THEN RETURN; END IF;

  -- 1. The page
  IF NOT EXISTS (SELECT 1 FROM knowledge_windows WHERE id = pagina) THEN
    DELETE FROM direcciones_anteriores WHERE duenyo_user_id = u AND slug = ruta;
    INSERT INTO knowledge_windows (id, title, kind, config, publico, creator_user_id, is_ai_generated, created_by, updated_by, proyecto_id, slug)
    VALUES (pagina, titulo, 'pagina', jsonb_build_object(
      'subtitulo', 'Los retos de cada territorio en un mapa, con sus indicadores: del mundo a España y sus comunidades autónomas',
      'portada', img || 'portada.webp', 'imagenCompartir', img || 'espana-comunidades.webp',
      'bloques', jsonb_build_array(
        jsonb_build_object('id', 'Bmaparet01', 'tipo', 'parrafo', 'texto',
          'Mapas de los retos sociales reúne en un solo mapa los grandes retos de cada territorio —agua, alimentación, vivienda, salud, convivencia, ecosistemas, educación, movilidad, energía, tecnología, empleo, gobernanza, economía…— y los mide con indicadores. Empezamos por el mundo y por España, con sus comunidades autónomas.'),
        jsonb_build_object('id', 'Bmaparet02', 'tipo', 'boton', 'texto', 'Abrir el mapa de los retos',
          'boton', jsonb_build_object('tipo', 'enlace', 'url', mapa, 'estilo', 'oscuro', 'tamano', 'grande')),
        jsonb_build_object('id', 'Bmaparet03', 'tipo', 'titulo1', 'texto', 'Así se ve'),
        jsonb_build_object('id', 'Bmaparet04', 'tipo', 'imagen', 'url', img || 'espana-comunidades.webp',
          'pie', 'España y sus comunidades autónomas, con los retos a la izquierda.', 'alt', 'Mapa de España dividido en sus comunidades autónomas, con la lista de retos (agua, alimentación, vivienda, salud…) en una columna a la izquierda.'),
        jsonb_build_object('id', 'Bmaparet05', 'tipo', 'imagen', 'url', img || 'espana-retos.webp',
          'pie', 'La ficha de España: cada cifra lleva una marca que dice si está medida o simulada.', 'alt', 'La ficha de España junto al mapa: superficie, un aviso rojo de cifras simuladas y las tarjetas de los retos con la marca «Medido».'),
        jsonb_build_object('id', 'Bmaparet06', 'tipo', 'imagen', 'url', img || 'agua-estres.webp',
          'pie', 'El agua en España y uno de sus indicadores, el estrés hídrico.', 'alt', 'El reto del agua de España, con el indicador de estrés hídrico en una esfera.'),
        jsonb_build_object('id', 'Bmaparet07', 'tipo', 'imagen', 'url', img || 'andalucia-agua.webp',
          'pie', 'El reto del agua en Andalucía, con sus indicadores alrededor.', 'alt', 'El reto del agua de Andalucía en el centro y sus indicadores en esferas alrededor.'),
        jsonb_build_object('id', 'Bmaparet08', 'tipo', 'imagen', 'url', img || 'mundo.webp',
          'pie', 'El mapa del mundo, por donde se empieza.', 'alt', 'El globo terráqueo con Europa y África, y la lista de retos a la izquierda.'),
        jsonb_build_object('id', 'Bmaparet09', 'tipo', 'titulo1', 'texto', 'Cómo funciona'),
        jsonb_build_object('id', 'Bmaparet10', 'tipo', 'lista', 'texto', 'Eliges un territorio: el mundo, un país, una comunidad autónoma o un municipio.'),
        jsonb_build_object('id', 'Bmaparet11', 'tipo', 'lista', 'texto', 'Eliges un reto, como el agua, y ves sus indicadores: acceso, calidad, consumo, disponibilidad, estrés, pérdidas, reutilización, saneamiento y sequía.'),
        jsonb_build_object('id', 'Bmaparet12', 'tipo', 'lista', 'texto', 'Cada reto e indicador se dibuja como una esfera con su valor, y desde ahí se pueden proponer retos y soluciones.'),
        jsonb_build_object('id', 'Bmaparet13', 'tipo', 'titulo1', 'texto', 'Qué datos son reales'),
        jsonb_build_object('id', 'Bmaparet14', 'tipo', 'parrafo', 'texto',
          'Cada cifra del mapa dice de dónde sale. «Medido» quiere decir que viene de una fuente: es el caso de los indicadores de agua de España y de sus comunidades autónomas, sacados del INE, del MITECO y de otras fuentes oficiales. «Simulado» quiere decir que se puso para enseñar cómo funciona la herramienta: esas cifras no son medidas y no se pueden citar, y hoy son la mayoría. Ir cambiándolas por datos medidos es el trabajo que queda.'),
        jsonb_build_object('id', 'Bmaparet15', 'tipo', 'boton', 'texto', 'Abrir el mapa de los retos',
          'boton', jsonb_build_object('tipo', 'enlace', 'url', mapa, 'estilo', 'oscuro', 'tamano', 'grande'))
      )),
      pub, u, false, u, u, proy, ruta);
  END IF;

  -- 2. «Política»: the seventh block and its text
  IF cfg->>'aplicacion' = 'politica-herramientas'
     AND NOT EXISTS (SELECT 1 FROM jsonb_array_elements(COALESCE(cfg->'bloques', '[]'::jsonb)) b WHERE b->>'entityId' = pagina) THEN
    cfg := jsonb_set(cfg, '{bloques}', (
      SELECT COALESCE(jsonb_agg(CASE WHEN b->>'id' = 'Bpolher0001'
        -- replace(), not a new text: if someone reworded the paragraph since 0251, their words stay
        THEN b || jsonb_build_object('texto', replace(b->>'texto',
          'la Economía pública y la Democracia orgánica moderna.',
          'la Economía pública, la Democracia orgánica moderna y los Mapas de los retos sociales.'))
        ELSE b END ORDER BY o), '[]'::jsonb)
      FROM jsonb_array_elements(COALESCE(cfg->'bloques', '[]'::jsonb)) WITH ORDINALITY AS x(b, o))
      || jsonb_build_array(jsonb_build_object('id', 'Bpolhers07', 'tipo', 'subpagina', 'entityId', pagina, 'pubTitulo', titulo)));
    UPDATE knowledge_windows SET config = cfg, version = version + 1, updated_at = now() WHERE id = hub;
  END IF;

  -- 3. The project row, in «Política»
  IF EXISTS (SELECT 1 FROM bd_tablas WHERE id = tabla AND deleted_at IS NULL)
     AND NOT EXISTS (SELECT 1 FROM bd_filas WHERE id = fila)
     AND NOT EXISTS (SELECT 1 FROM bd_filas WHERE tabla_id = tabla AND pagina_id = pagina AND deleted_at IS NULL) THEN
    SELECT * INTO base FROM bd_filas WHERE id = hermana AND deleted_at IS NULL;
    INSERT INTO bd_filas (id, tabla_id, valores, orden, pagina_id, created_by, updated_by)
    VALUES (fila, tabla,
            COALESCE(base.valores, '{}'::jsonb) || jsonb_build_object(col_nom, titulo),
            (SELECT COALESCE(max(orden), -1) + 1 FROM bd_filas WHERE tabla_id = tabla),
            pagina, COALESCE(base.created_by, u), COALESCE(base.updated_by, u));
    IF EXISTS (SELECT 1 FROM bd_columnas WHERE id = col_cat AND archived_at IS NULL)
       AND EXISTS (SELECT 1 FROM bd_filas WHERE id = cat_pol AND deleted_at IS NULL) THEN
      INSERT INTO bd_enlaces (id, columna_id, fila_origen, clase, destino_id, orden, created_by)
      VALUES ('BDE' || substr(md5(fila || cat_pol), 1, 14), col_cat, fila, 'fila', cat_pol, 0, COALESCE(base.created_by, u))
      ON CONFLICT DO NOTHING;
    END IF;
  END IF;
  RAISE NOTICE 'Mapas de los retos sociales: página %, fila %', pagina, fila;
END $$;
