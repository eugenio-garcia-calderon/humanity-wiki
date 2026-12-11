// ============================================================================
// RENEWABLE HEATING: SOLAR HEAT PUMP + WOOD HYDRO-STOVE + BUFFER TANK (2026-12-11)
// ============================================================================
// Eugenio: «Sistema de aerotermia combinado con leña, depósito de inercia grande… cómo funcionaría ese
// sistema cuando tenemos energía solar fotovoltaica… 8.000 vatios de potencia solar en invierno durante
// 4 horas… COP de 3… unos 20 kWh al día… depósito de inercia de unos 500 litros… caldera de leña de
// 25 kW que se arranca en los días de nubes… 10 radiadores… una casa con una capacidad de retención
// térmica mediocre… Madrid, en un campo, sin conexión a red, generador diésel de respaldo, un bosque
// con bastante leña.»
//
// Everything the page computes lives here, with no React: the 24-hour simulation of a winter day
// (sunny, cloudy, cold spell), the season, the budget, the loan and the comparison with fossil fuels.
//
// THE MODEL, IN ONE PARAGRAPH. The house is one thermal zone: heat capacity C (kWh/K) and loss
// coefficient H (W/K) from its envelope (walls, roof, windows, floor and air changes). Every 10 minutes:
// the solar panels produce along a sine between sunrise and sunset whose area is «winter kW × hours»;
// the house and its batteries take their reserve first, and what is left runs the heat pump up to its
// electrical power (thermal ÷ COP). The heat pump charges the buffer tank (one mixed volume, kWh =
// litres × 1.163 Wh/(L·K) × ΔT). The tank feeds the radiators, whose output follows EN 442:
// P = Pnom × (ΔT/50)^1.3. A proportional thermostat asks for the heat that brings the house to its
// set point within an hour. When the tank falls below the start temperature during the allowed hours
// and the house wants heat, the wood stove is lit: its nominal power goes partly to the water and
// partly to the room, until the tank reaches the stop temperature and the minimum burn has passed.
// The day is repeated until it settles (three days), and the last one is what the page shows.
//
// FIGURES. Prices, COP, wood calorific value and fuel prices are ORDERS OF MAGNITUDE for Spain at the
// end of 2026, editable on the page and labelled as such. Nothing here is a quote or a heat-loss study.

export type TipoDia = 'soleado' | 'nublado' | 'frio';
export type Configuracion = 'paralelo' | 'serie';

export type Radiador = { id: string; estancia: string; m2: number; potencia: number; consigna: number };
export type Mejora = { id: string; nombre: string; texto: string; activa: boolean };

export type Parametros = {
  solar: { pico: number; invierno: number; horas: number; nublado: number; reserva: number; amanecer: number; anochecer: number };
  aero: { termica: number; cop: number; tMax: number };
  deposito: { litros: number; tParo: number; tArranque: number; tMinUtil: number };
  lena: { potencia: number; alAgua: number; rendimiento: number; pci: number; desde: number; hasta: number; minHoras: number };
  configuracion: Configuracion;
  casa: {
    superficie: number; altura: number;
    muros: { area: number; u: number }; cubierta: { area: number; u: number };
    ventanas: { area: number; u: number }; suelo: { area: number; u: number };
    renovaciones: number; inercia: number; ganancias: number;
  };
  confort: { noche: number; desde: number; hasta: number };
  clima: Record<TipoDia, { min: number; max: number; dias: number }>;
  radiadores: Radiador[];
  mejoras: Mejora[];
};

// ── DEFAULTS: Eugenio's house in the Madrid countryside ─────────────────────

export const RADIADORES_INICIALES: Radiador[] = [
  { id: 'r1', estancia: 'Salón (ventana)', m2: 18, potencia: 1800, consigna: 21 },
  { id: 'r2', estancia: 'Salón (pared)', m2: 17, potencia: 1600, consigna: 21 },
  { id: 'r3', estancia: 'Cocina', m2: 14, potencia: 1100, consigna: 20 },
  { id: 'r4', estancia: 'Comedor', m2: 16, potencia: 1500, consigna: 21 },
  { id: 'r5', estancia: 'Dormitorio principal', m2: 16, potencia: 1400, consigna: 19 },
  { id: 'r6', estancia: 'Dormitorio 2', m2: 12, potencia: 1100, consigna: 19 },
  { id: 'r7', estancia: 'Dormitorio 3', m2: 11, potencia: 1000, consigna: 19 },
  { id: 'r8', estancia: 'Baño principal', m2: 6, potencia: 700, consigna: 22 },
  { id: 'r9', estancia: 'Baño 2', m2: 5, potencia: 600, consigna: 22 },
  { id: 'r10', estancia: 'Entrada y pasillo', m2: 15, potencia: 1000, consigna: 18 },
];

export const MEJORAS_INICIALES: Mejora[] = [
  { id: 'cubierta', nombre: 'Aislar la cubierta', texto: 'Lana mineral o fibra de madera de 15–20 cm bajo teja o en el desván. Es la mejora que más rinde por euro: el calor sube.', activa: false },
  { id: 'muros', nombre: 'Aislar las fachadas por fuera (SATE)', texto: '8–10 cm de aislante por el exterior. Corta los puentes térmicos y conserva la masa de los muros dentro, del lado caliente.', activa: false },
  { id: 'camara', nombre: 'Insuflar la cámara de los muros', texto: 'Si los muros tienen cámara de aire: se rellena con celulosa o lana por pequeños taladros. Más barato que el SATE y en un día.', activa: false },
  { id: 'ventanas', nombre: 'Ventanas de doble vidrio bajo emisivo', texto: 'Carpintería con rotura de puente térmico y vidrio bajo emisivo con cámara de argón.', activa: false },
  { id: 'sellado', nombre: 'Sellar corrientes de aire', texto: 'Burletes, cajas de persiana, chimeneas en desuso y pasos de tubos. Barato y se nota el primer día.', activa: false },
  { id: 'suelo', nombre: 'Aislar el suelo', texto: 'Sobre forjado sanitario o bajo un suelo nuevo. Caro si no se iba a levantar el suelo de todos modos.', activa: false },
];

