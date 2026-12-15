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
// every purchase and exchange with these same functions, so the price a person sees is the price they pay.
// Second version, same day: participations in euros, points only for surpluses, no time bank (Eugenio: «quítalo»).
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
  { id: 'asnuci', nombre: 'ASNUCI', tipo: 'comunidad', lugar: 'Lepe, Huelva' },
];
export const PROVEEDOR = Object.fromEntries(PROVEEDORES.map(p => [p.id, p])) as Record<string, Proveedor>;

// ── 5. THE PARTICIPATIONS (2026-12-15, second version) ───────────────────────
// Eugenio, the morning after: «pon una participación por categoría… participación en producción de energía,
// participación en producción de aceite, participación en producción de vivienda… En vez del valor en puntos, todos
// los valores ponlos en euros… Eso de las 4 docenas de huevos es el equivalente y el sistema de puntos. Pero eso es para
// gestionar los excedentes». So: a participation is bought in euros and produces every year a quantity of one measure;
// what its owner does not use is a surplus, which becomes points, and points buy other measures.
// Prices and yields are ILLUSTRATIVE (a return of roughly 10 % a year in product at the reference prices).
// Fourth version (2026-12-15, Eugenio): «participación en energía, alimento, movilidad, vivienda y banca. Que sean bancos
// también, que puedan hacer un préstamo, como por ejemplo el de Asnuci… 2,5 % anual».
export type Activo = 'alimento' | 'vivienda' | 'energia' | 'transporte' | 'banca';
export const ACTIVOS: { id: Activo; nombre: string }[] = [
  { id: 'energia', nombre: 'Energía' }, { id: 'alimento', nombre: 'Alimento' }, { id: 'transporte', nombre: 'Movilidad' }, { id: 'vivienda', nombre: 'Vivienda' }, { id: 'banca', nombre: 'Banca' },
];
export type Participacion = {
  id: string; nombre: string; corto: string; activo: Activo; descripcion: string;
  /** The card's title (third version, Eugenio: «participación en una comunidad energética, participación en una
   *  comunidad de alimentos»), and what it yields, in a few words. */
  titulo: string; producto: string;
  /** What one participation is, in words. */
  unidad: string;
  /** Price of one participation, in euros: the minimum participation. */
  euros: number;
  /** What one participation produces in a year. A loan produces interest, not a measure: `prestamo` instead. */
  produce?: { medida: IdMedida; cantidad: number };
  /** A loan to a community entity (banca): annual interest, term, and its page on solarcrowd.com with the contract. */
  prestamo?: { interes: number; plazo: string; entidad: string; enlace: string };
  /** What its owner does with that production before any surplus. */
  uso: string;
  proveedores: string[];
  /** A real photograph: the network's own where there is one, otherwise a licensed one (FOTOS has the credits). */
  imagen: string;
};
export const PARTICIPACIONES: Participacion[] = [
  { id: 'energia', titulo: 'Participación en una comunidad energética', producto: 'Electricidad solar en remoto',
    nombre: 'Participación en producción de energía', corto: 'Energía', activo: 'energia',
    descripcion: 'Medio kilovatio de placas solares en una comunidad de autoconsumo remoto.', unidad: '0,5 kWp solar',
    euros: 500, produce: { medida: 'kwh', cantidad: 750 }, uso: 'Esos kWh entran en tu factura de la luz a 0 €.', proveedores: ['comunidad-solar'],
    imagen: '/uploads/2026/11/a41166dc-2790-4b70-ad87-5f8e467ee766.jpg' },
  { id: 'aceite', titulo: 'Participación en una comunidad de alimentos', producto: 'Aceite de oliva virgen extra ecológico',
    nombre: 'Participación en producción de aceite', corto: 'Aceite', activo: 'alimento',
    descripcion: 'Un olivo ecológico tokenizado y auditado.', unidad: '1 olivo',
    euros: 300, produce: { medida: 'aove', cantidad: 4 }, uso: 'Te llega su aceite de oliva virgen extra de cada cosecha.', proveedores: ['oasis-jarama'],
    imagen: '/uploads/2026/12/9456bcef-e762-4867-b924-81e322dd08b3.jpg' },
  { id: 'huevos', titulo: 'Participación en una comunidad de alimentos', producto: 'Huevos de gallinas en libertad',
    nombre: 'Participación en producción de huevos', corto: 'Huevos', activo: 'alimento',
    descripcion: 'Una parte de una granja de gallinas en libertad.', unidad: '100 € de granja',
    euros: 100, produce: { medida: 'huevos', cantidad: 2.5 }, uso: 'Te llegan sus huevos cada año.', proveedores: ['granja'],
    imagen: '/uploads/2026/12/70458678-5974-488c-86e1-f86dcc79eff1.jpg' },
  { id: 'bellota', titulo: 'Participación en una comunidad de alimentos', producto: 'Harina de bellota ecológica',
    nombre: 'Participación en producción de harina de bellota', corto: 'Bellota', activo: 'alimento',
    descripcion: 'Una parte de un encinar para la bellota.', unidad: '100 € de encinar',
    euros: 100, produce: { medida: 'bellota', cantidad: 1 }, uso: 'Te llega harina de bellota ecológica de cada cosecha.', proveedores: ['banco-encinar'],
    imagen: '/uploads/2026/12/c1b22fea-3e1d-40ba-a9bf-ba4226eef7fc.jpg' },
  { id: 'vivienda', titulo: 'Participación en una comunidad de vivienda', producto: 'Noches en las ecoaldeas de la red',
    nombre: 'Participación en producción de vivienda', corto: 'Vivienda', activo: 'vivienda',
    descripcion: 'Una parte de las viviendas ecológicas de las ecoaldeas de la red.', unidad: '1.000 € de vivienda',
    euros: 1000, produce: { medida: 'noche', cantidad: 4 }, uso: 'Puedes dormir esas noches en Ikigaia, Valdepiélagos u Oasis del Jarama.',
    proveedores: ['oasis-jarama', 'ikigaia', 'villabosque', 'valdepielagos'],
    imagen: '/uploads/2026/10/6e43ab02-6c89-4834-984a-8425527e2add.jpg' },
  { id: 'transporte', titulo: 'Participación en una comunidad de movilidad', producto: 'Kilómetros en un coche de la flota',
    nombre: 'Participación en producción de transporte', corto: 'Transporte', activo: 'transporte',
    descripcion: 'Una parte de la flota de coches de la red, para alquilar y usar.', unidad: '500 € de flota',
    euros: 500, produce: { medida: 'km', cantidad: 60 }, uso: 'Puedes recorrer esos kilómetros con un coche de la flota.', proveedores: ['flota'],
    imagen: '/uploads/2026/12/e407c028-bf2f-466f-8e61-73dfb0da6562.jpg' },
  { id: 'banca-asnuci', titulo: 'Participación en una comunidad de banca', producto: 'Préstamo al Hogar de ASNUCI en Lepe',
    nombre: 'Préstamo al Hogar de ASNUCI en Lepe', corto: 'Préstamo ASNUCI', activo: 'banca',
    descripcion: 'Un préstamo puente a la Asociación Nueva Ciudadanía por la Interculturalidad (ASNUCI) para una vivienda para personas sin hogar en Lepe (Huelva), hasta que llegue una subvención europea.',
    unidad: '100 € prestados', euros: 100,
    uso: 'Cada año recibes los intereses, y al final del plazo, lo que prestaste.',
    prestamo: { interes: 2.5, plazo: 'De 6 a 24 meses', entidad: 'ASNUCI (Asociación Nueva Ciudadanía por la Interculturalidad)', enlace: 'https://www.solarcrowd.com/prestamos/hogar-de-asnuci-en-lepe' },
    proveedores: ['asnuci'],
    imagen: '/uploads/2026/11/a8bbacc5-75a2-4cb4-be71-271ef2b048d6.jpg' },
];

