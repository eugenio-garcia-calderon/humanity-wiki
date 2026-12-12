/**
 * What Luz & Humanidad asks of the maker (2026-12-12), as data: one object per requirement, all in by default, each one
 * a switch on the page and a line of section 3 of the document. A sentence may carry the agreement's own numbers.
 *
 * The legal lines repeat what `homologacion/normas.ts` already says of the pedal cycle (EPAC): 250 W NOMINAL continuous,
 * the peak does not count; help only while pedalling; cut at 25 km/h; no throttle independent of the pedals; a chainless
 * («por cable») pedal drive is not clearly accepted — to confirm in writing. Keep both files saying the same.
 */
import type { Acuerdo } from './modelo';

export interface DatosDiseno { nombre: string | null; kgVacio: number | null; materiales: number | null; manoObra: number | null }

export type GrupoExigencia = 'legal' | 'diseno' | 'calidad' | 'libro' | 'entregables' | 'comunicacion';
export const GRUPOS_EXIGENCIA: { id: GrupoExigencia; nombre: string }[] = [
  { id: 'legal', nombre: 'Para que sea legal como bicicleta (EPAC)' },
  { id: 'diseno', nombre: 'El vehículo' },
  { id: 'calidad', nombre: 'Seguridad, calidad y pruebas' },
  { id: 'libro', nombre: 'Libro abierto' },
  { id: 'entregables', nombre: 'Qué se entrega' },
  { id: 'comunicacion', nombre: 'Comunicación' },
];

export interface Exigencia { id: string; grupo: GrupoExigencia; texto: (a: Acuerdo, d: DatosDiseno) => string; por?: string }

const w = (v: number) => `${v.toLocaleString('es-ES')} W`;