export function porDefecto(): Parametros {
  return {
    solar: { pico: 15, invierno: 8, horas: 4, nublado: 15, reserva: 12, amanecer: 8.5, anochecer: 17.75 },
    aero: { termica: 15, cop: 3, tMax: 55 },
    deposito: { litros: 500, tParo: 80, tArranque: 45, tMinUtil: 35 },
    lena: { potencia: 25, alAgua: 80, rendimiento: 80, pci: 4.1, desde: 7, hasta: 23, minHoras: 2 },
    configuracion: 'paralelo',
    casa: {
      superficie: 130, altura: 2.6,
      // A «mediocre» rural house: solid walls with little insulation, old double glazing, an uninsulated roof.
      muros: { area: 120, u: 1.0 }, cubierta: { area: 130, u: 0.8 },
      ventanas: { area: 18, u: 3.0 }, suelo: { area: 130, u: 0.7 },
      renovaciones: 0.7, inercia: 50, ganancias: 0.4,
    },
    confort: { noche: 17, desde: 7, hasta: 23 },
    clima: {
      // Countryside of Madrid in January: clear skies bring frosty nights; grey days are milder but sunless.
      soleado: { min: -3, max: 11, dias: 55 },
      nublado: { min: 3, max: 7, dias: 35 },
      frio: { min: -7, max: 3, dias: 10 },
    },
    radiadores: RADIADORES_INICIALES.map(r => ({ ...r })),
    mejoras: MEJORAS_INICIALES.map(m => ({ ...m })),
  };
}

/** A saved state may predate a field: fill whatever is missing from the defaults. */
export function completar(x: any): Parametros {
  const d = porDefecto();
  if (!x || typeof x !== 'object') return d;
  const mezcla = (a: any, b: any) => (b && typeof b === 'object' && !Array.isArray(b) ? { ...a, ...b } : a);
  return {
    solar: mezcla(d.solar, x.solar), aero: mezcla(d.aero, x.aero), deposito: mezcla(d.deposito, x.deposito),
    lena: mezcla(d.lena, x.lena), configuracion: x.configuracion === 'serie' ? 'serie' : 'paralelo',
    casa: {
      ...mezcla(d.casa, x.casa),
      muros: mezcla(d.casa.muros, x.casa?.muros), cubierta: mezcla(d.casa.cubierta, x.casa?.cubierta),
      ventanas: mezcla(d.casa.ventanas, x.casa?.ventanas), suelo: mezcla(d.casa.suelo, x.casa?.suelo),
    },
    confort: mezcla(d.confort, x.confort),
    clima: { soleado: mezcla(d.clima.soleado, x.clima?.soleado), nublado: mezcla(d.clima.nublado, x.clima?.nublado), frio: mezcla(d.clima.frio, x.clima?.frio) },
    radiadores: Array.isArray(x.radiadores) ? x.radiadores.filter((r: any) => r && typeof r.potencia === 'number') : d.radiadores,
    mejoras: d.mejoras.map(m => ({ ...m, activa: !!(Array.isArray(x.mejoras) && x.mejoras.find((y: any) => y?.id === m.id)?.activa) })),
  };
}

// ── THE HOUSE ───────────────────────────────────────────────────────────────

/** U-values after the selected improvements (W/m²K), and air changes per hour. */
export function envolvente(p: Parametros) {
  const on = (id: string) => p.mejoras.some(m => m.id === id && m.activa);
  const c = p.casa;
  const uMuros = on('muros') ? Math.min(c.muros.u, 0.35) : on('camara') ? Math.min(c.muros.u, 0.6) : c.muros.u;
  return {
    muros: { area: c.muros.area, u: uMuros },
    cubierta: { area: c.cubierta.area, u: on('cubierta') ? Math.min(c.cubierta.u, 0.22) : c.cubierta.u },
    ventanas: { area: c.ventanas.area, u: on('ventanas') ? Math.min(c.ventanas.u, 1.4) : c.ventanas.u },
    suelo: { area: c.suelo.area, u: on('suelo') ? Math.min(c.suelo.u, 0.35) : c.suelo.u },
    renovaciones: on('sellado') ? Math.min(c.renovaciones, 0.45) : c.renovaciones,
  };
}

/** Where the heat escapes, in W per degree of difference between inside and outside. */
export function perdidas(p: Parametros) {
  const e = envolvente(p);
  const volumen = p.casa.superficie * p.casa.altura;
  // The floor loses to the ground, which is warmer than the air: half of its U·A (a usual simplification).
  const partes = {
    muros: e.muros.area * e.muros.u,
    cubierta: e.cubierta.area * e.cubierta.u,
    ventanas: e.ventanas.area * e.ventanas.u,
    suelo: e.suelo.area * e.suelo.u * 0.5,
    aire: 0.34 * e.renovaciones * volumen,
  };
  const total = partes.muros + partes.cubierta + partes.ventanas + partes.suelo + partes.aire;
  return { partes, total };
}

/** The same without any improvement: to show what each one saves. */
export function perdidasSinMejoras(p: Parametros) {
  return perdidas({ ...p, mejoras: p.mejoras.map(m => ({ ...m, activa: false })) }).total;
}

/** The set point of the whole house by day: the average of the rooms weighted by their area. */
export function consignaDia(p: Parametros) {
  const m2 = p.radiadores.reduce((s, r) => s + Math.max(0, r.m2), 0);
  if (!m2) return 20;
  return p.radiadores.reduce((s, r) => s + r.consigna * Math.max(0, r.m2), 0) / m2;
}

