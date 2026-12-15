// The tax forms, computed from the invoices, payslips and loan payments. Box numbers: instructions of form 303 (2026),
// 111, 123 and 202, checked against the forms the association filed for the first quarter of 2026
// (`scripts/probar-contabilidad.ts`).
import { porcentaje } from './dinero';
import { esInversion } from './cuentas';
import { autorepercute, ivaAutorepercutido, type Desglose, type Regimen } from './facturas';
import { habil, iso } from './fechas';

export type FacturaFiscal = {
  tipo: 'emitida' | 'recibida'; fecha_iva: string; regimen: Regimen; desglose: Desglose[]; base: number; iva: number; total: number; deducible: number; cuenta: string;
  retencion: number; retencion_tipo: 'profesional' | 'alquiler' | null; actividad: 'economica' | 'propia'; nif: string | null; nombre: string | null; rectificativa?: boolean;
};
export type NominaFiscal = { fecha: string; trabajador: string; nif?: string | null; bruto: number; irpf: number; ss_trabajador: number; ss_empresa: number };
export type InteresFiscal = { fecha: string; nombre: string; nif: string | null; residente: boolean; interes: number; retencion: number };
export type Casilla = { n: string; texto: string; valor: number; unidades?: boolean };
export type Modelo = { modelo: string; titulo: string; resultado: number; casillas: Casilla[]; filas?: Array<Record<string, string | number>>; avisos: string[] };
const suma = <T,>(l: T[], f: (x: T) => number) => l.reduce((s, x) => s + f(x), 0);
const distintos = (l: Array<string | null | undefined>) => new Set(l.map(x => String(x || '').trim().toUpperCase())).size;