/** Years a participation is counted over to give a price per unit (Eugenio: «lo que obtienes por euro… el precio por
 *  litro, el precio por kilovatio hora, el precio por noche»). One horizon for all, so the cards can be compared. */
export const ANOS_PRECIO = 10;
/** What each unit of its production costs: the minimum participation over ANOS_PRECIO years of production. Transport
 *  is given per kilometre, not per 10 km. */
export function precioPorUnidad(p: Participacion): { euros: number; unidad: string } | null {
  if (!p.produce) return null;
  const total = p.produce.cantidad * ANOS_PRECIO;
  if (p.produce.medida === 'km') return { euros: p.euros / (total * 10), unidad: 'km' };
  const unidad: Record<IdMedida, string> = { kwh: 'kWh', aove: 'litro', huevos: 'docena', bellota: 'kg', noche: 'noche', km: 'km', madera: 'kg', cristal: 'm²' };
  return { euros: p.euros / total, unidad: unidad[p.produce.medida] };
}

/** Where each photograph comes from. Commons ones are licensed CC BY-SA 4.0 or CC BY 4.0 and need their credit. */
export const FOTOS: { donde: string; autor: string; licencia: string; enlace: string }[] = [
  { donde: 'Comunidad energética', autor: 'Archivo de Light for Humanity (Cañada Solar)', licencia: 'propia', enlace: 'https://luzhumanidad.com' },
  { donde: 'Vivienda', autor: 'Archivo de la Comunidad Oasis del Jarama', licencia: 'propia', enlace: 'https://luzhumanidad.com' },
  { donde: 'Banca', autor: 'Archivo de ASNUCI y SolarCrowd', licencia: 'propia', enlace: 'https://www.solarcrowd.com' },
  { donde: 'Olivo', autor: 'Palauenc05', licencia: 'CC BY-SA 4.0', enlace: 'https://commons.wikimedia.org/wiki/File:Lun_olive_tree_1600_years.jpg' },
  { donde: 'Gallina', autor: 'Dominicus Johannes Bergsma', licencia: 'CC BY-SA 4.0', enlace: 'https://commons.wikimedia.org/wiki/File:Farm_Arpisson_(2327_m.)_Above_Gimillan_Cogne_Valley_(Italy)._Kippen_om_de_boerderij_02.jpg' },
  { donde: 'Bellota de encina', autor: 'Basotxerri', licencia: 'CC BY-SA 4.0', enlace: 'https://commons.wikimedia.org/wiki/File:Jard%C3%ADn_Bot%C3%A1nico_Olarizu_-_Bellota_de_encina_01.jpg' },
  { donde: 'Coche', autor: 'Julian Herzog', licencia: 'CC BY 4.0', enlace: 'https://commons.wikimedia.org/wiki/File:Car2Go_Charging_Station_Stuttgart_2013_01.jpg' },
  { donde: 'Huevos', autor: 'George Chernilevsky', licencia: 'CC BY-SA 4.0', enlace: 'https://commons.wikimedia.org/wiki/File:Eggs_in_basket_2020_G1.jpg' },
];
export const FOTO_HUEVOS = '/uploads/2026/12/6d6329e0-fc7f-4d0b-b649-b1cfbbdde8f6.jpg';

