-- 2026-12-15 02:13 (Eugenio), luzhumanidad.com: «Todo esto también tiene que estar integrado en un proyecto que sea de
-- educación y que esté en todas las escalas: cuando pinchemos en educación aparecerá este proyecto. Este proyecto lo
-- vamos a bautizar como "Red de Conocimiento Ordenado". Mételo en el área de innovación en educación. Si ese área
-- todavía no existe, crea ese área.»  («Todo esto»: the knowledge per scale and area in three levels, Diseño 5.)
--
-- The area «Educación» exists in Sistemas, but it had no innovation sector of its own: it was one of the areas of
-- «Innovación en Cultura» (the sector whose icon was, for historical reasons, «Educación»; see 0203 and 0240).
--
-- 1. Sectors of the root page `KWMUO4S4V663`:
--    · «Innovación en Cultura» keeps its other areas, loses «Educación» and gets the icon «Cultura» (its icon was
--      «Educación», which now names the new sector);
--    · a new sector «Innovación en Educación», right after it, icon «Educación», area «Educación», full width like the
--      others. Its vision is a proposal in the spirit of the others, to be confirmed by Eugenio.
--    The two projects whose area is «Educación» («Cursos Instaladores Solares», «Divulgación en Colegios») move with
--    the area: a project goes to the first sector one of its areas belongs to.
-- 2. The project: page `KWREDCONOCORD1` (/red-conocimiento-ordenado) and row `BDFREDCONOCOR1` in Proyectos, Estado
--    «En curso», Fecha Inicio 2026, Tipo invento, area Educación. Its page explains the network (scales, areas, the
--    three levels, the general and the particular) and links to what is already written.
-- Each part is guarded on its own and none runs twice.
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
  pagina      text := 'KWREDCONOCORD1';
  fila        text := 'BDFREDCONOCOR1';
  titulo      text := 'Red de Conocimiento Ordenado';
  ruta        text := 'red-conocimiento-ordenado';
  cfg         jsonb;
  nuevo       jsonb;
  u           text;
  t           record;
  area_edu    text;
  n_cultura   int;
