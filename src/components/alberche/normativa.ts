// The regulations that bear on the Alberche estate, each as a picture of the official text with the lines
// that matter underlined — the way the team's architects marked the BOCM of 27-12-2024 (Eugenio, 2026-12-15:
// «que veamos como la captura de pantalla y lo subrayado… así sabemos a qué documento nos referimos, qué
// líneas son importantes»).
//
// How the pictures were made (2026-12-15): BOE consolidated texts captured from boe.es with the quoted
// sentences marked in the page; BOCM 17-03-2017 (Plan de Gestión) and the Normas Subsidiarias of Aldea del
// Fresno (scanned) captured page by page, read with OCR (tesseract, Spanish) and the sentences banded in
// yellow where the OCR found them. The BOCM of 27-12-2024 is the architects' own capture. Files:
// public/alberche/normativa/*.jpg. A new capture is a new entry here plus its file.

export type Norma = {
  id: string;
  /** The document, as people name it. */
  documento: string;
  /** Article or page shown in the picture. */
  ref: string;
  /** What it means for the estate, in plain words. */
  significa: string;
  imagen: string;
  enlace: string;
  /** Who underlined it. */
  autor?: 'arquitectos';
  /** Vertical position (%) of the first underlined line, so the thumbnail shows it. */
  foco?: number;
  /** Short label for the chips, when the default one would be too long. */
  chip?: string;
};

const BOE = (id: string, a: string) => `https://www.boe.es/buscar/act.php?id=${id}#${a}`;
const PLAN = 'https://www.bocm.es/boletin/CM_Orden_BOCM/2017/03/17/BOCM-20170317-15.PDF';
export const NNSS_PDF = '/alberche/documentos/normas-subsidiarias-aldea-del-fresno-1997-cap7-10.pdf';
export const NNSS_PDF_1 = '/alberche/documentos/normas-subsidiarias-aldea-del-fresno-1997-cap1-6.pdf';
const LIDER = 'https://noticias.juridicas.com/base_datos/CCAA/1022528-l-10-2026-de-30-nov-ca-madrid-impulso-y-desarrollo-equilibrado-de-la-region.html';
const SIT = 'https://idem.madrid.org/cartografia/sitcm/html/visor.htm';
const img = (n: string) => `/alberche/normativa/${n}.jpg`;

export const DOCUMENTOS_NORMA: { id: string; nombre: string; corto: string; quien: string; enlace: string; color: string }[] = [
  { id: 'nnss', corto: 'Normas 1997', nombre: 'Normas Subsidiarias de Aldea del Fresno (1997)', quien: 'Ayuntamiento · aprobadas por la Comunidad de Madrid', enlace: NNSS_PDF, color: 'violet' },
  { id: 'lider', corto: 'Ley LIDER', nombre: 'Ley 10/2026 de Impulso y Desarrollo Equilibrado de la Región (Ley LIDER)', quien: 'BOCM de 4 de diciembre de 2026 · en vigor el 4 de enero de 2027 · sustituye a la Ley 9/2001', enlace: LIDER, color: 'sky' },
  { id: 'plan', corto: 'Plan de Gestión', nombre: 'Plan de Gestión de la ZEC y ZEPA del Alberche y el Cofio (Decreto 26/2017)', quien: 'BOCM nº 65, 17 de marzo de 2017', enlace: PLAN, color: 'emerald' },
  { id: 'suelo', corto: 'Ley del Suelo', nombre: 'Ley 9/2001 del Suelo de la Comunidad de Madrid', quien: 'Vigente hasta el 3 de enero de 2027 · texto consolidado del BOE y BOCM de 27-12-2024', enlace: BOE('BOE-A-2001-18984', 'a29'), color: 'sky' },
  { id: 'forestal', corto: 'Ley Forestal', nombre: 'Ley 16/1995 Forestal y de Protección de la Naturaleza de Madrid', quien: 'Texto consolidado del BOE', enlace: BOE('BOE-A-1995-19108', 'a20'), color: 'green' },
  { id: 'montes', corto: 'Ley de Montes', nombre: 'Ley 43/2003 de Montes', quien: 'Texto consolidado del BOE', enlace: BOE('BOE-A-2003-21339', 'a50'), color: 'red' },
  { id: 'aguas', corto: 'Ley de Aguas', nombre: 'Texto refundido de la Ley de Aguas (RDL 1/2001)', quien: 'Texto consolidado del BOE', enlace: BOE('BOE-A-2001-14276', 'a6'), color: 'cyan' },
  { id: 'vias', corto: 'Vías Pecuarias', nombre: 'Ley 8/1998 de Vías Pecuarias de Madrid', quien: 'Texto consolidado del BOE', enlace: BOE('BOE-A-1998-20648', 'a3'), color: 'amber' },
];

