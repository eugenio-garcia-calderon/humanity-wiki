-- 2026-12-18 16:43 (Eugenio), luzhumanidad.com: «Dentro de informática, del área de innovación de informática, mete el
-- proyecto de Fairphone y el proyecto de Framework, que ambos son dispositivos informáticos que fomentan la
-- autorreparabilidad del usuario y la modularidad para poder mejorar las características. Añádelos en todas las
-- escalas de informática.»
--
-- Two external products shown as projects, the way «Aptera» is (a row in Proyectos with its own page):
--   · «Fairphone»: page `KWFAIRPHONE001` (/fairphone), row `BDFFAIRPHONE01`, Fecha Inicio 2013;
--   · «Framework»: page `KWFRAMEWORK001` (/framework), row `BDFFRAMEWORK01`, Fecha Inicio 2020.
-- Both: Estado «En curso», Tipo «Invento o modelo», area «Informática». No sector claims that area, so the home page
-- shows them in the «Informática» group, next to Humanity.wiki. The 3D map of scales finds them by title
-- (`P.reparables` in `src/components/sitio/disenoCinco/escalas.ts`), so the titles are part of the contract.
-- No cover picture: the makers' photos are theirs; Eugenio can add one from their press kits in the page editor.
-- Each project is guarded on its own (its page id, its row id, its slug and its title) and none runs twice.
DO $$
DECLARE
  raiz        text := 'KWMUO4S4V663';
  tabla       text := 'BDTMUOOFFNGJIEG';
  sistemas    text := 'BDTMUO8UV0QOPLO';
  col_sis     text := 'BDCMUO8UV0UYRNB';
  col_nombre  text := 'BDCMUOOFFNJE1A5';
  col_estado  text := 'BDCJ64F1ASLAPH';
  col_fecha   text := 'BDCMUR28JC1UKN9';
  col_areas   text := 'BDCMUVNOEH62ZFF';
  col_tipo    text := 'BDCTIPOPROYECT1';
  op_en_curso text := 'OPT4E5WTHWLKCV';
  op_invento  text := 'OPTTIPOINVENTO1';
  u           text;
  t           record;
  area_inf    text;
  p           jsonb;
