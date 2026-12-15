// Taxes, payslips and the books: what each form adds up to, filing it, and the reports.
import type { Express, Request, Response, RequestHandler } from 'express';
import { sql } from 'drizzle-orm';
import { BASE, quien } from './acceso.js';
import { abrir, ajustes, apuntar, asentar, Aviso, cerrar, deshacerAsiento, entero, filas, nuevoId, texto, una, type Ajustes } from './nucleo.js';
import * as I from '../../utils/contabilidad/impuestos.js';
import { anioDe, esFecha, hoy, rangoTrimestre, trimestreDe } from '../../utils/contabilidad/fechas.js';
import { asientoNomina, cuadra, limpiarNif, type Apunte } from '../../utils/contabilidad/facturas.js';
import { euros } from '../../utils/contabilidad/dinero.js';

type Ruta = (h: (req: Request, res: Response) => Promise<unknown>) => RequestHandler;
type Datos = { facturas: I.FacturaFiscal[]; nominas: I.NominaFiscal[]; intereses: I.InteresFiscal[]; presentados: any[] };
async function cargar(db: any, anio: number): Promise<Datos> {
  const d = `${anio}-01-01`, h = `${anio}-12-31`;
  const f = await filas(db, sql`SELECT tipo, fecha_iva, regimen, desglose, base, iva, total, deducible, cuenta, retencion, retencion_tipo, actividad, rectifica_id, contraparte FROM conta_facturas WHERE estado = 'registrada' AND archived_at IS NULL AND fecha_iva BETWEEN ${d} AND ${h}`);
  const n = await filas(db, sql`SELECT * FROM conta_nominas WHERE anulada_at IS NULL AND fecha BETWEEN ${d} AND ${h} ORDER BY fecha`);
  const i = await filas(db, sql`SELECT g.fecha, g.interes, g.retencion, p.nombre, p.privado, p.residente FROM conta_prestamo_pagos g JOIN conta_prestamos p ON p.id = g.prestamo_id WHERE g.anulado_at IS NULL AND p.sentido = 'recibido' AND g.fecha BETWEEN ${d} AND ${h}`);
  return {
    facturas: f.map(x => ({ ...x, nif: x.contraparte?.nif || null, nombre: x.contraparte?.nombre || null, rectificativa: !!x.rectifica_id || (x.tipo === 'recibida' && x.base < 0) })),
    nominas: n.map(x => ({ ...x, nif: abrir(x.nif) || null })), intereses: i.map(x => ({ ...x, nif: abrir(x.privado)?.nif || null })),
    presentados: await filas(db, sql`SELECT id, modelo, ejercicio, periodo, resultado, a_compensar, casillas, justificante, por, presentada_el FROM conta_presentaciones WHERE ejercicio BETWEEN ${anio - 1} AND ${anio}`),
  };
}
/** What was left to carry over when the quarter before this one was filed. */
function compensar(a: Ajustes, d: Datos, anio: number, t: number): number {
  const [pa, pt] = t === 1 ? [anio - 1, 4] : [anio, t - 1], p = d.presentados.find(x => x.modelo === '303' && x.ejercicio === pa && x.periodo === `${pt}T`);
  if (p) return p.a_compensar;
  const ini = anioDe(a.inicio), it = trimestreDe(a.inicio);
  if (anio === ini && t === it) return a.compensar_inicial;
  // The previous quarter is ours but not filed yet: what it would leave today.
  if (pa > ini || (pa === ini && pt >= it)) return pa === anio ? I.saldoACompensar(calcular(a, d, anio, '303', `${pt}T`)) : 0;
  return 0;
}
export function calcular(a: Ajustes, d: Datos, anio: number, modelo: string, periodo: string): I.Modelo {
  const t = /^[1-4]T$/.test(periodo) ? Number(periodo[0]) : 0, [x, y] = t ? rangoTrimestre(anio, t) : [`${anio}-01-01`, `${anio}-12-31`], en = (f: string) => f >= x && f <= y;
  const f = d.facturas.filter(z => en(z.fecha_iva)), n = d.nominas.filter(z => en(z.fecha)), i = d.intereses.filter(z => en(z.fecha));
  switch (modelo) {
    case '303': return I.modelo303(f, compensar(a, d, anio, t));
    case '390': return I.modelo390(f);
    case '111': return I.modelo111(n, f);
    case '190': return I.modelo190(n, f);
    case '115': return I.modelo115(f);
    case '180': return I.modelo180(f);
    case '123': return I.modelo123(i);
    case '193': return I.modelo193(i);
    case '216': return I.modelo216(i);
    case '296': return I.modelo296(i);
    case '349': return I.modelo349(f);
    case '347': return I.modelo347(f);
    case '202': return I.modelo202(a.base_202);
    default: throw new Aviso('Ese modelo no está en el programa.', 404);
  }
}
async function sociedades(db: any, a: Ajustes, d: Datos, anio: number): Promise<I.Modelo> {
  const s = await filas(db, sql`SELECT p.cuenta, sum(p.debe)::bigint AS debe, sum(p.haber)::bigint AS haber FROM conta_apuntes p JOIN conta_asientos s ON s.id = p.asiento_id WHERE EXTRACT(YEAR FROM s.fecha) = ${anio} AND s.origen NOT IN ('cierre', 'apertura') AND (p.cuenta LIKE '6%' OR p.cuenta LIKE '7%' OR p.cuenta = '473') GROUP BY 1`);
  const g = (p: string, no = '') => s.filter(x => x.cuenta.startsWith(p) && x.cuenta !== no).reduce((z, x) => z + x.debe - x.haber, 0);
  const eco = d.facturas.filter(f => f.actividad === 'economica'), ing = eco.filter(f => f.tipo === 'emitida').reduce((z, f) => z + f.base, 0);
  const gas = eco.filter(f => f.tipo === 'recibida' && f.cuenta.startsWith('6')).reduce((z, f) => z + f.base + f.iva - Math.round((f.iva * f.deducible) / 100), 0) + (a.nominas_economica ? d.nominas.reduce((z, n) => z + n.bruto + n.ss_empresa, 0) : 0);
  return I.modelo200(anio, { ingresosEconomica: ing, gastosEconomica: gas, ingresosPropia: -g('7') - ing, gastosPropia: g('6', '630') - gas, pagosACuenta: g('473') });
}

