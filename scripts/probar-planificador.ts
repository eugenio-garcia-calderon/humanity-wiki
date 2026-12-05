// Checks the engine of the Planificador económico de proyectos (src/components/planificador/modelo.ts).
// Run: npx tsx scripts/probar-planificador.ts
import { contrato } from '../src/components/bloquesDatos/prestamo/contrato';
import { calcular, limpiarPlan, planNuevo, activoNuevo, ingresoNuevo, gastoNuevo, partidaNueva, rondaNueva, tir, ingresoEn, planParaInversores, plazoTexto, nivelRiesgo, inversionNueva, moverPartida, interesPlan, configPrestamoDeRonda, sumarMeses, mesesEntre, ESTACIONALIDAD_PLANA, type Plan } from '../src/components/planificador/modelo';

let fallos = 0, pasan = 0;
const cerca = (a: number, b: number, tol = 0.01) => Math.abs(a - b) <= tol;
function ok(cond: boolean, que: string, detalle = '') { if (cond) pasan++; else { fallos++; console.error(`✗ ${que} ${detalle}`); } }

// Dates
ok(sumarMeses('2027-11', 3) === '2028-02', 'sumarMeses cruza el año');
ok(mesesEntre('2027-01', '2028-01') === 12, 'mesesEntre');

// 1. Occupancy: 20 places × 31 days × 50 % × 30 € in January
const i1 = ingresoNuevo('2027-01', 'ocupacion', 'Albergue');
if (i1.modelo.tipo === 'ocupacion') { i1.modelo.plazas = 20; i1.modelo.precio = 30; i1.modelo.ocupacion = [50]; i1.modelo.estacionalidad = [...ESTACIONALIDAD_PLANA]; i1.modelo.subidaPrecio = 0; }
ok(cerca(ingresoEn(i1, '2027-01'), 9300), 'ocupación: enero', String(ingresoEn(i1, '2027-01')));
ok(ingresoEn(i1, '2026-12') === 0, 'ocupación: antes de empezar, cero');
// Occupancy can never pass 100 %
if (i1.modelo.tipo === 'ocupacion') { i1.modelo.ocupacion = [90]; i1.modelo.estacionalidad = [3, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]; }
ok(cerca(ingresoEn(i1, '2027-01'), 20 * 31 * 1 * 30), 'ocupación: tope del 100 %', String(ingresoEn(i1, '2027-01')));

// 2. Fixed income with 10 % yearly growth
const i2 = ingresoNuevo('2027-01', 'fijo');
if (i2.modelo.tipo === 'fijo') { i2.modelo.mensual = 1000; i2.modelo.crecimiento = 10; }
ok(cerca(ingresoEn(i2, '2027-12'), 1000) && cerca(ingresoEn(i2, '2028-01'), 1100), 'fijo con crecimiento anual');

// 3. A plan: one asset, a building investment, an expense with a step, an existing debt, a round
const p: Plan = planNuevo('Prueba', '2027-01');
p.proyecto.anos = 3; p.proyecto.impuesto = 25; p.proyecto.cajaInicial = 0;
const a = activoNuevo('Albergue', 'edificacion');
a.partidas.push(partidaNueva('2027-01', 'Acceso por carretera', 30000));
const ing = ingresoNuevo('2027-01', 'fijo'); if (ing.modelo.tipo === 'fijo') { ing.modelo.mensual = 5000; ing.modelo.crecimiento = 0; }
a.ingresos.push(ing);
const g = gastoNuevo('2027-01', 'Gestión'); g.mensual = 1000; g.pasos = [{ desde: '2027-07', mensual: 2000 }];
a.gastos.push(g);
p.activos.push(a);
p.deudas.push({ id: 'd1', acreedor: 'Banco', concepto: 'Préstamo', capital: 12000, interes: 0, cuota: 1000, inicio: '2027-01', vencimiento: '2028-12', garantia: '' });
const r = rondaNueva('2027-01'); r.importe = 50000; r.intereses = [6]; r.plazoMeses = 24; p.rondas.push(r);
const R = calcular(p);
ok(R.meses[6].gastosActivos === 2000 && R.meses[5].gastosActivos === 1000, 'gasto con escalón en julio');
ok(cerca(R.anos[0].amortizacion, 30000 / 396 * 11), 'amortización: 11 meses del primer año', String(R.anos[0].amortizacion));
ok(cerca(R.anos[0].devolucionCapital, 12000), 'deuda: 12 cuotas de 1.000 sin interés', String(R.anos[0].devolucionCapital));
ok(cerca(R.anos[0].intereses, 11 * 250), 'ronda: intereses devengados el primer año', String(R.anos[0].intereses));
ok(cerca(R.anos[2].devolucionCapital, 50000) && cerca(R.anos[2].interesesPagados, 6000), 'ronda: capital e intereses al vencimiento (mes 24)', `${R.anos[2].devolucionCapital} ${R.anos[2].interesesPagados}`);
ok(cerca(R.anos[0].entradaFinanciacion, 50000), 'la ronda entra; la deuda que ya existía no');
ok(R.deudaHoy === 12000, 'deuda de hoy');
ok(cerca(R.anos[0].ingresos, 60000) && cerca(R.anos[0].gastosActivos, 6 * 1000 + 6 * 2000), 'ingresos y gastos del primer año');
ok(cerca(R.inversionTotal, 30000), 'inversión total');
const y1 = R.anos[0];
ok(cerca(y1.bai, y1.ebitda - y1.amortizacion - y1.intereses) && cerca(y1.impuesto, Math.max(0, y1.bai) * 0.25), 'BAI e impuesto');

