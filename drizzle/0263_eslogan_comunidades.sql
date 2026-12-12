-- 2026-12-12 14:38 (Eugenio): «En el logo, cambia el subtítulo que ahora mismo es Optimización de los sistemas de la
-- humanidad, pon ahora "Creando Soluciones para Comunidades Humanas"».
--
-- The line under the logo of luzhumanidad.com is `sitio.eslogan` of the root page (written by 0206; CabeceraSitio.tsx).
-- The English and Portuguese replicas translate it through `traducciones_textos` (key: sha1 of the trimmed text), so
-- the new line goes in with its two translations, written here instead of waiting for the daily pass: otherwise the
-- replicas would show the Spanish line until then. Capitalised as Eugenio wrote it. Can run twice.
DO $$
DECLARE
  raiz  text := 'KWMUO4S4V663';
  nuevo text := 'Creando Soluciones para Comunidades Humanas';
  clave text := '25430a9ca7be106c9f11ad4371b92aff8baf1a2e';
BEGIN
  UPDATE knowledge_windows
     SET config = jsonb_set(config, '{sitio,eslogan}', to_jsonb(nuevo)), version = version + 1, updated_at = now()
   WHERE id = raiz AND config ? 'sitio' AND config->'sitio'->>'eslogan' IS DISTINCT FROM nuevo;

  INSERT INTO traducciones_textos (idioma, hash, original, traduccion, tipo, contexto, traducida_at)
  VALUES ('en', clave, nuevo, 'Creating Solutions for Human Communities', 'contenido', 'luzhumanidad.com · sitio.eslogan', now()),
         ('pt', clave, nuevo, 'Criando Soluções para Comunidades Humanas', 'contenido', 'luzhumanidad.com · sitio.eslogan', now())
  ON CONFLICT (idioma, hash) DO NOTHING;
END $$;
