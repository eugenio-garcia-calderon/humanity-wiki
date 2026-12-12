-- 2026-12-12 (night): migration 0270 hid nothing («0 fila(s)» in the deploy log). It looked for «competición… vehículos
-- solares», and the project's title is «Competición para el desarrollo de un Vehículo Eficiente y Solar de código
-- abierto» — Eugenio's words were a description, not the title, and 0270 took them as the title without checking.
-- This one goes by its row (BDFMWAI4PYUAC65, read from the live home page data), with the real title as a second key.
-- Same effect as 0270 meant: hidden (`oculta = true`), not deleted; unticking it in the editor brings it back.
DO $$
DECLARE n int;
BEGIN
  UPDATE bd_filas f SET oculta = true, updated_at = now()
    FROM knowledge_windows k
   WHERE f.tabla_id = 'BDTMUOOFFNGJIEG' AND f.deleted_at IS NULL AND k.id = f.pagina_id
     AND (f.id = 'BDFMWAI4PYUAC65' OR lower(k.title) LIKE 'competici_n para el desarrollo de un veh_culo eficiente y solar%')
     AND COALESCE(f.oculta, false) = false;
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE 'Proyectos: % fila(s) de la competición ocultadas', n;
END $$;
