-- 2026-12-15 (Eugenio): «Dentro del área de innovación de economía, crea un nuevo proyecto que se llame Red de
-- Intercambio. Crea una plataforma que permita comprar y vender a una serie de usuarios las participaciones de sus
-- comunidades… Haz que la página sea pública y que tenga una demo… con todo lo de iniciar sesión y poder hacer compras
-- de prueba… cuando te inicia sesión te dan 100 puntos de regalo… enlázalo con nuestra página de Luz y Humanidad…
-- Pon bien grande un banner arriba del todo… web piloto en pruebas. La información que se ofrece es ilustrativa, no real.»
--
--  1. The demo's own tables. Points here are TEST points of this pilot: they are not the platform's points (`puntos`,
--     bought with Stripe) and nothing converts between the two. No e-mail or contact is stored: every write needs a
--     session, so the account is the contact.
--       red_carteras     one wallet per account, created with the 100-point gift on the first visit with a session
--       red_movimientos  every change of a wallet (gift, purchase, sale, commission), so a balance can be explained
--       red_tenencias    the participations each account holds
--       red_ofertas      participations a person puts back on sale to others (their units are set aside meanwhile)
--       red_tiempo       the time bank: «necesito…» and «ofrezco…» in standard hours
--       red_proveedores  offers from people who want to sell land, olive groves, solar surplus or vehicles to the network
--       red_ajustes      the reference values an administrator saves (one row); defaults live in src/data/redIntercambio.ts
--  2. The page «Red de Intercambio» (`KWREDINTERCAM01`), `config.aplicacion` = 'red-intercambio', slug
--     `economia/red-de-intercambio`, with old spellings answering with a 301.
--  3. A row in «Proyectos» (`BDFREDINTERCAM01`), area Economía, state «En curso», type «Invento o modelo».
--  4. Eugenio in its «Equipo humano» (Personas → Proyectos del Laboratorio), as in his other projects.
-- Every step checks what it touches exists, and can run twice.

