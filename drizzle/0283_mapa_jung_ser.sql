-- 2026-12-18 13:29 (Eugenio), «El mapa de la psique de Jung»: «Cambia self por ser… el mundo interior quítalo, porque
-- se entiende que es todo lo que está dentro de esa gran cabeza humana.»
--
-- The drawing lives in the code (components/jung/). This brings the page that frames it (`KWMAPAJUNGPSIQ`, 0282) in
-- line: its subtitle and the text that search engines and the project card read said «Self». Each text changes only
-- if it still holds what 0282 wrote, so an edit made by hand is kept. Can run twice.
DO $$
DECLARE
  pagina text := 'KWMAPAJUNGPSIQ';
  cfg jsonb; nuevo jsonb;
  textos jsonb := jsonb_build_object(
    'Bjung01', jsonb_build_array(
      'Para Carl Gustav Jung, la psique es una esfera de capas, una dentro de otra. En el borde, la persona: la máscara con la que salimos al mundo. Dentro, la consciencia, con el ego en su centro. Más adentro, el inconsciente personal, donde viven la sombra y los complejos. En el umbral, el ánima y el ánimus. En lo más hondo, el inconsciente colectivo, con los arquetipos que compartimos todos los seres humanos. Y en el centro, el Self: el centro de la psique entera, que es también el círculo completo.',
      'Para Carl Gustav Jung, la psique es una esfera de capas, una dentro de otra. Aquí es una cabeza de perfil que mira al mundo exterior. Su cara es la persona: la máscara con la que salimos al mundo y lo que el mundo ve de nosotros. Dentro, la consciencia, con el ego en su centro. Más adentro, el inconsciente personal, donde viven la sombra y los complejos. En el umbral, el ánima y el ánimus. Más hondo, el inconsciente colectivo, con los arquetipos que compartimos todos los seres humanos. Y en lo más hondo, el Ser (lo que Jung llamó Self): el centro de la psique entera, que es también el círculo completo. Todo lo que hay dentro de la cabeza es el mundo interior.'),
    'Bjung06', jsonb_build_array(
      'Hacia dentro: el camino de individuación, de la máscara a la sombra, al ánima y al ánimus, a los arquetipos y al Self.',
      'Hacia dentro: el camino de individuación, de la máscara a la sombra, al ánima y al ánimus, a los arquetipos y al Ser.'),
    'Bjung04', jsonb_build_array(
      'Quién supervisa: el Self lo ordena todo; el ego, solo la consciencia.',
      'Quién supervisa: el Ser lo ordena todo; el ego, solo la consciencia.'));
BEGIN
  SELECT config INTO cfg FROM knowledge_windows WHERE id = pagina AND deleted_at IS NULL;
  IF cfg IS NULL THEN RETURN; END IF;
  nuevo := cfg;
  IF nuevo->>'subtitulo' = 'Persona, ego, sombra, complejos, ánima y ánimus, arquetipos y Self: qué está dentro de qué, quién ordena a quién y cómo nos sirve para navegar el mundo exterior y el interior.' THEN
    nuevo := nuevo || jsonb_build_object('subtitulo',
      'Persona, ego, sombra, complejos, ánima y ánimus, arquetipos y Ser: qué está dentro de qué, quién ordena a quién y cómo nos sirve para navegar el mundo exterior y el interior.');
  END IF;
  IF jsonb_typeof(nuevo->'bloques') = 'array' THEN
    nuevo := jsonb_set(nuevo, '{bloques}', (
      SELECT jsonb_agg(CASE WHEN textos ? (b->>'id') AND b->>'texto' = textos->(b->>'id')->>0
                            THEN b || jsonb_build_object('texto', textos->(b->>'id')->>1) ELSE b END ORDER BY o)
      FROM jsonb_array_elements(nuevo->'bloques') WITH ORDINALITY x(b, o)));
  END IF;
  IF nuevo IS DISTINCT FROM cfg THEN
    UPDATE knowledge_windows SET config = nuevo, version = version + 1, updated_at = now() WHERE id = pagina;
    RAISE NOTICE 'Mapa de Jung: Self pasa a Ser en la página';
  END IF;
END $$;
