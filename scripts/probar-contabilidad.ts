// The calculations of humanity.wiki/contabilidad, without a database. Run: npx tsx scripts/probar-contabilidad.ts
// On 2026-12-15 these same functions were also run with the totals of the 303, 123 and 202 the association filed for the
// first quarter of 2026, and gave the same result to the cent. Those figures are NOT here: this repository is public.
import { aCentimos, numero } from '../src/utils/contabilidad/dinero';
import { habil, leerFecha, sumarMeses, trimestreDe, rangoTrimestre } from '../src/utils/contabilidad/fechas';
import { asientoBanco, asientoEmitida, asientoNomina, asientoRecibida, cuadra, nifValido, totales } from '../src/utils/contabilidad/facturas';
import { asientoAlta, asientoPago, cuadro, retencionDe } from '../src/utils/contabilidad/prestamos';
import * as I from '../src/utils/contabilidad/impuestos';
import { categoriaProbable, leerCsv, leerFilas, leerN43, proponer } from '../src/utils/contabilidad/extracto';
import { ahoraConHuso, huella, leerRespuesta, sobre, urlQr } from '../src/server/contabilidad/verifactu';

let mal = 0, n = 0;
const es = (que: string, a: unknown, b: unknown) => { n++; if (JSON.stringify(a) !== JSON.stringify(b)) { mal++; console.error(`✗ ${que}\n   sale ${JSON.stringify(a)}\n   debe ${JSON.stringify(b)}`); } };
const c = (t: string) => aCentimos(t)!;

// Money and dates
es('1.234,56', aCentimos('1.234,56'), 123456); es('1,234.56', aCentimos('1,234.56'), 123456); es('1.234 es mil', aCentimos('1.234'), 123400); es('-57.52', aCentimos(-57.52), -5752);
es('no es dinero', aCentimos('hola'), null); es('vacío', aCentimos(''), null); es('1.005', aCentimos(1.005), 101 - 0); es('formato', numero(-123456789), '-1.234.567,89');
es('excel', leerFecha(46298), '2026-10-03'); es('31/02', leerFecha('31/02/2027'), null); es('mes corto', sumarMeses('2027-01-31', 1), '2027-02-28');
es('sábado', habil('2027-01-30'), '2027-02-01'); es('trimestre', [trimestreDe('2027-03-31'), rangoTrimestre(2027, 4)], [1, ['2027-10-01', '2027-12-31']]);
es('CIF bueno', nifValido('G88040563'), true); es('CIF malo', nifValido('G88040564'), false); es('DNI', [nifValido('12345678Z'), nifValido('12345678A')], [true, false]);

// Invoices and entries
const t1 = totales([{ concepto: 'Pieza', cantidad: 1, precio: 5900, iva: 21 }], 'interior');
es('factura de 59 €', [t1.base, t1.iva, t1.total], [5900, 1239, 7139]);
const t2 = totales([{ concepto: 'a', cantidad: 3, precio: 3333, iva: 21 }, { concepto: 'b', cantidad: 1, precio: 1000, iva: 10 }], 'interior', 15);
es('varios tipos y retención', [t2.desglose, t2.retencion, t2.total], [[{ tipo: 21, base: 9999, cuota: 2100 }, { tipo: 10, base: 1000, cuota: 100 }], 1650, 11549]);
const asientos: any[] = [asientoEmitida({ ...t2, cuenta: '705' }), asientoEmitida({ base: -100, iva: -21, retencion: 0, total: -121, cuenta: '705' })];
for (const regimen of ['interior', 'intracomunitaria', 'extranjero', 'exenta', 'no_sujeta'] as const) for (const deducible of [100, 33, 0]) {
  const t = totales([{ concepto: 'x', cantidad: 1, precio: 5753, iva: 21 }], regimen, 7); asientos.push(asientoRecibida({ ...t, cuenta: '629', regimen, deducible }));
}
asientos.push(asientoBanco(-5752, '410'), asientoNomina({ bruto: 200000, irpf: 24000, ss_trabajador: 12960, ss_empresa: 63000 }), asientoAlta('recibido', '171', 100000), asientoPago('recibido', '171', { capital: 13567, interes: 6157, retencion: 1170, donado: 500 }), asientoPago('concedido', '252', { capital: 293664, interes: 78992, retencion: 0 }));
es('todos los asientos cuadran', asientos.map(cuadra), asientos.map(() => true));