CREATE TABLE IF NOT EXISTS red_carteras (
  user_id     text PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  puntos      numeric(14,2) NOT NULL DEFAULT 0 CHECK (puntos >= 0),
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS red_movimientos (
  id          bigserial PRIMARY KEY,
  user_id     text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  tipo        text NOT NULL CHECK (tipo IN ('regalo', 'compra', 'venta', 'compra_mercado', 'comision')),
  puntos      numeric(14,2) NOT NULL,
  producto_id text,
  cantidad    numeric(14,2),
  detalle     text,
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS red_movimientos_user ON red_movimientos (user_id, created_at DESC);
CREATE TABLE IF NOT EXISTS red_tenencias (
  user_id     text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  producto_id text NOT NULL,
  unidades    numeric(14,2) NOT NULL DEFAULT 0 CHECK (unidades >= 0),
  updated_at  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, producto_id)
);
CREATE TABLE IF NOT EXISTS red_ofertas (
  id           bigserial PRIMARY KEY,
  vendedor_id  text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  producto_id  text NOT NULL,
  unidades     numeric(14,2) NOT NULL CHECK (unidades > 0),
  precio       numeric(14,2) NOT NULL CHECK (precio > 0),
  estado       text NOT NULL DEFAULT 'abierta' CHECK (estado IN ('abierta', 'vendida', 'retirada')),
  comprador_id text REFERENCES users(id) ON DELETE SET NULL,
  created_at   timestamptz NOT NULL DEFAULT now(),
  cerrada_at   timestamptz
);
CREATE INDEX IF NOT EXISTS red_ofertas_abiertas ON red_ofertas (created_at DESC) WHERE estado = 'abierta';
CREATE INDEX IF NOT EXISTS red_ofertas_vendedor ON red_ofertas (vendedor_id);
CREATE INDEX IF NOT EXISTS red_ofertas_comprador ON red_ofertas (comprador_id);
CREATE TABLE IF NOT EXISTS red_tiempo (
  id          bigserial PRIMARY KEY,
  user_id     text REFERENCES users(id) ON DELETE SET NULL,
  tipo        text NOT NULL CHECK (tipo IN ('necesito', 'ofrezco')),
  texto       text NOT NULL CHECK (length(texto) BETWEEN 3 AND 300),
  horas       numeric(8,2) NOT NULL CHECK (horas > 0 AND horas <= 1000),
  created_at  timestamptz NOT NULL DEFAULT now(),
  archived_at timestamptz
);
CREATE INDEX IF NOT EXISTS red_tiempo_user ON red_tiempo (user_id);
CREATE TABLE IF NOT EXISTS red_proveedores (
  id          bigserial PRIMARY KEY,
  user_id     text REFERENCES users(id) ON DELETE SET NULL,
  tipo        text NOT NULL CHECK (tipo IN ('finca', 'olivar', 'encinar', 'solar', 'vehiculo', 'otro')),
  texto       text NOT NULL CHECK (length(texto) BETWEEN 10 AND 2000),
  estado      text NOT NULL DEFAULT 'nueva' CHECK (estado IN ('nueva', 'vista', 'descartada')),
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS red_proveedores_user ON red_proveedores (user_id);
CREATE TABLE IF NOT EXISTS red_ajustes (
  id          int PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  valores     jsonb NOT NULL,
  updated_by  text REFERENCES users(id) ON DELETE SET NULL,
  updated_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS red_ajustes_updated_by ON red_ajustes (updated_by);

-- The two examples Eugenio gave, so the time bank is not empty on the first visit (no author: they belong to the pilot).
INSERT INTO red_tiempo (tipo, texto, horas)
SELECT v.tipo, v.texto, v.horas FROM (VALUES
  ('necesito', 'Necesito carpintero para arreglar una puerta', 15::numeric),
  ('ofrezco', 'Ofrezco mantenimiento del aceite del coche', 2::numeric)
) AS v(tipo, texto, horas)
WHERE NOT EXISTS (SELECT 1 FROM red_tiempo t WHERE t.texto = v.texto);

DO $$
DECLARE
  raiz     text := 'KWMUO4S4V663';
  pagina   text := 'KWREDINTERCAM01';
  ruta     text := 'economia/red-de-intercambio';
  titulo   text := 'Red de Intercambio';
  tabla    text := 'BDTMUOOFFNGJIEG';
  fila     text := 'BDFREDINTERCAM01';
  col_nom  text := 'BDCMUOOFFNJE1A5';
  col_est  text := 'BDCJ64F1ASLAPH';
  col_tipo text := 'BDCTIPOPROYECT1';
  col_fec  text := 'BDCMUR28JC1UKN9';
  col_cat  text := 'BDCMUVNOEH62ZFF';
  cat_eco  text := 'BDFMUWKYN6B5TU3';
  col_pp   text := 'BDCMUVMW1GNBJSL';
  eugenio  text := 'BDFMVDVHJK2BBSN';
  u text; pub boolean; proy text; col_tit text; col_fra text; vieja text;
BEGIN
  SELECT creator_user_id, publico, proyecto_id INTO u, pub, proy FROM knowledge_windows WHERE id = raiz AND deleted_at IS NULL;
  IF u IS NULL THEN RETURN; END IF;

  -- 2. The page
  IF NOT EXISTS (SELECT 1 FROM knowledge_windows WHERE id = pagina)
     AND NOT EXISTS (SELECT 1 FROM knowledge_windows WHERE creator_user_id = u AND slug = ruta) THEN
    DELETE FROM direcciones_anteriores WHERE duenyo_user_id = u AND slug = ruta;
    INSERT INTO knowledge_windows (id, title, kind, config, publico, creator_user_id, is_ai_generated, created_by, updated_by, proyecto_id, slug)
    VALUES (pagina, titulo, 'pagina', jsonb_build_object(
      'aplicacion', 'red-intercambio',
      'subtitulo', 'Compra y vende participaciones de las comunidades de la red con puntos respaldados por aceite, energía, madera y noches en ecoaldeas',
      'bloques', jsonb_build_array(
        jsonb_build_object('id', 'Bredint01', 'tipo', 'parrafo', 'texto',
          'Web piloto en pruebas: la información que se ofrece es ilustrativa, no real. La Red de Intercambio es una plataforma para comprar y vender participaciones de las comunidades de Luz & Humanidad: energía de las comunidades de autoconsumo remoto, olivos, encinares para la bellota, flotas de vehículos y noches en ecoaldeas.'),
        jsonb_build_object('id', 'Bredint02', 'tipo', 'titulo1', 'texto', 'Un punto, respaldado por cosas reales'),
        jsonb_build_object('id', 'Bredint03', 'tipo', 'parrafo', 'texto',
          'La unidad de la red es el punto. Un punto equivale a 0,25 litros de aceite de oliva virgen extra ecológico, a 15 kWh de energía renovable, a una décima de cama en una ecoaldea o a 1 kg de harina de bellota ecológica. Los puntos no caducan nunca.'),
        jsonb_build_object('id', 'Bredint04', 'tipo', 'lista', 'texto', 'Una demostración con cuenta: al entrar recibes 100 puntos de prueba para comprar participaciones y revenderlas a otras personas.'),
        jsonb_build_object('id', 'Bredint05', 'tipo', 'lista', 'texto', 'Un banco de tiempo para pedir y ofrecer horas de trabajo.'),
        jsonb_build_object('id', 'Bredint06', 'tipo', 'lista', 'texto', 'Una sección para proveedores: la red compra fincas, olivares, encinares, excedentes solares y vehículos usados con una opción de compra.')
      )),
      pub, u, false, u, u, proy, ruta);
  END IF;

  IF EXISTS (SELECT 1 FROM knowledge_windows WHERE id = pagina AND deleted_at IS NULL) THEN
    FOREACH vieja IN ARRAY ARRAY['red-de-intercambio', 'red-intercambio', 'economía/red-de-intercambio', 'economia/red-intercambio', 'red'] LOOP
      IF NOT EXISTS (SELECT 1 FROM knowledge_windows WHERE creator_user_id = u AND slug = vieja AND deleted_at IS NULL) THEN
        INSERT INTO direcciones_anteriores (duenyo_user_id, slug, pagina_id) VALUES (u, vieja, pagina) ON CONFLICT DO NOTHING;
      END IF;
    END LOOP;
  END IF;

  -- 3. The row in «Proyectos», area Economía
  IF EXISTS (SELECT 1 FROM bd_tablas WHERE id = tabla AND deleted_at IS NULL)
     AND EXISTS (SELECT 1 FROM knowledge_windows WHERE id = pagina AND deleted_at IS NULL)
     AND NOT EXISTS (SELECT 1 FROM bd_filas WHERE id = fila)
     AND NOT EXISTS (SELECT 1 FROM bd_filas WHERE tabla_id = tabla AND pagina_id = pagina AND deleted_at IS NULL) THEN
    SELECT id INTO col_tit FROM bd_columnas WHERE tabla_id = tabla AND archived_at IS NULL AND lower(btrim(nombre)) = 'título en portada' LIMIT 1;
    SELECT id INTO col_fra FROM bd_columnas WHERE tabla_id = tabla AND archived_at IS NULL AND lower(btrim(nombre)) = 'frase en portada' LIMIT 1;
    INSERT INTO bd_filas (id, tabla_id, valores, orden, pagina_id, created_by, updated_by)
    VALUES (fila, tabla,
      jsonb_build_object(col_nom, titulo, col_est, 'OPT4E5WTHWLKCV', col_tipo, 'OPTTIPOINVENTO1', col_fec, '2026')
        || CASE WHEN col_tit IS NOT NULL THEN jsonb_build_object(col_tit, titulo) ELSE '{}'::jsonb END
        || CASE WHEN col_fra IS NOT NULL THEN jsonb_build_object(col_fra, 'Participaciones en energía, olivos, encinares, flotas y ecoaldeas, con puntos respaldados. Piloto en pruebas.') ELSE '{}'::jsonb END,
      (SELECT COALESCE(max(orden), -1) + 1 FROM bd_filas WHERE tabla_id = tabla), pagina, u, u);
    IF EXISTS (SELECT 1 FROM bd_columnas WHERE id = col_cat AND archived_at IS NULL) AND EXISTS (SELECT 1 FROM bd_filas WHERE id = cat_eco AND deleted_at IS NULL) THEN
      INSERT INTO bd_enlaces (id, columna_id, fila_origen, clase, destino_id, orden, created_by)
      VALUES ('BDE' || substr(md5(fila || cat_eco), 1, 14), col_cat, fila, 'fila', cat_eco, 0, u)
      ON CONFLICT DO NOTHING;
    END IF;
  END IF;

  -- 4. Eugenio in its team
  IF EXISTS (SELECT 1 FROM bd_filas WHERE id = fila AND deleted_at IS NULL)
     AND EXISTS (SELECT 1 FROM bd_filas WHERE id = eugenio AND deleted_at IS NULL)
     AND EXISTS (SELECT 1 FROM bd_columnas WHERE id = col_pp AND archived_at IS NULL)
     AND NOT EXISTS (SELECT 1 FROM bd_enlaces WHERE columna_id = col_pp AND fila_origen = eugenio AND destino_id = fila) THEN
    INSERT INTO bd_enlaces (id, columna_id, fila_origen, clase, destino_id, orden, created_by)
    VALUES ('BDE' || substr(md5(eugenio || fila), 1, 14), col_pp, eugenio, 'fila', fila,
      (SELECT COALESCE(max(orden), -1) + 1 FROM bd_enlaces WHERE columna_id = col_pp AND fila_origen = eugenio), u)
    ON CONFLICT DO NOTHING;
  END IF;
  RAISE NOTICE 'Red de Intercambio: página %, fila %', pagina, fila;
END $$;
