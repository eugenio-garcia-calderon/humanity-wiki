-- 2026-12-12 (Eugenio): «Añade a estos dos proyectos nuevos una portada ilustrada como el resto de proyectos.»
-- «La pirámide del amor» and «La escalera de la consciencia» (0259) started with a screenshot of their drawing as
-- their card. They now get an illustration in the style of the other covers (scripts/piramides/portadas.py), under
-- a new file name so no cached copy of the old picture can stand in for it. Only a page still showing the old
-- screenshot changes: a cover someone chose since is left alone. Can run twice.
UPDATE knowledge_windows
   SET config = config || jsonb_build_object(
         'portada', 'https://humanity.wiki/piramide-amor/ilustracion.webp',
         'imagenCompartir', 'https://humanity.wiki/piramide-amor/ilustracion.jpg'),
       updated_at = now()
 WHERE id = 'KWPIRAMIDEAMOR' AND deleted_at IS NULL
   AND config->>'portada' = 'https://humanity.wiki/piramide-amor/portada.webp';

UPDATE knowledge_windows
   SET config = config || jsonb_build_object(
         'portada', 'https://humanity.wiki/escalera-consciencia/ilustracion.webp',
         'imagenCompartir', 'https://humanity.wiki/escalera-consciencia/ilustracion.jpg'),
       updated_at = now()
 WHERE id = 'KWESCALERACONC' AND deleted_at IS NULL
   AND config->>'portada' = 'https://humanity.wiki/escalera-consciencia/portada.webp';