// ── 5b. TRACK RECORD AND PRODUCER PARTNERS (2026-12-15, Eugenio) ──────────────
// «añade proyectos históricos de comunidad solar, como la central hidroeléctrica del Pisuerga, las participaciones de
// las comunidades energéticas de Villalbilla, para que la gente vea que hay un track record… un banner de nuestros
// socios productores que desarrollan los proyectos comunitarios y los cuidan y los gestionan… todas las estrellas
// positivas que tiene Comunidad Solar en Google».
// Figures copied from their pages on luzhumanidad.com and from the database «Préstamos SolarCrowd» on 2026-12-15.
export type Historico = { nombre: string; anio: string; lugar: string; cifra: string; detalle: string; enlace: string; imagen?: string; por: string };
export const HISTORICOS_DESTACADOS: Historico[] = [
  { nombre: 'Hidroeléctrica del Pisuerga', anio: '2023', lugar: 'Ligüérzana, Cervera de Pisuerga (Palencia)', por: 'Comunidad Solar',
    cifra: '2.010 comuneros', detalle: 'Una minicentral de 500 kW sobre el río Pisuerga reparte su energía por autoconsumo remoto; cada participación dura 30 años.',
    enlace: 'https://luzhumanidad.com/hidroelectrica-del-pisuerga', imagen: '/uploads/2026/11/c6a50c7b-1ab1-441f-9e3d-66efa26eb68c.jpg' },
  { nombre: 'Comunidad energética de Villalbilla', anio: '2026', lugar: 'Villalbilla (Madrid)', por: 'Comunidad Solar',
    cifra: '23–44 % de ahorro', detalle: '422 paneles en dos colegios públicos (255,32 kWp previstos) reparten su energía entre los vecinos que participan desde mayo de 2026.',
    enlace: 'https://luzhumanidad.com/comunidad-villalbilla', imagen: '/uploads/2026/11/144a05f5-696a-4695-ad96-35c067d081d2.jpg' },
];
/** The 17 loans SolarCrowd financed in full (database «Préstamos SolarCrowd»). Interest 0 where none was set. */
export const PRESTAMOS_CERRADOS: { nombre: string; area: string; euros: number; inversores?: number; interes?: number; anio?: string; lugar: string }[] = [
  { nombre: 'Luz de la Cañada', area: 'Energía', euros: 28850, inversores: 17, interes: 4, anio: '2021', lugar: 'Madrid (España)' },
  { nombre: 'Luz de Honduras', area: 'Energía', euros: 41750, inversores: 40, interes: 8, anio: '2023', lugar: 'Honduras' },
  { nombre: 'Luz de Kenia', area: 'Energía', euros: 26054, inversores: 56, interes: 6, anio: '2023', lugar: 'Kisumu (Kenia)' },
  { nombre: 'Luz de Honduras II', area: 'Energía', euros: 25800, inversores: 52, interes: 6, anio: '2023', lugar: 'Yoro (Honduras)' },
  { nombre: 'Luz del Amazonas', area: 'Energía', euros: 25000, interes: 4, lugar: 'Breves, Pará (Brasil)' },
  { nombre: 'Luz de España', area: 'Energía', euros: 24600, inversores: 19, interes: 4.5, anio: '2023', lugar: 'España' },
  { nombre: 'Luz de Lázaro', area: 'Energía', euros: 21913, inversores: 32, interes: 5, anio: '2023', lugar: 'Madrid (España)' },
  { nombre: 'Villabosque', area: 'Vivienda', euros: 20000, lugar: 'Villaviciosa de Odón (Madrid)' },
  { nombre: 'Luz de Kenia II', area: 'Energía', euros: 17879, inversores: 20, interes: 6, anio: '2023', lugar: 'Kisumu (Kenia)' },
  { nombre: 'Luz de Guajira', area: 'Energía', euros: 13813, inversores: 36, interes: 4, anio: '2022', lugar: 'La Guajira (Colombia)' },
  { nombre: 'Luz de Honduras III', area: 'Energía', euros: 12245, inversores: 17, interes: 6, anio: '2023', lugar: 'Yoro (Honduras)' },
  { nombre: 'Luz de Guajira II', area: 'Energía', euros: 11200, inversores: 11, interes: 3, anio: '2023', lugar: 'La Guajira (Colombia)' },
  { nombre: 'Luz de Sagunto', area: 'Energía', euros: 7230, inversores: 2, interes: 4, anio: '2022', lugar: 'Sagunto (Valencia)' },
  { nombre: 'Oasis del Jarama', area: 'Vivienda', euros: 7000, lugar: 'Río Jarama (Madrid)' },
  { nombre: 'Riego Solar Magunde', area: 'Energía', euros: 5630, inversores: 7, interes: 4, anio: '2021', lugar: 'Magunde (Mozambique)' },
  { nombre: 'Luz de Lepe', area: 'Energía', euros: 4600, inversores: 3, interes: 4.5, anio: '2023', lugar: 'Lepe (Huelva)' },
  { nombre: 'Luz de Zaqueo', area: 'Energía', euros: 4150, inversores: 7, interes: 2, anio: '2023', lugar: 'Toledo (España)' },
];
/** A loan's page on solarcrowd.com (route `prestamos/{Nombre}` of its database). */
export const enlacePrestamo = (nombre: string) =>
  `https://www.solarcrowd.com/prestamos/${nombre.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`;

