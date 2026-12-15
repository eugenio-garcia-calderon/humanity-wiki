-- 2026-12-15 (Eugenio): «generar en humanity.wiki una web que se llame contabilidad y que se pueda acceder con un código…
-- subir ahí las facturas… el tema de los bancos… cuadrar cuentas… un emisor de facturas… un gestor de préstamos…
-- todo lo que tengamos que presentar de cara a Hacienda». Module `src/server/contabilidad/`, screen
-- `src/pages/Contabilidad.tsx`. Every amount is in euro cents (bigint).
--
-- What is NOT here on purpose: no name, tax number, bank account or figure of the association. The repository is public.
-- They are typed in the programme, and tax and account numbers of people are stored encrypted (`seguridad/cifrado.ts`).

-- One row: the association's data, the invoice series, the access code (hash) and the keys of the connections (encrypted).
CREATE TABLE IF NOT EXISTS conta_ajustes (
  id           int PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  datos        jsonb NOT NULL DEFAULT '{}'::jsonb,
  codigo_hash  text,
  secretos     jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at   timestamptz NOT NULL DEFAULT now(),
  updated_by   text REFERENCES users(id) ON DELETE SET NULL
);
CREATE INDEX IF NOT EXISTS conta_ajustes_updated_by_idx ON conta_ajustes (updated_by);
INSERT INTO conta_ajustes (id) VALUES (1) ON CONFLICT DO NOTHING;

