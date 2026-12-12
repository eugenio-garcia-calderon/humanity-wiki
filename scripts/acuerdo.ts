// npx tsx scripts/acuerdo.ts — the «Acuerdo» tab's pure maths and document (src/components/aeromovil/acuerdo/).
// Prints the default agreement's payments and balance, and must end «Todo OK».
import { EXIGENCIAS, GRUPOS_EXIGENCIA } from '../src/components/aeromovil/acuerdo/exigencias';
import { ACUERDO_DEFECTO, HITOS, RANGO, calcular, conDefecto, documento, equilibrio, type Acuerdo } from '../src/components/aeromovil/acuerdo/modelo';
import { paginaHtml } from '../src/components/aeromovil/homologacion/epac/exportar';

let fallos = 0;
const ok = (c: boolean, m: string) => { if (!c) { fallos++; console.log('FALLA:', m); } };
const D = { nombre: 'Vehículo de producción (bicicleta)', kgVacio: 98, materiales: 7400, manoObra: 11200 };

// catalogue
const ids = EXIGENCIAS.map(e => e.id);
ok(new Set(ids).size === ids.length, 'ids de exigencias repetidos');
ok(EXIGENCIAS.every(e => GRUPOS_EXIGENCIA.some(g => g.id === e.grupo)), 'exigencia con grupo desconocido');
ok(GRUPOS_EXIGENCIA.every(g => EXIGENCIAS.some(e => e.grupo === g.id)), 'grupo sin exigencias');
ok(EXIGENCIAS.every(e => e.texto(ACUERDO_DEFECTO, D).length > 10 && !/undefined|NaN/.test(e.texto(ACUERDO_DEFECTO, D))), 'exigencia con texto vacío o roto');
for (const n of [1, 2, 3, 4, 5]) ok(HITOS[n]?.length === n, `HITOS[${n}] no tiene ${n} nombres`);
for (const [k, r] of Object.entries(RANGO)) { const v = (ACUERDO_DEFECTO as unknown as Record<string, number>)[k]; ok(typeof v === 'number' && r![0] <= v && v <= r![1], `el valor de partida de ${k} (${v}) está fuera de su deslizador`); }

// money and dates, over many combinations
const casos: Partial<Acuerdo>[] = [{}, { anticipo: 0 }, { pctHitos: 0 }, { retencion: 0 }, { hitos: 1 }, { hitos: 5, pctHitos: 55, anticipo: 20, retencion: 5 }, { materiales: 12345, horas: 333, eurHora: 27, margenMaterial: 7 }, { semanas: 52, inicio: '2027-02-27' }];
for (const x of casos) {
  const a = conDefecto(x), c = calcular(a);
  ok(c.pagos.reduce((s, p) => s + p.eur, 0) === c.base, `los pagos no suman el precio (${JSON.stringify(x)})`);
  ok(Math.abs(c.pagos.reduce((s, p) => s + p.pct, 0) - 100) < 0.6, `los porcentajes no suman 100 (${JSON.stringify(x)})`);
  ok(c.pagos.every((p, i) => i === 0 || p.fecha >= c.pagos[i - 1].fecha), `pagos fuera de orden (${JSON.stringify(x)})`);
  ok(c.pagos.filter(p => p.cuando.startsWith('Hito')).length === (a.pctHitos > 0 ? a.hitos : 0), `número de hitos (${JSON.stringify(x)})`);
  const e = equilibrio(a, c); ok(Math.abs(e.total) <= 100 && e.factores.length === 6, 'equilibrio fuera de rango');
  const d = documento(a, D, '12 de diciembre de 2026');
  const html = paginaHtml(d, true);
  ok(!/undefined|NaN|\[object/.test(html), `el documento tiene «undefined», «NaN» u objetos (${JSON.stringify(x)})`);
}
ok(calcular(conDefecto({ anticipo: 50, pctHitos: 50, retencion: 10 })).aviso.length > 0, 'más del 100 % no avisa');
ok(Math.abs(equilibrio(ACUERDO_DEFECTO).total) < 12, `los valores de partida no salen equilibrados (${equilibrio(ACUERDO_DEFECTO).total})`);
ok(equilibrio(conDefecto({ anticipo: 0, pctHitos: 20, retencion: 20, pi: 'ingenieria', royalty: 0, preferencia: false, bonusSemana: 0 })).total > 25, 'unas condiciones duras para el fabricante no se inclinan hacia Luz & Humanidad');
ok(equilibrio(conDefecto({ anticipo: 60, pctHitos: 40, retencion: 0, pi: 'fabricante', penalSemana: 0 })).total < -25, 'unas condiciones duras para la ingeniería no se inclinan hacia el fabricante');
// a switched-off requirement leaves the document; a typed note cannot break the markup
const sin = documento(conDefecto({ sinExigencia: ['porCable'], notas: '<script>x</script> | celda' }), D, 'hoy');
ok(!sin.secciones.find(s => s.titulo.startsWith('3.'))!.md.includes('pedaleo por cable'), 'una exigencia desmarcada sigue en el documento');
ok(!paginaHtml(sin).includes('<script>x'), 'las notas no se escapan');

const c = calcular(ACUERDO_DEFECTO), e = equilibrio(ACUERDO_DEFECTO, c);
console.log(`Precio ${c.base} € sin IVA (${c.conIva} € con IVA); entrega ${c.fin}; equilibrio ${e.total} (${e.veredicto})`);
for (const p of c.pagos) console.log(`  ${p.fecha}  ${p.cuando.padEnd(18)} ${String(p.pct).padStart(5)} %  ${p.eur} €`);
console.log(fallos ? `${fallos} fallos` : 'Todo OK');
process.exit(fallos ? 1 : 0);