BEGIN
  SELECT config, creator_user_id INTO cfg, u FROM knowledge_windows WHERE id = raiz AND deleted_at IS NULL;
  IF cfg IS NULL OR jsonb_typeof(cfg->'sitio'->'sectores') <> 'array' THEN RETURN; END IF;

  -- 1. The sectors
  IF NOT EXISTS (SELECT 1 FROM jsonb_array_elements(cfg->'sitio'->'sectores') s
                  WHERE s->>'titulo' = 'Innovación en Educación') THEN
    -- Where «Innovación en Cultura» is (its icon is still «Educación» until this runs).
    SELECT o::int INTO n_cultura FROM jsonb_array_elements(cfg->'sitio'->'sectores') WITH ORDINALITY AS x(s, o)
     WHERE s->>'icono' = 'Educación' OR s->>'titulo' ILIKE 'Innovación en Cultura%' ORDER BY o LIMIT 1;
    SELECT jsonb_agg(z ORDER BY o, k) INTO nuevo FROM (
      SELECT o, 0 AS k,
             CASE WHEN o = n_cultura
               THEN jsonb_set(s || jsonb_build_object('icono', 'Cultura'), '{areas}',
                      COALESCE((SELECT jsonb_agg(a) FROM jsonb_array_elements(s->'areas') a WHERE a #>> '{}' <> 'Educación'), '[]'::jsonb))
               ELSE s END AS z
        FROM jsonb_array_elements(cfg->'sitio'->'sectores') WITH ORDINALITY AS x(s, o)
      UNION ALL
      SELECT COALESCE(n_cultura, 1000), 1, jsonb_build_object(
        'titulo', 'Innovación en Educación', 'icono', 'Educación', 'areas', jsonb_build_array('Educación'), 'destacado', true,
        'vision', jsonb_build_object(
          'texto', 'Aprender lo que hace falta para decidir bien, a cada escala: de la persona al planeta. El conocimiento de la humanidad, ordenado por áreas y escalas en tres niveles —lo esencial, lo profundo y la maestría—, abierto y con sus fuentes.',
          'claves', jsonb_build_array('Aprender', 'Conocimiento abierto', 'Escalas', 'Decidir bien', 'Para todos')))
    ) q;
    cfg := jsonb_set(cfg, '{sitio,sectores}', nuevo);
    UPDATE knowledge_windows SET config = cfg, version = version + 1, updated_at = now() WHERE id = raiz;
    RAISE NOTICE 'Educación: sector añadido después de la posición %', n_cultura;
  END IF;

  -- The area «Educación» in Sistemas (created only if it does not exist)
  SELECT id INTO area_edu FROM bd_filas
   WHERE tabla_id = sistemas AND deleted_at IS NULL AND btrim(valores->>col_sis) IN ('Educación', 'Educacion') ORDER BY orden LIMIT 1;
  IF area_edu IS NULL AND EXISTS (SELECT 1 FROM bd_tablas WHERE id = sistemas AND deleted_at IS NULL) THEN
    area_edu := 'BDFEDUCACION001';
    INSERT INTO bd_filas (id, tabla_id, valores, orden, created_by, updated_by)
    VALUES (area_edu, sistemas, jsonb_build_object(col_sis, 'Educación'),
            (SELECT COALESCE(max(orden), -1) + 1 FROM bd_filas WHERE tabla_id = sistemas), u, u)
    ON CONFLICT (id) DO NOTHING;
    RAISE NOTICE 'Educación: área creada (%)', area_edu;
  END IF;

  -- 2. The project
  SELECT b.*, p.publico AS proyecto_publico INTO t
  FROM bd_tablas b LEFT JOIN proyectos p ON p.id = b.proyecto_id
  WHERE b.id = tabla AND b.deleted_at IS NULL;
  IF NOT FOUND OR u IS NULL THEN RETURN; END IF;
  IF (SELECT count(*) FROM bd_columnas WHERE tabla_id = tabla AND archived_at IS NULL
        AND id IN (col_nombre, col_estado, col_fecha, col_areas, col_tipo)) < 5 THEN RETURN; END IF;
  IF EXISTS (SELECT 1 FROM knowledge_windows WHERE id = pagina) OR EXISTS (SELECT 1 FROM bd_filas WHERE id = fila) THEN RETURN; END IF;

  INSERT INTO knowledge_windows (id, title, kind, config, publico, creator_user_id, is_ai_generated, created_by, updated_by, proyecto_id, slug)
  VALUES (
    pagina, titulo, 'pagina',
    jsonb_build_object(
      'subtitulo', 'Lo que hay que saber para decidir bien, en cada área y a cada escala: lo esencial, lo profundo y la maestría.',
      'bloques', jsonb_build_array(
        jsonb_build_object('id', 'Brco01', 'tipo', 'parrafo', 'texto',
          'La Red de Conocimiento Ordenado quiere condensar lo que la humanidad sabe de cada área —energía, política, salud, economía, educación…— y ordenarlo por escalas: la persona, el hogar, la aldea, el pueblo, la ciudad, el país, el continente y el planeta. Para que quien tenga que decidir a una escala sepa lo suficiente para decidir bien.'),
        jsonb_build_object('id', 'Brco02', 'tipo', 'parrafo', 'texto',
          'Está en el mapa de soluciones de la portada: al elegir un área en cualquier escala, el panel de la derecha empieza por «Aprender».'),
        jsonb_build_object('id', 'Brco03', 'tipo', 'titulo1', 'texto', 'Tres niveles'),
        jsonb_build_object('id', 'Brco04', 'tipo', 'lista', 'texto', '**Esencial:** para cualquier vecino. Lo imprescindible para opinar y votar.'),
        jsonb_build_object('id', 'Brco05', 'tipo', 'lista', 'texto', '**Profundo:** para quien lleva el proyecto. Cómo se calcula, se elige y se hace, con diez veces más detalle.'),
        jsonb_build_object('id', 'Brco06', 'tipo', 'lista', 'texto', '**Maestría:** para quien diseña los modelos. La teoría, la evidencia, los debates abiertos y lo que falta por inventar.'),
        jsonb_build_object('id', 'Brco07', 'tipo', 'titulo1', 'texto', 'Lo general y lo particular'),
        jsonb_build_object('id', 'Brco08', 'tipo', 'parrafo', 'texto',
          'Cada tema explica primero lo que vale para cualquier lugar: cómo funciona, cómo ha evolucionado, sus retos y lo que funciona en el mundo. Después, un caso real al que aspirar y lo particular de España. En la escala aldea el ejemplo es Lakabe, en el Pirineo navarro; en la escala país lo será España, con su historia y sus retos. Cada dato lleva su fuente enlazada.'),
        jsonb_build_object('id', 'Brco09', 'tipo', 'titulo1', 'texto', 'Por dónde empezamos'),
        jsonb_build_object('id', 'Brco10', 'tipo', 'parrafo', 'texto',
          'Por la aldea, con Energía y Política, para validar el diseño y el contenido antes de llenar las noventa y seis combinaciones de doce áreas y ocho escalas.'),
        jsonb_build_object('id', 'Brco11', 'tipo', 'boton', 'texto', 'Leer «Energía en la aldea»',
          'boton', jsonb_build_object('tipo', 'enlace', 'url', '/?diseno=5&saber=aldea/energia/esencial', 'estilo', 'oscuro')),
        jsonb_build_object('id', 'Brco12', 'tipo', 'boton', 'texto', 'Leer «Política en la aldea»',
          'boton', jsonb_build_object('tipo', 'enlace', 'url', '/?diseno=5&saber=aldea/politica/esencial', 'estilo', 'oscuro')),
        jsonb_build_object('id', 'Brco13', 'tipo', 'titulo1', 'texto', 'Súmate'),
        jsonb_build_object('id', 'Brco14', 'tipo', 'parrafo', 'texto',
          '¿Sabes de alguna de estas áreas? Ayúdanos a escribir, a revisar y a corregir. Si ves un error en un texto, dínoslo.'),
        jsonb_build_object('id', 'Brco15', 'tipo', 'boton', 'texto', 'Quiero sumarme al equipo',
          'boton', jsonb_build_object('tipo', 'enlace', 'url', '/colabora?proyecto=' || ruta || '&motivo=voluntariado', 'estilo', 'claro'))
      )
    ),
    CASE WHEN t.proyecto_id IS NOT NULL THEN COALESCE(t.proyecto_publico, false) ELSE false END,
    u, false, u, u, t.proyecto_id, ruta
  );
  INSERT INTO bd_filas (id, tabla_id, valores, orden, pagina_id, created_by, updated_by)
  VALUES (fila, tabla,
    jsonb_build_object(col_nombre, titulo, col_estado, op_en_curso, col_fecha, '2026', col_tipo, op_invento),
    (SELECT COALESCE(max(orden), -1) + 1 FROM bd_filas WHERE tabla_id = tabla), pagina, u, u);
  IF area_edu IS NOT NULL THEN
    INSERT INTO bd_enlaces (id, columna_id, fila_origen, clase, destino_id, orden, created_by)
    VALUES ('BDEREDCONOCOR1', col_areas, fila, 'fila', area_edu, 0, u)
    ON CONFLICT DO NOTHING;
  END IF;
  RAISE NOTICE 'Educación: proyecto % (página %) creado', fila, pagina;
END $$;
