// ============================================================================
// THE PAPERS TO SIGN FOR THE «UTILIDAD PÚBLICA» APPLICATION (2026-12-15)
// ============================================================================
// Eugenio: «redacta los documentos que tienen que ir firmados, para poder ir firmándolos». Drafts in plain
// Spanish legal register, served only behind the access code (`utilidadPublica.ts`). They carry the board's
// names, which are public in the Registro Nacional de Asociaciones, but never an ID number: those go in by hand
// in the `[ ]` gaps, on paper. Everything in square brackets is to be completed or checked before signing.
//
// The calendar they assume: Junta Directiva on 26/01/2027, notice of the Assembly on 27/01/2027, General
// Assembly on 11/02/2027 (15 calendar days, art. 9 of the statutes), application before 1 March 2027.
//
// Format: a tiny Markdown (# title, ## heading, paragraphs, «- » lists, **bold**) that the page renders and
// turns into a printable page or a Word document.

export type Borrador = { clave: string; titulo: string; firma: string; texto: string };

const ENTIDAD = 'Asociación Light for Humanity';
const DATOS = 'con NIF G88040563, inscrita en el Registro Nacional de Asociaciones, sección 1.ª, número 615322, y domicilio en la calle Bahía de Almería 30, bajo C, 28042 Madrid';
const PRESIDENTE = 'Eugenio García-Calderón Huerta';
const SECRETARIA = 'María Concepción Huerta Rodríguez';
const VICEPRESIDENTE = 'Vicente Cano de Nicolás';

const FIRMA_CERTIFICADO = `En Madrid, a [   ] de [         ] de 2027.

**La secretaria**
${SECRETARIA}
(firma)

**Visto bueno del presidente**
${PRESIDENTE}
(firma)`;

