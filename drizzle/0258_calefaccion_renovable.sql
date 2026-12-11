-- 2026-12-11 (Eugenio): «Sistema de aerotermia combinado con leña, depósito de inercia grande… lo quiero en un
-- formato web en luzhumanidad.com. Quiero que crees un proyecto dentro del área de innovación de energía que explique
-- de forma gráfica y animada cómo funcionaría ese sistema cuando tenemos energía solar fotovoltaica… Públicalo bajo el
-- dominio de luzhumanidad.com/energía/calefacción… que sea una calefacción basada en renovables, que son la biomasa y
-- la energía solar, y que se explique un poco también las ventajas con respecto a sistemas que dependen de
-- combustibles fósiles.»
--
--  1. The page «Calefacción renovable: sol y leña» (`KWCALEFRENOV01`), owned like the site's root page, with
--     `config.aplicacion` = 'calefaccion-renovable' (src/pages/CalefaccionRenovable.tsx under the site bar,
--     SubpaginaSitio.tsx) and the two-part slug `energia/calefaccion`: a two-part slug is what `porRuta` (sitios.ts)
--     resolves on the site's domain, and what `rutaBonita` prefers for the card's link. Its blocks are what the
--     project card, the server-rendered HTML and search engines read.
--  2. Old addresses (`direcciones_anteriores`) that answer with a 301 to it: the accented spelling Eugenio wrote
--     («energía/calefacción»), the hyphenated one («energia-calefaccion») and the short ones.
--  3. A row in «Proyectos» (`BDFCALEFRENOV01`), area Energía (taken from the «Luz para Kenia» row, as 0204 did),
--     state «En curso», type «Invento o modelo», with its card's title and line («Título en portada», «Frase en
--     portada», 0256).
-- Every step checks what it touches exists, and can run twice.
DO $$
DECLARE
  raiz     text := 'KWMUO4S4V663';
  pagina   text := 'KWCALEFRENOV01';
  ruta     text := 'energia/calefaccion';
  titulo   text := 'Calefacción renovable: sol y leña';
  tabla    text := 'BDTMUOOFFNGJIEG';
  fila     text := 'BDFCALEFRENOV01';
  col_nom  text := 'BDCMUOOFFNJE1A5';
  col_est  text := 'BDCJ64F1ASLAPH';
  col_tipo text := 'BDCTIPOPROYECT1';
  col_fec  text := 'BDCMUR28JC1UKN9';
  col_area text := 'BDCMUVNOEH62ZFF';
  kenia    text := 'BDFNTUT0U667BPC1';
  portada  text := 'https://humanity.wiki/calefaccion-renovable/portada.webp';
  compartir text := 'https://humanity.wiki/calefaccion-renovable/portada.jpg';
  u text; pub boolean; proy text;
  col_tit text; col_fra text;
  vieja text;
