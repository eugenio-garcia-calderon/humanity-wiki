-- 2026-12-12 21:05 (Eugenio), luzhumanidad.com, Diseño 4: «En movilidad quita la competición de vehículos solares. Es
-- un proyecto que todavía no está lanzado, así que quítalo para que no despiste.»
--
-- Hidden, not deleted: its row in «Proyectos» gets `oculta = true`, which takes it off the public site (the wheel, the
-- history, the map, the videos; `seoEscaparate.ts` skips hidden rows) and keeps it in the table's editor, where
-- unticking it brings it back the day it launches. Found by the title of its page. Can run twice.
DO $$
DECLARE n int;
BEGIN
  UPDATE bd_filas f SET oculta = true, updated_at = now()
    FROM knowledge_windows k
   WHERE f.tabla_id = 'BDTMUOOFFNGJIEG' AND f.deleted_at IS NULL AND k.id = f.pagina_id AND k.deleted_at IS NULL
     AND lower(k.title) LIKE '%competici_n%veh_culos solares%' AND COALESCE(f.oculta, false) = false;
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE 'Proyectos: % fila(s) de la competición de vehículos solares ocultadas', n;
END $$;