export const EXIGENCIAS: Exigencia[] = [
  // legal
  { id: 'motor250', grupo: 'legal', texto: () => 'Motor eléctrico de **250 W de potencia nominal continua**, declarada así por su fabricante en la placa y en la ficha técnica. No vale un motor de más potencia nominal «limitado» por programa.',
    por: 'La ley cuenta la potencia nominal continua, no la de pico. Un motor de 1.500 W nominales capado por software no es un motor de 250 W.' },
  { id: 'pico', grupo: 'legal', texto: a => `Potencia de pico de hasta **${w(a.potPico)}**, para arrancar y subir cuestas con el peso del vehículo, conseguida solo por el controlador y durante poco tiempo.`,
    por: 'Un vehículo pesado necesita fuerza para arrancar. Un pico alto es legal si la nominal es 250 W, pero cuanto más alto, más fácil que un inspector dude de que la propulsión sea «principalmente muscular».' },
  { id: 'pedaleo', grupo: 'legal', texto: () => 'El motor solo ayuda **mientras se pedalea** (sensor de par o de cadencia) y deja de ayudar en cuanto se deja de pedalear.' },
  { id: 'corte25', grupo: 'legal', texto: () => 'La ayuda del motor **se corta a 25 km/h** como mucho, y se va reduciendo al acercarse.' },
  { id: 'sinAcelerador', grupo: 'legal', texto: () => '**Sin acelerador** que mueva el vehículo sin pedalear.' },
  { id: 'antiManipulacion', grupo: 'legal', texto: () => 'Controlador **protegido contra manipulación**: los límites (250 W nominales, corte a 25 km/h, pico) quedan fijados con una clave que guarda la ingeniería, y el usuario no puede cambiarlos.' },
  { id: 'porCable', grupo: 'legal', texto: () => 'Si los pedales mueven un generador en lugar de una cadena («pedaleo por cable»), el fabricante colabora en pedir por escrito al organismo competente que confirme que cuenta como pedaleo asistido; mientras no haya respuesta, el diseño debe permitir montar una transmisión por cadena.',
    por: 'No está claro que la ley acepte el pedaleo por cable como pedaleo asistido: es el mayor riesgo legal del proyecto.' },
  { id: 'placa', grupo: 'legal', texto: () => 'Placa del fabricante en el vehículo y la información necesaria para el expediente técnico de la bicicleta (el de la pestaña «Homologación» del Aeromóvil).' },
  // the vehicle
  { id: 'segunDiseno', grupo: 'diseno', texto: (_a, d) => `Construido según el diseño de la ingeniería${d.nombre ? ` («${d.nombre}»)` : ''}: **cuatro ruedas, carenado** y las medidas del diseño. Cualquier desviación, por escrito y aprobada antes.` },
  { id: 'peso', grupo: 'diseno', texto: (a, d) => `Masa en vacío (sin batería) de **${a.pesoMax.toLocaleString('es-ES')} kg como mucho**${d.kgVacio ? ` (el diseño calcula ${Math.round(d.kgVacio).toLocaleString('es-ES')} kg con batería)` : ''}.` },
  { id: 'carga', grupo: 'diseno', texto: a => `Capaz de llevar **${a.cargaUtil.toLocaleString('es-ES')} kg** de carga útil (personas y equipaje) con seguridad.` },
  { id: 'autonomia', grupo: 'diseno', texto: a => `**${a.autonomia.toLocaleString('es-ES')} km de autonomía** como mínimo con ayuda del motor, en un recorrido de prueba acordado, con batería de **${a.tension} V**.` },
  { id: 'luces', grupo: 'diseno', texto: () => 'Luz delantera blanca, luz trasera roja, catadióptricos (delantero, trasero, en pedales y en ruedas) y timbre.' },
  // quality and tests
  { id: 'frenos', grupo: 'calidad', texto: () => 'Frenos en las cuatro ruedas, o en las que diga el cálculo de la ingeniería, capaces de parar el vehículo cargado en pendiente; freno de estacionamiento.' },
  { id: 'estructura', grupo: 'calidad', texto: () => 'Soldaduras y uniones revisadas; el chasis no se deforma de forma permanente con el doble de la carga útil.' },
  { id: 'bateria', grupo: 'calidad', texto: () => 'Batería con gestor de celdas (BMS), con marcado CE y certificado de transporte UN 38.3; cableado protegido, con fusible y desconexión general.' },
  { id: 'pruebas', grupo: 'calidad', texto: () => 'Pruebas de aceptación: frenada, estabilidad en curva, corte de la ayuda a 25 km/h, autonomía, comprobación de que el controlador no se puede cambiar sin la clave y **100 km de rodaje** sin averías.' },
  // open book
  { id: 'facturas', grupo: 'libro', texto: () => 'Todas las facturas de materiales y componentes, con proveedor, precio y fecha, en una hoja común que la ingeniería ve en todo momento.' },
  { id: 'horas', grupo: 'libro', texto: () => 'Horas apuntadas por tarea, cada semana.' },
  { id: 'tecnicas', grupo: 'libro', texto: () => 'Todas las técnicas y procesos usados (materiales, temperaturas, tiempos, utillaje, proveedores) documentados con fotos y vídeo, para que otra persona pueda repetirlos.' },
  { id: 'aprobar', grupo: 'libro', texto: a => `Las compras de más de ${a.topeSinAprobar.toLocaleString('es-ES')} € fuera de la lista aprobada, con visto bueno previo.` },
  // deliverables
  { id: 'vehiculo', grupo: 'entregables', texto: a => `${a.unidades === 1 ? 'El prototipo' : `Los ${a.unidades} prototipos`} funcionando, con llaves, cargador y clave del controlador.` },
  { id: 'planos', grupo: 'entregables', texto: () => 'Planos tal como se ha construido, y los archivos de diseño (CAD) que se hayan hecho o cambiado.' },
  { id: 'bom', grupo: 'entregables', texto: () => 'Lista de materiales con el precio real pagado y el proveedor de cada pieza.' },
  { id: 'manual', grupo: 'entregables', texto: () => 'Guía de montaje paso a paso, con fotos, y manual de uso y mantenimiento.' },
  { id: 'utiles', grupo: 'entregables', texto: () => 'Moldes, plantillas y útiles fabricados para el proyecto: son de quien los paga.' },
  { id: 'informePruebas', grupo: 'entregables', texto: () => 'Informe de las pruebas hechas, con sus resultados.' },
  // communication
  { id: 'informes', grupo: 'comunicacion', texto: a => `Un informe de avance cada ${a.informeDias} días, con fotos y los problemas encontrados.` },
  { id: 'visitas', grupo: 'comunicacion', texto: () => 'La ingeniería puede visitar el taller avisando con 48 horas.' },
  { id: 'avisos', grupo: 'comunicacion', texto: () => 'Cualquier problema que pueda retrasar la entrega o subir el coste se avisa en cuanto se conoce, no al final.' },
];