export type Socio = { nombre: string; papel: string; enlace: string; valoracion?: { estrellas: number; resenas: number; fuente: string; fecha: string; enlace: string } };
export const SOCIOS: Socio[] = [
  { nombre: 'Comunidad Solar', papel: 'Desarrolla, cuida y gestiona las comunidades energéticas: la Hidroeléctrica del Pisuerga, Villalbilla, Cañada Solar, Mazarrón…',
    enlace: 'https://comunidadsolar.es',
    valoracion: { estrellas: 4.8, resenas: 409, fuente: 'Google', fecha: '15 de diciembre de 2026', enlace: 'https://www.google.com/maps/place/Comunidad+Solar/@40.5016009,-3.8755627,17z' } },
  { nombre: 'Comunidad Oasis del Jarama', papel: 'Vivienda natural y olivos a orillas del Jarama', enlace: 'https://luzhumanidad.com/comunidad-oasis-del-jarama' },
  { nombre: 'Comunidad Ikigaia', papel: 'Ecoaldea en Málaga', enlace: 'https://luzhumanidad.com/comunidad-ikigaia' },
  { nombre: 'Ecoaldea Villabosque', papel: 'Ecoaldea en Villaviciosa de Odón', enlace: 'https://luzhumanidad.com/comunidad-y-ecoaldea-villabosque' },
  { nombre: 'ASNUCI', papel: 'Vivienda y energía para personas sin hogar en Lepe', enlace: 'https://www.solarcrowd.com/prestamos/hogar-de-asnuci-en-lepe' },
];

