-- 2026-12-02 (night), Eugenio: «yo busco que sea en el mismo dominio, que se abra una especie de editor donde la
-- estética sea la misma y lo que yo vea editando sea exactamente igual a lo que se ve luego de forma pública».
--
-- On the home page each tool's card shows a short title and one line (Diseño 1, Diseño 2). Until now both lived in
-- the code (`src/components/sitio/disenoUno/herramientas.tsx`), so nobody could change them without a deploy, and an
-- edit made on the site would have been hidden by the code's text. They move to two text columns of «Proyectos»
-- (`BDTMUOOFFNGJIEG`), which the site edits in place and which can also be edited in the table:
--   «Título en portada» (`BDCTITULOPORTA1`) — empty means the project's name, as before;
--   «Frase en portada»  (`BDCFRASEPORTAD1`) — empty means the code's line, else the page's description.
-- They start with exactly what the cards say today (the code's 28 entries, 7 of them with a title of their own), so
-- nothing on the page changes the day this runs. Only empty cells are filled; the columns are created once.
DO $$
DECLARE
  tabla     text := 'BDTMUOOFFNGJIEG';
  col_tit   text := 'BDCTITULOPORTA1';
  col_frase text := 'BDCFRASEPORTAD1';
  n_t int; n_f int;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM bd_tablas WHERE id = tabla AND deleted_at IS NULL) THEN RETURN; END IF;
  INSERT INTO bd_columnas (id, tabla_id, nombre, tipo, orden)
  VALUES (col_tit, tabla, 'Título en portada', 'texto', (SELECT COALESCE(max(orden), 0) + 1 FROM bd_columnas WHERE tabla_id = tabla))
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO bd_columnas (id, tabla_id, nombre, tipo, orden)
  VALUES (col_frase, tabla, 'Frase en portada', 'texto', (SELECT COALESCE(max(orden), 0) + 1 FROM bd_columnas WHERE tabla_id = tabla))
  ON CONFLICT (id) DO NOTHING;

  WITH v(fila, titulo, frase) AS (VALUES
    ('BDFMUVNYY7WONCF', 'Autoconsumo remoto', 'Energía solar e hidroeléctrica comunitaria para tu casa, aunque no tengas tejado.'),
    ('BDFCOMENERGPUE01', NULL, 'Ayuntamiento y vecinos comparten la energía de los tejados públicos.'),
    ('BDFSOLSOLIDAR01', NULL, 'Luz solar para centros de acogida y comunidades sin electricidad.'),
    ('BDFOPTIMENERGI1', NULL, 'IA y software para toda la cadena de valor de la energía solar.'),
    ('BDFMVDU4N2KAWOC', NULL, 'Productos solares cuyos beneficios financian proyectos sociales.'),
    ('BDFMUQWKEQUSG60', 'Aeromóvil ultraligero solar', 'Un vehículo en forma de gota que se mueve con muy poca energía. Diseño abierto.'),
    ('BDFMUVMT739R7FA', NULL, 'Transporte solar y seguro para 20 pasajeros por el río Amazonas.'),
    ('BDFMUVNM5UY0H12', NULL, 'Bicicleta eléctrica con remolque solar: 3.890 km por España.'),
    ('BDFNT02K2JCL25BD', NULL, 'Reparto urbano en triciclos eléctricos cargados con sol.'),
    ('BDFMWAI4PYUAC65', 'Competición de vehículos solares', 'Equipos que diseñan en abierto el vehículo solar más eficiente.'),
    ('BDFNTODDDY2JEZ5S', 'Aptera, coche solar', 'El coche de producción más eficiente: hasta 64 km al día solo con sol.'),
    ('BDFMUZGRQ7R17WS', NULL, 'Comunidades, pueblos y ciudades autosuficientes integrados en la naturaleza.'),
    ('BDFNT8S61KE6A88E', NULL, 'Casas ecológicas de madera, fabricadas en taller y montadas en días.'),
    ('BDFMUVFNHK2A3AJ', NULL, 'Viviendas pequeñas, eficientes y ecológicas al alcance de todos.'),
    ('BDFAGRISINTROP1', NULL, 'Diseña y simula bosques de almendro, olivo, viña y pistacho.'),
    ('BDFGEOPOLARIZ01', NULL, 'Cada partido como una figura: qué cuida y qué deja fuera frente a un ideal.'),
    ('BDFDEMODIRECT01', NULL, 'Votar cosas concretas, no colores, con los datos de cada tema.'),
    ('BDFMODELOSOCIO1', NULL, 'Un solo impuesto repartido entre ocho escalas, de la persona al planeta.'),
    ('BDFOBSERVPOL01', NULL, 'Cómo está dividida España y cómo se pasa del desacuerdo al enemigo.'),
    ('BDFPERFILESPOL1', NULL, 'Doce perfiles políticos: su relato, sus contradicciones y cómo se miran.'),
    ('BDFMAPASRETOS01', NULL, 'Los retos de cada territorio en un mapa, con sus indicadores: del mundo a España y sus comunidades.'),
    ('BDFDEMOORGANI01', NULL, 'Todos votan lo común y cada oficio regula lo suyo, con consulta pública.'),
    ('BDFNTSTY4XY5SH4B', 'Solar Crowd', 'Préstamos colectivos para instalar energía solar donde más se necesita.'),
    ('BDFDESMILITAR01', 'Desmantelamiento militar progresivo', 'De los ejércitos a una seguridad cercana y en paz, paso a paso. En construcción.'),
    ('BDFSALUDMEDIC01', 'Conocimiento de la medicina', 'Una plataforma que une todas las ramas de la medicina en un solo mapa.'),
    ('BDFMVDP4SCGRXS9', NULL, 'El conocimiento de la humanidad, abierto y organizado por territorio.'),
    ('BDFCONCIENCIASH1', NULL, 'El mapa de la teoría sintérgica de Jacobo Grinberg.'),
    ('BDFNTSJZVW6PBDPQ', NULL, 'Encuentros artísticos para explorar la conciencia del ser humano.')
  )
  UPDATE bd_filas f SET valores = jsonb_set(f.valores, ARRAY[col_tit], to_jsonb(v.titulo)), updated_at = now()
  FROM v WHERE f.id = v.fila AND f.tabla_id = tabla AND f.deleted_at IS NULL AND v.titulo IS NOT NULL
    AND COALESCE(btrim(f.valores->>col_tit), '') = '';
  GET DIAGNOSTICS n_t = ROW_COUNT;

  WITH v(fila, titulo, frase) AS (VALUES
    ('BDFMUVNYY7WONCF', 'Autoconsumo remoto', 'Energía solar e hidroeléctrica comunitaria para tu casa, aunque no tengas tejado.'),
    ('BDFCOMENERGPUE01', NULL, 'Ayuntamiento y vecinos comparten la energía de los tejados públicos.'),
    ('BDFSOLSOLIDAR01', NULL, 'Luz solar para centros de acogida y comunidades sin electricidad.'),
    ('BDFOPTIMENERGI1', NULL, 'IA y software para toda la cadena de valor de la energía solar.'),
    ('BDFMVDU4N2KAWOC', NULL, 'Productos solares cuyos beneficios financian proyectos sociales.'),
    ('BDFMUQWKEQUSG60', 'Aeromóvil ultraligero solar', 'Un vehículo en forma de gota que se mueve con muy poca energía. Diseño abierto.'),
    ('BDFMUVMT739R7FA', NULL, 'Transporte solar y seguro para 20 pasajeros por el río Amazonas.'),
    ('BDFMUVNM5UY0H12', NULL, 'Bicicleta eléctrica con remolque solar: 3.890 km por España.'),
    ('BDFNT02K2JCL25BD', NULL, 'Reparto urbano en triciclos eléctricos cargados con sol.'),
    ('BDFMWAI4PYUAC65', 'Competición de vehículos solares', 'Equipos que diseñan en abierto el vehículo solar más eficiente.'),
    ('BDFNTODDDY2JEZ5S', 'Aptera, coche solar', 'El coche de producción más eficiente: hasta 64 km al día solo con sol.'),
    ('BDFMUZGRQ7R17WS', NULL, 'Comunidades, pueblos y ciudades autosuficientes integrados en la naturaleza.'),
    ('BDFNT8S61KE6A88E', NULL, 'Casas ecológicas de madera, fabricadas en taller y montadas en días.'),
    ('BDFMUVFNHK2A3AJ', NULL, 'Viviendas pequeñas, eficientes y ecológicas al alcance de todos.'),
    ('BDFAGRISINTROP1', NULL, 'Diseña y simula bosques de almendro, olivo, viña y pistacho.'),
    ('BDFGEOPOLARIZ01', NULL, 'Cada partido como una figura: qué cuida y qué deja fuera frente a un ideal.'),
    ('BDFDEMODIRECT01', NULL, 'Votar cosas concretas, no colores, con los datos de cada tema.'),
    ('BDFMODELOSOCIO1', NULL, 'Un solo impuesto repartido entre ocho escalas, de la persona al planeta.'),
    ('BDFOBSERVPOL01', NULL, 'Cómo está dividida España y cómo se pasa del desacuerdo al enemigo.'),
    ('BDFPERFILESPOL1', NULL, 'Doce perfiles políticos: su relato, sus contradicciones y cómo se miran.'),
    ('BDFMAPASRETOS01', NULL, 'Los retos de cada territorio en un mapa, con sus indicadores: del mundo a España y sus comunidades.'),
    ('BDFDEMOORGANI01', NULL, 'Todos votan lo común y cada oficio regula lo suyo, con consulta pública.'),
    ('BDFNTSTY4XY5SH4B', 'Solar Crowd', 'Préstamos colectivos para instalar energía solar donde más se necesita.'),
    ('BDFDESMILITAR01', 'Desmantelamiento militar progresivo', 'De los ejércitos a una seguridad cercana y en paz, paso a paso. En construcción.'),
    ('BDFSALUDMEDIC01', 'Conocimiento de la medicina', 'Una plataforma que une todas las ramas de la medicina en un solo mapa.'),
    ('BDFMVDP4SCGRXS9', NULL, 'El conocimiento de la humanidad, abierto y organizado por territorio.'),
    ('BDFCONCIENCIASH1', NULL, 'El mapa de la teoría sintérgica de Jacobo Grinberg.'),
    ('BDFNTSJZVW6PBDPQ', NULL, 'Encuentros artísticos para explorar la conciencia del ser humano.')
  )
  UPDATE bd_filas f SET valores = jsonb_set(f.valores, ARRAY[col_frase], to_jsonb(v.frase)), updated_at = now()
  FROM v WHERE f.id = v.fila AND f.tabla_id = tabla AND f.deleted_at IS NULL
    AND COALESCE(btrim(f.valores->>col_frase), '') = '';
  GET DIAGNOSTICS n_f = ROW_COUNT;
  RAISE NOTICE 'Portada: % títulos y % frases copiados a la tabla', n_t, n_f;
END $$;
