-- 2026-12-02 (Eugenio), luzhumanidad.com:
--   «En la sección de Personas… en Eugenio pon que es el Coordinador del Laboratorio Luz & Humanidad.»
--   «No es luz de humanidad, sino Luz & Humanidad, como también somos conocidos: corrígelo en todas las páginas
--   necesarias» (about «También nos conocen como: Light for Humanity · Luz de Humanidad»).
--
-- 1. A text column «Rol» in Personas (`BDTMUR01Z33IJ3N`), editable in the table, which the home page shows under
--    each name; Eugenio García-Calderón Huerta (`BDFMVDVHJK2BBSN`) gets «Coordinador del Laboratorio Luz &
--    Humanidad». Only if the column does not exist yet, and only if his cell is empty.
-- 2. «Luz de Humanidad» → «Luz & Humanidad» in everything of the Luz & Humanidad site: the titles and contents of its
--    pages (including the root's `sitio.seo.otrosNombres`, where the line above comes from) and the cells of its
--    tables. Exact spellings only («Luz de Humanidad», «Luz de humanidad», «LUZ DE HUMANIDAD»); `replace`, not a
--    regular expression, because in `regexp_replace` an «&» in the replacement means «the whole match».
--    Scope: the rows whose `proyecto_id` is the root page's. The counts are written to the deploy log.
-- 3. «Transparencia, esto ponlo de forma más compacta en el footer» (same day): the entity's data (titular, NIF,
--    address) now goes in one line of the footer of every page (MenuSitio → PieSitio), next to the legal texts and the
--    e-mail that were already there. On «Quiénes somos» (`KWMW5UAQL2OS99`) the three blocks that showed it big are
--    removed: the «Transparencia» heading, its sentence («Los datos legales de la asociación…») and the
--    `escaparate/transparencia` section. Matched by type and text, top level only; the data itself (`sitio.titular`)
--    is untouched.
DO $$
DECLARE
  raiz      text := 'KWMUO4S4V663';
  personas  text := 'BDTMUR01Z33IJ3N';
  col_rol   text := 'BDCPERSONASROL1';
  eugenio   text := 'BDFMVDVHJK2BBSN';
  rol       text := 'Coordinador del Laboratorio Luz & Humanidad';
  proy      text;
  n         int;
BEGIN
  -- 1. «Rol»
  IF EXISTS (SELECT 1 FROM bd_tablas WHERE id = personas AND deleted_at IS NULL) THEN
    IF NOT EXISTS (SELECT 1 FROM bd_columnas WHERE tabla_id = personas AND archived_at IS NULL AND lower(btrim(nombre)) = 'rol') THEN
      INSERT INTO bd_columnas (id, tabla_id, nombre, tipo, orden)
      VALUES (col_rol, personas, 'Rol', 'texto', (SELECT COALESCE(max(orden), 0) + 1 FROM bd_columnas WHERE tabla_id = personas))
      ON CONFLICT (id) DO NOTHING;
      RAISE NOTICE 'Personas: columna Rol creada';
    END IF;
    SELECT id INTO col_rol FROM bd_columnas WHERE tabla_id = personas AND archived_at IS NULL AND lower(btrim(nombre)) = 'rol' ORDER BY orden LIMIT 1;
    UPDATE bd_filas SET valores = jsonb_set(valores, ARRAY[col_rol], to_jsonb(rol)), updated_at = now()
    WHERE id = eugenio AND tabla_id = personas AND deleted_at IS NULL AND COALESCE(btrim(valores->>col_rol), '') = '';
    GET DIAGNOSTICS n = ROW_COUNT;
    RAISE NOTICE 'Personas: rol de Eugenio puesto en % fila(s)', n;
  END IF;

  -- 2. «Luz de Humanidad» → «Luz & Humanidad»
  SELECT proyecto_id INTO proy FROM knowledge_windows WHERE id = raiz;
  UPDATE knowledge_windows
  SET title = replace(replace(replace(title, 'Luz de Humanidad', 'Luz & Humanidad'), 'Luz de humanidad', 'Luz & Humanidad'), 'LUZ DE HUMANIDAD', 'LUZ & HUMANIDAD'),
      config = replace(replace(replace(config::text, 'Luz de Humanidad', 'Luz & Humanidad'), 'Luz de humanidad', 'Luz & Humanidad'), 'LUZ DE HUMANIDAD', 'LUZ & HUMANIDAD')::jsonb,
      version = version + 1, updated_at = now()
  WHERE deleted_at IS NULL AND (id = raiz OR (proy IS NOT NULL AND proyecto_id = proy))
    AND (title || config::text) ~* 'luz de humanidad';
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE 'Luz & Humanidad: % página(s) corregidas', n;
  IF proy IS NOT NULL THEN
    UPDATE bd_filas f
    SET valores = replace(replace(replace(f.valores::text, 'Luz de Humanidad', 'Luz & Humanidad'), 'Luz de humanidad', 'Luz & Humanidad'), 'LUZ DE HUMANIDAD', 'LUZ & HUMANIDAD')::jsonb,
        updated_at = now()
    FROM bd_tablas b
    WHERE b.id = f.tabla_id AND b.proyecto_id = proy AND f.deleted_at IS NULL AND f.valores::text ~* 'luz de humanidad';
    GET DIAGNOSTICS n = ROW_COUNT;
    RAISE NOTICE 'Luz & Humanidad: % celda(s) de tablas corregidas', n;
  END IF;

  -- 3. «Transparencia» leaves «Quiénes somos» for the footer
  UPDATE knowledge_windows
  SET config = jsonb_set(config, '{bloques}', COALESCE((
        SELECT jsonb_agg(b ORDER BY o) FROM jsonb_array_elements(config->'bloques') WITH ORDINALITY AS x(b, o)
        WHERE NOT (
          (b->>'tipo' = 'escaparate' AND b->'datos'->>'seccion' = 'transparencia')
          OR (b->>'tipo' IN ('titulo1', 'titulo2') AND btrim(b->>'texto') = 'Transparencia')
          OR (b->>'tipo' = 'parrafo' AND b->>'texto' LIKE 'Los datos legales de la asociación%'))), '[]'::jsonb)),
      version = version + 1, updated_at = now()
  WHERE id = 'KWMW5UAQL2OS99' AND deleted_at IS NULL AND jsonb_typeof(config->'bloques') = 'array'
    AND EXISTS (SELECT 1 FROM jsonb_array_elements(config->'bloques') b
                WHERE b->>'tipo' = 'escaparate' AND b->'datos'->>'seccion' = 'transparencia');
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE 'Transparencia: quitada de % página(s) (va al pie)', n;
END $$;
