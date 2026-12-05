-- 2026-12-05 (Eugenio): «una aplicación web para crear un plan financiero donde el usuario se puede registrar y crear
-- una cuenta y luego también puede compartir ese proyecto a sus compañeros de trabajo… llama a esta herramienta
-- planificador económico de proyectos, mételo como que es una herramienta de Luz y Humanidad, en el dominio de Luz y
-- Humanidad, y también en la página de proyectos para que se pueda acceder a él; quien quiera utilizarlo es gratuito
-- de momento».
--
--  1. OPEN ACCOUNTS on luzhumanidad.com: `dominios_paginas.cuentas_abiertas`. Since 2026-12-02 a login on a site's own
--     domain was only for its owner and editors (auth.ts, `dominioPropioDe`: a cookie stored for a custom domain goes
--     wherever its DNS points, and the domain's owner controls that). luzhumanidad.com is Luz & Humanidad's own
--     domain, so anybody may sign up and log in there to use the planner. Only a migration sets this column; no
--     route writes it.
--  2. `sitio.planificador = true` in the root page of the site: the address /planificador exists on this site only.
--  3. The tool's page «Planificador económico de proyectos» (`KWPLANIFICAD01`, slug of its title), owned like the
--     site, with what it is, a big button to open it and the manual.
--  4. A row in «Proyectos» (`BDFPLANIFICAD01`), area «Economía», state «En curso», type «Invento o modelo», with its
--     card's title and line («Título en portada», «Frase en portada», 0256).
-- Every step checks what it touches exists, and can run twice.

ALTER TABLE dominios_paginas ADD COLUMN IF NOT EXISTS cuentas_abiertas boolean NOT NULL DEFAULT false;
COMMENT ON COLUMN dominios_paginas.cuentas_abiertas IS
  'Anybody may sign up and log in on this domain (auth.ts). Set by migrations only: the platform''s own domains (0257: luzhumanidad.com).';

DO $$
DECLARE
  raiz     text := 'KWMUO4S4V663';
  pagina   text := 'KWPLANIFICAD01';
  ruta     text := 'planificador-economico-de-proyectos';
  titulo   text := 'Planificador económico de proyectos';
  tabla    text := 'BDTMUOOFFNGJIEG';
  fila     text := 'BDFPLANIFICAD01';
  col_nom  text := 'BDCMUOOFFNJE1A5';
  col_est  text := 'BDCJ64F1ASLAPH';
  col_tipo text := 'BDCTIPOPROYECT1';
  col_fec  text := 'BDCMUR28JC1UKN9';
  col_cat  text := 'BDCMUVNOEH62ZFF';
  cat_eco  text := 'BDFMUWKYN6B5TU3';
  app      text := 'https://luzhumanidad.com/planificador';
  u text; pub boolean; proy text; n int;
  col_tit text; col_fra text;
BEGIN
  -- 1. Open accounts
  UPDATE dominios_paginas SET cuentas_abiertas = true WHERE dominio = 'luzhumanidad.com' AND NOT cuentas_abiertas;
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE 'Planificador: cuentas abiertas en luzhumanidad.com (% fila)', n;

  SELECT creator_user_id, publico, proyecto_id INTO u, pub, proy FROM knowledge_windows WHERE id = raiz AND deleted_at IS NULL;
  IF u IS NULL THEN RETURN; END IF;

  -- 2. The address
  UPDATE knowledge_windows SET config = jsonb_set(config, '{sitio,planificador}', 'true'::jsonb), version = version + 1, updated_at = now()
  WHERE id = raiz AND config ? 'sitio' AND COALESCE(config->'sitio'->>'planificador', '') <> 'true';

  -- 3. The page
  IF NOT EXISTS (SELECT 1 FROM knowledge_windows WHERE id = pagina) THEN
    DELETE FROM direcciones_anteriores WHERE duenyo_user_id = u AND slug = ruta;
    INSERT INTO knowledge_windows (id, title, kind, config, publico, creator_user_id, is_ai_generated, created_by, updated_by, proyecto_id, slug)
    VALUES (pagina, titulo, 'pagina', jsonb_build_object(
      'subtitulo', 'El plan financiero de tu proyecto, de la primera inversión a la firma de tus inversores. Gratis.',
      'bloques', jsonb_build_array(
        jsonb_build_object('id', 'Bplanif01', 'tipo', 'parrafo', 'texto',
          'Una herramienta de Luz & Humanidad para ordenar el dinero de un proyecto: qué activos tiene (una tierra, unas edificaciones, un albergue…), cuánto cuesta cada inversión y con quién se hace, cuándo empieza a dar ingresos y con qué gastos, y qué resultado sale año a año. Con todo eso prepara el dossier para inversores y, si se busca financiación, el contrato de préstamo con firma online.'),
        jsonb_build_object('id', 'Bplanif02', 'tipo', 'boton', 'texto', 'Abrir el planificador',
          'boton', jsonb_build_object('tipo', 'enlace', 'url', app, 'estilo', 'oscuro', 'tamano', 'grande')),
        jsonb_build_object('id', 'Bplanif03', 'tipo', 'titulo1', 'texto', 'Qué puedes hacer'),
        jsonb_build_object('id', 'Bplanif04', 'tipo', 'lista', 'texto', 'Crear tu cuenta y tu proyecto con un cuestionario corto: nombre, descripción, portada y sus activos.'),
        jsonb_build_object('id', 'Bplanif05', 'tipo', 'lista', 'texto', 'Detallar cada activo: sus partidas de inversión (con quién, si el presupuesto está pedido o cerrado, cuándo), sus ingresos (por ejemplo, plazas × precio × ocupación en un albergue) y sus gastos.'),
        jsonb_build_object('id', 'Bplanif06', 'tipo', 'lista', 'texto', 'Ver el resumen financiero: inversión, ingresos y gastos, beneficio, caja, TIR, VAN y plazo de recuperación, año a año.'),
        jsonb_build_object('id', 'Bplanif07', 'tipo', 'lista', 'texto', 'Organizar objetivos y tareas con responsable, colaboradores y fechas, en lista y en calendario.'),
        jsonb_build_object('id', 'Bplanif08', 'tipo', 'lista', 'texto', 'Anotar las deudas que ya tienes y preparar una ronda de financiación con su contrato, sus garantías y la firma online de cada inversor.'),
        jsonb_build_object('id', 'Bplanif09', 'tipo', 'lista', 'texto', 'Compartir el plan con tu equipo por correo, y el dossier con tus inversores como página web o en PDF.'),
        jsonb_build_object('id', 'Bplanif10', 'tipo', 'titulo1', 'texto', 'Gratis, de momento, para cualquier proyecto'),
        jsonb_build_object('id', 'Bplanif11', 'tipo', 'parrafo', 'texto',
          'Cualquiera puede registrarse y empezar. Las cifras son las que tú escribes: el planificador hace las cuentas, pero no revisa ni garantiza ningún proyecto, y no recibe ni mueve dinero. Antes de firmar préstamos con inversores reales, el contrato base debe revisarlo un abogado.'),
        jsonb_build_object('id', 'Bplanif12', 'tipo', 'boton', 'texto', 'Leer el manual',
          'boton', jsonb_build_object('tipo', 'enlace', 'url', app || '/manual', 'estilo', 'claro'))
      )),
      pub, u, false, u, u, proy, ruta);
  END IF;

  -- 4. The row
  IF EXISTS (SELECT 1 FROM bd_tablas WHERE id = tabla AND deleted_at IS NULL) AND NOT EXISTS (SELECT 1 FROM bd_filas WHERE id = fila) THEN
    SELECT id INTO col_tit FROM bd_columnas WHERE tabla_id = tabla AND archived_at IS NULL AND lower(btrim(nombre)) = 'título en portada' LIMIT 1;
    SELECT id INTO col_fra FROM bd_columnas WHERE tabla_id = tabla AND archived_at IS NULL AND lower(btrim(nombre)) = 'frase en portada' LIMIT 1;
    INSERT INTO bd_filas (id, tabla_id, valores, orden, pagina_id, created_by, updated_by)
    VALUES (fila, tabla,
      jsonb_build_object(col_nom, titulo, col_est, 'OPT4E5WTHWLKCV', col_tipo, 'OPTTIPOINVENTO1', col_fec, '2026')
        || CASE WHEN col_tit IS NOT NULL THEN jsonb_build_object(col_tit, titulo) ELSE '{}'::jsonb END
        || CASE WHEN col_fra IS NOT NULL THEN jsonb_build_object(col_fra, 'El plan financiero de un proyecto: activos, inversiones, ingresos, tareas y financiación con firma online. Gratis.') ELSE '{}'::jsonb END,
      (SELECT COALESCE(max(orden), -1) + 1 FROM bd_filas WHERE tabla_id = tabla), pagina, u, u);
    IF EXISTS (SELECT 1 FROM bd_columnas WHERE id = col_cat AND archived_at IS NULL) AND EXISTS (SELECT 1 FROM bd_filas WHERE id = cat_eco AND deleted_at IS NULL) THEN
      INSERT INTO bd_enlaces (id, columna_id, fila_origen, clase, destino_id, orden, created_by)
      VALUES ('BDE' || substr(md5(fila || cat_eco), 1, 14), col_cat, fila, 'fila', cat_eco, 0, u)
      ON CONFLICT DO NOTHING;
    END IF;
  END IF;
  RAISE NOTICE 'Planificador: página %, fila %', pagina, fila;
END $$;
