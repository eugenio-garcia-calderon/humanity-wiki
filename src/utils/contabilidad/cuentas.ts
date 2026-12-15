// The accounts the programme uses: a subset of the Spanish chart of accounts for non-profit entities (Resolución del
// ICAC de 26 de marzo de 2013, RD 1491/2011). Anyone can add others from «Libros»; these are the ones the automatic
// entries need, so they cannot be removed.
export const CUENTAS: Array<[string, string]> = [
  ['100', 'Dotación fundacional / fondo social'], ['113', 'Reservas voluntarias'], ['120', 'Remanente'], ['121', 'Excedentes negativos de ejercicios anteriores'],
  ['129', 'Excedente del ejercicio'], ['130', 'Subvenciones oficiales de capital'], ['132', 'Otras subvenciones, donaciones y legados'],
  ['163', 'Otras deudas a largo plazo con partes vinculadas'], ['170', 'Deudas a largo plazo con entidades de crédito'], ['171', 'Deudas a largo plazo'],
  ['206', 'Aplicaciones informáticas'], ['210', 'Terrenos y bienes naturales'], ['211', 'Construcciones'], ['213', 'Maquinaria'], ['216', 'Mobiliario'],
  ['217', 'Equipos para procesos de información'], ['218', 'Elementos de transporte'], ['219', 'Otro inmovilizado material'],
  ['252', 'Créditos a largo plazo (préstamos concedidos)'], ['280', 'Amortización acumulada del inmovilizado intangible'], ['281', 'Amortización acumulada del inmovilizado material'],
  ['300', 'Mercaderías'], ['400', 'Proveedores'], ['407', 'Anticipos a proveedores'], ['410', 'Acreedores por prestaciones de servicios'],
  ['430', 'Clientes'], ['438', 'Anticipos de clientes'], ['440', 'Deudores'], ['447', 'Usuarios, deudores'], ['460', 'Anticipos de remuneraciones'], ['465', 'Remuneraciones pendientes de pago'],
  ['4700', 'Hacienda Pública, deudora por IVA'], ['4708', 'Hacienda Pública, deudora por subvenciones concedidas'], ['4709', 'Hacienda Pública, deudora por devolución de impuestos'],
  ['471', 'Organismos de la Seguridad Social, deudores'], ['472', 'Hacienda Pública, IVA soportado'], ['473', 'Hacienda Pública, retenciones y pagos a cuenta'],
  ['4750', 'Hacienda Pública, acreedora por IVA'], ['4751', 'Hacienda Pública, acreedora por retenciones practicadas'], ['4752', 'Hacienda Pública, acreedora por impuesto sobre sociedades'],
  ['476', 'Organismos de la Seguridad Social, acreedores'], ['477', 'Hacienda Pública, IVA repercutido'],
  ['513', 'Otras deudas a corto plazo con partes vinculadas'], ['520', 'Deudas a corto plazo con entidades de crédito'], ['521', 'Deudas a corto plazo'],
  ['542', 'Créditos a corto plazo (préstamos concedidos)'], ['551', 'Cuenta corriente con socios y administradores'], ['555', 'Partidas pendientes de aplicación'], ['570', 'Caja, euros'], ['572', 'Bancos e instituciones de crédito'],
  ['600', 'Compras de mercaderías'], ['607', 'Trabajos realizados por otras entidades'], ['621', 'Arrendamientos y cánones'], ['622', 'Reparaciones y conservación'],
  ['623', 'Servicios de profesionales independientes'], ['624', 'Transportes'], ['625', 'Primas de seguros'], ['626', 'Servicios bancarios y similares'],
  ['627', 'Publicidad, propaganda y relaciones públicas'], ['628', 'Suministros'], ['629', 'Otros servicios'], ['630', 'Impuesto sobre beneficios'], ['631', 'Otros tributos'],
  ['640', 'Sueldos y salarios'], ['642', 'Seguridad Social a cargo de la entidad'], ['650', 'Ayudas monetarias'], ['662', 'Intereses de deudas'], ['669', 'Otros gastos financieros'],
  ['678', 'Gastos excepcionales'], ['680', 'Amortización del inmovilizado intangible'], ['681', 'Amortización del inmovilizado material'],
  ['700', 'Ventas de mercaderías'], ['705', 'Prestaciones de servicios'], ['720', 'Cuotas de asociados y afiliados'], ['721', 'Cuotas de usuarios'], ['722', 'Promociones para captación de recursos'],
  ['740', 'Subvenciones, donaciones y legados a la actividad'], ['759', 'Ingresos por servicios diversos'], ['762', 'Ingresos de créditos (intereses)'], ['769', 'Otros ingresos financieros'], ['778', 'Ingresos excepcionales'],
];
export const NOMBRE_CUENTA: Record<string, string> = Object.fromEntries(CUENTAS);
export const GASTOS = ['600', '607', '621', '622', '623', '624', '625', '626', '627', '628', '629', '631', '640', '642', '650', '662', '669', '678', '206', '210', '211', '213', '216', '217', '218', '219'];
export const INGRESOS = ['705', '700', '720', '721', '722', '740', '759', '762', '778'];
/** Fixed assets bought on an invoice: their VAT goes to boxes 30/31 of the 303, not 28/29. */
export const esInversion = (cuenta: string) => cuenta.startsWith('2');

/** What a bank movement with no invoice behind it can be. */
export const CATEGORIAS_BANCO: Array<{ id: string; texto: string; cuenta: string; signo: 1 | -1 | 0 }> = [
  { id: 'comision', texto: 'Comisión o gasto del banco', cuenta: '626', signo: -1 },
  { id: 'seguridad_social', texto: 'Seguridad Social', cuenta: '476', signo: -1 },
  { id: 'nomina', texto: 'Pago de nómina', cuenta: '465', signo: -1 },
  { id: 'iva', texto: 'Pago del IVA (303)', cuenta: '4750', signo: -1 },
  { id: 'retenciones', texto: 'Pago de retenciones (111, 115, 123, 216)', cuenta: '4751', signo: -1 },
  { id: 'fraccionado', texto: 'Pago a cuenta de Sociedades (202)', cuenta: '473', signo: -1 },
  { id: 'sociedades', texto: 'Impuesto sobre Sociedades (200)', cuenta: '4752', signo: -1 },
  { id: 'tributo', texto: 'Otro impuesto o tasa', cuenta: '631', signo: -1 },
  { id: 'seguro', texto: 'Seguro', cuenta: '625', signo: -1 },
  { id: 'donacion', texto: 'Donación recibida', cuenta: '740', signo: 1 },
  { id: 'cuota', texto: 'Cuota de socio', cuenta: '720', signo: 1 },
  { id: 'subvencion', texto: 'Subvención recibida', cuenta: '740', signo: 1 },
  { id: 'devolucion_iva', texto: 'Devolución de IVA', cuenta: '4700', signo: 1 },
  { id: 'prestamo_alta', texto: 'Entrada o salida de un préstamo nuevo (dado de alta en Préstamos)', cuenta: '555', signo: 0 },
  { id: 'caja', texto: 'Efectivo (cajero o ingreso)', cuenta: '570', signo: 0 },
  { id: 'traspaso', texto: 'Traspaso entre cuentas propias', cuenta: '572', signo: 0 },
  { id: 'pendiente', texto: 'No sé qué es (pendiente de aclarar)', cuenta: '555', signo: 0 },
];