-- Who may enter besides the administrators (level 4), by the e-mail of their humanity.wiki account.
CREATE TABLE IF NOT EXISTS conta_accesos (
  email      text PRIMARY KEY,
  created_by text REFERENCES users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS conta_accesos_created_by_idx ON conta_accesos (created_by);

-- Who did what. Only ever grows.
CREATE TABLE IF NOT EXISTS conta_registro (
  id         bigserial PRIMARY KEY,
  accion     text NOT NULL,
  asunto     text,
  user_id    text REFERENCES users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS conta_registro_user_idx ON conta_registro (user_id);

CREATE TABLE IF NOT EXISTS conta_contactos (
  id          text PRIMARY KEY,
  nombre      text NOT NULL,
  nif         text,
  pais        text NOT NULL DEFAULT 'ES',
  direccion   text,
  email       text,
  cuenta      text,
  regimen     text,
  created_at  timestamptz NOT NULL DEFAULT now(),
  archived_at timestamptz
);
CREATE UNIQUE INDEX IF NOT EXISTS conta_contactos_nif_idx ON conta_contactos (nif) WHERE nif IS NOT NULL AND archived_at IS NULL;

-- The books. An entry is valid only if it balances: checked by the database when the transaction closes.
CREATE TABLE IF NOT EXISTS conta_cuentas (
  codigo text PRIMARY KEY,
  nombre text NOT NULL
);
CREATE TABLE IF NOT EXISTS conta_asientos (
  id         text PRIMARY KEY,
  numero     bigserial,
  fecha      date NOT NULL,
  concepto   text NOT NULL,
  origen     text NOT NULL,
  origen_id  text,
  anula_id   text REFERENCES conta_asientos(id),
  created_by text REFERENCES users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS conta_asientos_fecha_idx ON conta_asientos (fecha);
CREATE INDEX IF NOT EXISTS conta_asientos_origen_idx ON conta_asientos (origen, origen_id);
CREATE INDEX IF NOT EXISTS conta_asientos_created_by_idx ON conta_asientos (created_by);
CREATE UNIQUE INDEX IF NOT EXISTS conta_asientos_anula_idx ON conta_asientos (anula_id) WHERE anula_id IS NOT NULL;
CREATE TABLE IF NOT EXISTS conta_apuntes (
  id          bigserial PRIMARY KEY,
  asiento_id  text NOT NULL REFERENCES conta_asientos(id),
  cuenta      text NOT NULL REFERENCES conta_cuentas(codigo),
  debe        bigint NOT NULL DEFAULT 0 CHECK (debe >= 0),
  haber       bigint NOT NULL DEFAULT 0 CHECK (haber >= 0),
  contacto_id text REFERENCES conta_contactos(id),
  concepto    text
);
CREATE INDEX IF NOT EXISTS conta_apuntes_asiento_idx ON conta_apuntes (asiento_id);
CREATE INDEX IF NOT EXISTS conta_apuntes_cuenta_idx ON conta_apuntes (cuenta);
CREATE INDEX IF NOT EXISTS conta_apuntes_contacto_idx ON conta_apuntes (contacto_id);
CREATE OR REPLACE FUNCTION conta_asiento_cuadra() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE dif bigint;
BEGIN
  SELECT COALESCE(sum(debe - haber), 0) INTO dif FROM conta_apuntes WHERE asiento_id = NEW.asiento_id;
  IF dif <> 0 THEN RAISE EXCEPTION 'El asiento % no cuadra: sobran % céntimos', NEW.asiento_id, dif; END IF;
  RETURN NULL;
END $$;
DROP TRIGGER IF EXISTS conta_apuntes_cuadran ON conta_apuntes;
CREATE CONSTRAINT TRIGGER conta_apuntes_cuadran AFTER INSERT ON conta_apuntes DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION conta_asiento_cuadra();
-- Nothing written in the books is changed or deleted: a mistake is undone with the opposite entry (`anula_id`).
CREATE OR REPLACE FUNCTION conta_inmutable() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN RAISE EXCEPTION 'Lo anotado en contabilidad no se cambia ni se borra: se corrige con otro asiento o con una factura rectificativa.'; END $$;
DROP TRIGGER IF EXISTS conta_apuntes_fijos ON conta_apuntes;
CREATE TRIGGER conta_apuntes_fijos BEFORE UPDATE OR DELETE ON conta_apuntes FOR EACH ROW EXECUTE FUNCTION conta_inmutable();
DROP TRIGGER IF EXISTS conta_asientos_fijos ON conta_asientos;
CREATE TRIGGER conta_asientos_fijos BEFORE DELETE OR UPDATE OF id, numero, fecha, concepto, origen, origen_id, anula_id ON conta_asientos FOR EACH ROW EXECUTE FUNCTION conta_inmutable();

-- Invoices issued and received. `fecha_iva` decides the quarter of the VAT (a late invoice goes to the open quarter).
CREATE TABLE IF NOT EXISTS conta_facturas (
  id              text PRIMARY KEY,
  tipo            text NOT NULL CHECK (tipo IN ('emitida', 'recibida')),
  estado          text NOT NULL DEFAULT 'borrador' CHECK (estado IN ('borrador', 'registrada', 'anulada')),
  serie           text,
  orden           int,
  numero          text,
  fecha           date NOT NULL,
  fecha_iva       date NOT NULL,
  vencimiento     date,
  contacto_id     text REFERENCES conta_contactos(id),
  contraparte     jsonb NOT NULL DEFAULT '{}'::jsonb,
  concepto        text NOT NULL DEFAULT '',
  lineas          jsonb NOT NULL DEFAULT '[]'::jsonb,
  desglose        jsonb NOT NULL DEFAULT '[]'::jsonb,
  regimen         text NOT NULL DEFAULT 'interior',
  cuenta          text NOT NULL REFERENCES conta_cuentas(codigo),
  actividad       text NOT NULL DEFAULT 'economica' CHECK (actividad IN ('economica', 'propia')),
  deducible       int NOT NULL DEFAULT 100 CHECK (deducible BETWEEN 0 AND 100),
  base            bigint NOT NULL DEFAULT 0,
  iva             bigint NOT NULL DEFAULT 0,
  retencion_pct   numeric NOT NULL DEFAULT 0,
  retencion_tipo  text,
  retencion       bigint NOT NULL DEFAULT 0,
  total           bigint NOT NULL DEFAULT 0,
  rectifica_id    text REFERENCES conta_facturas(id),
  notas           text,
  archivo         text,
  archivo_nombre  text,
  archivo_huella  text,
  drive_id        text,
  drive_url       text,
  vf              jsonb,
  asiento_id      text REFERENCES conta_asientos(id),
  created_by      text REFERENCES users(id) ON DELETE SET NULL,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now(),
  archived_at     timestamptz
);
CREATE UNIQUE INDEX IF NOT EXISTS conta_facturas_serie_idx ON conta_facturas (serie, orden) WHERE tipo = 'emitida' AND orden IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS conta_facturas_archivo_idx ON conta_facturas (archivo_huella) WHERE archivo_huella IS NOT NULL AND archived_at IS NULL AND estado <> 'anulada';
CREATE UNIQUE INDEX IF NOT EXISTS conta_facturas_drive_idx ON conta_facturas (drive_id) WHERE drive_id IS NOT NULL AND archived_at IS NULL AND estado <> 'anulada';
CREATE INDEX IF NOT EXISTS conta_facturas_iva_idx ON conta_facturas (tipo, fecha_iva);
CREATE INDEX IF NOT EXISTS conta_facturas_contacto_idx ON conta_facturas (contacto_id);
CREATE INDEX IF NOT EXISTS conta_facturas_cuenta_idx ON conta_facturas (cuenta);
CREATE INDEX IF NOT EXISTS conta_facturas_rectifica_idx ON conta_facturas (rectifica_id);
CREATE INDEX IF NOT EXISTS conta_facturas_asiento_idx ON conta_facturas (asiento_id);
CREATE INDEX IF NOT EXISTS conta_facturas_created_by_idx ON conta_facturas (created_by);
-- An issued invoice cannot be changed (RD 1619/2012 and 1007/2023): it is corrected with another one.
CREATE OR REPLACE FUNCTION conta_emitida_fija() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF OLD.tipo = 'emitida' AND OLD.estado <> 'borrador' AND (TG_OP = 'DELETE' OR
     (NEW.tipo, NEW.estado, NEW.serie, NEW.orden, NEW.numero, NEW.fecha, NEW.fecha_iva, NEW.contraparte, NEW.lineas, NEW.desglose, NEW.regimen, NEW.base, NEW.iva, NEW.retencion, NEW.total, NEW.archived_at)
     IS DISTINCT FROM
     (OLD.tipo, OLD.estado, OLD.serie, OLD.orden, OLD.numero, OLD.fecha, OLD.fecha_iva, OLD.contraparte, OLD.lineas, OLD.desglose, OLD.regimen, OLD.base, OLD.iva, OLD.retencion, OLD.total, OLD.archived_at))
  THEN RAISE EXCEPTION 'Una factura emitida no se puede cambiar ni borrar: haz una rectificativa.'; END IF;
  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS conta_facturas_fijas ON conta_facturas;
CREATE TRIGGER conta_facturas_fijas BEFORE UPDATE OR DELETE ON conta_facturas FOR EACH ROW EXECUTE FUNCTION conta_emitida_fija();

-- Bank accounts and their movements. `clave` stops the same movement from entering twice when two statements overlap.
CREATE TABLE IF NOT EXISTS conta_bancos (
  id           text PRIMARY KEY,
  nombre       text NOT NULL,
  ultimos      text,
  created_at   timestamptz NOT NULL DEFAULT now(),
  archived_at  timestamptz
);
CREATE TABLE IF NOT EXISTS conta_movimientos (
  id           text PRIMARY KEY,
  banco_id     text NOT NULL REFERENCES conta_bancos(id),
  fecha        date NOT NULL,
  fecha_valor  date,
  concepto     text NOT NULL,
  importe      bigint NOT NULL,
  saldo        bigint,
  orden        int NOT NULL DEFAULT 0,
  clave        text NOT NULL,
  estado       text NOT NULL DEFAULT 'pendiente' CHECK (estado IN ('pendiente', 'cuadrado')),
  categoria    text,
  asiento_id   text REFERENCES conta_asientos(id),
  created_at   timestamptz NOT NULL DEFAULT now(),
  UNIQUE (banco_id, clave)
);
CREATE INDEX IF NOT EXISTS conta_movimientos_fecha_idx ON conta_movimientos (banco_id, fecha);
CREATE INDEX IF NOT EXISTS conta_movimientos_asiento_idx ON conta_movimientos (asiento_id);

-- Payments of an invoice (one or several), from a bank movement or by hand (cash, a card that is not the association's).
CREATE TABLE IF NOT EXISTS conta_cobros (
  id            text PRIMARY KEY,
  factura_id    text NOT NULL REFERENCES conta_facturas(id),
  movimiento_id text REFERENCES conta_movimientos(id),
  fecha         date NOT NULL,
  importe       bigint NOT NULL,
  asiento_id    text REFERENCES conta_asientos(id),
  anulado_at    timestamptz,
  created_at    timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS conta_cobros_factura_idx ON conta_cobros (factura_id);
CREATE INDEX IF NOT EXISTS conta_cobros_movimiento_idx ON conta_cobros (movimiento_id);
CREATE INDEX IF NOT EXISTS conta_cobros_asiento_idx ON conta_cobros (asiento_id);

-- Loans owed (`recibido`) and lent (`concedido`). Tax number and account of the person, encrypted.
CREATE TABLE IF NOT EXISTS conta_prestamos (
  id           text PRIMARY KEY,
  sentido      text NOT NULL CHECK (sentido IN ('recibido', 'concedido')),
  nombre       text NOT NULL,
  privado      jsonb,
  proyecto     text,
  vinculado    boolean NOT NULL DEFAULT false,
  residente    boolean NOT NULL DEFAULT true,
  principal    bigint NOT NULL CHECK (principal > 0),
  amortizado   bigint NOT NULL DEFAULT 0 CHECK (amortizado >= 0),
  interes      numeric NOT NULL DEFAULT 0,
  retencion    numeric NOT NULL DEFAULT 19,
  inicio       date NOT NULL,
  meses        int NOT NULL DEFAULT 12,
  cada         int NOT NULL DEFAULT 12,
  metodo       text NOT NULL DEFAULT 'francesa',
  notas        text,
  asiento_id   text REFERENCES conta_asientos(id),
  created_by   text REFERENCES users(id) ON DELETE SET NULL,
  created_at   timestamptz NOT NULL DEFAULT now(),
  archived_at  timestamptz
);
CREATE INDEX IF NOT EXISTS conta_prestamos_asiento_idx ON conta_prestamos (asiento_id);
CREATE INDEX IF NOT EXISTS conta_prestamos_created_by_idx ON conta_prestamos (created_by);
CREATE TABLE IF NOT EXISTS conta_prestamo_pagos (
  id            text PRIMARY KEY,
  prestamo_id   text NOT NULL REFERENCES conta_prestamos(id),
  movimiento_id text REFERENCES conta_movimientos(id),
  fecha         date NOT NULL,
  capital       bigint NOT NULL DEFAULT 0 CHECK (capital >= 0),
  interes       bigint NOT NULL DEFAULT 0 CHECK (interes >= 0),
  retencion     bigint NOT NULL DEFAULT 0 CHECK (retencion >= 0),
  donado        bigint NOT NULL DEFAULT 0 CHECK (donado >= 0),
  asiento_id    text REFERENCES conta_asientos(id),
  anulado_at    timestamptz,
  created_at    timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS conta_prestamo_pagos_prestamo_idx ON conta_prestamo_pagos (prestamo_id);
CREATE INDEX IF NOT EXISTS conta_prestamo_pagos_movimiento_idx ON conta_prestamo_pagos (movimiento_id);
CREATE INDEX IF NOT EXISTS conta_prestamo_pagos_asiento_idx ON conta_prestamo_pagos (asiento_id);

CREATE TABLE IF NOT EXISTS conta_nominas (
  id            text PRIMARY KEY,
  fecha         date NOT NULL,
  trabajador    text NOT NULL,
  nif           jsonb,
  bruto         bigint NOT NULL CHECK (bruto > 0),
  irpf          bigint NOT NULL DEFAULT 0,
  ss_trabajador bigint NOT NULL DEFAULT 0,
  ss_empresa    bigint NOT NULL DEFAULT 0,
  asiento_id    text REFERENCES conta_asientos(id),
  anulada_at    timestamptz,
  created_at    timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS conta_nominas_fecha_idx ON conta_nominas (fecha);
CREATE INDEX IF NOT EXISTS conta_nominas_asiento_idx ON conta_nominas (asiento_id);

-- Forms already filed, with the figures as they were that day and the receipt of the AEAT.
CREATE TABLE IF NOT EXISTS conta_presentaciones (
  id            text PRIMARY KEY,
  modelo        text NOT NULL,
  ejercicio     int NOT NULL,
  periodo       text NOT NULL,
  resultado     bigint NOT NULL DEFAULT 0,
  a_compensar   bigint NOT NULL DEFAULT 0,
  casillas      jsonb NOT NULL DEFAULT '[]'::jsonb,
  justificante  text,
  por           text NOT NULL DEFAULT 'nosotros',
  presentada_el date NOT NULL,
  asiento_id    text REFERENCES conta_asientos(id),
  created_by    text REFERENCES users(id) ON DELETE SET NULL,
  created_at    timestamptz NOT NULL DEFAULT now(),
  UNIQUE (modelo, ejercicio, periodo)
);
CREATE INDEX IF NOT EXISTS conta_presentaciones_asiento_idx ON conta_presentaciones (asiento_id);
CREATE INDEX IF NOT EXISTS conta_presentaciones_created_by_idx ON conta_presentaciones (created_by);

-- The list of what is left to stop paying for the accounting: which steps are done.
CREATE TABLE IF NOT EXISTS conta_pasos (
  id        text PRIMARY KEY,
  hecho_at  timestamptz,
  nota      text NOT NULL DEFAULT '',
  hecho_por text REFERENCES users(id) ON DELETE SET NULL
);
CREATE INDEX IF NOT EXISTS conta_pasos_hecho_por_idx ON conta_pasos (hecho_por);