export const BORRADORES: Borrador[] = [
  {
    clave: 'solicitud',
    titulo: 'Solicitud de declaración de utilidad pública',
    firma: 'El presidente',
    texto: `# Solicitud de declaración de utilidad pública

**A la Secretaría General Técnica del Ministerio del Interior · Registro Nacional de Asociaciones**

## Datos de quien solicita

- Nombre: ${PRESIDENTE}, con DNI [          ], en calidad de presidente y representante legal.
- Entidad: ${ENTIDAD}, ${DATOS}.
- Correo para los avisos de notificación: administracion@lighthumanity.org. Notificaciones en la Dirección Electrónica Habilitada Única.

## Petición

Que, de acuerdo con los artículos 32 a 36 de la Ley Orgánica 1/2002, de 22 de marzo, reguladora del Derecho de Asociación, y con el Real Decreto 1740/2003, de 19 de diciembre, se declare de utilidad pública a la ${ENTIDAD}.

## Informe justificativo

La asociación funciona sin interrupción desde su acta fundacional del 16 de febrero de 2018. Se inscribió en el Registro Nacional de Asociaciones el 21 de marzo de 2018 y mantiene desde entonces el mismo número y el mismo domicilio. Sus fines (artículo 3 de los estatutos) promueven el interés general en los términos del artículo 31.3 de la Ley Orgánica 1/2002: la defensa del medio ambiente, la lucha contra la pobreza energética, la educación y la cooperación para el desarrollo.

Sus actividades de interés general en los dos últimos ejercicios han sido:

- **Comunidades energéticas municipales.** Con los ayuntamientos de Villalbilla y Nuevo Baztán (Madrid), la asociación promueve comunidades energéticas sobre tejados públicos, la mayoría de colegios. Pueden participar los vecinos que viven a menos de 5 km de cada cubierta, y el municipio recibe el 10 % de la energía generada. La primera, en el CEIP Gregorio Canella de Villalbilla, reparte energía desde mayo de 2026. La segunda, en la Nave Municipal de Nuevo Baztán, desde julio de 2026. En 2025 la asociación constituyó además las comunidades de Ibeas de Juarros y San Adrián de Juarros (Burgos).
- **Lucha contra la pobreza energética y cooperación (Sol Solidario).** Energía solar para centros de acogida y comunidades sin electricidad, financiada con donaciones y préstamos solidarios sin interés. [Completar con lo hecho en 2025 y 2026.]
- **Educación y divulgación.** La Red de Conocimiento Ordenado, abierta y gratuita, y otras herramientas educativas publicadas en luzhumanidad.com. [Completar con cifras de uso.]
- **Alimentación, vivienda y energía sostenibles.** Apoyo a comunidades de vivienda sostenible y proyectos de agricultura regenerativa y de calefacción renovable.

Estas actividades no se limitan a los socios: están abiertas a cualquier persona que cumpla sus requisitos. Los cargos de la Junta Directiva son gratuitos (artículo 12 de los estatutos) y no han percibido retribución alguna en 2025 ni en 2026. La asociación cuenta con un equipo voluntario y los medios materiales descritos en las memorias de actividades.

## Documentación que se acompaña

- Memoria de actividades de 2025 y memoria de actividades de 2026, en el modelo de la Orden INT/1089/2014, firmadas por la Junta Directiva.
- Cuadro resumen de costes y financiación de 2025 y de 2026.
- Cuentas anuales de 2025 y de 2026: balance, cuenta de resultados y memoria económica.
- Certificación del acuerdo de la Asamblea General de 11 de febrero de 2027 por el que se solicita la declaración.
- Certificación de la composición de la Junta Directiva y de la gratuidad de sus cargos.
- [Alta en el Impuesto sobre Actividades Económicas, si procede.]
- [Certificados de estar al corriente con la Agencia Tributaria y con la Seguridad Social, si no se autoriza su consulta.]

## Autorización

[Marcar lo que corresponda.] La entidad autoriza al órgano instructor a obtener directamente los certificados de estar al corriente de sus obligaciones tributarias y con la Seguridad Social.

En Madrid, a [   ] de febrero de 2027.

**El presidente**
${PRESIDENTE}
(firma)`,
  },
  {
    clave: 'acta-junta',
    titulo: 'Acta de la Junta Directiva que formula las cuentas',
    firma: 'La secretaria, con el visto bueno del presidente',
    texto: `# Acta de la Junta Directiva de la ${ENTIDAD}

Reunidos en Madrid [o por medios telemáticos], a las [  ] horas del día 26 de enero de 2027, asisten los miembros de la Junta Directiva:

- Presidente: ${PRESIDENTE}
- Secretaria: ${SECRETARIA}
- Vicepresidente: ${VICEPRESIDENTE}

La secretaria informa de que se han cumplido los requisitos de convocatoria. Se trata el siguiente orden del día:

1. Lectura y aprobación del acta anterior.
2. Formulación de las cuentas anuales de los ejercicios 2025 y 2026.
3. Aprobación de las memorias de actividades de 2025 y 2026.
4. Propuesta a la Asamblea General de solicitar la declaración de utilidad pública.
5. Convocatoria de la Asamblea General.

Tras debatirse los puntos, se acuerda por unanimidad:

**Primero.** Aprobar el acta anterior.

**Segundo.** Formular las cuentas anuales de 2025 y 2026, compuestas por el balance, la cuenta de resultados y la memoria económica, elaboradas por la gestora DHA conforme a la adaptación del Plan General de Contabilidad a las entidades sin fines lucrativos. El patrimonio neto a 31 de diciembre es de [      ] euros en 2025 y de [      ] euros en 2026.

**Tercero.** Aprobar las memorias de actividades de 2025 y 2026 y someterlas, junto con las cuentas, a la Asamblea General.

**Cuarto.** Proponer a la Asamblea General que la asociación solicite al Ministerio del Interior su declaración de utilidad pública.

**Quinto.** Convocar la Asamblea General para el 11 de febrero de 2027, a las [  ] horas, en primera convocatoria, y a las [  ] horas en segunda, [por medios telemáticos / en el domicilio social].

El presidente, ${PRESIDENTE}, deja constancia de que es cofundador de Comunidad Solar y de que no participa en ninguna decisión de la Junta sobre los contratos de la asociación con esa empresa.

Sin más asuntos, se levanta la sesión a las [  ] horas.

${FIRMA_CERTIFICADO}`,
  },
  {
    clave: 'convocatoria',
    titulo: 'Convocatoria de la Asamblea General',
    firma: 'El presidente',
    texto: `# Convocatoria de Asamblea General

Por acuerdo de la Junta Directiva de 26 de enero de 2027, y de acuerdo con el artículo 9 de los estatutos, se convoca a todos los asociados de la ${ENTIDAD} a la **Asamblea General** que se celebrará el **11 de febrero de 2027**:

- En primera convocatoria a las [  ] horas y en segunda a las [  ] horas.
- [Por medios telemáticos, en la plataforma (    ), con el enlace (    ) / En el domicilio social, calle Bahía de Almería 30, bajo C, Madrid.]

## Orden del día

1. Aprobación de las cuentas anuales de los ejercicios 2025 y 2026.
2. Aprobación de la gestión de la Junta Directiva y de las memorias de actividades de 2025 y 2026.
3. Acuerdo de solicitar al Ministerio del Interior la declaración de utilidad pública de la asociación, y autorización al presidente para presentarla y firmar cuantos documentos sean necesarios.
4. Ruegos y preguntas.
5. Redacción, lectura y aprobación del acta.

Las cuentas y las memorias están a disposición de los asociados en el domicilio social y por correo electrónico, a petición, desde el día de esta convocatoria.

En Madrid, a 27 de enero de 2027.

**El presidente**
${PRESIDENTE}
(firma)`,
  },
  {
    clave: 'acta-asamblea',
    titulo: 'Acta de la Asamblea General',
    firma: 'La secretaria, con el visto bueno del presidente',
    texto: `# Acta de la Asamblea General de la ${ENTIDAD}, de 11 de febrero de 2027

Reunidos [por medios telemáticos / en el domicilio social], a las [  ] horas del día 11 de febrero de 2027, en [primera / segunda] convocatoria, asisten [  ] asociados con derecho a voto, presentes o representados, de un total de [  ]. Asisten los miembros de la Junta Directiva y los representantes de las comunidades energéticas: [nombres].

Actúan como presidente y secretaria ${PRESIDENTE} y ${SECRETARIA}. El presidente declara válidamente constituida la Asamblea y se trata el orden del día de la convocatoria de 27 de enero de 2027.

Tras el debate, la Asamblea acuerda [por unanimidad / con (  ) votos a favor, (  ) en contra y (  ) abstenciones]:

**Primero.** Aprobar las cuentas anuales de los ejercicios 2025 y 2026, que formuló la Junta Directiva el 26 de enero de 2027.

**Segundo.** Aprobar la gestión de la Junta Directiva y las memorias de actividades de 2025 y 2026.

**Tercero.** Solicitar al Ministerio del Interior la declaración de utilidad pública de la asociación, y facultar al presidente, ${PRESIDENTE}, para presentar la solicitud, firmar cuantos documentos sean necesarios y atender los requerimientos del procedimiento.

**Cuarto.** Dejar constancia de que los cargos de la Junta Directiva son gratuitos y de que ninguno de sus miembros ha percibido retribución alguna de la asociación en 2025 ni en 2026.

Ruegos y preguntas: [ninguno / resumen].

Sin más asuntos, se suspende la sesión para redactar el acta, que se lee y se aprueba [por unanimidad] a las [  ] horas.

${FIRMA_CERTIFICADO}`,
  },
  {
    clave: 'certificado-acuerdo',
    titulo: 'Certificado del acuerdo de solicitar la utilidad pública',
    firma: 'La secretaria, con el visto bueno del presidente',
    texto: `# Certificado

${SECRETARIA}, con DNI [          ], secretaria de la ${ENTIDAD}, ${DATOS},

**CERTIFICA**

Que la Asamblea General de la asociación, en su reunión de 11 de febrero de 2027, válidamente constituida, adoptó [por unanimidad] el siguiente acuerdo:

«Solicitar al Ministerio del Interior la declaración de utilidad pública de la asociación, y facultar al presidente, ${PRESIDENTE}, para presentar la solicitud, firmar cuantos documentos sean necesarios y atender los requerimientos del procedimiento.»

Que este acuerdo lo adoptó el órgano competente, de acuerdo con el artículo 11 de los estatutos.

Y para que conste, a los efectos del artículo 2.2 del Real Decreto 1740/2003, firma este certificado con el visto bueno del presidente.

${FIRMA_CERTIFICADO}`,
  },
  {
    clave: 'certificado-junta',
    titulo: 'Certificado de la composición de la Junta Directiva',
    firma: 'La secretaria, con el visto bueno del presidente',
    texto: `# Certificado

${SECRETARIA}, secretaria de la ${ENTIDAD}, ${DATOS},

**CERTIFICA**

Que la Junta Directiva de la asociación está compuesta por las siguientes personas, designadas por la Asamblea General el 17 de marzo de 2025:

- Presidente: ${PRESIDENTE}, con DNI [          ].
- Secretaria: ${SECRETARIA}, con DNI [          ].
- Vicepresidente: ${VICEPRESIDENTE}, con DNI [          ].

Que, según el artículo 12 de los estatutos, todos los cargos de la Junta Directiva son gratuitos.

Y para que conste, firma este certificado con el visto bueno del presidente.

${FIRMA_CERTIFICADO}`,
  },
  {
    clave: 'no-retribucion',
    titulo: 'Certificado de cargos no retribuidos en 2025 y 2026',
    firma: 'La secretaria, con el visto bueno del presidente',
    texto: `# Certificado

${SECRETARIA}, secretaria de la ${ENTIDAD}, ${DATOS},

**CERTIFICA**

Que, de acuerdo con el artículo 12 de los estatutos, los cargos de la Junta Directiva son gratuitos.

Que ninguno de los miembros de la Junta Directiva durante los ejercicios 2025 y 2026 (${PRESIDENTE}, presidente; ${SECRETARIA}, secretaria; ${VICEPRESIDENTE}, vicepresidente desde el 17 de marzo de 2025; y Jorge Tejedor Ugarte, vicepresidente hasta esa fecha) ha percibido de la asociación retribución alguna, ni por el desempeño de su cargo ni por la prestación de otros servicios, en esos dos ejercicios.

Que, en consecuencia, ningún miembro del órgano de representación ha sido retribuido con cargo a fondos y subvenciones públicas, a los efectos del artículo 32.1.c) de la Ley Orgánica 1/2002.

Y para que conste, firma este certificado con el visto bueno del presidente.

${FIRMA_CERTIFICADO}`,
  },
  {
    clave: 'vinculadas',
    titulo: 'Declaración del presidente sobre Comunidad Solar',
    firma: 'El presidente',
    texto: `# Declaración responsable

${PRESIDENTE}, con DNI [          ], presidente y representante legal de la ${ENTIDAD}, ${DATOS},

**DECLARA**

1. Que es cofundador de Comunidad Solar, empresa que desarrolla y gestiona, como instaladora, las instalaciones de las comunidades energéticas municipales que promueve la asociación. [Indicar si mantiene hoy alguna participación en Comunidad Solar o en sus sociedades, y cuál.]
2. Que los contratos de la asociación con Comunidad Solar Power y con la Comercializadora Eléctrica Comunidad Solar fueron ratificados por la Asamblea General de la asociación el 17 de marzo de 2025.
3. Que no ha percibido retribución alguna de Comunidad Solar ni de ninguna de sus sociedades en los ejercicios 2025 y 2026.
4. Que no ha percibido retribución alguna de la asociación en los ejercicios 2025 y 2026, ni por su cargo de presidente ni por otros servicios.
5. Que no participa en las deliberaciones ni en las decisiones de los órganos de la asociación sobre sus relaciones con Comunidad Solar.
6. Que en estas comunidades energéticas pueden participar todos los vecinos que viven a menos de 5 km de cada instalación, sean o no socios de la asociación, y que el municipio recibe el 10 % de la energía generada.

Y para que conste ante el Ministerio del Interior en el procedimiento de declaración de utilidad pública, firma esta declaración.

En Madrid, a [   ] de febrero de 2027.

**El presidente**
${PRESIDENTE}
(firma)`,
  },
];