// Loans
const total = (l: any[], k: string) => l.reduce((s, q) => s + q[k], 0);
es('10.000 € al 5 % en 5 años', total(cuadro({ principal: 1000000, interes: 5, inicio: '2023-03-13', meses: 60, cada: 1, metodo: 'francesa' }), 'interes'), 132274);
const h = cuadro({ principal: 1000000, interes: 6, inicio: '2025-12-01', meses: 48, cada: 3, metodo: 'francesa' });
es('cuota trimestral', [h[0].capital + h[0].interes, h[0].interes, h.length, h.at(-1)!.pendiente, total(h, 'capital')], [70765, 15000, 16, 0, 1000000]);
es('liquidación', [retencionDe(6157), 13567 + 6157 - retencionDe(6157)], [1170, 18554]);

// Tax forms
const f = (x: Partial<I.FacturaFiscal>): I.FacturaFiscal => ({ tipo: 'emitida', fecha_iva: '2026-02-01', regimen: 'interior', desglose: [], base: 0, iva: 0, total: 0, deducible: 100, cuenta: '705', retencion: 0, retencion_tipo: null, actividad: 'economica', nif: 'B1', nombre: 'X', ...x });
const venta = f({ desglose: [{ tipo: 21, base: 2000000, cuota: 420000 }], base: 2000000, iva: 420000 });
const compra = f({ tipo: 'recibida', cuenta: '629', desglose: [{ tipo: 21, base: 1000000, cuota: 210000 }], base: 1000000, iva: 210000 });
const v = (m: I.Modelo, k: string) => m.casillas.find(x => x.n === k)?.valor;
const m303 = I.modelo303([venta, compra]);
es('303', [v(m303, '07'), v(m303, '09'), v(m303, '27'), v(m303, '28'), v(m303, '45'), v(m303, '71')], [2000000, 420000, 420000, 1000000, 210000, 210000]);
es('202', I.modelo202(c('1.000,50')).resultado, c('180,09'));
const m123 = I.modelo123([1000, 2000, 333].map((interes, k) => ({ fecha: '2026-02-01', nombre: `p${k}`, nif: null, residente: k < 2, interes, retencion: retencionDe(interes) })));
es('123: solo residentes', [v(m123, '02'), v(m123, '05'), v(m123, '14')], [2, 3000, 570]);
es('303 a compensar', (() => { const m = I.modelo303([compra], 1000); return [m.resultado, v(m, '78') || 0, v(m, '87'), I.saldoACompensar(m)]; })(), [-210000, 0, 1000, 211000]);
es('303 compensa lo justo', (() => { const m = I.modelo303([venta], 600000); return [m.resultado, I.saldoACompensar(m)]; })(), [0, 600000 - 420000]);
es('compra a la UE: entra y sale', (() => { const m = I.modelo303([f({ tipo: 'recibida', regimen: 'intracomunitaria', cuenta: '629', base: 5752, desglose: [{ tipo: 0, base: 5752, cuota: 0 }] })]); return [v(m, '10'), v(m, '11'), v(m, '37'), m.resultado]; })(), [5752, 1208, 1208, 0]);
es('actividad propia: no deduce', I.modelo303([{ ...compra, deducible: 0 }]).resultado, 0);
es('347: solo por encima de 3.005,06', I.modelo347([f({ base: 250000, iva: 52500 }), f({ nif: 'B2', base: 248352, iva: 52154 })]).filas!.length, 1);
const cal = I.calendario(2026, ['303', '390', '111', '123', '202', '200', '347']);
es('calendario 2026', cal.filter(x => x.hasta >= '2026-12-15').map(x => `${x.modelo} ${x.periodo} ${x.hasta}`), ['202 3P 2026-12-21', '111 4T 2027-01-20', '123 4T 2027-01-20', '303 4T 2027-02-01', '390 0A 2027-02-01', '347 0A 2027-03-01', '200 0A 2027-07-26']);

// Bank statements
const caixa = leerFilas([['Movimientos de la cuenta ES00 2100 0000 0000 0000 9999 (CCC…)'], ['Importes expresados en euros'], ['Fecha', 'Fecha valor', 'Movimiento', 'Más datos', 'Importe', 'Saldo'],
  [46298, 46298, 'Hetzner Online Gm', '', -57.52, 7763.23], [46296, 46296, 'RECIBO', 'Recibos varios', -175.45, 7820.75], [46295, 46295, 'TRANSFER.', 'x', 4.57, 7996.2]]);