export const NORMAS: (Norma & { doc: string })[] = [
  // Normas Subsidiarias
  { doc: 'nnss', id: 'nnss-zepa', documento: 'Normas Subsidiarias de Aldea del Fresno', ref: 'Art. 10.6, Clase I.1 (ZEPA)',
    significa: 'Todo el término municipal está dentro de la ZEPA. Cualquier plan o proyecto que pueda afectarla necesita un informe del organismo ambiental de la Comunidad de Madrid.',
    imagen: img('nnss-10-6-zepa'), foco: 69, enlace: NNSS_PDF },
  { doc: 'nnss', id: 'nnss-edificacion', documento: 'Normas Subsidiarias de Aldea del Fresno', ref: 'Art. 10.4 (obras y construcciones)',
    significa: 'Toda obra en suelo no urbanizable necesita licencia municipal y autorización previa de la Comunidad. Una vivienda ligada a una instalación puede tener como máximo 120 m², dos plantas (6,5 m) y separarse 6 m de los linderos.',
    imagen: img('nnss-10-4-edificacion'), foco: 26, enlace: NNSS_PDF },
  { doc: 'nnss', id: 'nnss-ocupacion', documento: 'Normas Subsidiarias de Aldea del Fresno', ref: 'Art. 10.4 (ocupación y cercados)',
    significa: 'En suelo especialmente protegido las construcciones pueden ocupar como mucho el 1 % de la parcela, y otro 30 % puede usarse para actividades al aire libre. Las vallas deben dejar pasar a la fauna pequeña.',
    imagen: img('nnss-10-4-ocupacion'), foco: 28, enlace: NNSS_PDF },
  { doc: 'nnss', id: 'nnss-cauces', documento: 'Normas Subsidiarias de Aldea del Fresno', ref: 'Art. 10.6, Clase I.2 (cauces y riberas)',
    significa: 'Cada arroyo lleva una franja protegida de al menos 25 m (si corre todo el año) o 15 m (si es estacional). No se puede alterar la vegetación de ribera.',
    imagen: img('nnss-10-6-cauces'), foco: 23, enlace: NNSS_PDF },
  { doc: 'nnss', id: 'nnss-vias', documento: 'Normas Subsidiarias de Aldea del Fresno', ref: 'Art. 10.6, Clase I.3 (vías pecuarias)',
    significa: 'Las vallas junto a un cauce se retranquean 5 m. La vía pecuaria es dominio público: se prohíbe asfaltarla.',
    imagen: img('nnss-10-6-vias-pecuarias'), foco: 2, enlace: NNSS_PDF },
  { doc: 'nnss', id: 'nnss-forestal', documento: 'Normas Subsidiarias de Aldea del Fresno', ref: 'Art. 10.6.3, Clase II (espacios forestales)',
    significa: 'En los espacios forestales los usos propios son el forestal y la conservación. Una construcción exige una parcela mínima de 30 ha, sin afectar al arbolado, y la vivienda solo puede ser para guarda forestal.',
    imagen: img('nnss-10-6-clase-ii-forestal'), foco: 25, enlace: NNSS_PDF },
  { doc: 'nnss', id: 'nnss-clase-v', documento: 'Normas Subsidiarias de Aldea del Fresno', ref: 'Art. 10.6.6, Clase V (interés edafológico)',
    significa: 'La clase de casi toda la finca (73 ha). Usos propios: agricultura de secano y regadío y forestal. Caben construcciones de apoyo a la explotación agrícola y equipamientos colectivos que no ocupen grandes superficies. Prohibidos la vivienda y la ganadería; riego nuevo, siempre eficiente.',
    imagen: img('nnss-10-6-clase-v-edafologico'), foco: 0, enlace: NNSS_PDF },
  { doc: 'nnss', id: 'nnss-clase-iii', documento: 'Normas Subsidiarias de Aldea del Fresno', ref: 'Art. 10.6.4, Clase III (interés forestal y paisajístico)',
    significa: 'Unas 4 ha de la parcela 15-177. Usos propios forestales, cinegéticos y ganadería extensiva; caben equipamientos culturales y de educación medioambiental que necesiten este suelo.',
    imagen: img('nnss-10-6-clase-iii-forestal-paisajistico'), foco: 0, enlace: NNSS_PDF },
  { doc: 'nnss', id: 'nnss-fuera-ordenacion', documento: 'Normas Subsidiarias de Aldea del Fresno', ref: 'Art. 2.4.3 (edificios fuera de ordenación)',
    significa: 'Un edificio que no cumple las Normas solo admite obras de seguridad, salubridad y conservación, y de consolidación si lo prevé su ficha del inventario. Nunca ampliar volumen ni poner baños de vivienda en un edificio que no lo es.',
    imagen: img('nnss-2-4-fuera-de-ordenacion'), foco: 0, enlace: NNSS_PDF_1 },
  { doc: 'nnss', id: 'sit-clase', documento: 'Visor SIT de la Comunidad de Madrid', ref: 'Ficha de clasificación (la que nos pasaron)',
    significa: 'La ficha oficial del visor confirma la clase de suelo: no urbanizable Clase V de interés edafológico, que la Ley del Suelo trata como suelo no urbanizable de protección.',
    chip: 'Visor SIT · ficha de la finca', imagen: img('sit-visor-clase-v'), foco: 100, enlace: SIT },
  // Ley LIDER
  { doc: 'lider', id: 'lider-43', documento: 'Ley 10/2026 (Ley LIDER)', ref: 'Art. 43 (usos excepcionales en suelo rural)', chip: 'Ley LIDER · art. 43',
    significa: 'Desde el 4 de enero de 2027 se pueden autorizar en suelo rural el turismo rural, las actividades docentes y divulgativas con alojamiento y la rehabilitación de edificios existentes para usos turísticos, culturales, dotacionales o residenciales, aunque estén fuera de ordenación, salvo que la legislación sectorial lo prohíba.',
    imagen: img('lider-art43'), foco: 0, enlace: LIDER },
  { doc: 'lider', id: 'lider-44', documento: 'Ley 10/2026 (Ley LIDER)', ref: 'Art. 44.4 (autorización excepcional municipal)', chip: 'Ley LIDER · art. 44',
    significa: 'Esos usos se autorizan con una autorización excepcional del Ayuntamiento: un mes de información pública, audiencia a los vecinos, informes sectoriales y el procedimiento ambiental. Sustituye a la calificación urbanística.',
    imagen: img('lider-art44'), foco: 0, enlace: LIDER },
  { doc: 'lider', id: 'lider-dt3', documento: 'Ley 10/2026 (Ley LIDER)', ref: 'Disposición transitoria 3.ª', chip: 'Ley LIDER · DT 3.ª',
    significa: 'Las Normas de 1997 siguen vigentes; el suelo no urbanizable de protección pasa a ser suelo rural protegido. El protegido por valor agrícola en planes sin evaluación ambiental, como la Clase V, podrá reclasificarse en un plan nuevo.',
    imagen: img('lider-dt3'), foco: 0, enlace: LIDER },
  // Plan de Gestión
  { doc: 'plan', id: 'plan-p163', documento: 'Plan de Gestión del Alberche y el Cofio', ref: 'Apartado 5.1.1 · BOCM pág. 163',
    significa: 'Las construcciones auxiliares nuevas solo caben en parcelas con la unidad mínima de cultivo. Pasar monte a cultivo necesita autorización expresa de Medio Ambiente. Los fitosanitarios se aplican a más de 10 m del agua.',
    imagen: img('plan-gestion-p163-construcciones'), foco: 47, enlace: PLAN },
  { doc: 'plan', id: 'plan-p202', documento: 'Plan de Gestión del Alberche y el Cofio', ref: 'Zona B · BOCM pág. 202',
    significa: 'En la zona B (99 ha de la finca) son compatibles el turismo rural en edificios rehabilitados sin aumentar su volumen, los centros de educación ambiental y las huertas de autoconsumo. Las construcciones nuevas, los campings y el regadío nuevo son incompatibles.',
    imagen: img('plan-gestion-p202-zona-b'), foco: 32, enlace: PLAN },
  { doc: 'plan', id: 'plan-p203', documento: 'Plan de Gestión del Alberche y el Cofio', ref: 'Zonas B y C · BOCM pág. 203',
    significa: 'En zona B, rehabilitar, ampliar o mejorar edificios, el riego por goteo y los cambios de uso del suelo se pueden autorizar caso a caso. En zona C (19 ha) son compatibles las edificaciones auxiliares, los regadíos y los cambios de uso que no eliminen arbolado ni matorral.',
    imagen: img('plan-gestion-p203-zona-b-c'), foco: 25, enlace: PLAN },
  // Ley del Suelo
  { doc: 'suelo', id: 'suelo-29-arquitectos', documento: 'BOCM nº 308, 27 de diciembre de 2024', ref: 'Art. 29 de la Ley 9/2001, tras la reforma de 2024',
    significa: 'La captura que subrayaron los arquitectos: turismo rural en edificios tradicionales rehabilitados y rehabilitación de edificios existentes, incluso para vivienda u hostelería y aunque estén fuera de ordenación. Desde el 4 de enero de 2027 lo sustituye el art. 43 de la Ley LIDER, que lo amplía al suelo protegido.',
    imagen: img('bocm-2024-omnibus-art29'), foco: 75, enlace: 'https://www.bocm.es/boletin/CM_Orden_BOCM/2024/12/27/BOCM-20241227-1.PDF', autor: 'arquitectos', chip: 'BOCM 2024 · art. 29 (arquitectos)' },
  { doc: 'suelo', id: 'suelo-29-1', documento: 'Ley 9/2001 del Suelo de Madrid', ref: 'Art. 29.1',
    significa: 'Ojo: donde hay protección sectorial (aquí, Red Natura y monte), solo se autoriza lo que prevea esa legislación sectorial. Para la finca, la referencia es el Plan de Gestión.',
    imagen: img('ley9-2001-art29-1'), foco: 0, enlace: BOE('BOE-A-2001-18984', 'a29') },
  { doc: 'suelo', id: 'suelo-29-3', documento: 'Ley 9/2001 del Suelo de Madrid', ref: 'Art. 29.3',
    significa: 'Los usos del apartado 3 (turismo rural, rehabilitación con destino residencial u hostelero) están escritos para suelo protegido «sin protección sectorial», que no es el caso de la finca. Vale hasta el 3 de enero de 2027; después rige la Ley LIDER.',
    imagen: img('ley9-2001-art29-3'), foco: 0, enlace: BOE('BOE-A-2001-18984', 'a29') },
  { doc: 'suelo', id: 'suelo-29-4', documento: 'Ley 9/2001 del Suelo de Madrid', ref: 'Art. 29.4',
    significa: 'No necesitan calificación urbanística las casetas de aperos de hasta 15 m², plantar cualquier cultivo, vallar, hacer sondeos de agua o poner huertos, si la normativa sectorial no lo prohíbe.',
    imagen: img('ley9-2001-art29-4'), foco: 0, enlace: BOE('BOE-A-2001-18984', 'a29') },
  // Ley Forestal de Madrid
  { doc: 'forestal', id: 'forestal-20', documento: 'Ley 16/1995 Forestal de Madrid', ref: 'Art. 20 (montes preservados)',
    significa: 'Son montes preservados todos los montes que están dentro de una ZEPA. Como la finca está entera en la ZEPA, todo su terreno forestal lo es, no solo el encinar que marca el mapa.',
    imagen: img('ley16-1995-art20'), foco: 0, enlace: BOE('BOE-A-1995-19108', 'a20') },
  { doc: 'forestal', id: 'forestal-39', documento: 'Ley 16/1995 Forestal de Madrid', ref: 'Art. 39 (procedimiento)',
    significa: 'Cambiar el uso de un terreno forestal necesita autorización o informe previo de Medio Ambiente, con una memoria que lo justifique.',
    imagen: img('ley16-1995-art39'), foco: 0, enlace: BOE('BOE-A-1995-19108', 'a39') },
  { doc: 'forestal', id: 'forestal-40', documento: 'Ley 16/1995 Forestal de Madrid', ref: 'Art. 40 (transformación agrícola)',
    significa: 'En montes no catalogados, como estos, se puede autorizar pasar de forestal a agrícola. Se valoran el suelo, la pendiente (más del 15 % hay que justificarlo) y el valor ecológico.',
    imagen: img('ley16-1995-art40'), foco: 63, enlace: BOE('BOE-A-1995-19108', 'a40') },
  { doc: 'forestal', id: 'forestal-43', documento: 'Ley 16/1995 Forestal de Madrid', ref: 'Art. 43 (compensaciones)',
    significa: 'Si se reduce suelo forestal hay que reforestar el doble de la superficie, o el cuádruple si era arbolado con más del 30 % de cubierta.',
    imagen: img('ley16-1995-art43'), foco: 0, enlace: BOE('BOE-A-1995-19108', 'a43') },
  // Ley de Montes
  { doc: 'montes', id: 'montes-50', documento: 'Ley 43/2003 de Montes', ref: 'Art. 50 (terrenos incendiados)',
    significa: 'En un terreno forestal quemado está prohibido cambiar el uso forestal durante al menos 30 años, y cualquier actividad que impida que se regenere.',
    imagen: img('ley43-2003-art50'), foco: 0, enlace: BOE('BOE-A-2003-21339', 'a50') },
  // Aguas
  { doc: 'aguas', id: 'aguas-6', documento: 'Ley de Aguas', ref: 'Art. 6 (riberas y márgenes)',
    significa: 'Junto a cada cauce hay 5 m de servidumbre de uso público y 100 m de zona de policía, donde las obras necesitan autorización de la Confederación del Tajo.',
    imagen: img('aguas-trla-art6'), foco: 0, enlace: BOE('BOE-A-2001-14276', 'a6') },
  // Vías pecuarias
  { doc: 'vias', id: 'vias-3', documento: 'Ley 8/1998 de Vías Pecuarias de Madrid', ref: 'Art. 3',
    significa: 'El Cordel de las Merinas es dominio público de la Comunidad: no se compra con la finca, aunque la cruce.',
    imagen: img('vias-pecuarias-ley8-1998-art3'), foco: 0, enlace: BOE('BOE-A-1998-20648', 'a3') },
  { doc: 'vias', id: 'vias-43', documento: 'Ley 8/1998 de Vías Pecuarias de Madrid', ref: 'Art. 43 (prohibiciones)',
    significa: 'En la vía pecuaria están prohibidos la caza, los vertidos y, en general, el asfaltado.',
    imagen: img('vias-pecuarias-ley8-1998-art43'), foco: 0, enlace: BOE('BOE-A-1998-20648', 'a4-5') },
];

export const norma = (id: string) => NORMAS.find(n => n.id === id);

/** «Plan de Gestión · Zona B · pág. 202»: short enough for a chip. */
export function etiquetaCorta(n: Norma & { doc: string }) {
  if (n.chip) return n.chip;
  const doc = DOCUMENTOS_NORMA.find(d => d.id === n.doc)?.corto || n.documento;
  const corta = (r: string) => r.replace(/ \(.*\)$/, '').replace(/BOCM pág\./, 'pág.').replace(/^Apartado 5\.1\.1 · /, '');
  // Keep the bracket when two captures of one document share the same article («Art. 10.4»).
  const repetida = NORMAS.some(m => m !== n && m.doc === n.doc && corta(m.ref) === corta(n.ref));
  return `${doc} · ${repetida ? n.ref : corta(n.ref)}`;
}