/** Radiator output (W) for a mean water temperature and a room temperature, EN 442. */
export function salidaRadiador(nominal: number, tAgua: number, tSala: number) {
  const dt = tAgua - tSala;
  return dt <= 0 ? 0 : nominal * Math.pow(dt / 50, 1.3);
}

/** kWh per kelvin in the tank. */
export const kwhPorGrado = (litros: number) => litros * 1.163 / 1000;

// ── ONE DAY, EVERY TEN MINUTES ──────────────────────────────────────────────

export type Paso = {
  hora: number; tExt: number; tCasa: number; tDep: number; tArriba: number; tAbajo: number; tImpulsion: number; consigna: number;
  solar: number; reservaUsada: number; aeroElec: number; aeroCalor: number; copEf: number; solarSobrante: number;
  lena: boolean; lenaAgua: number; lenaSala: number; radiadores: number; perdidas: number; ganancias: number;
};
export type ResultadoDia = {
  tipo: TipoDia; pasos: Paso[];
  solarKwh: number; aeroElecKwh: number; aeroCalorKwh: number; solarSobranteKwh: number; copMedio: number;
  lenaHoras: number; lenaKg: number; lenaCalorKwh: number; encendidos: number;
  radiadoresKwh: number; perdidasKwh: number; calorUtilKwh: number;
  tMin: number; tMax: number; tMedia: number; horasFrio: number; depMin: number; depMax: number;
  cubreSol: number;
};

export const DT = 1 / 6; // hours per step

/** Outside temperature: minimum at dawn (7 h), maximum at 15 h, a cosine in between. */
export function tempExterior(hora: number, min: number, max: number) {
  const h = ((hora % 24) + 24) % 24;
  const m = (min + max) / 2, a = (max - min) / 2;
  // Warming from 7 to 15 (8 h), cooling from 15 to 7 of the next day (16 h).
  if (h >= 7 && h <= 15) return m - a * Math.cos(Math.PI * (h - 7) / 8);
  const t = h > 15 ? h - 15 : h + 9;
  return m + a * Math.cos(Math.PI * t / 16);
}

/** The exponent k of sin(πx)^k that makes a curve peaking at «winter kW» hold «kW × hours» over the day. */
function formaSolar(dia: number, horas: number) {
  const objetivo = Math.max(0.05, Math.min(0.95, horas / dia));
  const media = (k: number) => { let s = 0; for (let i = 0; i < 200; i++) s += Math.pow(Math.sin(Math.PI * (i + 0.5) / 200), k); return s / 200; };
  let lo = 0.05, hi = 30;
  for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (media(m) > objetivo) lo = m; else hi = m; }
  return { k: (lo + hi) / 2, media: media((lo + hi) / 2) };
}
const cacheForma = new Map<string, { k: number; media: number }>();

/** Solar output in kW at this hour: a bell between sunrise and sunset that peaks at the «winter kW» on a
 *  sunny day and whose area is «winter kW × hours». Cloudy days keep the shape at a fraction. */
export function solarEn(hora: number, p: Parametros, tipo: TipoDia) {
  const { amanecer, anochecer, invierno, horas, nublado, pico } = p.solar;
  if (hora <= amanecer || hora >= anochecer) return 0;
  const dia = anochecer - amanecer;
  const clave = `${dia}|${horas}`;
  let f = cacheForma.get(clave);
  if (!f) { f = formaSolar(dia, horas); cacheForma.set(clave, f); }
  const energia = solarDelDia(p, tipo);
  const picoDia = Math.min(pico, energia / (f.media * dia));
  return picoDia * Math.pow(Math.sin(Math.PI * (hora - amanecer) / dia), f.k);
}

export function solarDelDia(p: Parametros, tipo: TipoDia) {
  return p.solar.invierno * p.solar.horas * (tipo === 'soleado' ? 1 : p.solar.nublado / 100);
}

/** Effective COP: the average the user gives, corrected by outside air and water temperatures. */
export function copEfectivo(p: Parametros, tExt: number, tAgua: number) {
  const c = p.aero.cop * (1 + 0.025 * (tExt - 7)) * (1 - 0.018 * (tAgua - 45));
  return Math.max(1.4, Math.min(5.5, c));
}

export function enConfort(hora: number, p: Parametros) {
  const h = ((hora % 24) + 24) % 24;
  return h >= p.confort.desde && h < p.confort.hasta;
}