/** Form 303. `compensar`: the negative balance carried over from earlier quarters, in cents. */
export function modelo303(facturas: FacturaFiscal[], compensar = 0): Modelo {
  const c: Record<string, number> = {}, mas = (n: string, v: number) => { c[n] = (c[n] || 0) + v; };
  const avisos: string[] = [];
  const CAJAS: Record<number, [string, string]> = { 4: ['01', '03'], 10: ['04', '06'], 21: ['07', '09'] };
  for (const f of facturas) {
    if (f.tipo === 'emitida') {
      if (f.regimen === 'intracomunitaria') mas('59', f.base);
      else if (f.regimen === 'extranjero') mas('120', f.base);
      else if (f.regimen === 'interior') for (const d of f.desglose) {
        if (!d.tipo) continue;
        if (f.rectificativa) { mas('14', d.base); mas('15', d.cuota); continue; }
        const caja = CAJAS[d.tipo];
        if (!caja) { avisos.push(`Hay una factura emitida al ${d.tipo} %, un tipo que no está en el modelo.`); continue; }
        mas(caja[0], d.base); mas(caja[1], d.cuota);
      }
      continue;
    }
    if (autorepercute(f.regimen)) {
      const cuota = ivaAutorepercutido(f.base), ded = porcentaje(cuota, f.deducible), ue = f.regimen === 'intracomunitaria';
      mas(ue ? '10' : '12', f.base); mas(ue ? '11' : '13', cuota);
      if (ded) { const [b, q] = ue ? (esInversion(f.cuenta) ? ['38', '39'] : ['36', '37']) : esInversion(f.cuenta) ? ['30', '31'] : ['28', '29']; mas(b, porcentaje(f.base, f.deducible)); mas(q, ded); }
      continue;
    }
    if (f.regimen !== 'interior' || !f.iva || !f.deducible) continue;
    const conIva = suma(f.desglose.filter(d => d.tipo), d => d.base), base = porcentaje(conIva, f.deducible), cuota = porcentaje(f.iva, f.deducible);
    if (f.rectificativa) { mas('40', base); mas('41', cuota); }
    else if (esInversion(f.cuenta)) { mas('30', base); mas('31', cuota); } else { mas('28', base); mas('29', cuota); }
  }
  const v = (n: string) => c[n] || 0;
  c['27'] = v('03') + v('06') + v('09') + v('11') + v('13') + v('15');
  c['45'] = v('29') + v('31') + v('37') + v('39') + v('41');
  c['46'] = c['27'] - c['45'];
  c['110'] = compensar;
  c['78'] = Math.max(0, Math.min(compensar, c['46']));
  c['87'] = compensar - c['78'];
  c['69'] = c['46'] - c['78'];
  c['71'] = c['69'];
  const T: Array<[string, string]> = [
    ['01', 'Base al 4 %'], ['03', 'Cuota al 4 %'], ['04', 'Base al 10 %'], ['06', 'Cuota al 10 %'], ['07', 'Base al 21 %'], ['09', 'Cuota al 21 %'],
    ['10', 'Compras a la UE: base'], ['11', 'Compras a la UE: cuota'], ['12', 'Inversión del sujeto pasivo (fuera de la UE): base'], ['13', 'Inversión del sujeto pasivo: cuota'],
    ['14', 'Modificación de bases (rectificativas)'], ['15', 'Modificación de cuotas (rectificativas)'], ['27', 'TOTAL IVA DEVENGADO'],
    ['28', 'IVA soportado corriente: base'], ['29', 'IVA soportado corriente: cuota'], ['30', 'Bienes de inversión: base'], ['31', 'Bienes de inversión: cuota'],
    ['36', 'Compras a la UE deducibles: base'], ['37', 'Compras a la UE deducibles: cuota'], ['38', 'Inversión comprada a la UE: base'], ['39', 'Inversión comprada a la UE: cuota'],
    ['40', 'Rectificación de deducciones: base'], ['41', 'Rectificación de deducciones: cuota'], ['45', 'TOTAL A DEDUCIR'], ['46', 'Resultado régimen general (27 − 45)'],
    ['59', 'Ventas a la UE'], ['120', 'Servicios fuera de España (no sujetos)'], ['110', 'A compensar de trimestres anteriores'], ['78', 'Compensado en este trimestre'], ['87', 'Queda por compensar'],
    ['69', 'Resultado de la autoliquidación'], ['71', 'RESULTADO'],
  ];
  const fijas = new Set(['27', '45', '46', '69', '71']);
  if (facturas.some(f => f.regimen === 'intracomunitaria')) avisos.push('Hay operaciones con la Unión Europea: este trimestre toca también el modelo 349.');
  if (c['71'] < 0) avisos.push('Sale a compensar: se arrastra al trimestre siguiente. En el 4.º trimestre se puede pedir la devolución.');
  return { modelo: '303', titulo: 'IVA trimestral', resultado: c['71'], casillas: T.filter(([n]) => fijas.has(n) || v(n)).map(([n, texto]) => ({ n, texto, valor: v(n) })), avisos };
}
/** What a 303 leaves to carry over: what was still pending plus this quarter's negative result. */
export const saldoACompensar = (m: Modelo) => (m.casillas.find(x => x.n === '87')?.valor || 0) + Math.max(0, -m.resultado);

