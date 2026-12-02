-- 2026-12-02. «Mapas de los retos sociales» (0254) seen in production: five consecutive images make one row of four
-- and the world map left alone on a second row. Eugenio asked to «ordénalo en una página», so the screenshots are put
-- in the order the story goes, in two rows:
--   «Del mundo a España»            → the world, then Spain and its communities (a row of two);
--   «Los retos y sus indicadores»   → Spain's card, Spain's water stress, Andalucía's water (a row of three).
-- Only the order changes, and one heading is added: blocks are taken by id from the stored page, so any wording
-- edited since 0254 stays. If the page no longer has exactly the 15 blocks 0254 wrote (someone added or removed one),
-- nothing is touched. Can run twice.
DO $$
DECLARE
  pagina text := 'KWMAPASRETOS01';
  cfg    jsonb;
  orden  text[] := ARRAY['Bmaparet01', 'Bmaparet02', 'Bmaparet03', 'Bmaparet08', 'Bmaparet04', 'Bmaparet16',
                         'Bmaparet05', 'Bmaparet06', 'Bmaparet07', 'Bmaparet09', 'Bmaparet10', 'Bmaparet11',
                         'Bmaparet12', 'Bmaparet13', 'Bmaparet14', 'Bmaparet15'];
  nuevos jsonb;
BEGIN
  SELECT config INTO cfg FROM knowledge_windows WHERE id = pagina AND deleted_at IS NULL;
  IF cfg IS NULL OR jsonb_array_length(COALESCE(cfg->'bloques', '[]'::jsonb)) <> 15
     OR (SELECT count(*) FROM jsonb_array_elements(cfg->'bloques') b WHERE b->>'id' = ANY (orden)) <> 15 THEN
    RAISE NOTICE 'Mapas de los retos: página sin tocar (no está como la dejó 0254)';
    RETURN;
  END IF;

  SELECT jsonb_agg(
           CASE
             WHEN o.id = 'Bmaparet16' THEN jsonb_build_object('id', 'Bmaparet16', 'tipo', 'titulo1', 'texto', 'Los retos y sus indicadores')
             WHEN o.id = 'Bmaparet03' AND b->>'texto' = 'Así se ve' THEN b || jsonb_build_object('texto', 'Del mundo a España')
             ELSE b
           END ORDER BY o.n)
    INTO nuevos
  FROM unnest(orden) WITH ORDINALITY AS o(id, n)
  LEFT JOIN jsonb_array_elements(cfg->'bloques') b ON b->>'id' = o.id;

  UPDATE knowledge_windows SET config = jsonb_set(cfg, '{bloques}', nuevos), version = version + 1, updated_at = now()
  WHERE id = pagina;
  RAISE NOTICE 'Mapas de los retos: capturas en dos filas';
END $$;
