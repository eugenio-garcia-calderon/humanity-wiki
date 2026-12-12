-- 2026-12-12 17:18 (Eugenio), luzhumanidad.com: «Crea una nueva rama de innovación que sea "Relaciones". Y ahí mete los
-- proyectos de la pirámide del amor, y el de festival mete de momento solo la pirámide del amor. Y mete un proyecto de
-- "Manual comunicación no violenta". Y pon que ese manual está en construcción por los principios de la comunicación no
-- violenta, el origen, la utilidad y pon que está en desarrollo de cara al 2027 en el laboratorio.»
--
-- Read as: a new sector «Innovación en Relaciones» holding, for now, «La pirámide del amor» (the festival stays where it
-- is) and a new project «Manual de comunicación no violenta».
--
-- 1. The sector, at the end of `sitio.sectores` of the root page `KWMUO4S4V663`, icon «Relaciones», area «Relaciones»
--    (the row already exists in Sistemas, `BDTMUO8UV0QOPLO`; created here only if it does not). Its vision is a
--    proposal in the spirit of the others, to be confirmed by Eugenio (he dictated none).
-- 2. «La pirámide del amor» (`BDFPIRAMIDEAMOR`) moves from the area «Conciencia» to «Relaciones»: its link in the
--    Áreas relation is pointed at the new area (a project goes to the first sector one of its areas belongs to).
-- 3. The project: page `KWMANUALCNV01` (/manual-comunicacion-no-violenta) and row `BDFMANUALCNV01` in Proyectos,
--    Estado «En curso», Fecha Inicio 2027, Tipo invento, area Relaciones. The page says it is under construction for
--    2027 and gives the principles, the origin and the use of nonviolent communication (Marshall B. Rosenberg), with
--    «Quiero sumarme al equipo» and «Suscribirme», like the other projects being built (see 0250).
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
  piramide    text := 'BDFPIRAMIDEAMOR';
  pagina      text := 'KWMANUALCNV01';
  fila        text := 'BDFMANUALCNV01';
  titulo      text := 'Manual de comunicación no violenta';
  ruta        text := 'manual-comunicacion-no-violenta';
  cfg         jsonb;
  u           text;
  t           record;
  area_rel    text;
  area_con    text;
  n           int;
