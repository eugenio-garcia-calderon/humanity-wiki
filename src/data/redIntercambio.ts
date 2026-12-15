// ============================================================================
// RED DE INTERCAMBIO (2026-12-15, Eugenio)
// ============================================================================
// «Dentro del área de innovación de economía, crea un nuevo proyecto que se llame Red de Intercambio… una plataforma
// que permita comprar y vender a una serie de usuarios las participaciones de sus comunidades… como el Amazon de las
// participaciones… cuando te inicia sesión te dan 100 puntos de regalo… pon ya ahí los proveedores de cada uno de los
// productos en base a los proyectos que ya tenemos… Toda la suma ponderada de los valores de la Red-Económica se vincula
// a 1 punto… que estos valores de referencia se puedan ajustar… y que haya una comparativa 1 punto vs 1 dólar y otras
// monedas como si fuese un activo que cotiza… nos llevamos un 10 % del valor del producto como comisión… cuántos puntos
// tenemos que podemos poner a la venta.»
//
// Shared by the page (src/pages/RedIntercambio.tsx) and the server (src/server/redIntercambio.ts): the server prices
// every purchase with these same functions, so the price a person sees is the price they pay.
// EVERYTHING HERE IS A PILOT WITH ILLUSTRATIVE DATA: the page says so in a banner above the site's menu.

// ── 1. THE STANDARD MEASURES («medidas de valor estandarizadas») ─────────────
export type IdMedida = 'aove' | 'kwh' | 'cristal' | 'madera' | 'huevos' | 'bellota' | 'km' | 'noche';
export type Medida = { id: IdMedida; nombre: string; unidad: string; corta: string; nota?: string };
export const MEDIDAS: Medida[] = [
  { id: 'aove', nombre: 'Aceite de oliva virgen extra ecológico', unidad: 'litro', corta: 'L de AOVE', nota: 'Respaldado por olivos tokenizados y auditados.' },
  { id: 'kwh', nombre: 'Electricidad renovable en remoto', unidad: 'kWh', corta: 'kWh' },
  { id: 'cristal', nombre: 'Cristal', unidad: 'm²', corta: 'm² de cristal' },
  { id: 'madera', nombre: 'Madera de pino', unidad: 'kg', corta: 'kg de madera' },
  { id: 'huevos', nombre: 'Huevos', unidad: 'docena', corta: 'docenas de huevos' },
  { id: 'bellota', nombre: 'Harina de bellota ecológica', unidad: 'kg', corta: 'kg de harina de bellota' },
  { id: 'km', nombre: 'Transporte en automóvil estándar', unidad: '10 km', corta: 'tramos de 10 km', nota: 'Unos 10 km de uso de un coche estándar, aproximadamente 1 €.' },
  { id: 'noche', nombre: 'Noche en una aldea de la red', unidad: 'noche y persona', corta: 'noches', nota: 'A escoger entre Ikigaia, Valdepiélagos y Oasis del Jarama.' },
];
export const MEDIDA = Object.fromEntries(MEDIDAS.map(m => [m.id, m])) as Record<IdMedida, Medida>;

// ── 2. THE ADJUSTABLE REFERENCE VALUES ────────────────────────────────────────
// What one point is worth in each of the four reference measures Eugenio fixed, the euro price of every measure (to
// compare with currencies and to price the measures he did not tie to the point), the weight of each reference in the
// «suma ponderada», the commission and the stock of each bank. An administrator saves new values (PUT /api/red/ajustes);
// anybody can try others in the page without saving.
export type Ajustes = {
  /** Units of a measure that one point buys. Eugenio: 0,25 L de AOVE, 15 kWh, 0,1 noche, 1 kg de harina de bellota. */
  porPunto: Partial<Record<IdMedida, number>>;
  /** The weight of each reference measure in the point's value. Equal by default. */
  pesos: Partial<Record<IdMedida, number>>;
  /** Euro price of one unit of every measure. Estimates, December 2026 (see FUENTES_PRECIOS). */
  euros: Record<IdMedida, number>;
  /** Commission kept by the network on every sale, as a fraction (0.10 = 10 %). */
  comision: number;
  /** What the network holds today («lo que hay en el sistema»). */
  inventario: Inventario;
  /** Euro value of one standard hour in the time bank (0 = hours are not converted to points). */
  euroHora: number;
};
export type Inventario = {
  energiaMWh: number;
  olivos: number; litrosPorOlivo: number;
  hectareasBosque: number; kgMaderaPorHa: number;
  bellotaKg: number; cristalM2: number; huevosDocenas: number; kmFlota: number; nochesAldea: number;
};