export const PARTICIPACION = Object.fromEntries(PARTICIPACIONES.map(p => [p.id, p])) as Record<string, Participacion>;

/** Euros a year that a participation's production is worth at the reference prices, and that as a return. */
export function rendimiento(p: Participacion, a: Ajustes) {
  const euros = p.produce ? p.produce.cantidad * a.euros[p.produce.medida] : p.euros * (p.prestamo?.interes ?? 0) / 100;
  return { euros, porcentaje: p.euros > 0 ? (euros / p.euros) * 100 : 0 };
}

/** Points a quantity of a measure becomes when its owner turns a surplus into points (its full equivalence). */
export const puntosDeExcedente = (medida: IdMedida, cantidad: number, a: Ajustes) => redondear(cantidad * puntosPorUnidad(medida, a));
/** Points a quantity of a measure costs from the network: its equivalence plus the commission. */
export const puntosDeIntercambio = (medida: IdMedida, cantidad: number, a: Ajustes) => redondear(cantidad * puntosPorUnidad(medida, a) * (1 + a.comision));

/** The measures anybody can get from the network with points, with a usual quantity (Eugenio: «puede intercambiarlos
 *  también por huevos, por aceite, por vivienda»). Shown in «Vender e intercambiar» as examples. */
export const INTERCAMBIOS: { medida: IdMedida; cantidad: number; proveedor: string }[] = [
  { medida: 'huevos', cantidad: 2, proveedor: 'granja' },
  { medida: 'aove', cantidad: 1, proveedor: 'oasis-jarama' },
  { medida: 'noche', cantidad: 1, proveedor: 'oasis-jarama' },
  { medida: 'kwh', cantidad: 150, proveedor: 'comunidad-solar' },
  { medida: 'bellota', cantidad: 1, proveedor: 'banco-encinar' },
  { medida: 'km', cantidad: 10, proveedor: 'flota' },
];

/** Examples of people selling a surplus, for the first visit (they are the network's, bought like an exchange). */
export const EJEMPLOS_VENTA: { quien: string; medida: IdMedida; cantidad: number; texto: string }[] = [
  { quien: 'Un vecino de la comunidad solar', medida: 'kwh', cantidad: 300, texto: 'Me sobran 300 kWh este invierno' },
  { quien: 'Una socia del olivar', medida: 'aove', cantidad: 3, texto: 'Vendo 3 litros de aceite de esta cosecha' },
  { quien: 'Una familia de la granja', medida: 'huevos', cantidad: 4, texto: '4 docenas de huevos que no vamos a usar' },
  { quien: 'Un socio de la flota', medida: 'km', cantidad: 20, texto: '200 km que no voy a recorrer este mes' },
];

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

/** A quantity of a measure in words, singular when it is one («1 noche», «1 docena de huevos»). */
export function cantidadMedida(id: IdMedida, n: number): string {
  const corta = n === 1 ? MEDIDA[id].corta.replace(/^noches$/, 'noche').replace(/^docenas/, 'docena').replace(/^tramos/, 'tramo') : MEDIDA[id].corta;
  return `${fmt(n, n % 1 ? 2 : 0)} ${corta}`;
}

/** Spanish number, with a fixed number of decimals (none by default). */
export function fmt(n: number, dec = 0): string {
  // `useGrouping: 'always'`: Spanish leaves four-digit numbers ungrouped (1050 next to 76.876 in the same table).
  return (Number.isFinite(n) ? n : 0).toLocaleString('es-ES', { minimumFractionDigits: dec, maximumFractionDigits: dec, useGrouping: 'always' } as unknown as Intl.NumberFormatOptions);
}