// 4. Losses carried forward
const q = planNuevo('Pérdidas', '2027-01'); q.proyecto.anos = 2; q.proyecto.impuesto = 25;
const b = activoNuevo('Negocio', 'terreno');
const gi = gastoNuevo('2027-01', 'Arranque'); gi.mensual = 100 / 12; gi.fin = '2027-12'; b.gastos.push(gi);
const ii = ingresoNuevo('2028-01', 'fijo'); if (ii.modelo.tipo === 'fijo') { ii.modelo.mensual = 300 / 12; ii.modelo.crecimiento = 0; } b.ingresos.push(ii);
q.activos.push(b);
const Q = calcular(q);
ok(cerca(Q.anos[0].impuesto, 0) && cerca(Q.anos[1].impuesto, 50), 'pérdidas compensadas', `${Q.anos[0].impuesto} ${Q.anos[1].impuesto}`);

// 5. IRR
ok(cerca(tir([-100, 110]) ?? NaN, 10, 0.001), 'TIR de -100, +110 = 10 %');
ok(tir([100, 100]) === null, 'sin inversión no hay TIR');

// 6. Cleaning
const sucio = limpiarPlan({ proyecto: { nombre: 'x'.repeat(500), anos: 99, inicio: 'mañana', portada: 'javascript:alert(1)' }, activos: [{ tipo: 'nave', partidas: [{ importe: 'mucho' }] }], hackeo: true });
ok(sucio.proyecto.nombre.length === 140 && sucio.proyecto.anos === 30 && sucio.proyecto.portada === null, 'limpieza del proyecto');
ok(sucio.activos[0].tipo === 'otro' && sucio.activos[0].partidas[0].importe === 0, 'limpieza de activos');
ok(!('hackeo' in sucio), 'las claves desconocidas no pasan');
ok(JSON.stringify(limpiarPlan(JSON.parse(JSON.stringify(p)))) === JSON.stringify(limpiarPlan(p)), 'limpiar es estable');

// 7. What investors see
const conBorrador = limpiarPlan(JSON.parse(JSON.stringify(p)));
const borrador = rondaNueva('2027-03', 2); borrador.iban = 'ES9121000418450200051332'; borrador.garantias = ['Hipoteca']; conBorrador.rondas.push(borrador);
conBorrador.tareas.push({ id: 't1', titulo: 'Interna', descripcion: '', activoId: null, objetivoId: null, partidaId: null, responsable: null, colaboradores: [], inicio: '2027-01-01', fin: '2027-01-02', estado: 'pendiente' });
const inv = planParaInversores(conBorrador);
const rb = inv.rondas.find(x => x.id === borrador.id);
ok(!inv.tareas.length && inv.deudas.every(d => d.acreedor === ''), 'el dossier no lleva tareas ni acreedores');
ok(!!rb && rb.iban === '' && !rb.garantias.length && rb.nombre === 'Financiación prevista', 'una ronda en borrador llega sin sus condiciones');
ok(cerca(calcular(inv).anos.at(-1)!.cajaFinal, calcular(conBorrador).anos.at(-1)!.cajaFinal), 'la caja del dossier es la del plan');
borrador.enPlan = false;
ok(!planParaInversores(conBorrador).rondas.some(x => x.id === borrador.id), 'una ronda en borrador fuera del plan no llega');

// 7b. Risks: internal unless chosen one by one
const conRiesgos = limpiarPlan({ ...JSON.parse(JSON.stringify(p)), riesgos: [
  { id: 'r1', titulo: 'Licencia', solucion: 'Pedirla ya', impacto: 'Abrir un año tarde', enDossier: true, responsable: 'h1', descripcion: 'nota interna' },
  { id: 'r2', titulo: 'Socio que se va', solucion: 'Pacto de socios', impacto: 'Sin gerente' },
  { id: 'r3', titulo: 'Sí en texto', enDossier: 'true', probabilidad: 'altisimo' },
] });
const rInv = planParaInversores(conRiesgos).riesgos;
ok(rInv.length === 1 && rInv[0].id === 'r1' && rInv[0].responsable === null && rInv[0].descripcion === '', 'al dossier solo llegan los riesgos marcados, sin responsable ni notas', JSON.stringify(rInv));
ok(conRiesgos.riesgos[2].enDossier === false && conRiesgos.riesgos[2].probabilidad === 'medio', 'un riesgo sin un sí claro se queda dentro');
ok(nivelRiesgo({ probabilidad: 'alto', gravedad: 'medio' }) === 'alto' && nivelRiesgo({ probabilidad: 'bajo', gravedad: 'alto' }) === 'medio' && nivelRiesgo({ probabilidad: 'bajo', gravedad: 'bajo' }) === 'bajo', 'nivel de un riesgo');
ok(Array.isArray(limpiarPlan({}).riesgos) && limpiarPlan({}).riesgos.length === 0, 'un plan antiguo tiene la lista de riesgos vacía');