export function modelo111(nominas: NominaFiscal[], facturas: FacturaFiscal[]): Modelo {
  const prof = facturas.filter(f => f.tipo === 'recibida' && f.retencion && f.retencion_tipo !== 'alquiler');
  const total = suma(nominas, n => n.irpf) + suma(prof, f => f.retencion);
  return { modelo: '111', titulo: 'Retenciones de nóminas y profesionales', resultado: total, avisos: !nominas.length && !prof.length ? ['No hay nóminas ni profesionales con retención en el trimestre.'] : [], casillas: [
    { n: '01', texto: 'Trabajadores', valor: nominas.length ? distintos(nominas.map(n => n.nif || n.trabajador)) : 0, unidades: true }, { n: '02', texto: 'Sueldos brutos', valor: suma(nominas, n => n.bruto) }, { n: '03', texto: 'Retenciones de sueldos', valor: suma(nominas, n => n.irpf) },
    { n: '07', texto: 'Profesionales', valor: prof.length ? distintos(prof.map(f => f.nif || f.nombre)) : 0, unidades: true }, { n: '08', texto: 'Importe de sus facturas (base)', valor: suma(prof, f => f.base) }, { n: '09', texto: 'Retenciones a profesionales', valor: suma(prof, f => f.retencion) },
    { n: '28', texto: 'Suma de retenciones', valor: total }, { n: '30', texto: 'RESULTADO A INGRESAR', valor: total },
  ] };
}
export function modelo115(facturas: FacturaFiscal[]): Modelo {
  const a = facturas.filter(f => f.tipo === 'recibida' && f.retencion && f.retencion_tipo === 'alquiler'), total = suma(a, f => f.retencion);
  return { modelo: '115', titulo: 'Retenciones de alquileres', resultado: total, avisos: [], casillas: [
    { n: '01', texto: 'Arrendadores', valor: a.length ? distintos(a.map(f => f.nif || f.nombre)) : 0, unidades: true }, { n: '02', texto: 'Base de las retenciones', valor: suma(a, f => f.base) }, { n: '03', texto: 'Retenciones', valor: total }, { n: '05', texto: 'RESULTADO A INGRESAR', valor: total },
  ] };
}
/** Interest paid to lenders resident in Spain. Boxes of the 2026 form: «Resto de rentas» in 02/05/08, totals in 03/06/09. */
export function modelo123(intereses: InteresFiscal[]): Modelo {
  const l = intereses.filter(i => i.residente && i.interes), base = suma(l, i => i.interes), ret = suma(l, i => i.retencion);
  return { modelo: '123', titulo: 'Retenciones de intereses de préstamos', resultado: ret, avisos: [], casillas: [
    { n: '02', texto: 'Número de rentas (resto de rentas)', valor: l.length, unidades: true }, { n: '05', texto: 'Intereses brutos pagados', valor: base }, { n: '08', texto: 'Retenciones practicadas', valor: ret },
    { n: '12', texto: 'Suma de retenciones', valor: ret }, { n: '14', texto: 'RESULTADO A INGRESAR', valor: ret },
  ] };
}
export function modelo216(intereses: InteresFiscal[]): Modelo {
  const l = intereses.filter(i => !i.residente && i.interes), con = l.filter(i => i.retencion), sin = l.filter(i => !i.retencion), ret = suma(con, i => i.retencion);
  return { modelo: '216', titulo: 'Retenciones a no residentes', resultado: ret, avisos: l.length ? ['Hay intereses pagados a personas que viven fuera de España: van aquí y no en el 123.'] : [], casillas: [
    { n: '01', texto: 'Rentas con retención', valor: con.length, unidades: true }, { n: '02', texto: 'Base', valor: suma(con, i => i.interes) }, { n: '03', texto: 'Retenciones', valor: ret },
    { n: '04', texto: 'Rentas sin retención', valor: sin.length, unidades: true }, { n: '05', texto: 'Base sin retención', valor: suma(sin, i => i.interes) }, { n: '07', texto: 'RESULTADO A INGRESAR', valor: ret },
  ] };
}
export function modelo349(facturas: FacturaFiscal[]): Modelo {
  const l = facturas.filter(f => f.regimen === 'intracomunitaria'), m = new Map<string, any>();
  for (const f of l) {
    const clave = f.tipo === 'emitida' ? (f.cuenta === '700' ? 'E' : 'S') : f.cuenta.startsWith('60') || esInversion(f.cuenta) ? 'A' : 'I', k = `${f.nif}|${clave}`;
    const x = m.get(k) || { 'NIF-IVA': f.nif || 'FALTA', Nombre: f.nombre || '', Clave: clave, Importe: 0 }; x.Importe += f.base; m.set(k, x);
  }
  return { modelo: '349', titulo: 'Operaciones con la Unión Europea', resultado: 0, avisos: l.some(f => !f.nif) ? ['Falta el número de IVA de algún proveedor o cliente de la UE.'] : [], casillas: [{ n: '01', texto: 'Operadores', valor: m.size, unidades: true }, { n: '02', texto: 'Importe total', valor: suma(l, f => f.base) }], filas: [...m.values()] };
}
/** Annual operations over 3.005,06 € with the same person, VAT included. Out: those already in 190/180 (withholding) and 349. */
export function modelo347(facturas: FacturaFiscal[]): Modelo {
  const m = new Map<string, any>();
  for (const f of facturas) {
    if (f.retencion || f.regimen === 'intracomunitaria' || f.regimen === 'extranjero') continue;
    const k = `${f.nif || f.nombre}|${f.tipo}`, x = m.get(k) || { NIF: f.nif || 'FALTA', Nombre: f.nombre || '', Clave: f.tipo === 'emitida' ? 'B (ventas)' : 'A (compras)', T1: 0, T2: 0, T3: 0, T4: 0, Total: 0 };
    const t = f.base + f.iva; x[`T${Math.floor((Number(f.fecha_iva.slice(5, 7)) - 1) / 3) + 1}`] += t; x.Total += t; m.set(k, x);
  }
  const filas = [...m.values()].filter(x => Math.abs(x.Total) > 300506);
  return { modelo: '347', titulo: 'Operaciones con terceros de más de 3.005,06 €', resultado: 0, avisos: filas.some(x => x.NIF === 'FALTA') ? ['Falta el NIF de alguno: sin él no se puede presentar.'] : [], casillas: [{ n: '01', texto: 'Personas y entidades', valor: filas.length, unidades: true }, { n: '02', texto: 'Importe total', valor: suma(filas, x => x.Total) }], filas };
}
export const modelo190 = (n: NominaFiscal[], f: FacturaFiscal[]): Modelo => {
  const m = new Map<string, any>(), meter = (nif: string | null | undefined, nombre: string | null, clave: string, p: number, r: number) => { const k = `${nif || nombre}|${clave}`, x = m.get(k) || { NIF: nif || 'FALTA', Nombre: nombre || '', Clave: clave, Percepciones: 0, Retenciones: 0 }; x.Percepciones += p; x.Retenciones += r; m.set(k, x); };
  n.forEach(x => meter(x.nif, x.trabajador, 'A (empleados)', x.bruto, x.irpf));
  f.filter(x => x.tipo === 'recibida' && x.retencion && x.retencion_tipo !== 'alquiler').forEach(x => meter(x.nif, x.nombre, 'G (profesionales)', x.base, x.retencion));
  return resumen('190', 'Resumen anual de nóminas y profesionales', [...m.values()]);
};
export const modelo180 = (f: FacturaFiscal[]) => porPersona('180', 'Resumen anual de alquileres', f.filter(x => x.tipo === 'recibida' && x.retencion && x.retencion_tipo === 'alquiler').map(x => ({ nif: x.nif, nombre: x.nombre || '', p: x.base, r: x.retencion })));
export const modelo193 = (i: InteresFiscal[]) => porPersona('193', 'Resumen anual de intereses pagados', i.filter(x => x.residente && x.interes).map(x => ({ nif: x.nif, nombre: x.nombre, p: x.interes, r: x.retencion })));
export const modelo296 = (i: InteresFiscal[]) => porPersona('296', 'Resumen anual de no residentes', i.filter(x => !x.residente && x.interes).map(x => ({ nif: x.nif, nombre: x.nombre, p: x.interes, r: x.retencion })));
function porPersona(modelo: string, titulo: string, l: Array<{ nif: string | null; nombre: string; p: number; r: number }>) {
  const m = new Map<string, any>();
  for (const x of l) { const k = x.nif || x.nombre, y = m.get(k) || { NIF: x.nif || 'FALTA', Nombre: x.nombre, Percepciones: 0, Retenciones: 0 }; y.Percepciones += x.p; y.Retenciones += x.r; m.set(k, y); }
  return resumen(modelo, titulo, [...m.values()]);
}
const resumen = (modelo: string, titulo: string, filas: any[]): Modelo => ({ modelo, titulo, resultado: 0, filas, avisos: filas.some(x => x.NIF === 'FALTA') ? ['Falta el NIF de alguna persona: sin él no se puede presentar.'] : [], casillas: [
  { n: '01', texto: 'Perceptores', valor: filas.length, unidades: true }, { n: '02', texto: 'Importe pagado', valor: suma(filas, x => x.Percepciones) }, { n: '03', texto: 'Retenciones', valor: suma(filas, x => x.Retenciones) },
] });
/** Yearly VAT summary: the four quarters added up. */
export function modelo390(facturas: FacturaFiscal[]): Modelo {
  const m = modelo303(facturas, 0), exentas = suma(facturas.filter(f => f.tipo === 'emitida' && f.regimen === 'exenta'), f => f.base);
  const quitar = new Set(['110', '78', '87', '69', '71']);
  return { modelo: '390', titulo: 'Resumen anual del IVA', resultado: 0, avisos: ['Las casillas del 390 tienen otra numeración: aquí se ven con la del 303, que es de donde salen. El formulario de Hacienda las recoge de tus 303 si los has presentado.'], casillas: [...m.casillas.filter(c => !quitar.has(c.n)), ...(exentas ? [{ n: '105', texto: 'Operaciones exentas sin derecho a deducción', valor: exentas }] : [])] };
}
/** Payment on account of Corporate Tax, option art. 40.2: 18 % of the tax due of the last return filed. */
export function modelo202(base: number): Modelo {
  const r = porcentaje(base, 18);
  return { modelo: '202', titulo: 'Pago a cuenta de Sociedades', resultado: r, avisos: base ? [] : ['Falta la base: es la cuota del último modelo 200 presentado. Se pone en Ajustes. Si fue cero, no hay que presentar el 202.'], casillas: [{ n: '01', texto: 'Base del pago fraccionado', valor: base }, { n: '03', texto: 'A INGRESAR (18 %)', valor: r }] };
}
/** Rates for an entity with a turnover under 1 M€ (Ley 7/2024, transitional): first 50.000 € / the rest. */
export const TIPOS_SOCIEDADES: Record<number, [number, number]> = { 2025: [21, 22], 2026: [19, 21], 2027: [17, 20] };
export function modelo200(anio: number, x: { ingresosEconomica: number; gastosEconomica: number; ingresosPropia: number; gastosPropia: number; pagosACuenta: number }): Modelo {
  const [t1, t2] = TIPOS_SOCIEDADES[anio] || TIPOS_SOCIEDADES[anio > 2027 ? 2027 : 2025];
  const base = x.ingresosEconomica - x.gastosEconomica, b = Math.max(0, base), cuota = porcentaje(Math.min(b, 5000000), t1) + porcentaje(Math.max(0, b - 5000000), t2);
  const ingresos = x.ingresosEconomica + x.ingresosPropia;
  const avisos = ['Es una estimación para saber por dónde va. El modelo 200 definitivo necesita revisar ajustes, amortizaciones y bases negativas de otros años: conviene que lo mire un asesor una vez al año.'];
  avisos.push(ingresos <= 7500000 && x.ingresosEconomica <= 200000 ? 'Con estos ingresos podría no haber obligación de presentarlo (menos de 75.000 € en total y de 2.000 € no exentos, todos con retención).' : 'Hay actividad económica, así que toca presentar el modelo 200.');
  return { modelo: '200', titulo: 'Impuesto sobre Sociedades (estimación)', resultado: cuota - x.pagosACuenta, avisos, casillas: [
    { n: 'A', texto: 'Ingresos de la actividad económica (no exentos)', valor: x.ingresosEconomica }, { n: 'B', texto: 'Gastos de la actividad económica', valor: x.gastosEconomica },
    { n: 'C', texto: 'Ingresos propios de la asociación (exentos: cuotas, donaciones)', valor: x.ingresosPropia }, { n: 'D', texto: 'Gastos de los fines propios', valor: x.gastosPropia },
    { n: 'E', texto: 'Base imponible estimada (A − B)', valor: base }, { n: 'F', texto: `Cuota estimada (${t1} % hasta 50.000 €, ${t2} % el resto)`, valor: cuota }, { n: 'G', texto: 'Retenciones y pagos a cuenta ya hechos', valor: x.pagosACuenta }, { n: 'H', texto: 'RESULTADO ESTIMADO', valor: cuota - x.pagosACuenta },
  ] };
}