export const AJUSTES_INICIALES: Ajustes = {
  porPunto: { aove: 0.25, kwh: 15, noche: 0.1, bellota: 1 },
  pesos: { aove: 1, kwh: 1, noche: 1, bellota: 1 },
  euros: { aove: 8, kwh: 0.1, cristal: 25, madera: 0.12, huevos: 4.5, bellota: 12, km: 1, noche: 30 },
  comision: 0.1,
  inventario: {
    energiaMWh: 1050,
    olivos: 300, litrosPorOlivo: 4,
    hectareasBosque: 40, kgMaderaPorHa: 2000,
    bellotaKg: 0, cristalM2: 0, huevosDocenas: 0, kmFlota: 0, nochesAldea: 0,
  },
  euroHora: 15,
};

/** Where each default euro price comes from. Shown next to the values, because they are estimates. */
export const FUENTES_PRECIOS: Record<IdMedida, string> = {
  aove: 'Aceite ecológico embotellado: en origen el AOVE estaba entre 3,1 y 4,4 €/kg en noviembre y diciembre de 2026 (Poolred, ISMEA); el ecológico y el envasado lo encarecen. Estimación.',
  kwh: 'Precio orientativo de la energía de una comunidad de autoconsumo remoto. Estimación.',
  cristal: 'Vidrio plano de 4 mm, cortado. Estimación.',
  madera: 'Leña o madera de pino en el monte. Estimación.',
  huevos: 'Docena de huevos ecológicos en tienda. Estimación.',
  bellota: 'Producto artesanal con poco mercado: no hay precio publicado de referencia. Estimación.',
  km: 'Unos 10 km en un coche estándar cuestan alrededor de 1 €.',
  noche: 'Una cama una noche en una aldea o un albergue rural. Estimación.',
};

/** Defaults filled in under whatever was saved, and every number made finite and non-negative. */
export function limpiarAjustes(a: unknown): Ajustes {
  const x = (a && typeof a === 'object' ? a : {}) as Partial<Ajustes>;
  const num = (v: unknown, d: number, max = 1e9) => { const n = Number(v); return Number.isFinite(n) && n >= 0 && n <= max ? n : d; };
  const ids = MEDIDAS.map(m => m.id);
  // A saved map replaces the default one whole (an administrator may drop a reference); a missing one keeps the default.
  const mapa = (src: unknown, def: Partial<Record<IdMedida, number>>) => {
    if (!src || typeof src !== 'object') return { ...def };
    const o = src as Record<string, unknown>;
    const r: Partial<Record<IdMedida, number>> = {};
    for (const k of ids) { const n = Number(o[k]); if (Number.isFinite(n) && n > 0 && n <= 1e9) r[k] = n; }
    return r;
  };
  const i = (x.inventario && typeof x.inventario === 'object' ? x.inventario : {}) as Partial<Inventario>;
  const I = AJUSTES_INICIALES.inventario;
  return {
    porPunto: mapa(x.porPunto, AJUSTES_INICIALES.porPunto),
    pesos: mapa(x.pesos, AJUSTES_INICIALES.pesos),
    // Every measure needs a price: a missing one falls back to its default.
    euros: { ...AJUSTES_INICIALES.euros, ...mapa(x.euros, {}) } as Record<IdMedida, number>,
    comision: num(x.comision, AJUSTES_INICIALES.comision, 0.9),
    inventario: Object.fromEntries((Object.keys(I) as (keyof Inventario)[]).map(k => [k, num(i[k], I[k])])) as Inventario,
    euroHora: num(x.euroHora, AJUSTES_INICIALES.euroHora, 10000),
  };
}

// ── 3. WHAT ONE POINT IS WORTH ────────────────────────────────────────────────
/** The point's euro value through each reference measure, and their weighted average. */
export function valorPunto(a: Ajustes) {
  const referencias = (Object.entries(a.porPunto) as [IdMedida, number][])
    .filter(([, n]) => n > 0)
    .map(([id, n]) => ({ id, unidades: n, euros: n * a.euros[id], peso: a.pesos[id] ?? 0 }));
  const sumaPesos = referencias.reduce((s, r) => s + r.peso, 0);
  const euros = sumaPesos > 0 ? referencias.reduce((s, r) => s + r.euros * r.peso, 0) / sumaPesos : 0;
  return { euros, referencias };
}

