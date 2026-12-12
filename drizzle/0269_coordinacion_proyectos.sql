-- 2026-12-12 20:59 (Eugenio), luzhumanidad.com, «Equipo humano Luz & Humanidad»: «pon la coordinación de la asociación,
-- llámalo coordinación de proyectos, donde está Eugenio y María».
--
-- The group takes its name from the «Rol» cell of its members (`PersonasDisenoTres.tsx`), which migration 0265 filled
-- with «Coordinación de la asociación» for Eugenio and María Roca. This renames that value, only where it is still
-- exactly what 0265 wrote: a Rol somebody has edited since is left alone. Can run twice.
DO $$
DECLARE
  personas text := 'BDTMUR01Z33IJ3N';
  col_rol  text;
  n        int;
BEGIN
  SELECT id INTO col_rol FROM bd_columnas
   WHERE tabla_id = personas AND archived_at IS NULL AND lower(btrim(nombre)) = 'rol' ORDER BY orden LIMIT 1;
  IF col_rol IS NULL THEN RAISE NOTICE 'Personas: no hay columna Rol'; RETURN; END IF;
  UPDATE bd_filas
     SET valores = jsonb_set(valores, ARRAY[col_rol], to_jsonb('Coordinación de proyectos'::text)), updated_at = now()
   WHERE tabla_id = personas AND deleted_at IS NULL AND btrim(valores->>col_rol) = 'Coordinación de la asociación';
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE 'Personas: «Coordinación de proyectos» en % fila(s)', n;
END $$;