export function simularDia(p: Parametros, tipo: TipoDia): ResultadoDia {
  const clima = p.clima[tipo];
  const serie = p.configuracion === 'serie';
  const H = perdidas(p).total / 1000;                 // kW/K
  const C = Math.max(0.5, p.casa.superficie * p.casa.inercia / 1000); // kWh/K
  const kMitad = kwhPorGrado(p.deposito.litros) / 2;  // kWh/K of each half of the tank
  const uaDep = 0.0025;                               // kW/K: tank standing losses (they stay inside the house)
  const radNom = p.radiadores.reduce((s, r) => s + Math.max(0, r.potencia), 0) / 1000; // kW at ΔT50
  const aeroElecMax = p.aero.termica / Math.max(0.5, p.aero.cop);
  const lenaMax = p.lena.potencia;
  const tDia = consignaDia(p);
  const pasosDia = Math.round(24 / DT);
  const solarHoy = solarDelDia(p, tipo);
  const parte = solarHoy > 0 ? Math.min(1, p.solar.reserva / solarHoy) : 1;

  // The tank in two halves: the radiators draw from the top and return to the bottom; the heat pump
  // charges the bottom (it cannot make water hotter than its maximum); the wood charges the top.
  let tCasa = tDia - 1, t1 = 50, t2 = 45, lena = false, lenaDesde = -99, reservaDia = 0, lenaHasta = p.deposito.tParo, apagadaA = -99;
  let pasos: Paso[] = [];
  let encendidos = 0;

  for (let dia = 0; dia < 3; dia++) {
    pasos = []; reservaDia = 0; encendidos = 0;
    for (let i = 0; i < pasosDia; i++) {
      const hora = i * DT;
      const tExt = tempExterior(hora + DT / 2, clima.min, clima.max);
      const confort = enConfort(hora, p);
      const consigna = confort ? tDia : p.confort.noche;

      // 1. Electricity: the house and its batteries take their share of every hour of sun (their daily
      //    reserve over the day's production), and the heat pump runs on the rest.
      const solar = solarEn(hora + DT / 2, p, tipo);
      const aReserva = Math.min(solar * parte, Math.max(0, p.solar.reserva - reservaDia) / DT);
      reservaDia += aReserva * DT;
      const libre = solar - aReserva;

      // 2. What the house asks of the radiators: enough to reach the set point within an hour.
      const ganancias = p.casa.ganancias + (solar > 0 ? (tipo === 'soleado' ? 0.042 : 0.012) * p.casa.ventanas.area
        * Math.sin(Math.PI * (hora - p.solar.amanecer) / (p.solar.anochecer - p.solar.amanecer)) : 0);
      const perdidasKw = H * (tCasa - tExt);
      const pide = Math.max(0, perdidasKw - ganancias + C * (consigna - tCasa) / 1);
      // In series, a lit stove sends its water straight to the radiators, hot.
      const tImpulsion = serie && lena ? Math.max(t1, 72) : t1;
      const util = tImpulsion > p.deposito.tMinUtil;
      const capacidad = util ? salidaRadiador(radNom, tImpulsion - 5, tCasa) : 0;

      // 3. The wood stove: when to light it. The controller lets the sun come first: while the next three
      //    hours of sun can carry the house, the fire waits, unless the house is really cold. In the
      //    evening it charges the tank for the night (in parallel, where the tank keeps wood heat).
      const t2Bomba = t2 + 5;
      const copAhora = copEfectivo(p, tExt, t2Bomba);
      const bombaPuede = t2 < p.aero.tMax - 0.5;
      if (!lena && hora >= p.lena.desde && hora < p.lena.hasta - 0.5 && hora - apagadaA >= 0.75) {
        const frioDeVerdad = tCasa < consigna - 2.5;
        let solProximo = 0;
        for (let k = 0; k < 18; k++) solProximo += Math.min(aeroElecMax, solarEn(hora + k * DT, p, tipo) * (1 - parte)) * copAhora * DT;
        const necesidad = Math.max(0, H * (consigna - tExt)) * 3;
        const esperaAlSol = solProximo >= 0.6 * necesidad;
        const sostenido = Math.max(0, perdidasKw - ganancias) + C * Math.max(0, consigna - tCasa) / 3;
        const faltaPotencia = capacidad < 0.8 * sostenido && tCasa < consigna - 1.5;
        const deDia = ((t1 < p.deposito.tArranque && tCasa < consigna + 0.5) || faltaPotencia) && (!esperaAlSol || frioDeVerdad);
        // What the night will ask until the sun is useful again (two hours after sunrise; four on a grey
        // day), against what the tank holds now above its minimum useful temperature.
        let necesidadNoche = 0;
        const hastaSol = 24 + p.solar.amanecer + (tipo === 'soleado' ? 2 : 4);
        for (let h = hora; h < hastaSol; h += 0.5) {
          const cons = enConfort(h, p) ? tDia : p.confort.noche;
          necesidadNoche += Math.max(0, H * (cons - tempExterior(h, clima.min, clima.max)) - p.casa.ganancias) * 0.5;
        }
        const enDeposito = 2 * kMitad * Math.max(0, (t1 + t2) / 2 - p.deposito.tMinUtil);
        const paraLaNoche = !serie && hora >= p.lena.hasta - 3 && solar === 0 && necesidadNoche > enDeposito + 3;
        if (deDia || paraLaNoche) {
          lena = true; lenaDesde = hora; encendidos++;
          // Lit in the morning of a day with sun ahead: stop a little above what the heat pump reaches, so the
          // tank keeps room for the sun at midday instead of being full of wood heat.
          let solDia = 0;
          for (let h = hora; h < p.solar.anochecer; h += DT) solDia += solarEn(h, p, tipo) * DT;
          const conSolDespues = !serie && hora < p.solar.amanecer + 3 && solDia * (1 - parte) > 0.25 * aeroElecMax * p.solar.horas;
          let hastaElSol = 0;
          for (let h = hora; h < p.solar.amanecer + 3; h += 0.5) hastaElSol += Math.max(0, H * (tDia - tempExterior(h, clima.min, clima.max)) - p.casa.ganancias) * 0.5;
          hastaElSol += C * Math.max(0, tDia - tCasa);
          lenaHasta = conSolDespues ? Math.min(p.deposito.tParo, p.aero.tMax + 7, Math.max(p.deposito.tArranque + 5, p.deposito.tMinUtil + 5 + hastaElSol / (2 * kMitad)))
            // For the night: just what the night needs (and a margin), so the sun finds room in the morning.
            : paraLaNoche && !deDia ? Math.min(p.deposito.tParo, p.deposito.tMinUtil + 5 + necesidadNoche / (2 * kMitad))
            : p.deposito.tParo;
        }
      }
      let lenaAgua = 0, lenaSala = 0, fraccion = 0;
      if (lena) {
        const ardido = hora - lenaDesde;
        const lleno = serie ? t1 >= p.deposito.tParo : (t1 + t2) / 2 >= lenaHasta - 3;
        // Never past the stop temperature: past it, the next load of wood is simply a smaller one.
        const tope = t2 >= p.deposito.tParo - 1;
        const casaBien = tCasa >= consigna + 0.3;
        // In series, once the sun can carry the house the fire is let die (after its minimum burn).
        const solLleva = libre * copAhora >= 0.7 * pide && libre > 0.5;
        const apagar = hora >= p.lena.hasta || tope || (ardido >= p.lena.minHoras && (serie ? (casaBien || lleno || solLleva) : lleno));
        if (apagar) { lena = false; apagadaA = hora; }
        else {
          // Parallel: full power into the tank, on embers once it is full before the minimum burn. Series:
          // the fire follows what the radiators ask, never under a third (a stove cannot burn slower than
          // that cleanly), and only in the evening does it also fill the tank for the night.
          if (serie) {
            const tarde = hora >= p.lena.hasta - 4 && solar === 0;
            const extra = tarde ? Math.max(0, (p.deposito.tParo - t1) * kMitad / DT) * 0.5 : 0;
            fraccion = Math.max(0.33, Math.min(1, (Math.min(pide, salidaRadiador(radNom, 67, tCasa)) + extra) / (lenaMax * p.lena.alAgua / 100)));
          } else fraccion = lleno ? 0.33 : 1;
          lenaAgua = lenaMax * fraccion * p.lena.alAgua / 100;
          lenaSala = lenaMax * fraccion * (1 - p.lena.alAgua / 100);
        }
      }

      // 4. Radiators, fed by the top of the tank (and, in series, first by the stove)
      const tImp = serie && lenaAgua > 0 ? Math.max(t1, 72) : t1;
      const cap = tImp > p.deposito.tMinUtil ? salidaRadiador(radNom, tImp - 5, tCasa) : 0;
      const desdeLena = serie ? Math.min(lenaAgua, pide, cap) : 0;
      const desdeDeposito = Math.min(Math.max(0, Math.min(pide, cap) - desdeLena),
        Math.max(0, (t1 - Math.max(tCasa, p.deposito.tMinUtil - 5)) * kMitad / DT));
      const radiadores = desdeLena + desdeDeposito;
      const lenaAlDeposito = lenaAgua - desdeLena;

      // 5. The tank's flows. Radiators: out of the top at t1, back to the bottom at tRet, and the same flow
      //    rises inside the tank. Stove loop: out of the bottom, back hot to the top.
      const tRet = Math.max(tCasa + 3, t1 - 10);
      const mRad = desdeDeposito > 0 ? desdeDeposito / Math.max(2, t1 - tRet) : 0;

      // 6. The heat pump charges the bottom half, never above its own maximum temperature. In series it sits
      //    on the radiators' return, so while they run it heats cooler water (better COP).
      const tEntradaBomba = serie && mRad > 0 ? tRet : t2;
      const copEf = copEfectivo(p, tExt, tEntradaBomba + 5);
      const cabe = Math.max(0, (p.aero.tMax - t2) * kMitad / DT) + (serie ? mRad * Math.max(0, p.aero.tMax - tRet) : 0);
      let aeroElec = bombaPuede || (serie && mRad > 0) ? Math.min(libre, aeroElecMax) : 0;
      let aeroCalor = aeroElec * copEf;
      if (aeroCalor > cabe) { aeroCalor = cabe; aeroElec = aeroCalor / copEf; }
      const solarSobrante = Math.max(0, libre - aeroElec);

      const perdDep = uaDep * ((t1 + t2) / 2 - tCasa);
      const cond = 0.03 * (t1 - t2);
      // The wood charges the tank from the top down: the hot layer grows until it reaches the bottom.
      const lenaArriba = t1 < p.deposito.tParo ? lenaAlDeposito : 0;
      const d1 = mRad * (t2 - t1) + lenaArriba - cond - perdDep / 2;
      const d2 = mRad * (tRet - t2) + aeroCalor + (lenaAlDeposito - lenaArriba) + cond - perdDep / 2;
      t1 += d1 * DT / kMitad; t2 += d2 * DT / kMitad;
      if (t2 > t1) { const m = (t1 + t2) / 2; t1 = m; t2 = m; } // warmer water below rises: they mix
      if (t1 > 95) t1 = 95; // the thermal discharge valve opens: that heat is lost
      if (t2 > 95) t2 = 95;
      tCasa += (radiadores + lenaSala + ganancias + perdDep - perdidasKw) * DT / C;

      pasos.push({
        hora, tExt, tCasa, tDep: (t1 + t2) / 2, tArriba: t1, tAbajo: t2, consigna, solar, reservaUsada: aReserva, aeroElec, aeroCalor, copEf, solarSobrante,
        lena: lenaAgua > 0 || lenaSala > 0, lenaAgua, lenaSala, radiadores, perdidas: perdidasKw, ganancias, tImpulsion: tImp,
      });
    }
    if (lena) lenaDesde -= 24;
    apagadaA -= 24;
  }

  const sum = (f: (x: Paso) => number) => pasos.reduce((s, x) => s + f(x), 0) * DT;
  const lenaCalorKwh = sum(x => x.lenaAgua + x.lenaSala);
  const lenaHoras = pasos.filter(x => x.lena).length * DT;
  // Wood burnt: useful heat ÷ (efficiency × calorific value). Burning slowly (under 60 % of the power) loses
  // about a sixth of the efficiency: more smoke, more soot.
  const lenaKg = pasos.reduce((s, x) => {
    const q = x.lenaAgua + x.lenaSala;
    if (!q) return s;
    const rend = (p.lena.rendimiento / 100) * (q < 0.6 * lenaMax ? 0.85 : 1);
    return s + q * DT / Math.max(0.1, rend) / Math.max(1, p.lena.pci);
  }, 0);
  const aeroCalorKwh = sum(x => x.aeroCalor), aeroElecKwh = sum(x => x.aeroElec);
  const enHorario = pasos.filter(x => enConfort(x.hora, p));
  const tCasas = pasos.map(x => x.tCasa);
  const calorUtil = aeroCalorKwh + lenaCalorKwh;
  return {
    tipo, pasos,
    solarKwh: sum(x => x.solar), aeroElecKwh, aeroCalorKwh, solarSobranteKwh: sum(x => x.solarSobrante),
    copMedio: aeroElecKwh > 0.01 ? aeroCalorKwh / aeroElecKwh : 0,
    lenaHoras, lenaKg, lenaCalorKwh, encendidos,
    radiadoresKwh: sum(x => x.radiadores), perdidasKwh: sum(x => x.perdidas), calorUtilKwh: calorUtil,
    tMin: Math.min(...tCasas), tMax: Math.max(...tCasas), tMedia: tCasas.reduce((s, t) => s + t, 0) / tCasas.length,
    horasFrio: enHorario.filter(x => x.tCasa < x.consigna - 1).length * DT,
    depMin: Math.min(...pasos.map(x => x.tDep)), depMax: Math.max(...pasos.map(x => x.tArriba)),
    cubreSol: calorUtil > 0 ? aeroCalorKwh / calorUtil : 0,
  };
}