es('extracto de CaixaBank', [caixa.movimientos.length, caixa.movimientos[0].importe, caixa.iban4, caixa.cuadra, caixa.movimientos[1].concepto], [3, -5752, '9999', true, 'RECIBO · Recibos varios']);
es('saldo que no cuadra', leerFilas([['Fecha', 'Importe', 'Saldo'], ['01/01/2027', '10,00', '10,00'], ['02/01/2027', '5,00', '14,00']]).cuadra, false);
es('csv', leerFilas(leerCsv('Fecha;Concepto;Importe;Saldo\n02/01/2027;"Pago; luz";-1.234,50;100,00\n')).movimientos[0], { fecha: '2027-01-02', fecha_valor: null, concepto: 'Pago; luz', importe: -123450, saldo: 10000 });
const n43 = leerN43(['11' + '21000000' + '0000009999' + '270101' + '270131' + '2' + '00000000100000' + '978' + '3' + 'LFH'.padEnd(26), '22' + '    ' + '0000' + '270105' + '270105' + '02' + '007' + '1' + '00000000025000' + '0'.repeat(10) + 'REF'.padEnd(28), '2301' + 'RECIBO LUZ'.padEnd(76), '33' + '21000000' + '0000009999' + '00001' + '00000000025000' + '00000' + '00000000000000' + '2' + '00000000075000' + '978'].join('\n'));
es('norma 43', [n43.movimientos[0]?.importe, n43.movimientos[0]?.saldo, n43.movimientos[0]?.concepto, n43.cuadra], [-25000, 75000, 'REF RECIBO LUZ', true]);
es('emparejar', proponer({ importe: -5752, fecha: '2026-10-03', concepto: 'Hetzner Online Gm' }, [{ id: 'a', tipo: 'recibida', pendiente: 5752, fecha: '2026-10-02', nombre: 'Hetzner Online GmbH', numero: '0820' }, { id: 'b', tipo: 'recibida', pendiente: 5752, fecha: '2026-03-02', nombre: 'Otro', numero: '1' }, { id: 'c', tipo: 'emitida', pendiente: 5752, fecha: '2026-10-02', nombre: 'Hetzner', numero: '2' }]).map(p => [p.id, p.puntos]), [['a', 95], ['b', 40]]);
es('categoría', [categoriaProbable('TGSS COTIZACION', -1), categoriaProbable('COMPRA BAR', -1)], ['seguridad_social', null]);

// VERI*FACTU: the example the AEAT publishes with its hash algorithm
es('huella de ejemplo de la AEAT', huella({ nif: '89890001K', numero: '12345678/G33', fecha: '2024-01-01', tipo: 'F1', cuota: 1235, importe: 12345, anterior: '', generado: '2024-01-01T19:20:30+01:00' }), '3C464DAF61ACB827C65FDA19F352A4E3BDC2C640E9E9FC4CC058073F38F12F60');
es('hora con huso', [ahoraConHuso(new Date('2027-01-04T09:20:30.900Z')), ahoraConHuso(new Date('2027-07-04T09:20:30Z'))], ['2027-01-04T10:20:30+01:00', '2027-07-04T11:20:30+02:00']);
es('qr', urlQr(true, { nif: '89890001K', numero: '12345678&G33', fecha: '2024-09-01', importe: 24140 }), 'https://www2.agenciatributaria.gob.es/wlpl/TIKE-CONT/ValidarQR?nif=89890001K&numserie=12345678%26G33&fecha=01-09-2024&importe=241.40');
const xml = sobre({ nif: 'G88040563', numero: 'L27-0001', fecha: '2027-01-04', tipo: 'F1', cuota: 1239, importe: 7139, anterior: '', generado: '2027-01-04T10:20:30+01:00', nombre: 'A & B', huella: 'X', descripcion: '<b>', regimen: 'interior', desglose: t1.desglose, cliente: { nombre: 'C', nif: 'B1', pais: 'ES' }, instalacion: '1' });
es('xml escapado', [xml.includes('A &amp; B'), xml.includes('&lt;b&gt;'), xml.includes('<sf:PrimerRegistro>S')], [true, true, true]);
es('respuesta', leerRespuesta('<env><t:CSV>A-1</t:CSV><t:EstadoRegistro>Correcto</t:EstadoRegistro></env>'), { aceptada: true, estado: 'Correcto', csv: 'A-1', error: null });

console.log(mal ? `\n${mal} de ${n} comprobaciones fallan.` : `${n} comprobaciones, todas bien.`);
process.exit(mal ? 1 : 0);