/** Points that one unit of a measure is worth. The four reference measures use the ratio Eugenio fixed; the rest, their
 *  euro price over the point's euro value. */
export function puntosPorUnidad(id: IdMedida, a: Ajustes, euroPunto = valorPunto(a).euros): number {
  const fijo = a.porPunto[id];
  if (fijo && fijo > 0) return 1 / fijo;
  return euroPunto > 0 ? a.euros[id] / euroPunto : 0;
}

/** Points to the hundredth, the way they are stored. */
export const redondear = (n: number) => Math.round(n * 100) / 100;

// ── 4. WHO IS BEHIND EACH PRODUCT ────────────────────────────────────────────
// Taken from the Proyectos and Personas tables of luzhumanidad.com on 2026-12-15. `pagina` is the path on
// luzhumanidad.com. Where nobody is linked yet the provider says so («por confirmar») instead of guessing a name.
export type Proveedor = { id: string; nombre: string; tipo: 'comunidad' | 'proyecto' | 'banco'; pagina?: string; lugar?: string; garante?: { nombre: string; pagina?: string; papel: string } };
export const PROVEEDORES: Proveedor[] = [
  { id: 'comunidad-solar', nombre: 'Comercializadora Comunidad Solar', tipo: 'proyecto', pagina: '/comercializadora-comunidad-solar', lugar: 'Comunidades de autoconsumo remoto',
    garante: { nombre: 'Paco Ragageles', pagina: '/paco-ragageles', papel: 'Comunidades de autoconsumo remoto' } },
  { id: 'oasis-jarama', nombre: 'Comunidad Oasis del Jarama', tipo: 'comunidad', pagina: '/comunidad-oasis-del-jarama', lugar: 'Talamanca de Jarama (Madrid)',
    garante: { nombre: 'María Roca', pagina: '/maria-roca', papel: 'Coordinación de la comunidad' } },
  { id: 'ikigaia', nombre: 'Comunidad Ikigaia', tipo: 'comunidad', pagina: '/comunidad-ikigaia', lugar: 'Málaga',
    garante: { nombre: 'Raquel Dominguez', pagina: '/raquel-dominguez', papel: 'Comunidad Ikigaia' } },
  { id: 'valdepielagos', nombre: 'Aldea de Valdepiélagos', tipo: 'comunidad', lugar: 'Valdepiélagos (Madrid)' },
  { id: 'villabosque', nombre: 'Comunidad y Ecoaldea Villabosque', tipo: 'comunidad', pagina: '/comunidad-y-ecoaldea-villabosque', lugar: 'Villaviciosa de Odón (Madrid)',
    garante: { nombre: 'Gemma', pagina: '/gemma', papel: 'Comunidad Villabosque' } },
  { id: 'banco-madera', nombre: 'Banco de madera de la red', tipo: 'banco', lugar: '40 hectáreas forestales' },
  { id: 'banco-encinar', nombre: 'Banco de encinares de la red', tipo: 'banco', lugar: 'Encinares para la bellota' },
  { id: 'flota', nombre: 'Flota de vehículos de la red', tipo: 'banco', lugar: 'Vehículos para alquiler y uso' },
  { id: 'granja', nombre: 'Granja de la red', tipo: 'banco', lugar: 'Gallinas en libertad' },
  { id: 'cristal', nombre: 'Banco de cristal de la red', tipo: 'banco', lugar: 'Cristal para invernaderos y casas' },
];
export const PROVEEDOR = Object.fromEntries(PROVEEDORES.map(p => [p.id, p])) as Record<string, Proveedor>;