export const TIPOS: { id: TipoDia; nombre: string; corto: string }[] = [
  { id: 'soleado', nombre: 'Día de invierno con sol', corto: 'Con sol' },
  { id: 'nublado', nombre: 'Día de invierno nublado', corto: 'Nublado' },
  { id: 'frio', nombre: 'Ola de frío nublada', corto: 'Ola de frío' },
];

/** The heating season: each type of day by its share of days. */
export function temporada(p: Parametros, dias: Record<TipoDia, ResultadoDia>, diasTemporada = 150) {
  const total = Math.max(1, TIPOS.reduce((s, t) => s + Math.max(0, p.clima[t.id].dias), 0));
  const peso = (t: TipoDia) => Math.max(0, p.clima[t].dias) / total * diasTemporada;
  const suma = (f: (d: ResultadoDia) => number) => TIPOS.reduce((s, t) => s + f(dias[t.id]) * peso(t.id), 0);
  return {
    dias: diasTemporada,
    lenaKg: suma(d => d.lenaKg), lenaHoras: suma(d => d.lenaHoras),
    aeroCalorKwh: suma(d => d.aeroCalorKwh), aeroElecKwh: suma(d => d.aeroElecKwh),
    lenaCalorKwh: suma(d => d.lenaCalorKwh), calorUtilKwh: suma(d => d.calorUtilKwh),
    solarSobranteKwh: suma(d => d.solarSobranteKwh), encendidos: suma(d => d.encendidos),
  };
}