// 7c. Independent investments
const conGenerales = limpiarPlan(JSON.parse(JSON.stringify(p)));
const rAntes = calcular(conGenerales);
const gen = inversionNueva(conGenerales.proyecto.inicio, 'Estudio de viabilidad', 12000); gen.proveedor = 'Consultora'; gen.notas = 'interna'; gen.vidaUtil = 4;
conGenerales.inversiones.push(gen);
const rDespues = calcular(conGenerales);
ok(cerca(rDespues.inversionTotal - rAntes.inversionTotal, 12000), 'una inversión independiente suma a la inversión total');
ok(cerca(rDespues.anos[0].inversion - rAntes.anos[0].inversion, 12000) && cerca(rDespues.anos[1].amortizacion - rAntes.anos[1].amortizacion, 3000), 'sale de la caja en su mes y se amortiza en su vida útil', `${rDespues.anos[1].amortizacion - rAntes.anos[1].amortizacion}`);
ok(rDespues.activos.every((a, i) => cerca(a.inversion, rAntes.activos[i].inversion)), 'no cambia la inversión de ningún activo');
const invGen = planParaInversores(conGenerales).inversiones[0];
ok(invGen.proveedor === '' && invGen.notas === '' && invGen.importe === 12000, 'al dossier llega sin proveedor ni notas');
const tareaGen = { id: 'tg', titulo: '', descripcion: '', activoId: null, objetivoId: null, partidaId: gen.id, responsable: null, colaboradores: [], inicio: '2027-01-01', fin: '2027-01-01', estado: 'pendiente' as const };
conGenerales.tareas.push(tareaGen);
const destino = conGenerales.activos[0].id;
moverPartida(conGenerales, gen.id, destino);
ok(conGenerales.inversiones.length === 0 && conGenerales.activos[0].partidas.some(x => x.id === gen.id) && conGenerales.tareas.find(t => t.id === 'tg')!.activoId === destino, 'mover a un activo: la partida y su tarea van con él');
moverPartida(conGenerales, gen.id, null);
ok(conGenerales.inversiones[0]?.id === gen.id && conGenerales.inversiones[0].vidaUtil === conGenerales.activos[0].vidaUtil && !conGenerales.activos[0].partidas.some(x => x.id === gen.id), 'y de vuelta al proyecto, con la vida útil del activo');
ok(limpiarPlan({}).inversiones.length === 0, 'un plan antiguo no tiene inversiones independientes');

// 7d. Rounds: interest options, rewards, membership
const viejo = limpiarPlan({ rondas: [{ id: 'rv', nombre: 'Antigua', importe: 10000, interes: 4, plazoMeses: 12, importeMin: 500 }] }).rondas[0];
ok(viejo.intereses.length === 1 && viejo.intereses[0] === 4 && viejo.socios.activo === false && viejo.importeMin === 500, 'una ronda guardada antes conserva su interés y no se hace de socios sola', JSON.stringify(viejo.intereses));
const nueva = rondaNueva('2027-01');
ok(nueva.importeMin === 3000 && nueva.intereses.join() === '0,2' && nueva.socios.activo && nueva.socios.descuento === 10, 'una ronda nueva: mínimo 3.000 €, 0 % o 2 %, socios con 10 %');
ok(interesPlan({ intereses: [0, 2] }) === 2, 'las cifras del plan usan el interés más alto ofrecido');
const conR = limpiarPlan(JSON.parse(JSON.stringify(p))); const rr = conR.rondas[0];
rr.recompensas = [{ nombre: 'Noche en el albergue', descripcion: '', valor: 50, unidad: 'por noche' }, { nombre: '', descripcion: '', valor: 10, unidad: 'x' }];
rr.socios = { activo: true, cuota: 60, descuento: 10 };
const cfgR = configPrestamoDeRonda(rr, conR);
ok(cfgR.recompensas.length === 1 && cfgR.socios.activo && cfgR.socios.descuento === 10, 'el contrato de la ronda lleva las recompensas válidas y la condición de socio');
const textoR = contrato(cfgR, { importe: 3000, interes: 0, plazo: 24 }).map(x => x.titulo + ' ' + x.parrafos.join(' ')).join(' ');
ok(textoR.includes('Canje voluntario') && textoR.includes('50 € por noche') && textoR.includes('descuento del 10 %') && textoR.includes('(60 €)'), 'y lo dice con sus cifras');

// 8. Payback in words
ok(plazoTexto(2.4) === '2 años y 5 meses' && plazoTexto(0.999) === '1 año' && plazoTexto(null) === 'Más allá del plan', 'plazo de recuperación en palabras', `${plazoTexto(2.4)} | ${plazoTexto(0.999)}`);

console.log(`${pasan} comprobaciones bien, ${fallos} mal`);
process.exit(fallos ? 1 : 0);