// ── 5. THE CATALOGUE ─────────────────────────────────────────────────────────
// Each product is a participation: a quantity of one standard measure, backed by one provider. Its price in points is
// the measure's value plus the network's commission (`precioProducto`).
export type Categoria = 'energia' | 'olivos' | 'aldeas' | 'encinares' | 'flotas' | 'bosque' | 'alimentos' | 'materiales';
export const CATEGORIAS: { id: Categoria; nombre: string }[] = [
  { id: 'energia', nombre: 'Energía' }, { id: 'olivos', nombre: 'Olivos' }, { id: 'aldeas', nombre: 'Aldeas' },
  { id: 'encinares', nombre: 'Encinares' }, { id: 'flotas', nombre: 'Flotas de vehículos' }, { id: 'bosque', nombre: 'Bosque' },
  { id: 'alimentos', nombre: 'Alimentos' }, { id: 'materiales', nombre: 'Materiales' },
];
export type Producto = { id: string; nombre: string; descripcion: string; categoria: Categoria; medida: IdMedida; cantidad: number; proveedor: string };
export const PRODUCTOS: Producto[] = [
  { id: 'kwh-150', nombre: 'Participación en el banco de energía: 150 kWh', descripcion: 'Energía solar de las comunidades de autoconsumo remoto, para tu casa aunque no tengas tejado.', categoria: 'energia', medida: 'kwh', cantidad: 150, proveedor: 'comunidad-solar' },
  { id: 'kwh-1500', nombre: 'Participación en el banco de energía: 1.500 kWh', descripcion: 'Alrededor de medio año de la electricidad de un hogar medio, de origen renovable.', categoria: 'energia', medida: 'kwh', cantidad: 1500, proveedor: 'comunidad-solar' },
  { id: 'olivo-oasis', nombre: 'Un olivo durante una cosecha', descripcion: 'La participación en un olivo del Oasis del Jarama: su aceite de una cosecha, unos 4 litros de AOVE ecológico.', categoria: 'olivos', medida: 'aove', cantidad: 4, proveedor: 'oasis-jarama' },
  { id: 'aove-5', nombre: '5 litros de AOVE ecológico', descripcion: 'Aceite de los olivos tokenizados de la red.', categoria: 'olivos', medida: 'aove', cantidad: 5, proveedor: 'oasis-jarama' },
  { id: 'noche-oasis', nombre: 'Una noche en una habitación del Oasis del Jarama', descripcion: 'María ofrece una habitación en la ecoaldea, a orillas del Jarama.', categoria: 'aldeas', medida: 'noche', cantidad: 1, proveedor: 'oasis-jarama' },
  { id: 'noche-ikigaia', nombre: 'Una noche en la ecoaldea Ikigaia', descripcion: 'Una cama una noche para una persona en la comunidad Ikigaia.', categoria: 'aldeas', medida: 'noche', cantidad: 1, proveedor: 'ikigaia' },
  { id: 'noche-valdepielagos', nombre: 'Una noche en la aldea de Valdepiélagos', descripcion: 'Una cama una noche para una persona.', categoria: 'aldeas', medida: 'noche', cantidad: 1, proveedor: 'valdepielagos' },
  { id: 'noche-villabosque', nombre: 'Una noche en la ecoaldea Villabosque', descripcion: 'Una cama una noche para una persona en Villaviciosa de Odón.', categoria: 'aldeas', medida: 'noche', cantidad: 1, proveedor: 'villabosque' },
  { id: 'bellota-5', nombre: 'Participación en encinares: 5 kg de harina de bellota', descripcion: 'Harina de bellota ecológica de los encinares de la red.', categoria: 'encinares', medida: 'bellota', cantidad: 5, proveedor: 'banco-encinar' },
  { id: 'km-500', nombre: 'Participación en la flota: 500 km', descripcion: '50 tramos de 10 km en un coche estándar de la flota, para alquilar y usar.', categoria: 'flotas', medida: 'km', cantidad: 50, proveedor: 'flota' },
  { id: 'km-100', nombre: 'Participación en la flota: 100 km', descripcion: '10 tramos de 10 km en un coche estándar de la flota.', categoria: 'flotas', medida: 'km', cantidad: 10, proveedor: 'flota' },
  { id: 'madera-500', nombre: 'Participación en el bosque: 500 kg de madera de pino', descripcion: 'Madera de las 40 hectáreas forestales del banco de madera.', categoria: 'bosque', medida: 'madera', cantidad: 500, proveedor: 'banco-madera' },
  { id: 'huevos-4', nombre: 'Cuatro docenas de huevos', descripcion: 'Huevos de gallinas en libertad.', categoria: 'alimentos', medida: 'huevos', cantidad: 4, proveedor: 'granja' },
  { id: 'cristal-2', nombre: '2 m² de cristal', descripcion: 'Para invernaderos, ventanas y casas ecológicas.', categoria: 'materiales', medida: 'cristal', cantidad: 2, proveedor: 'cristal' },
];
export const PRODUCTO = Object.fromEntries(PRODUCTOS.map(p => [p.id, p])) as Record<string, Producto>;

/** What a product is worth in points, the commission on top, and what the buyer pays. */
export function precioProducto(p: Producto, a: Ajustes, euroPunto = valorPunto(a).euros) {
  const valor = p.cantidad * puntosPorUnidad(p.medida, a, euroPunto);
  const comision = valor * a.comision;
  return { valor: redondear(valor), comision: redondear(comision), total: redondear(valor + comision) };
}