// ── EACH ROOM: does its radiator cover it? ──────────────────────────────────

export function estancias(p: Parametros, tDiseno: number) {
  const H = perdidas(p).total;
  const m2 = Math.max(1, p.radiadores.reduce((s, r) => s + Math.max(0, r.m2), 0));
  return p.radiadores.map(r => {
    const necesita = H * (Math.max(0, r.m2) / m2) * (r.consigna - tDiseno);
    const conSol = salidaRadiador(r.potencia, Math.min(p.aero.tMax, 55) - 5, r.consigna);
    const conLena = salidaRadiador(r.potencia, Math.min(p.deposito.tParo, 80) - 7, r.consigna);
    return { ...r, necesita, conSol, conLena, estado: conSol >= necesita ? 'sol' : conLena >= necesita ? 'lena' : 'corto' as 'sol' | 'lena' | 'corto' };
  });
}

// ── THE BUDGET ──────────────────────────────────────────────────────────────

export type Grupo = 'generacion' | 'acumulacion' | 'distribucion' | 'instalacion' | 'aislamiento' | 'existente';
export const GRUPOS: Record<Grupo, string> = {
  generacion: 'Generación de calor', acumulacion: 'Acumulación', distribucion: 'Distribución por la casa',
  instalacion: 'Instalación y puesta en marcha', aislamiento: 'Aislamiento de la casa', existente: 'Lo que ya tenemos',
};

export type Partida = {
  id: string; nombre: string; detalle: string; grupo: Grupo; cantidad: number; unidad: string; precio: number;
  /** Weeks from order to delivery: orders of magnitude for the purchases tab. */
  plazo: number;
};
export type Ajuste = { precio?: number; cantidad?: number; tengo?: boolean; financiar?: boolean };
export type Ajustes = Record<string, Ajuste>;

const redondea = (x: number, a = 10) => Math.round(x / a) * a;