export function registrarImpuestos(app: Express, db: any, ruta: Ruta) {
  app.get(`${BASE}/impuestos`, ruta(async (req, res) => {
    const anio = Number(req.query.anio) || anioDe(hoy()), a = await ajustes(db), d = await cargar(db, anio);
    // A form the association does not usually file appears on its own as soon as the year has something for it.
    const hay = new Set(a.modelos);
    if (d.facturas.some(f => f.regimen === 'intracomunitaria')) hay.add('349');
    if (d.facturas.some(f => f.retencion && f.retencion_tipo === 'alquiler' && f.tipo === 'recibida')) { hay.add('115'); hay.add('180'); }
    if (d.intereses.some(i => !i.residente && i.interes)) { hay.add('216'); hay.add('296'); }
    if (d.intereses.some(i => i.residente && i.interes)) { hay.add('123'); hay.add('193'); }
    const l = [];
    for (const v of I.calendario(anio, [...hay])) {
      const p = d.presentados.find(x => x.modelo === v.modelo && x.ejercicio === v.ejercicio && x.periodo === v.periodo);
      l.push({ ...v, titulo: I.TITULOS[v.modelo], pagina: I.paginaAeat(v.modelo), presentado: p || null, calculo: v.modelo === '200' ? await sociedades(db, a, d, anio) : calcular(a, d, anio, v.modelo, v.periodo) });
    }
    res.json({ anio, hoy: hoy(), inicio: a.inicio, vencimientos: l, nominas: d.nominas });
  }));
  // «I have filed it»: the figures stay as they were that day, the quarter closes, and the VAT entry is made.
  app.post(`${BASE}/presentaciones`, ruta(async (req, res) => {
    const b = req.body || {}, anio = Number(b.ejercicio), modelo = String(b.modelo), periodo = String(b.periodo), a = await ajustes(db);
    const v = I.calendario(anio, [modelo]).find(x => x.periodo === periodo); if (!v) throw new Aviso('Ese modelo no existe en ese periodo.');
    if (!esFecha(b.presentada_el) || b.presentada_el > hoy()) throw new Aviso('Pon el día en que se presentó.');
    const fin = /T$/.test(periodo) ? rangoTrimestre(anio, Number(periodo[0]))[1] : periodo === '0A' ? `${anio}-12-31` : v.desde;
    if (hoy() <= fin && periodo !== '0A' && /T$/.test(periodo)) throw new Aviso('Ese trimestre todavía no ha terminado.');
    const nuestro = fin >= a.inicio, manual = b.resultado !== undefined && b.resultado !== null;
    await db.transaction(async (tx: any) => {
      const d = await cargar(tx, anio), m = modelo === '200' ? await sociedades(tx, a, d, anio) : calcular(a, d, anio, modelo, periodo);
      const resultado = manual ? entero(b.resultado, 'Resultado') : m.resultado, c = (n: string) => m.casillas.find(x => x.n === n)?.valor || 0;
      const aComp = modelo !== '303' ? 0 : manual ? Math.max(0, -resultado) : I.saldoACompensar(m);
      if (modelo === '303' && nuestro && manual && resultado !== m.resultado) throw new Aviso(`Aquí sale ${euros(m.resultado)} y has escrito ${euros(resultado)}. Para cerrar el trimestre tienen que coincidir: falta o sobra alguna factura.`);
      const id = nuevoId('PS');
      let apuntes: Apunte[] = [];
      if (modelo === '303' && nuestro) { const dif = c('46'); const l: Array<[string, number]> = [['477', c('27')], ['472', -c('45')], ['4700', dif >= 0 ? -c('78') : -dif], ['4750', dif >= 0 ? -c('71') : 0]]; apuntes = l.filter(x => x[1]).map(([cuenta, n]) => (n > 0 ? { cuenta, debe: n, haber: 0 } : { cuenta, debe: 0, haber: -n })); }
      const as = await asentar(tx, req, { fecha: fin, concepto: `Liquidación del IVA ${periodo} ${anio}`, origen: 'impuesto', origen_id: id, apuntes });
      const r = await tx.execute(sql`INSERT INTO conta_presentaciones (id, modelo, ejercicio, periodo, resultado, a_compensar, casillas, justificante, por, presentada_el, asiento_id, created_by) VALUES (${id}, ${modelo}, ${anio}, ${periodo}, ${resultado}, ${aComp}, ${JSON.stringify(nuestro ? m.casillas : [])}::jsonb, ${texto(b.justificante, 60) || null}, ${b.por === 'asesoria' ? 'asesoria' : 'nosotros'}, ${b.presentada_el}, ${as}, ${quien(req)}) ON CONFLICT (modelo, ejercicio, periodo) DO NOTHING RETURNING id`);
      if (!r.rows.length) throw new Aviso('Ese modelo ya está marcado como presentado.', 409);
      await apuntar(tx, req, 'marcar presentado', `${modelo} ${periodo} ${anio}`);
    });
    res.json({ ok: true });
  }));
  app.delete(`${BASE}/presentaciones/:id`, ruta(async (req, res) => {
    await db.transaction(async (tx: any) => {
      const p = await una(tx, sql`SELECT * FROM conta_presentaciones WHERE id = ${String(req.params.id)}`); if (!p) throw new Aviso('No la encuentro.', 404);
      if (p.modelo === '303' && (await una(tx, sql`SELECT 1 AS x FROM conta_presentaciones WHERE modelo = '303' AND (ejercicio, periodo) > (${p.ejercicio}, ${p.periodo})`))) throw new Aviso('Hay un trimestre posterior ya presentado: reabre primero ese.');
      await deshacerAsiento(tx, req, p.asiento_id); await tx.execute(sql`DELETE FROM conta_presentaciones WHERE id = ${p.id}`); await apuntar(tx, req, 'reabrir', `${p.modelo} ${p.periodo} ${p.ejercicio}`);
    });
    res.json({ ok: true });
  }));

  app.post(`${BASE}/nominas`, ruta(async (req, res) => {
    const b = req.body || {}, n = { bruto: entero(b.bruto, 'Bruto', 1), irpf: entero(b.irpf || 0, 'IRPF', 0), ss_trabajador: entero(b.ss_trabajador || 0, 'Seguridad Social del trabajador', 0), ss_empresa: entero(b.ss_empresa || 0, 'Seguridad Social de la asociación', 0) }, quien = texto(b.trabajador, 160);
    if (!quien) throw new Aviso('Falta el nombre.'); if (!esFecha(b.fecha)) throw new Aviso('Falta la fecha.'); if (n.irpf + n.ss_trabajador > n.bruto) throw new Aviso('Los descuentos no pueden superar el bruto.');
    await db.transaction(async (tx: any) => {
      if (await una(tx, sql`SELECT 1 AS x FROM conta_presentaciones WHERE modelo = '111' AND ejercicio = ${anioDe(b.fecha)} AND periodo = ${`${trimestreDe(b.fecha)}T`}`)) throw new Aviso('El modelo 111 de ese trimestre ya está presentado.');
      const id = nuevoId('NM'), as = await asentar(tx, req, { fecha: b.fecha, concepto: `Nómina de ${quien}`, origen: 'nomina', origen_id: id, apuntes: asientoNomina(n) });
      await tx.execute(sql`INSERT INTO conta_nominas (id, fecha, trabajador, nif, bruto, irpf, ss_trabajador, ss_empresa, asiento_id) VALUES (${id}, ${b.fecha}, ${quien}, ${JSON.stringify(cerrar(limpiarNif(texto(b.nif, 40))))}::jsonb, ${n.bruto}, ${n.irpf}, ${n.ss_trabajador}, ${n.ss_empresa}, ${as})`);
    });
    res.json({ ok: true });
  }));
  app.delete(`${BASE}/nominas/:id`, ruta(async (req, res) => {
    await db.transaction(async (tx: any) => {
      const n = await una(tx, sql`SELECT * FROM conta_nominas WHERE id = ${String(req.params.id)} AND anulada_at IS NULL`); if (!n) throw new Aviso('No la encuentro.', 404);
      if (await una(tx, sql`SELECT 1 AS x FROM conta_presentaciones WHERE modelo = '111' AND ejercicio = ${anioDe(n.fecha)} AND periodo = ${`${trimestreDe(n.fecha)}T`}`)) throw new Aviso('El modelo 111 de ese trimestre ya está presentado.');
      await deshacerAsiento(tx, req, n.asiento_id); await tx.execute(sql`UPDATE conta_nominas SET anulada_at = now() WHERE id = ${n.id}`);
    });
    res.json({ ok: true });
  }));

  // ── BOOKS ──
  app.get(`${BASE}/libros`, ruta(async (req, res) => {
    const anio = Number(req.query.anio) || anioDe(hoy());
    const diario = await filas(db, sql`SELECT s.id, s.numero::int AS n, s.fecha, s.concepto, s.origen, s.anula_id, EXISTS (SELECT 1 FROM conta_asientos x WHERE x.anula_id = s.id) AS anulado,
      (SELECT json_agg(json_build_object('cuenta', p.cuenta, 'debe', p.debe, 'haber', p.haber) ORDER BY p.id) FROM conta_apuntes p WHERE p.asiento_id = s.id) AS apuntes
      FROM conta_asientos s WHERE EXTRACT(YEAR FROM s.fecha) = ${anio} ORDER BY s.fecha, s.numero`);
    // Balance accounts (1–5) carry on from earlier years; income and expenses (6–7) start at zero each year, and what
    // earlier years left is shown as «resultados de años anteriores» until somebody posts its entry.
    const saldos = await filas(db, sql`SELECT p.cuenta, c.nombre, sum(CASE WHEN EXTRACT(YEAR FROM s.fecha) = ${anio} THEN p.debe ELSE 0 END)::bigint AS debe, sum(CASE WHEN EXTRACT(YEAR FROM s.fecha) = ${anio} THEN p.haber ELSE 0 END)::bigint AS haber, sum(p.debe - p.haber)::bigint AS saldo
      FROM conta_apuntes p JOIN conta_asientos s ON s.id = p.asiento_id JOIN conta_cuentas c ON c.codigo = p.cuenta WHERE EXTRACT(YEAR FROM s.fecha) <= ${anio} GROUP BY 1, 2 ORDER BY 1`);
    const cuentas = saldos.map(x => (/^[67]/.test(x.cuenta) ? { ...x, saldo: x.debe - x.haber } : x)).filter(x => x.debe || x.haber || x.saldo);
    const anteriores = -saldos.filter(x => /^[67]/.test(x.cuenta)).reduce((z, x) => z + x.saldo - (x.debe - x.haber), 0);
    res.json({ anio, diario, cuentas, anteriores });
  }));
  app.post(`${BASE}/asientos`, ruta(async (req, res) => {
    const b = req.body || {}, l = (Array.isArray(b.apuntes) ? b.apuntes : []).slice(0, 400).map((x: any) => ({ cuenta: texto(x?.cuenta, 12).replace(/\D/g, ''), nombre: texto(x?.nombre, 160), debe: entero(x?.debe || 0, 'Debe', 0), haber: entero(x?.haber || 0, 'Haber', 0) })).filter((x: any) => x.cuenta && (x.debe || x.haber));
    if (!esFecha(b.fecha)) throw new Aviso('Falta la fecha.'); if (!texto(b.concepto)) throw new Aviso('Falta el concepto.'); if (l.length < 2) throw new Aviso('Un asiento necesita al menos dos líneas.');
    if (!cuadra(l)) { const dif = l.reduce((z: number, x: any) => z + x.debe - x.haber, 0); throw new Aviso(`No cuadra: el ${dif > 0 ? 'debe' : 'haber'} tiene ${euros(Math.abs(dif))} de más.`); }
    await db.transaction(async (tx: any) => {
      for (const x of l) { if (!/^[1-9]\d{1,9}$/.test(x.cuenta)) throw new Aviso(`«${x.cuenta}» no es una cuenta.`); await tx.execute(sql`INSERT INTO conta_cuentas (codigo, nombre) VALUES (${x.cuenta}, ${x.nombre || `Cuenta ${x.cuenta}`}) ON CONFLICT (codigo) DO NOTHING`); }
      const origen = ['apertura', 'cierre'].includes(b.origen) ? b.origen : 'manual';
      if (origen === 'apertura' && (await una(tx, sql`SELECT 1 AS x FROM conta_asientos s WHERE s.origen = 'apertura' AND s.anula_id IS NULL AND NOT EXISTS (SELECT 1 FROM conta_asientos z WHERE z.anula_id = s.id)`))) throw new Aviso('Ya hay un asiento de apertura. Anúlalo antes de subir otro.', 409);
      await asentar(tx, req, { fecha: b.fecha, concepto: texto(b.concepto), origen, apuntes: l }); await apuntar(tx, req, 'asiento manual', texto(b.concepto, 120));
    });
    res.json({ ok: true });
  }));
  app.post(`${BASE}/asientos/:id/anular`, ruta(async (req, res) => {
    const s = await una(db, sql`SELECT origen, anula_id FROM conta_asientos WHERE id = ${String(req.params.id)}`); if (!s) throw new Aviso('No lo encuentro.', 404);
    if (!['manual', 'apertura', 'cierre'].includes(s.origen) || s.anula_id) throw new Aviso('Este asiento lo hizo el programa: se deshace desde la factura, el banco, el préstamo, la nómina o el impuesto del que viene.');
    await db.transaction(async (tx: any) => { await deshacerAsiento(tx, req, String(req.params.id)); await apuntar(tx, req, 'anular asiento', String(req.params.id)); }); res.json({ ok: true });
  }));
}
