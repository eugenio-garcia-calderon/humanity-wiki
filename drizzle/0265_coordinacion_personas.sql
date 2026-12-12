-- 2026-12-12 16:44 (Eugenio), luzhumanidad.com, the people of the home page: «a María Roca ponla con Eugenio en
-- coordinación. De la asociación.»
--
-- Diseño 3 and 4 group the people (`PersonasDisenoTres.tsx`); whoever has «coordina…» in their «Rol» cell goes into the
-- first group, which takes that text as its name. This writes «Coordinación de la asociación» in the Rol of Eugenio
-- García-Calderón Huerta (`BDFMVDVHJK2BBSN`) and of the row whose page is titled «María Roca», in Personas
-- (`BDTMUR01Z33IJ3N`). The Rol is not shown under the photos (0262 and VistaProyectosSitio.tsx), only as the group's name.
-- Only into empty cells, so a role written by hand is never overwritten. Can run twice.
DO $$
DECLARE
  personas text := 'BDTMUR01Z33IJ3N';
  eugenio  text := 'BDFMVDVHJK2BBSN';
  rol      text := 'Coordinación de la asociación';
  col_rol  text;
  n        int;
BEGIN
  SELECT id INTO col_rol FROM bd_columnas
   WHERE tabla_id = personas AND archived_at IS NULL AND lower(btrim(nombre)) = 'rol' ORDER BY orden LIMIT 1;
  IF col_rol IS NULL THEN RAISE NOTICE 'Personas: no hay columna Rol'; RETURN; END IF;
  UPDATE bd_filas f
     SET valores = jsonb_set(COALESCE(f.valores, '{}'::jsonb), ARRAY[col_rol], to_jsonb(rol)), updated_at = now()
    FROM knowledge_windows k
   WHERE f.tabla_id = personas AND f.deleted_at IS NULL AND k.id = f.pagina_id AND k.deleted_at IS NULL
     AND (f.id = eugenio OR btrim(k.title) = 'María Roca')
     AND COALESCE(btrim(f.valores->>col_rol), '') = '';
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE 'Personas: coordinación puesta en % fila(s)', n;
END $$;
