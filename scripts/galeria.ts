/**
 * The components gallery (2026-11-30, `src/components/aeromovil/galeria/`): every part of every tab gets a card with the design's own
 * kg and €, every option an alternative card, and sorting keeps every card. Run: npx tsx scripts/galeria.ts — must end «Todo OK».
 */
import { ajustarCarenado, areas, calcular, crearModelo, PARAMETROS_TRICICLO } from '../src/components/aeromovil/geometria';
import { deDiseno } from '../src/components/aeromovil/Disenos';
import { PROPUESTA_BICI } from '../src/components/aeromovil/triciclo/propuestaBici';
import { costeProyecto } from '../src/components/aeromovil/precios/coste';
import { PESTANAS_CON_PARTES, partesDePestana, subsistema } from '../src/components/aeromovil/partes/subsistemas';
import { opcionesDe } from '../src/components/aeromovil/partes/opciones';
import { numerosActuales } from '../src/components/aeromovil/partes/numeros';
import { ORDENES, ordenar, tarjetaDeOpcion, tarjetaDeParte } from '../src/components/aeromovil/galeria/componentes';
import { elegidasDeParte } from '../src/components/aeromovil/galeria/Galeria';

const fallos: string[] = [];
const ok = (c: boolean, m: string) => { if (!c) fallos.push(m); };
for (const [nombre, crudo] of [['bicicleta', PROPUESTA_BICI], ['por defecto', PARAMETROS_TRICICLO]] as const) {
  const P = deDiseno(crudo as never), m = crearModelo(ajustarCarenado(P)), r = calcular(m, areas(m));
  const precios = costeProyecto(P, m, r)?.precios ?? null;
  let n = 0, kg = 0, eur = 0;
  for (const tab of PESTANAS_CON_PARTES) for (const S of partesDePestana(tab, P)) {
    const num = numerosActuales(S.id, precios), t = tarjetaDeParte(S, elegidasDeParte(S.id, P), num, {});
    n++; kg += t.kg ?? 0; eur += t.eur ?? 0;
    ok(t.kg === num.kg && t.eur === num.eur, `${nombre} · ${S.id}: la tarjeta no lleva el peso y el precio del diseño`);
    const alts = opcionesDe(S.id, P).map(o => tarjetaDeOpcion(o, subsistema(S.id), false, {}));
    ok(alts.length > 0, `${nombre} · ${S.id}: sin alternativas`);
    for (const o of ORDENES) ok(ordenar(alts, o.id).length === alts.length, `${nombre} · ${S.id}: ordenar por ${o.id} pierde tarjetas`);
  }
  console.log(`${nombre}: ${n} componentes, ${kg.toFixed(1)} kg, ${Math.round(eur)} €`);
}
console.log(`\n${fallos.length ? `${fallos.length} FALLOS:\n${fallos.map(x => ` ✗ ${x}`).join('\n')}` : 'Todo OK'}`);
process.exit(fallos.length ? 1 : 0);