BEGIN
  SELECT config, creator_user_id INTO cfg, u FROM knowledge_windows WHERE id = raiz AND deleted_at IS NULL;
  IF cfg IS NULL OR jsonb_typeof(cfg->'sitio'->'sectores') <> 'array' THEN RETURN; END IF;

  -- 1. The sector
  IF NOT EXISTS (SELECT 1 FROM jsonb_array_elements(cfg->'sitio'->'sectores') s WHERE s->>'icono' = 'Relaciones') THEN
    cfg := jsonb_set(cfg, '{sitio,sectores}', (cfg->'sitio'->'sectores') || jsonb_build_array(jsonb_build_object(
      'titulo', 'Innovación en Relaciones', 'icono', 'Relaciones', 'areas', jsonb_build_array('Relaciones'),
      'vision', jsonb_build_object(
        'texto', 'Relaciones humanas basadas en el amor, la escucha y el respeto: en la pareja, en la familia, en la comunidad y entre pueblos. Herramientas para comunicarnos sin violencia, entendernos y crecer juntos.',
        'claves', jsonb_build_array('Amor', 'Escucha', 'Respeto', 'Empatía', 'Comunidad')))));
    UPDATE knowledge_windows SET config = cfg, version = version + 1, updated_at = now() WHERE id = raiz;
    RAISE NOTICE 'Relaciones: sector añadido';
  END IF;

  -- The areas «Relaciones» and «Conciencia» in Sistemas
  SELECT id INTO area_rel FROM bd_filas
   WHERE tabla_id = sistemas AND deleted_at IS NULL AND btrim(valores->>col_sis) = 'Relaciones' ORDER BY orden LIMIT 1;
  IF area_rel IS NULL AND EXISTS (SELECT 1 FROM bd_tablas WHERE id = sistemas AND deleted_at IS NULL) THEN
    area_rel := 'BDFRELACIONES01';
    INSERT INTO bd_filas (id, tabla_id, valores, orden, created_by, updated_by)
    VALUES (area_rel, sistemas, jsonb_build_object(col_sis, 'Relaciones'),
            (SELECT COALESCE(max(orden), -1) + 1 FROM bd_filas WHERE tabla_id = sistemas), u, u)
    ON CONFLICT (id) DO NOTHING;
    RAISE NOTICE 'Relaciones: área creada (%)', area_rel;
  END IF;
  SELECT id INTO area_con FROM bd_filas
   WHERE tabla_id = sistemas AND deleted_at IS NULL AND btrim(valores->>col_sis) = 'Conciencia' ORDER BY orden LIMIT 1;

  -- 2. «La pirámide del amor» into Relaciones
  IF area_rel IS NOT NULL AND NOT EXISTS (SELECT 1 FROM bd_enlaces WHERE columna_id = col_areas AND fila_origen = piramide AND destino_id = area_rel) THEN
    UPDATE bd_enlaces SET destino_id = area_rel
     WHERE columna_id = col_areas AND fila_origen = piramide AND destino_id = area_con;
    GET DIAGNOSTICS n = ROW_COUNT;
    IF n = 0 AND EXISTS (SELECT 1 FROM bd_filas WHERE id = piramide AND deleted_at IS NULL) THEN
      INSERT INTO bd_enlaces (id, columna_id, fila_origen, clase, destino_id, orden, created_by)
      VALUES ('BDEPIRAMIDEREL1', col_areas, piramide, 'fila', area_rel, 0, u) ON CONFLICT DO NOTHING;
    END IF;
    RAISE NOTICE 'Relaciones: la pirámide del amor movida';
  END IF;

  -- 3. The project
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
      'subtitulo', 'Los principios, el origen y la utilidad de la comunicación no violenta. En construcción, de cara a 2027.',
      'bloques', jsonb_build_array(
        jsonb_build_object('id', 'Bmcnv01', 'tipo', 'parrafo', 'texto',
          'Este manual está en construcción: lo estamos desarrollando en el laboratorio de Luz & Humanidad de cara a 2027. Aquí está lo que recogerá.'),
        jsonb_build_object('id', 'Bmcnv02', 'tipo', 'titulo1', 'texto', 'Qué es la comunicación no violenta'),
        jsonb_build_object('id', 'Bmcnv03', 'tipo', 'parrafo', 'texto',
          'La comunicación no violenta es una forma de hablar y de escuchar que busca entendernos desde lo que sentimos y necesitamos, en vez de juzgar, culpar o exigir. Propone conectar con la otra persona antes que tener razón.'),
        jsonb_build_object('id', 'Bmcnv04', 'tipo', 'titulo1', 'texto', 'Sus principios'),
        jsonb_build_object('id', 'Bmcnv05', 'tipo', 'lista', 'texto', '**Observar sin evaluar:** describir lo que ocurre, sin juicios ni etiquetas.'),
        jsonb_build_object('id', 'Bmcnv06', 'tipo', 'lista', 'texto', '**Expresar lo que sentimos:** decir cómo nos sentimos, sin hacer responsable al otro.'),
        jsonb_build_object('id', 'Bmcnv07', 'tipo', 'lista', 'texto', '**Reconocer las necesidades:** detrás de cada sentimiento hay una necesidad humana que todos compartimos.'),
        jsonb_build_object('id', 'Bmcnv08', 'tipo', 'lista', 'texto', '**Pedir, no exigir:** hacer peticiones concretas, posibles y dichas en positivo.'),
        jsonb_build_object('id', 'Bmcnv09', 'tipo', 'lista', 'texto', '**Escuchar con empatía:** recibir lo que el otro siente y necesita, también cuando no sabe decirlo.'),
        jsonb_build_object('id', 'Bmcnv10', 'tipo', 'titulo1', 'texto', 'Su origen'),
        jsonb_build_object('id', 'Bmcnv11', 'tipo', 'parrafo', 'texto',
          'La desarrolló el psicólogo estadounidense Marshall B. Rosenberg (1934–2015) a partir de los años sesenta, en el contexto del movimiento por los derechos civiles y de la integración de las escuelas en Estados Unidos. En 1984 fundó el Centro para la Comunicación No Violenta (CNVC), y su libro «Comunicación no violenta: un lenguaje de vida» la llevó a todo el mundo.'),
        jsonb_build_object('id', 'Bmcnv12', 'tipo', 'titulo1', 'texto', 'Para qué sirve'),
        jsonb_build_object('id', 'Bmcnv13', 'tipo', 'lista', 'texto', 'En la pareja y en la familia: hablar de lo que duele sin herir.'),
        jsonb_build_object('id', 'Bmcnv14', 'tipo', 'lista', 'texto', 'En la educación: aulas donde se escucha y los conflictos se resuelven hablando.'),
        jsonb_build_object('id', 'Bmcnv15', 'tipo', 'lista', 'texto', 'En el trabajo y en los equipos: decidir juntos, sin imponer.'),
        jsonb_build_object('id', 'Bmcnv16', 'tipo', 'lista', 'texto', 'En la mediación y en la resolución de conflictos, entre vecinos y entre pueblos.'),
        jsonb_build_object('id', 'Bmcnv17', 'tipo', 'lista', 'texto', 'Con uno mismo: tratarse con la misma comprensión.'),
        jsonb_build_object('id', 'Bmcnv18', 'tipo', 'titulo1', 'texto', 'Súmate al equipo'),
        jsonb_build_object('id', 'Bmcnv19', 'tipo', 'parrafo', 'texto', 'Si quieres ayudar a escribirlo, súmate al equipo.'),
        jsonb_build_object('id', 'Bmcnv20', 'tipo', 'boton', 'texto', 'Quiero sumarme al equipo',
          'boton', jsonb_build_object('tipo', 'enlace', 'url', '/colabora?proyecto=' || ruta || '&motivo=voluntariado', 'estilo', 'oscuro')),
        jsonb_build_object('id', 'Bmcnv21', 'tipo', 'titulo1', 'texto', '¿Quieres saber más?'),
        jsonb_build_object('id', 'Bmcnv22', 'tipo', 'parrafo', 'texto',
          'Suscríbete al boletín de Luz & Humanidad y te contaremos cuándo publicamos el manual.'),
        jsonb_build_object('id', 'Bmcnv23', 'tipo', 'boton', 'texto', 'Suscribirme',
          'boton', jsonb_build_object('tipo', 'enlace', 'url', '#boletin-correo', 'estilo', 'claro'))
      )
    ),
    CASE WHEN t.proyecto_id IS NOT NULL THEN COALESCE(t.proyecto_publico, false) ELSE false END,
    u, false, u, u, t.proyecto_id, ruta
  );
  INSERT INTO bd_filas (id, tabla_id, valores, orden, pagina_id, created_by, updated_by)
  VALUES (fila, tabla,
    jsonb_build_object(col_nombre, titulo, col_estado, op_en_curso, col_fecha, '2027', col_tipo, op_invento),
    (SELECT COALESCE(max(orden), -1) + 1 FROM bd_filas WHERE tabla_id = tabla), pagina, u, u);
  IF area_rel IS NOT NULL THEN
    INSERT INTO bd_enlaces (id, columna_id, fila_origen, clase, destino_id, orden, created_by)
    VALUES ('BDEMANUALCNV1', col_areas, fila, 'fila', area_rel, 0, u)
    ON CONFLICT DO NOTHING;
  END IF;
  RAISE NOTICE 'Relaciones: proyecto % (página %) creado', fila, pagina;
END $$;