/** The suggested items, recomputed from the design: a bigger tank is a dearer tank. */
export function partidasSugeridas(p: Parametros): Partida[] {
  const n = p.radiadores.length;
  const e = envolvente(p);
  const on = (id: string) => p.mejoras.some(m => m.id === id && m.activa);
  const lista: Partida[] = [
    { id: 'aerotermia', grupo: 'generacion', nombre: `Bomba de calor aire-agua de ${fmt(p.aero.termica)} kW`, detalle: 'Aerotermia monobloque para calefacción, con su control', cantidad: 1, unidad: 'ud', precio: redondea(2800 + 320 * p.aero.termica, 50), plazo: 3 },
    { id: 'hidroestufa', grupo: 'generacion', nombre: `Hidroestufa de leña de ${fmt(p.lena.potencia)} kW`, detalle: 'Con intercambiador de agua y serpentín o válvula de descarga térmica', cantidad: 1, unidad: 'ud', precio: redondea(1400 + 115 * p.lena.potencia, 50), plazo: 4 },
    { id: 'deposito', grupo: 'acumulacion', nombre: `Depósito de inercia de ${fmt(p.deposito.litros)} L`, detalle: 'Acero, con aislamiento de 100 mm y conexiones para dos fuentes', cantidad: 1, unidad: 'ud', precio: redondea(280 + 1.35 * p.deposito.litros, 10), plazo: 2 },
    { id: 'bombas', grupo: 'distribucion', nombre: 'Bomba de circulación electrónica', detalle: p.configuracion === 'serie' ? 'Circuito de la estufa y circuito de radiadores' : 'Circuito de la estufa, circuito de radiadores y reserva', cantidad: p.configuracion === 'serie' ? 2 : 3, unidad: 'ud', precio: 230, plazo: 1 },
    { id: 'radiadores', grupo: 'distribucion', nombre: 'Radiadores de aluminio con válvula termostática', detalle: `${n} radiadores, ${fmt(p.radiadores.reduce((s, r) => s + r.potencia, 0) / 1000, 1)} kW en total`, cantidad: n, unidad: 'ud', precio: redondea(n ? p.radiadores.reduce((s, r) => s + 45 + 0.11 * r.potencia, 0) / n : 200, 5), plazo: 2 },
    { id: 'tuberias', grupo: 'distribucion', nombre: 'Tuberías multicapa y coquilla aislante', detalle: 'Ida y retorno a cada radiador y entre los equipos', cantidad: Math.round(20 + 9 * n), unidad: 'm', precio: 11, plazo: 1 },
    { id: 'valvuleria', grupo: 'distribucion', nombre: 'Valvulería y seguridad', detalle: 'Válvula anticondensación de la estufa, vasos de expansión, válvulas de seguridad, purgadores y llaves', cantidad: 1, unidad: 'lote', precio: 720, plazo: 1 },
    { id: 'humos', grupo: 'instalacion', nombre: 'Chimenea de acero inoxidable de doble pared', detalle: 'Salida de humos de la hidroestufa con su paso de cubierta', cantidad: 1, unidad: 'ud', precio: 950, plazo: 2 },
    { id: 'control', grupo: 'instalacion', nombre: 'Centralita, sondas y termostatos', detalle: 'Arranca y para cada fuente según el depósito y la casa', cantidad: 1, unidad: 'ud', precio: 420, plazo: 1 },
    { id: 'electrica', grupo: 'instalacion', nombre: 'Cuadro eléctrico y prioridad solar', detalle: 'Protección, cableado y relé que da a la bomba de calor solo el sol que sobra', cantidad: 1, unidad: 'ud', precio: 380, plazo: 1 },
    { id: 'manoobra', grupo: 'instalacion', nombre: 'Mano de obra de instalación', detalle: 'Montaje hidráulico, eléctrico y puesta en marcha', cantidad: 1, unidad: 'ud', precio: redondea(1600 + 190 * n, 50), plazo: 0 },
    { id: 'legal', grupo: 'instalacion', nombre: 'Memoria técnica y certificado (RITE)', detalle: 'Documentación de la instalación térmica', cantidad: 1, unidad: 'ud', precio: 420, plazo: 0 },
  ];
  if (on('cubierta')) lista.push({ id: 'ais-cubierta', grupo: 'aislamiento', nombre: 'Aislamiento de cubierta', detalle: 'Lana mineral o fibra de madera, colocada', cantidad: e.cubierta.area, unidad: 'm²', precio: 32, plazo: 2 });
  if (on('muros')) lista.push({ id: 'ais-muros', grupo: 'aislamiento', nombre: 'Aislamiento de fachadas por fuera (SATE)', detalle: 'Sistema completo con acabado', cantidad: e.muros.area, unidad: 'm²', precio: 75, plazo: 4 });
  if (on('camara') && !on('muros')) lista.push({ id: 'ais-camara', grupo: 'aislamiento', nombre: 'Insuflado de la cámara de los muros', detalle: 'Celulosa o lana insuflada', cantidad: e.muros.area, unidad: 'm²', precio: 24, plazo: 2 });
  if (on('ventanas')) lista.push({ id: 'ais-ventanas', grupo: 'aislamiento', nombre: 'Ventanas de doble vidrio bajo emisivo', detalle: 'Carpintería con rotura de puente térmico, colocada', cantidad: e.ventanas.area, unidad: 'm²', precio: 420, plazo: 6 });
  if (on('sellado')) lista.push({ id: 'ais-sellado', grupo: 'aislamiento', nombre: 'Sellado de infiltraciones', detalle: 'Burletes, cajas de persiana y pasos de tubos', cantidad: 1, unidad: 'lote', precio: 450, plazo: 1 });
  if (on('suelo')) lista.push({ id: 'ais-suelo', grupo: 'aislamiento', nombre: 'Aislamiento del suelo', detalle: 'Bajo pavimento nuevo', cantidad: e.suelo.area, unidad: 'm²', precio: 45, plazo: 3 });
  lista.push(
    { id: 'solar', grupo: 'existente', nombre: `Instalación solar fotovoltaica de ${fmt(p.solar.pico)} kWp`, detalle: 'Paneles, inversor y baterías: ya instalada', cantidad: 1, unidad: 'ud', precio: redondea(1300 * p.solar.pico, 100), plazo: 0 },
    { id: 'generador', grupo: 'existente', nombre: 'Generador diésel de respaldo', detalle: 'Para emergencias: con este sistema casi no arranca', cantidad: 1, unidad: 'ud', precio: 2500, plazo: 0 },
    { id: 'motosierra', grupo: 'existente', nombre: 'Motosierra, hacha y leñero', detalle: 'Para cortar y secar la leña del bosque', cantidad: 1, unidad: 'lote', precio: 600, plazo: 0 },
  );
  return lista;
}