// ── CALENDAR ────────────────────────────────────────────────────────────────
export type Periodo = '1T' | '2T' | '3T' | '4T' | '0A' | '1P' | '2P' | '3P';
export type Vencimiento = { modelo: string; ejercicio: number; periodo: Periodo; desde: string; hasta: string };
export const TITULOS: Record<string, string> = { 303: 'IVA trimestral', 390: 'Resumen anual del IVA', 111: 'Retenciones de nóminas y profesionales', 190: 'Resumen anual de nóminas y profesionales', 115: 'Retenciones de alquileres', 180: 'Resumen anual de alquileres', 123: 'Retenciones de intereses', 193: 'Resumen anual de intereses', 216: 'Retenciones a no residentes', 296: 'Resumen anual de no residentes', 349: 'Operaciones con la UE', 347: 'Operaciones con terceros', 202: 'Pago a cuenta de Sociedades', 200: 'Impuesto sobre Sociedades' };
/** The AEAT page each form is filed from. Seen on 2026-12-15; the rest go to the list of every form. */
const AYUDA = 'https://sede.agenciatributaria.gob.es/Sede/ayuda/consultas-informaticas/presentacion-declaraciones-ayuda-tecnica/modelo-';
export const paginaAeat = (m: string) => (['303', '390', '111', '115', '123', '216', '202'].includes(m) ? `${AYUDA}${m}.html`
  : m === '347' ? 'https://sede.agenciatributaria.gob.es/Sede/procedimientos/GI27.shtml' : m === '349' ? 'https://sede.agenciatributaria.gob.es/Sede/procedimientos/GI28.shtml'
  : 'https://sede.agenciatributaria.gob.es/Sede/presentar-consultar-declaraciones-modelo.html');