BEGIN
  SELECT creator_user_id INTO u FROM knowledge_windows WHERE id = raiz AND deleted_at IS NULL;
  SELECT b.*, pr.publico AS proyecto_publico INTO t
  FROM bd_tablas b LEFT JOIN proyectos pr ON pr.id = b.proyecto_id
  WHERE b.id = tabla AND b.deleted_at IS NULL;
  IF NOT FOUND OR u IS NULL THEN RETURN; END IF;
  IF (SELECT count(*) FROM bd_columnas WHERE tabla_id = tabla AND archived_at IS NULL
        AND id IN (col_nombre, col_estado, col_fecha, col_areas, col_tipo)) < 5 THEN RETURN; END IF;

  SELECT id INTO area_inf FROM bd_filas
   WHERE tabla_id = sistemas AND deleted_at IS NULL AND btrim(valores->>col_sis) IN ('Informática', 'Informatica')
   ORDER BY orden LIMIT 1;

  FOR p IN SELECT * FROM jsonb_array_elements(jsonb_build_array(
    jsonb_build_object(
      'pagina', 'KWFAIRPHONE001', 'fila', 'BDFFAIRPHONE01', 'enlace', 'BDEFAIRPHONE01',
      'titulo', 'Fairphone', 'ruta', 'fairphone', 'fecha', '2013',
      'subtitulo', 'El móvil que puedes abrir y reparar tú mismo, hecho con materiales más justos.',
      'bloques', jsonb_build_array(
        jsonb_build_object('id', 'Bfph01', 'tipo', 'parrafo', 'texto',
          'Fairphone es una empresa social de Ámsterdam que nació en 2013 de una campaña sobre los minerales de conflicto. Fabrica móviles pensados para durar: modulares, reparables por quien los usa y hechos con materiales reciclados y de origen más justo.'),
        jsonb_build_object('id', 'Bfph02', 'tipo', 'titulo1', 'texto', 'Por qué está aquí'),
        jsonb_build_object('id', 'Bfph03', 'tipo', 'parrafo', 'texto',
          'Demuestra que un móvil no tiene por qué ser de usar y tirar. Si se rompe la pantalla o se gasta la batería, se cambia esa pieza en casa, con un destornillador, y el resto del teléfono sigue sirviendo.'),
        jsonb_build_object('id', 'Bfph04', 'tipo', 'titulo1', 'texto', 'Cómo lo consigue'),
        jsonb_build_object('id', 'Bfph05', 'tipo', 'lista', 'texto',
          '**Modular:** el Fairphone de sexta generación (2025) tiene doce piezas que puede cambiar el propio usuario: la batería, la pantalla, las cámaras, el altavoz, el puerto USB-C…'),
        jsonb_build_object('id', 'Bfph06', 'tipo', 'lista', 'texto',
          '**Reparable:** vende las piezas de recambio y publica guías y vídeos para cambiarlas.'),
        jsonb_build_object('id', 'Bfph07', 'tipo', 'lista', 'texto',
          '**Duradero:** cinco años de garantía y actualizaciones del sistema hasta 2033.'),
        jsonb_build_object('id', 'Bfph08', 'tipo', 'lista', 'texto',
          '**Más justo:** busca minerales sin conflicto, materiales reciclados y mejores condiciones para quien lo fabrica.'),
        jsonb_build_object('id', 'Bfph09', 'tipo', 'titulo1', 'texto', 'En el mapa de soluciones'),
        jsonb_build_object('id', 'Bfph10', 'tipo', 'parrafo', 'texto',
          'Está en el área de Informática, en todas las escalas: de la persona que arregla su propio móvil al taller de la aldea, a las leyes que obligan a reparar y a un planeta con menos basura electrónica.'),
        jsonb_build_object('id', 'Bfph11', 'tipo', 'boton', 'texto', 'Ir a la web de Fairphone',
          'boton', jsonb_build_object('tipo', 'enlace', 'url', 'https://www.fairphone.com', 'estilo', 'claro'))
      )),
    jsonb_build_object(
      'pagina', 'KWFRAMEWORK001', 'fila', 'BDFFRAMEWORK01', 'enlace', 'BDEFRAMEWORK01',
      'titulo', 'Framework', 'ruta', 'framework', 'fecha', '2020',
      'subtitulo', 'El portátil que se repara y se mejora por piezas, en vez de cambiarlo entero.',
      'bloques', jsonb_build_array(
        jsonb_build_object('id', 'Bfrw01', 'tipo', 'parrafo', 'texto',
          'Framework es una empresa de San Francisco que fundó Nirav Patel en 2020, después de dirigir el hardware de Oculus. En 2021 empezó a vender su primer portátil, el Framework Laptop 13: fino, ligero y potente, y aun así modular y reparable de arriba abajo.'),
        jsonb_build_object('id', 'Bfrw02', 'tipo', 'titulo1', 'texto', 'Por qué está aquí'),
        jsonb_build_object('id', 'Bfrw03', 'tipo', 'parrafo', 'texto',
          'Cuando un portátil se queda lento, lo normal es tirarlo entero. Con Framework se cambia solo la placa base y se conservan la pantalla, el teclado, la batería y la carcasa. Y si algo se rompe, se repara con el destornillador que viene en la caja.'),
        jsonb_build_object('id', 'Bfrw04', 'tipo', 'titulo1', 'texto', 'Cómo lo consigue'),
        jsonb_build_object('id', 'Bfrw05', 'tipo', 'lista', 'texto',
          '**Mejorable:** la placa base se sustituye por una de nueva generación sin cambiar el resto del portátil.'),
        jsonb_build_object('id', 'Bfrw06', 'tipo', 'lista', 'texto',
          '**Puertos a la carta:** tarjetas de expansión que se meten y se sacan —USB-C, USB-A, HDMI, memoria…— según lo que haga falta cada día.'),
        jsonb_build_object('id', 'Bfrw07', 'tipo', 'lista', 'texto',
          '**Reparable:** vende cada pieza por separado y publica las guías para cambiarlas.'),
        jsonb_build_object('id', 'Bfrw08', 'tipo', 'lista', 'texto',
          '**Abierto:** publica las especificaciones de sus módulos para que otros puedan fabricarlos. Ya tiene también un portátil de 16 pulgadas con el teclado y la tarjeta gráfica intercambiables.'),
        jsonb_build_object('id', 'Bfrw09', 'tipo', 'titulo1', 'texto', 'En el mapa de soluciones'),
        jsonb_build_object('id', 'Bfrw10', 'tipo', 'parrafo', 'texto',
          'Está en el área de Informática, en todas las escalas: del portátil de cada persona al taller de la aldea, a las compras de colegios y ayuntamientos y a las leyes que obligan a reparar.'),
        jsonb_build_object('id', 'Bfrw11', 'tipo', 'boton', 'texto', 'Ir a la web de Framework',
          'boton', jsonb_build_object('tipo', 'enlace', 'url', 'https://frame.work', 'estilo', 'claro'))
      ))
  )) LOOP
    IF EXISTS (SELECT 1 FROM knowledge_windows WHERE id = p->>'pagina' OR (slug = p->>'ruta' AND deleted_at IS NULL))
       OR EXISTS (SELECT 1 FROM bd_filas WHERE id = p->>'fila')
       OR EXISTS (SELECT 1 FROM bd_filas WHERE tabla_id = tabla AND deleted_at IS NULL
                    AND lower(btrim(valores->>col_nombre)) = lower(p->>'titulo')) THEN
      RAISE NOTICE 'Informática: % ya existe, no se toca', p->>'titulo';
      CONTINUE;
    END IF;

    INSERT INTO knowledge_windows (id, title, kind, config, publico, creator_user_id, is_ai_generated, created_by, updated_by, proyecto_id, slug)
    VALUES (
      p->>'pagina', p->>'titulo', 'pagina',
      jsonb_build_object('subtitulo', p->>'subtitulo', 'bloques', p->'bloques'),
      CASE WHEN t.proyecto_id IS NOT NULL THEN COALESCE(t.proyecto_publico, false) ELSE false END,
      u, false, u, u, t.proyecto_id, p->>'ruta'
    );
    INSERT INTO bd_filas (id, tabla_id, valores, orden, pagina_id, created_by, updated_by)
    VALUES (p->>'fila', tabla,
      jsonb_build_object(col_nombre, p->>'titulo', col_estado, op_en_curso, col_fecha, p->>'fecha', col_tipo, op_invento),
      (SELECT COALESCE(max(orden), -1) + 1 FROM bd_filas WHERE tabla_id = tabla), p->>'pagina', u, u);
    IF area_inf IS NOT NULL THEN
      INSERT INTO bd_enlaces (id, columna_id, fila_origen, clase, destino_id, orden, created_by)
      VALUES (p->>'enlace', col_areas, p->>'fila', 'fila', area_inf, 0, u)
      ON CONFLICT DO NOTHING;
    END IF;
    RAISE NOTICE 'Informática: proyecto % (página %) creado, área %', p->>'titulo', p->>'pagina', COALESCE(area_inf, 'sin área');
  END LOOP;
END $$;
