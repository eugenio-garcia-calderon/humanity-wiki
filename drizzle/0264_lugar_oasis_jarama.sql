-- 2026-12-12 (Eugenio), luzhumanidad.com Diseño 3: «Las comunidades beneficiadas… ponlas en un mapa mundi… tenemos la
-- comunidad de Villabosque en Villaviciosa de Odón, la de Oasis del Jarama en Talamanca del Jarama…»
--
-- The communities map places each community where its page says it is (`config.lugar`, read by
-- `lugarValido` in src/server/seoEscaparate.ts). Every community he named has one except Oasis del Jarama
-- (page `KWNTZ8EGLXMRMC8`, /comunidad-oasis-del-jarama), so it was left off the map. This writes the place he
-- gave: Talamanca de Jarama (its official name), Comunidad de Madrid, at the village's centre. Only if the page
-- has no place yet, so a place set later by hand is never overwritten. Can run twice.
UPDATE knowledge_windows
   SET config = jsonb_set(COALESCE(config, '{}'::jsonb), '{lugar}',
         '{"nombre": "Talamanca de Jarama", "region": "Comunidad de Madrid", "pais": "España", "lat": 40.745, "lon": -3.513}'::jsonb),
       version = version + 1, updated_at = now()
 WHERE id = 'KWNTZ8EGLXMRMC8' AND (config->'lugar') IS NULL AND deleted_at IS NULL;
