-- 2026-12-12 22:15 (Eugenio), «La pirámide del amor»: «nos está faltando, tanto en la de amor propio como en la de
-- amor al prójimo, una sección entre amor y aceptación, que es el entendimiento del otro y el entendimiento propio…
-- cambia cuestionamiento por crítica… crítica propia y crítica del prójimo… donde pone otro, pon prójimo, para que
-- sea un poco más formal.»
--
-- The drawing and its content live in the code (src/components/piramides/amor.ts). This brings the page that frames
-- it (`KWPIRAMIDEAMOR`, created by 0259) in line: its subtitle and the text that search engines and the project card
-- read, which still said «cuestionamiento», «tres escalones» and «el otro»; and its cover, redrawn with eight rows
-- under a new name (`ilustracion-v2`), so no cached copy of the six-row picture survives.
-- Each block changes only if it still holds the text 0259 wrote, so an edit made by hand is kept.
DO $$
DECLARE
  pagina text := 'KWPIRAMIDEAMOR';
  cfg jsonb; nuevo jsonb;
  textos jsonb := jsonb_build_object(
    'Bpiramor01', jsonb_build_array(
      'Una pirámide como la de Maslow, pero del amor y en espejo. Abajo, el amor propio, en tres escalones: cuestionamiento propio, aceptación propia y amor propio. Arriba, el amor al prójimo, con los mismos tres escalones hacia el otro. Los dos amores se encuentran en el centro, porque para amar al prójimo tienes que amarte a ti mismo, y para amarte a ti mismo tienes que amar al prójimo.',
      'Una pirámide como la de Maslow, pero del amor y en espejo. Abajo, el amor propio, en cuatro escalones: crítica propia, aceptación propia, entendimiento propio y amor propio. Arriba, el amor al prójimo, con los mismos cuatro escalones hacia el prójimo. Los dos amores se encuentran en el centro, porque para amar al prójimo tienes que amarte a ti mismo, y para amarte a ti mismo tienes que amar al prójimo.'),
    'Bpiramor03', jsonb_build_array(
      'Del cuestionamiento a la aceptación: compasión y entendimiento. Hacia el otro, además, conocer su historia, porque el bien y el mal son relativos.',
      'De la crítica a la aceptación: compasión, porque el bien y el mal son relativos.'),
    'Bpiramor04', jsonb_build_array(
      'De la aceptación al amor: admiración y reconocimiento.',
      'De la aceptación al entendimiento: escuchar y conocer la historia, la propia y la del prójimo. Antes de poder amar a alguien, no basta con aceptarle: hay que entenderle.'),
    'Bpiramor05', jsonb_build_array(
      'En la base, las seis preguntas del cuestionamiento propio: ser consciente de quién, cómo, cuándo, dónde, con quién y para qué eres.',
      'Del entendimiento al amor: admiración y reconocimiento. Y para entenderse a uno mismo, las seis preguntas: ser consciente de quién, cómo, cuándo, dónde, con quién y para qué eres.'));
BEGIN
  SELECT config INTO cfg FROM knowledge_windows WHERE id = pagina AND deleted_at IS NULL;
  IF cfg IS NULL THEN RETURN; END IF;
  nuevo := cfg;
  IF nuevo->>'subtitulo' = 'Del cuestionamiento a la aceptación y al amor, hacia uno mismo y hacia el otro: dos pirámides en espejo que se encuentran en el centro.' THEN
    nuevo := nuevo || jsonb_build_object('subtitulo',
      'De la crítica a la aceptación, al entendimiento y al amor, hacia uno mismo y hacia el prójimo: dos pirámides en espejo que se encuentran en el centro.');
  END IF;
  IF jsonb_typeof(nuevo->'bloques') = 'array' THEN
    nuevo := jsonb_set(nuevo, '{bloques}', (
      SELECT jsonb_agg(CASE WHEN textos ? (b->>'id') AND b->>'texto' = textos->(b->>'id')->>0
                            THEN b || jsonb_build_object('texto', textos->(b->>'id')->>1) ELSE b END ORDER BY o)
      FROM jsonb_array_elements(nuevo->'bloques') WITH ORDINALITY x(b, o)));
  END IF;
  IF nuevo->>'portada' LIKE '%/piramide-amor/ilustracion.webp' THEN
    nuevo := nuevo || jsonb_build_object('portada', 'https://humanity.wiki/piramide-amor/ilustracion-v2.webp');
  END IF;
  IF nuevo->>'imagenCompartir' LIKE '%/piramide-amor/ilustracion.jpg' THEN
    nuevo := nuevo || jsonb_build_object('imagenCompartir', 'https://humanity.wiki/piramide-amor/ilustracion-v2.jpg');
  END IF;
  IF nuevo IS DISTINCT FROM cfg THEN
    UPDATE knowledge_windows SET config = nuevo, version = version + 1, updated_at = now() WHERE id = pagina;
    RAISE NOTICE 'Pirámide del amor: página puesta al día (ocho escalones)';
  END IF;
END $$;
