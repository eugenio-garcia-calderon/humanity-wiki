-- 2026-12-15 (Eugenio): «Hazme un check si los estatutos están ya subidos a la web… en el footer, si no
-- están visibles, deberían estar mucho más visibles para que se puedan pinchar en ellos. Igual un banner
-- antes del footer de transparencia».
--
-- They were not on luzhumanidad.com. The statutes now live as a static page and a PDF under
-- `public/transparencia/` (a transcription without the signatures, which carry two people's ID numbers).
-- This points the site's legal holder at them, so the footer shows the «Transparencia» band and an
-- «Estatutos» link (`MenuSitio.tsx`), and adds the registry number the footer line was missing.
-- Only touches the luzhumanidad.com root if it has a `sitio` config; idempotent.
DO $$
DECLARE
  raiz  text := 'KWMUO4S4V663';
  nuevo jsonb;
BEGIN
  SELECT jsonb_set(config, '{sitio,titular}',
           COALESCE(config->'sitio'->'titular', '{}'::jsonb) || jsonb_build_object(
             'registro', 'Registro Nacional de Asociaciones n.º 615322',
             'estatutos', '/transparencia/estatutos.html',
             'estatutosPdf', '/transparencia/estatutos-light-for-humanity.pdf'))
    INTO nuevo
    FROM knowledge_windows
   WHERE id = raiz AND deleted_at IS NULL AND config ? 'sitio';
  IF nuevo IS NULL THEN RETURN; END IF;
  UPDATE knowledge_windows SET config = nuevo, version = version + 1, updated_at = now()
   WHERE id = raiz AND config IS DISTINCT FROM nuevo;
END $$;