BEGIN
  SELECT creator_user_id, publico, proyecto_id INTO u, pub, proy FROM knowledge_windows WHERE id = raiz AND deleted_at IS NULL;
  IF u IS NULL THEN RETURN; END IF;

  -- 1. The page
  IF NOT EXISTS (SELECT 1 FROM knowledge_windows WHERE id = pagina)
     AND NOT EXISTS (SELECT 1 FROM knowledge_windows WHERE creator_user_id = u AND slug = ruta) THEN
    DELETE FROM direcciones_anteriores WHERE duenyo_user_id = u AND slug = ruta;
    INSERT INTO knowledge_windows (id, title, kind, config, publico, creator_user_id, is_ai_generated, created_by, updated_by, proyecto_id, slug)
    VALUES (pagina, titulo, 'pagina', jsonb_build_object(
      'aplicacion', 'calefaccion-renovable',
      'subtitulo', 'Aerotermia movida por el sol, una hidroestufa con la leña del bosque y un depósito de inercia: calefacción sin gasóleo en una casa sin red',
      'portada', portada, 'imagenCompartir', compartir,
      'bloques', jsonb_build_array(
        jsonb_build_object('id', 'Bcalren01', 'tipo', 'parrafo', 'texto',
          'Un sistema de calefacción para una casa en el campo de Madrid, sin conexión a la red eléctrica, que solo usa energías renovables: el sol y la biomasa. Los paneles solares (15 kWp, unos 8 kW en las horas buenas de un día de invierno) mueven una bomba de calor aire-agua que multiplica por tres cada kWh; una hidroestufa de leña de 25 kW, con la leña de nuestro propio bosque, cubre los días nublados y las noches; y un depósito de inercia guarda el calor de los dos para repartirlo por diez radiadores.'),
        jsonb_build_object('id', 'Bcalren02', 'tipo', 'titulo1', 'texto', 'Qué puedes hacer en esta página'),
        jsonb_build_object('id', 'Bcalren03', 'tipo', 'lista', 'texto', 'Ver el sistema funcionando hora a hora en un día de sol, un día nublado y una ola de frío: el sol, la aerotermia, el depósito, la estufa, los radiadores y la temperatura de la casa.'),
        jsonb_build_object('id', 'Bcalren04', 'tipo', 'lista', 'texto', 'Cambiar cada equipo: potencia solar, aerotermia y su COP, litros del depósito, potencia de la estufa, conexión en paralelo o en serie, horarios y temperaturas.'),
        jsonb_build_object('id', 'Bcalren05', 'tipo', 'lista', 'texto', 'Diseñar la casa: sus pérdidas por muros, tejado, ventanas y suelo, su inercia, las mejoras de aislamiento y lo que ahorra cada una, y cada radiador con su estancia, su potencia y su temperatura.'),
        jsonb_build_object('id', 'Bcalren06', 'tipo', 'lista', 'texto', 'Calcular las horas de estufa y los kilos de leña de cada tipo de día y de todo el invierno.'),
        jsonb_build_object('id', 'Bcalren07', 'tipo', 'lista', 'texto', 'Hacer el presupuesto con el precio de cada componente, marcar lo que ya se tiene, llevar las compras y calcular la cuota de un préstamo según su interés y su plazo.'),
        jsonb_build_object('id', 'Bcalren08', 'tipo', 'lista', 'texto', 'Comparar con una caldera de gasóleo o de propano y con el generador diésel: coste al año, coste en veinte años y CO₂ fósil.'),
        jsonb_build_object('id', 'Bcalren09', 'tipo', 'parrafo', 'texto',
          'Las cifras son órdenes de magnitud para decidir, no un proyecto de instalación: antes de comprar, un instalador debe hacer el cálculo de cargas de la casa.')
      )),
      pub, u, false, u, u, proy, ruta);
  END IF;

  -- 2. Other spellings of the address
  IF EXISTS (SELECT 1 FROM knowledge_windows WHERE id = pagina AND deleted_at IS NULL) THEN
    FOREACH vieja IN ARRAY ARRAY['energía/calefacción', 'energia/calefacción', 'energía/calefaccion', 'energia-calefaccion', 'energía-calefacción',
                                 'calefaccion', 'calefacción', 'calefaccion-renovable'] LOOP
      IF NOT EXISTS (SELECT 1 FROM knowledge_windows WHERE creator_user_id = u AND slug = vieja AND deleted_at IS NULL) THEN
        INSERT INTO direcciones_anteriores (duenyo_user_id, slug, pagina_id) VALUES (u, vieja, pagina) ON CONFLICT DO NOTHING;
      END IF;
    END LOOP;
  END IF;

  -- 3. The row in «Proyectos», area Energía
  IF EXISTS (SELECT 1 FROM bd_tablas WHERE id = tabla AND deleted_at IS NULL)
     AND EXISTS (SELECT 1 FROM knowledge_windows WHERE id = pagina AND deleted_at IS NULL)
     AND NOT EXISTS (SELECT 1 FROM bd_filas WHERE id = fila)
     AND NOT EXISTS (SELECT 1 FROM bd_filas WHERE tabla_id = tabla AND pagina_id = pagina AND deleted_at IS NULL) THEN
    SELECT id INTO col_tit FROM bd_columnas WHERE tabla_id = tabla AND archived_at IS NULL AND lower(btrim(nombre)) = 'título en portada' LIMIT 1;
    SELECT id INTO col_fra FROM bd_columnas WHERE tabla_id = tabla AND archived_at IS NULL AND lower(btrim(nombre)) = 'frase en portada' LIMIT 1;
    INSERT INTO bd_filas (id, tabla_id, valores, orden, pagina_id, created_by, updated_by)
    VALUES (fila, tabla,
      jsonb_build_object(col_nom, titulo, col_est, 'OPT4E5WTHWLKCV', col_tipo, 'OPTTIPOINVENTO1', col_fec, '2026')
        || CASE WHEN col_tit IS NOT NULL THEN jsonb_build_object(col_tit, 'Calefacción con sol y leña') ELSE '{}'::jsonb END
        || CASE WHEN col_fra IS NOT NULL THEN jsonb_build_object(col_fra, 'Aerotermia solar, hidroestufa de leña y depósito de inercia: el simulador, el presupuesto y la financiación.') ELSE '{}'::jsonb END,
      (SELECT COALESCE(max(orden), -1) + 1 FROM bd_filas WHERE tabla_id = tabla), pagina, u, u);
    IF EXISTS (SELECT 1 FROM bd_columnas WHERE id = col_area AND archived_at IS NULL) THEN
      INSERT INTO bd_enlaces (id, columna_id, fila_origen, clase, destino_id, orden, created_by)
      SELECT 'BDECALEFRENOV1', col_area, fila, 'fila', e.destino_id, 0, u
      FROM bd_enlaces e WHERE e.columna_id = col_area AND e.fila_origen = kenia
      ORDER BY e.orden LIMIT 1
      ON CONFLICT DO NOTHING;
    END IF;
  END IF;
  RAISE NOTICE 'Calefacción renovable: página %, fila %', pagina, fila;
END $$;
