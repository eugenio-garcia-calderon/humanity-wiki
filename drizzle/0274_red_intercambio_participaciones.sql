-- 2026-12-15, the morning after 0273 (Eugenio): «pon una participación por categoría… todos los valores ponlos en
-- euros… Eso de las 4 docenas de huevos es el equivalente y el sistema de puntos. Pero eso es para gestionar los
-- excedentes… por defecto, Eugenio, ponle un poco de todo en la participación… el banco de tiempo, quítalo».
--
--  1. red_existencias: what each account has produced and not used yet, per measure (kWh, litres, dozens…). A
--     participation adds its first year's production here; a surplus leaves it to become points; an exchange or a
--     purchase on the market adds to it.
--  2. red_movimientos: two new kinds, 'excedente' (production turned into points) and 'intercambio' (points turned
--     into production from the network), and an `euros` column for participations paid (in this pilot, simulated).
--  3. The first version's catalogue ids (kwh-150, olivo-oasis…) no longer exist: holdings and open offers that use
--     them are test data of a pilot announced as illustrative, and are removed. Points stay where they are.
--  4. Eugenio's account (the owner of luzhumanidad.com's root page) starts with one participation of each kind and
--     their first year's production, once.
-- `red_tiempo` stays as it is, unused: removing it would delete the two examples and nothing else.

CREATE TABLE IF NOT EXISTS red_existencias (
  user_id     text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  medida      text NOT NULL,
  cantidad    numeric(14,2) NOT NULL DEFAULT 0 CHECK (cantidad >= 0),
  updated_at  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, medida)
);

ALTER TABLE red_movimientos ADD COLUMN IF NOT EXISTS euros numeric(14,2);
ALTER TABLE red_movimientos DROP CONSTRAINT IF EXISTS red_movimientos_tipo_check;
ALTER TABLE red_movimientos ADD CONSTRAINT red_movimientos_tipo_check
  CHECK (tipo IN ('regalo', 'compra', 'venta', 'compra_mercado', 'comision', 'excedente', 'intercambio'));

DELETE FROM red_tenencias WHERE producto_id NOT IN ('energia', 'aceite', 'huevos', 'bellota', 'vivienda', 'transporte');
UPDATE red_ofertas SET estado = 'retirada', cerrada_at = now()
 WHERE estado = 'abierta' AND producto_id NOT IN ('aove', 'kwh', 'cristal', 'madera', 'huevos', 'bellota', 'km', 'noche');

DO $$
DECLARE
  u text;
BEGIN
  SELECT creator_user_id INTO u FROM knowledge_windows WHERE id = 'KWMUO4S4V663' AND deleted_at IS NULL;
  IF u IS NULL OR NOT EXISTS (SELECT 1 FROM users WHERE id = u) THEN RETURN; END IF;
  IF EXISTS (SELECT 1 FROM red_tenencias WHERE user_id = u) THEN RETURN; END IF;

  INSERT INTO red_carteras (user_id, puntos) VALUES (u, 100) ON CONFLICT (user_id) DO NOTHING;
  IF NOT EXISTS (SELECT 1 FROM red_movimientos WHERE user_id = u AND tipo = 'regalo') THEN
    INSERT INTO red_movimientos (user_id, tipo, puntos, detalle) VALUES (u, 'regalo', 100, 'Regalo de bienvenida a la Red de Intercambio');
  END IF;

  -- One of each (two olive trees), with their first year's production; of the energy, only the 300 kWh a home would not use
  -- (the rest went to the bill at 0 €). Kept in step with PARTICIPACIONES in
  -- src/data/redIntercambio.ts.
  INSERT INTO red_tenencias (user_id, producto_id, unidades) VALUES
    (u, 'energia', 1), (u, 'aceite', 2), (u, 'huevos', 1), (u, 'bellota', 1), (u, 'vivienda', 1), (u, 'transporte', 1)
  ON CONFLICT (user_id, producto_id) DO NOTHING;
  INSERT INTO red_existencias (user_id, medida, cantidad) VALUES
    (u, 'kwh', 300), (u, 'aove', 8), (u, 'huevos', 2), (u, 'bellota', 1), (u, 'noche', 3), (u, 'km', 50)
  ON CONFLICT (user_id, medida) DO UPDATE SET cantidad = red_existencias.cantidad + EXCLUDED.cantidad, updated_at = now();
  INSERT INTO red_movimientos (user_id, tipo, puntos, euros, producto_id, cantidad, detalle) VALUES
    (u, 'compra', 0, 1000, 'energia', 1, 'Participación en producción de energía'),
    (u, 'compra', 0, 600, 'aceite', 2, 'Participación en producción de aceite'),
    (u, 'compra', 0, 100, 'huevos', 1, 'Participación en producción de huevos'),
    (u, 'compra', 0, 100, 'bellota', 1, 'Participación en producción de harina de bellota'),
    (u, 'compra', 0, 1000, 'vivienda', 1, 'Participación en producción de vivienda'),
    (u, 'compra', 0, 500, 'transporte', 1, 'Participación en producción de transporte');
END $$;