// ── 6. HOW MANY POINTS THE NETWORK CAN PUT ON SALE ───────────────────────────
// Each bank's stock in its measure, its value in points, the commission on top, and the totals. A point is only put on
// sale if a unit of something backs it, so «puntos a la venta» is the value of the stock, and the commission is what the
// network earns when all of it is sold.
export type Banco = { id: string; nombre: string; medida: IdMedida; unidades: number; detalle: string };
export function bancos(a: Ajustes): Banco[] {
  const i = a.inventario;
  return [
    { id: 'energia', nombre: 'Banco de energía', medida: 'kwh', unidades: i.energiaMWh * 1000, detalle: `${fmt(i.energiaMWh)} MWh de energía renovable` },
    { id: 'aceite', nombre: 'Banco de aceite', medida: 'aove', unidades: i.olivos * i.litrosPorOlivo, detalle: `${fmt(i.olivos)} olivos × ${fmt(i.litrosPorOlivo, 1)} L de AOVE por olivo y cosecha` },
    { id: 'madera', nombre: 'Banco de madera', medida: 'madera', unidades: i.hectareasBosque * i.kgMaderaPorHa, detalle: `${fmt(i.hectareasBosque)} ha forestales × ${fmt(i.kgMaderaPorHa)} kg de madera por hectárea y año` },
    { id: 'bellota', nombre: 'Banco de harina de bellota', medida: 'bellota', unidades: i.bellotaKg, detalle: `${fmt(i.bellotaKg)} kg` },
    { id: 'cristal', nombre: 'Banco de cristal', medida: 'cristal', unidades: i.cristalM2, detalle: `${fmt(i.cristalM2)} m²` },
    { id: 'huevos', nombre: 'Banco de huevos', medida: 'huevos', unidades: i.huevosDocenas, detalle: `${fmt(i.huevosDocenas)} docenas` },
    { id: 'flota', nombre: 'Banco de transporte', medida: 'km', unidades: i.kmFlota / 10, detalle: `${fmt(i.kmFlota)} km de flota` },
    { id: 'aldeas', nombre: 'Banco de noches en aldeas', medida: 'noche', unidades: i.nochesAldea, detalle: `${fmt(i.nochesAldea)} noches` },
  ];
}
export function valorRed(a: Ajustes) {
  const euroPunto = valorPunto(a).euros;
  const filas = bancos(a).map(b => {
    const puntos = b.unidades * puntosPorUnidad(b.medida, a, euroPunto);
    // At market price, not points × the point's average: the two only agree when the references agree in euros.
    return { ...b, puntos, comision: puntos * a.comision, euros: b.unidades * a.euros[b.medida] };
  });
  const puntos = filas.reduce((s, f) => s + f.puntos, 0);
  const euros = filas.reduce((s, f) => s + f.euros, 0);
  return { filas, puntos, comision: puntos * a.comision, totalVenta: puntos * (1 + a.comision), euros, euroPunto,
    /** Euros that back each point on sale. Below the point's own value, the point promises more than the stock holds. */
    respaldo: puntos > 0 ? euros / puntos : 0 };
}

/** How far apart the reference measures are in euros: max over min. 1 means they agree. */
export function dispersion(a: Ajustes): number {
  const r = valorPunto(a).referencias.map(x => x.euros).filter(x => x > 0);
  return r.length ? Math.max(...r) / Math.min(...r) : 1;
}

// ── 7. THE TIME BANK ─────────────────────────────────────────────────────────
export const EJEMPLOS_TIEMPO: { tipo: 'necesito' | 'ofrezco'; texto: string; horas: number }[] = [
  { tipo: 'necesito', texto: 'Necesito carpintero para arreglar una puerta', horas: 15 },
  { tipo: 'ofrezco', texto: 'Ofrezco mantenimiento del aceite del coche', horas: 2 },
];

/** Spanish number, with a fixed number of decimals (none by default). */
export function fmt(n: number, dec = 0): string {
  // `useGrouping: 'always'`: Spanish leaves four-digit numbers ungrouped (1050 next to 76.876 in the same table).
  return (Number.isFinite(n) ? n : 0).toLocaleString('es-ES', { minimumFractionDigits: dec, maximumFractionDigits: dec, useGrouping: 'always' } as unknown as Intl.NumberFormatOptions);
}