/** Everything due for a fiscal year. The fourth quarter and the summaries are filed in January of the next one. */
export function calendario(anio: number, modelos: string[]): Vencimiento[] {
  const s = new Set(modelos.map(String)), v: Vencimiento[] = [];
  const T: Periodo[] = ['1T', '2T', '3T', '4T'];
  for (const m of ['303', '111', '115', '123', '216', '349']) if (s.has(m)) T.forEach((periodo, i) => {
    const a = i === 3 ? anio + 1 : anio, mes = [3, 6, 9, 0][i], dia = i === 3 && (m === '303' || m === '349') ? 30 : 20;
    v.push({ modelo: m, ejercicio: anio, periodo, desde: iso(a, mes, 1), hasta: habil(iso(a, mes, dia)) });
  });
  const anual = (m: string, d: string, h: string) => { if (s.has(m)) v.push({ modelo: m, ejercicio: anio, periodo: '0A', desde: d, hasta: habil(h) }); };
  anual('390', iso(anio + 1, 0, 1), iso(anio + 1, 0, 30));
  for (const m of ['190', '180', '193', '296']) anual(m, iso(anio + 1, 0, 1), iso(anio + 1, 0, 31));
  anual('347', iso(anio + 1, 1, 1), iso(anio + 1, 2, 0));
  anual('200', iso(anio + 1, 6, 1), iso(anio + 1, 6, 25));
  if (s.has('202')) ([['1P', 3], ['2P', 9], ['3P', 11]] as Array<[Periodo, number]>).forEach(([periodo, mes]) => v.push({ modelo: '202', ejercicio: anio, periodo, desde: iso(anio, mes, 1), hasta: habil(iso(anio, mes, 20)) }));
  return v.sort((a, b) => a.hasta.localeCompare(b.hasta) || a.modelo.localeCompare(b.modelo));
}