export type Linea = Partida & { tengo: boolean; financiar: boolean; total: number; sugerido: number };

export function presupuesto(p: Parametros, ajustes: Ajustes): Linea[] {
  return partidasSugeridas(p).map(x => {
    const a = ajustes[x.id] || {};
    const precio = a.precio ?? x.precio, cantidad = a.cantidad ?? x.cantidad;
    const tengo = a.tengo ?? x.grupo === 'existente';
    return { ...x, precio, cantidad, tengo, financiar: !tengo && (a.financiar ?? true), total: precio * cantidad, sugerido: x.precio };
  });
}

// ── RUNNING COSTS AND THE FOSSIL ALTERNATIVES ───────────────────────────────

export type Economia = {
  lenaPropia: number;   // €/t: our own cost to cut, split and carry the wood (fuel, chain, time)
  lenaMercado: number;  // €/t: what that wood would cost bought
  mantenimiento: number; // €/year: sweeping the flue, servicing the stove and the heat pump
  gasoleo: number;      // €/L heating oil
  propano: number;      // €/kg bulk propane
  diesel: number;       // €/L diesel for the generator
  vida: number;         // years of comparison
};
export const ECONOMIA_INICIAL: Economia = { lenaPropia: 35, lenaMercado: 170, mantenimiento: 280, gasoleo: 1.05, propano: 1.15, diesel: 1.45, vida: 20 };

export type Alternativa = { id: string; nombre: string; detalle: string; euroKwh: number; co2Kwh: number; mantenimiento: number; inversion: number };

/** €/kWh of useful heat and kg CO₂/kWh for each way of heating the same house. */
export function alternativas(e: Economia, p: Parametros): Alternativa[] {
  return [
    { id: 'gasoleo', nombre: 'Caldera de gasóleo', detalle: '10 kWh por litro, rendimiento 88 %', euroKwh: e.gasoleo / (10 * 0.88), co2Kwh: 2.68 / (10 * 0.88), mantenimiento: 180, inversion: 4500 + 200 * p.radiadores.length },
    { id: 'propano', nombre: 'Caldera de propano', detalle: '12,8 kWh por kg, rendimiento 92 %', euroKwh: e.propano / (12.8 * 0.92), co2Kwh: 2.99 / (12.8 * 0.92), mantenimiento: 160, inversion: 4800 + 200 * p.radiadores.length },
    { id: 'generador', nombre: 'Generador diésel + aerotermia', detalle: '3 kWh eléctricos por litro, COP 2,5 sin sol', euroKwh: e.diesel / (3 * 2.5), co2Kwh: 2.68 / (3 * 2.5), mantenimiento: 450, inversion: 0 },
    { id: 'electrico', nombre: 'Generador diésel + radiadores eléctricos', detalle: '3 kWh eléctricos por litro', euroKwh: e.diesel / 3, co2Kwh: 2.68 / 3, mantenimiento: 450, inversion: 0 },
  ];
}

/** Our system for the season: wood at our own cost; the sun is free; maintenance. */
export function costeRenovable(e: Economia, t: ReturnType<typeof temporada>) {
  const lenaT = t.lenaKg / 1000;
  return { lenaT, lena: lenaT * e.lenaPropia, lenaValor: lenaT * e.lenaMercado, mantenimiento: e.mantenimiento, total: lenaT * e.lenaPropia + e.mantenimiento };
}

// ── THE LOAN ────────────────────────────────────────────────────────────────

/** French amortisation: constant monthly instalment. */
export function cuota(capital: number, interesAnual: number, anos: number) {
  const n = Math.max(1, Math.round(anos * 12));
  const r = interesAnual / 100 / 12;
  if (capital <= 0) return 0;
  if (r === 0) return capital / n;
  return capital * r / (1 - Math.pow(1 + r, -n));
}

export function cuadro(capital: number, interesAnual: number, anos: number) {
  const c = cuota(capital, interesAnual, anos), r = interesAnual / 100 / 12;
  let pendiente = capital;
  const porAno: { ano: number; capital: number; intereses: number; pendiente: number }[] = [];
  for (let a = 1; a <= Math.ceil(anos); a++) {
    let cap = 0, int = 0;
    for (let m = 0; m < 12 && pendiente > 0.005; m++) {
      const i = pendiente * r, k = Math.min(pendiente, c - i);
      int += i; cap += k; pendiente -= k;
    }
    porAno.push({ ano: a, capital: cap, intereses: int, pendiente: Math.max(0, pendiente) });
  }
  return { cuota: c, porAno, intereses: porAno.reduce((s, x) => s + x.intereses, 0) };
}

// ── FORMAT ──────────────────────────────────────────────────────────────────

export function fmt(v: number, d = 0) {
  if (!Number.isFinite(v)) return '—';
  return v.toLocaleString('es-ES', { maximumFractionDigits: d, minimumFractionDigits: d });
}
export const euros = (v: number) => `${fmt(Math.round(v))} €`;
export const horaTexto = (h: number) => {
  const x = ((h % 24) + 24) % 24;
  const hh = Math.floor(x), mm = Math.round((x - hh) * 60);
  return `${String(mm === 60 ? hh + 1 : hh).padStart(2, '0')}:${String(mm === 60 ? 0 : mm).padStart(2, '0')}`;
};

/** A colour for a water or air temperature: blue when cold, red when hot (HSL, no fixed palette). */
export function colorTemp(t: number, min = 20, max = 85) {
  const x = Math.max(0, Math.min(1, (t - min) / (max - min)));
  // Blue → violet → red, never green (green reads as «fine», not as «lukewarm»).
  const hue = (215 + 145 * x) % 360;
  return `hsl(${hue.toFixed(0)} ${(70 + 15 * x).toFixed(0)}% ${(55 - 8 * x).toFixed(0)}%)`;
}
