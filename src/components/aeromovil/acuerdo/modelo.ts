/**
 * «Acuerdo» — the development agreement for the first prototype (2026-12-12, meeting of Eugenio and María Roca:
 * «los requisitos para que Tony Mira … pueda construir un primer prototipo … catalogado como bicicleta … 250 vatios
 * nominales pero igual 1500 pico … una lista de cosas que queremos exigir al fabricante … un plan de financiación … una
 * parte al principio y otra parte durante y otra parte al final … fechas de inicio y de fin … acuerdo de propiedad
 * intelectual y comercial … libro abierto … con sliders para luego darle a exportar … equilibrado»).
 *
 * Pure: the terms (`Acuerdo`), their defaults, the money and the dates (`calcular`), how balanced they are (`equilibrio`)
 * and the document (`documento`, markdown sections for `homologacion/epac/exportar.ts`). `scripts/acuerdo.ts` runs it in Node.
 * The terms are stored in the Aeromóvil's private file (owner-only), key `CLAVE_ACUERDO`: they are a negotiation.
 */
import { EXIGENCIAS, GRUPOS_EXIGENCIA, type DatosDiseno } from './exigencias';

export const CLAVE_ACUERDO = 'acuerdo-prototipo';

export type ModeloPI = 'ingenieria' | 'copropiedad' | 'fabricante';
export type ManoObra = 'cerrada' | 'horas-con-tope';

export interface Acuerdo {
  // the parties
  ingenieria: string; ingenieriaRep: string; fabricante: string; fabricanteNif: string; lugar: string;
  // the vehicle asked for
  vehiculo: string; potPico: number; tension: 36 | 48 | 52; pesoMax: number; cargaUtil: number; autonomia: number; unidades: number;
  /** the requirements switched off (every requirement is in by default) */
  sinExigencia: string[];
  // dates
  inicio: string; semanas: number; holgura: number;
  // money
  materiales: number; margenMaterial: number; horas: number; eurHora: number; manoObra: ManoObra; contingencia: number; iva: number;
  anticipo: number; hitos: number; pctHitos: number; retencion: number;
  penalSemana: number; penalTope: number; bonusSemana: number; bonusTope: number;
  // acceptance and warranty
  diasAceptacion: number; mesesGarantia: number; diasSubsanar: number;
  // open book
  informeDias: number; topeSinAprobar: number;
  // intellectual and commercial property
  pi: ModeloPI; pctIngenieria: number; abierto: boolean; preferencia: boolean; anosPreferencia: number; royalty: number; anosRoyalty: number; confidencialidad: number;
  // exit
  preaviso: number; jurisdiccion: string;
  notas: string;
}

/** Monday after the meeting: a starting point, he moves it. */
export const ACUERDO_DEFECTO: Acuerdo = {
  ingenieria: 'Asociación Sociocultural Light for Humanity (Luz & Humanidad)', ingenieriaRep: 'Eugenio García-Calderón Huerta',
  fabricante: 'Tony Mira', fabricanteNif: '', lugar: 'Madrid',
  vehiculo: 'Aeromóvil bicicleta: cuadriciclo carenado de pedaleo asistido', potPico: 1500, tension: 48, pesoMax: 120, cargaUtil: 120, autonomia: 50, unidades: 1,
  sinExigencia: [],
  inicio: '2026-12-14', semanas: 16, holgura: 2,
  materiales: 6000, margenMaterial: 5, horas: 400, eurHora: 30, manoObra: 'cerrada', contingencia: 10, iva: 21,
  anticipo: 30, hitos: 3, pctHitos: 40, retencion: 5,
  penalSemana: 1, penalTope: 10, bonusSemana: 0.5, bonusTope: 5,
  diasAceptacion: 15, mesesGarantia: 12, diasSubsanar: 30,
  informeDias: 7, topeSinAprobar: 300,
  pi: 'ingenieria', pctIngenieria: 70, abierto: true, preferencia: true, anosPreferencia: 3, royalty: 3, anosRoyalty: 5, confidencialidad: 3,
  preaviso: 15, jurisdiccion: 'Madrid',
  notas: '',
};

/** A stored value over the defaults: a field added later still has its default. */
export const conDefecto = (g: Partial<Acuerdo> | null | undefined): Acuerdo => ({ ...ACUERDO_DEFECTO, ...(g ?? {}) });

/** The ranges of the sliders (the number box takes any value inside them). */
export const RANGO: Partial<Record<keyof Acuerdo, [number, number, number]>> = {
  potPico: [250, 2500, 50], pesoMax: [40, 300, 5], cargaUtil: [50, 300, 5], autonomia: [10, 200, 5], unidades: [1, 5, 1],
  semanas: [4, 52, 1], holgura: [0, 8, 1],
  materiales: [500, 40000, 100], margenMaterial: [0, 20, 1], horas: [40, 2000, 10], eurHora: [10, 80, 1], contingencia: [0, 30, 1], iva: [0, 21, 1],
  anticipo: [0, 60, 5], hitos: [1, 5, 1], pctHitos: [0, 80, 5], retencion: [0, 20, 5],
  penalSemana: [0, 5, 0.5], penalTope: [0, 30, 1], bonusSemana: [0, 5, 0.5], bonusTope: [0, 20, 1],
  diasAceptacion: [5, 60, 1], mesesGarantia: [0, 36, 1], diasSubsanar: [7, 90, 1],
  informeDias: [1, 30, 1], topeSinAprobar: [0, 3000, 50],
  pctIngenieria: [0, 100, 5], anosPreferencia: [0, 10, 1], royalty: [0, 10, 0.5], anosRoyalty: [0, 20, 1], confidencialidad: [0, 10, 1],
  preaviso: [0, 60, 5],
};

/** The milestones paid «during», by how many there are (in building order). */
export const HITOS: Record<number, string[]> = {
  1: ['Vehículo rodando: chasis, ruedas, frenos, motor y batería funcionando'],
  2: ['Chasis, dirección, ruedas y frenos montados', 'Motor, controlador, batería y carenado montados'],
  3: ['Chasis, dirección, ruedas y frenos montados', 'Motor, controlador y batería funcionando en el vehículo', 'Carenado e interior montados'],
  4: ['Chasis soldado y medido', 'Dirección, ruedas y frenos montados', 'Motor, controlador y batería funcionando en el vehículo', 'Carenado e interior montados'],
  5: ['Chasis soldado y medido', 'Dirección, ruedas y frenos montados', 'Motor, controlador y batería funcionando en el vehículo', 'Carenado e interior montados', 'Primeros 100 km de pruebas hechos'],
};

export interface Pago { cuando: string; condicion: string; fecha: string; pct: number; eur: number }
export interface Calculo {
  materialesFact: number; trabajo: number; base: number; contingenciaEur: number; tope: number; ivaEur: number; conIva: number;
  pctFinal: number; pagos: Pago[]; fin: string; finConHolgura: string; dias: number;
  penalMax: number; bonusMax: number; aviso: string[];
}

const DIA = 86400000;
export const sumarDias = (iso: string, d: number): string => {
  const t = Date.parse(`${iso}T12:00:00Z`);
  return isNaN(t) ? iso : new Date(t + Math.round(d) * DIA).toISOString().slice(0, 10);
};
export const fechaLarga = (iso: string) => { const t = Date.parse(`${iso}T12:00:00Z`); return isNaN(t) ? iso : new Date(t).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }); };
const red = (v: number) => Math.round(v);

export function calcular(a: Acuerdo): Calculo {
  const materialesFact = red(a.materiales * (1 + a.margenMaterial / 100)), trabajo = red(a.horas * a.eurHora);
  const base = materialesFact + trabajo, contingenciaEur = red(base * a.contingencia / 100), tope = base + contingenciaEur;
  const ivaEur = red(base * a.iva / 100), conIva = base + ivaEur;
  const pctFinal = Math.round((100 - a.anticipo - a.pctHitos - a.retencion) * 10) / 10;
  const dias = a.semanas * 7, fin = sumarDias(a.inicio, dias), finConHolgura = sumarDias(fin, a.holgura * 7);
  const nombres = HITOS[a.hitos] ?? HITOS[3];
  const pagos: Pago[] = [];
  if (a.anticipo > 0) pagos.push({ cuando: 'A la firma', condicion: 'Firma del acuerdo; sirve sobre todo para comprar los primeros materiales', fecha: a.inicio, pct: a.anticipo, eur: red(base * a.anticipo / 100) });
  if (a.pctHitos > 0) nombres.forEach((n, i) => pagos.push({ cuando: `Hito ${i + 1}`, condicion: `${n}, comprobado por la ingeniería (fotos, vídeo o visita)`, fecha: sumarDias(a.inicio, dias * (i + 1) / (nombres.length + 1)), pct: Math.round(a.pctHitos / nombres.length * 10) / 10, eur: red(base * a.pctHitos / nombres.length / 100) }));
  if (pctFinal > 0) pagos.push({ cuando: 'A la entrega', condicion: `Entrega del vehículo y de la documentación, y pruebas de aceptación superadas (plazo de ${a.diasAceptacion} días para hacerlas)`, fecha: sumarDias(fin, a.diasAceptacion), pct: pctFinal, eur: red(base * pctFinal / 100) });
  if (a.retencion > 0) pagos.push({ cuando: 'Fin de la garantía', condicion: `Retención de garantía: se paga al acabar los ${a.mesesGarantia} meses si no hay defectos pendientes`, fecha: sumarDias(fin, a.diasAceptacion + a.mesesGarantia * 30.4), pct: a.retencion, eur: red(base * a.retencion / 100) });
  // the euros add up to the base exactly: the rounding goes to the last payment
  const suma = pagos.reduce((s, p) => s + p.eur, 0);
  if (pagos.length && pctFinal >= 0) pagos[pagos.length - 1].eur += base - suma;
  const aviso: string[] = [];
  if (pctFinal < 0) aviso.push(`El anticipo, los hitos y la retención suman ${a.anticipo + a.pctHitos + a.retencion} %: más del 100 %. Baja alguno.`);
  if (pctFinal >= 0 && pctFinal < 10 && a.retencion < 10) aviso.push('Queda menos del 10 % para la entrega: casi no queda dinero que dependa de que el vehículo funcione.');
  if (a.anticipo / 100 * base < materialesFact * 0.3) aviso.push('El anticipo no llega al 30 % de los materiales: el fabricante tendría que adelantar de su bolsillo casi todas las compras.');
  if (a.anticipo > 50) aviso.push('Más de la mitad se paga antes de ver nada hecho.');
  return { materialesFact, trabajo, base, contingenciaEur, tope, ivaEur, conIva, pctFinal, pagos, fin, finConHolgura, dias, penalMax: red(base * a.penalTope / 100), bonusMax: red(base * a.bonusTope / 100), aviso };
}

// ── how balanced it is ──────────────────────────────────────────────────────────────────────────────────────────────
/** One factor: −1 (favours the maker) … +1 (favours the engineering side), with its weight and its reason. */
export interface Factor { id: string; nombre: string; valor: number; peso: number; porque: string }
const lim = (v: number) => Math.max(-1, Math.min(1, v));

/**
 * OUR heuristic, not a legal measure (the page says so): who carries more risk with these terms. Positive leans towards
 * the engineering side (Luz & Humanidad), negative towards the maker. The defaults sit near 0.
 */
export function equilibrio(a: Acuerdo, c = calcular(a)): { factores: Factor[]; total: number; veredicto: string } {
  const f: Factor[] = [];
  const pctAntes = a.anticipo, pctDespues = Math.max(0, c.pctFinal) + a.retencion;
  f.push({ id: 'dinero', nombre: 'Quién adelanta dinero', peso: 0.3, valor: lim((pctDespues - pctAntes) / 40),
    porque: `Antes de ver nada hecho, Luz & Humanidad paga el ${pctAntes} %; el fabricante cobra el ${pctDespues} % solo al entregar o al acabar la garantía.` });
  const pctMat = c.base ? c.materialesFact / c.base * 100 : 0;
  f.push({ id: 'materiales', nombre: 'Anticipo frente a materiales', peso: 0.15,
    valor: a.anticipo < pctMat * 0.5 ? 0.6 : a.anticipo > pctMat + 15 ? -0.6 : 0,
    porque: `Los materiales son el ${Math.round(pctMat)} % del precio y el anticipo el ${a.anticipo} %: ${a.anticipo < pctMat * 0.5 ? 'el fabricante compra con su dinero' : a.anticipo > pctMat + 15 ? 'el anticipo paga también trabajo que aún no está hecho' : 'el anticipo cubre más o menos las primeras compras'}.` });
  const pen = a.penalSemana > 0 && a.penalTope > 0, bon = a.bonusSemana > 0 && a.bonusTope > 0;
  f.push({ id: 'plazo', nombre: 'Penalización y premio por plazo', peso: 0.1, valor: pen && !bon ? 0.5 : bon && !pen ? -0.5 : pen && bon ? lim((a.penalTope - a.bonusTope) / 40) : 0,
    porque: pen && bon ? `Hay penalización (hasta el ${a.penalTope} %) y premio por adelantar (hasta el ${a.bonusTope} %).` : pen ? 'Hay penalización por retraso pero ningún premio por adelantar.' : bon ? 'Hay premio por adelantar pero ninguna penalización por retraso.' : 'Ni penalización ni premio.' });
  const piBase = a.pi === 'ingenieria' ? 0.6 : a.pi === 'fabricante' ? -0.6 : (a.pctIngenieria - 50) / 50 * 0.6;
  const compensa = Math.min(0.5, a.royalty * Math.min(a.anosRoyalty, 10) / 100) + (a.preferencia ? Math.min(0.3, a.anosPreferencia * 0.05) : 0);
  f.push({ id: 'pi', nombre: 'Propiedad intelectual y comercial', peso: 0.25, valor: lim(piBase - (a.pi === 'fabricante' ? -compensa : compensa)),
    porque: `${a.pi === 'ingenieria' ? 'Los resultados son de Luz & Humanidad' : a.pi === 'fabricante' ? 'Los resultados son del fabricante' : `Copropiedad: ${a.pctIngenieria} % Luz & Humanidad, ${100 - a.pctIngenieria} % el fabricante`}${a.royalty > 0 ? `; regalía del ${a.royalty} % durante ${a.anosRoyalty} años` : ''}${a.preferencia ? `; preferencia para fabricar la serie durante ${a.anosPreferencia} años` : ''}.` });
  f.push({ id: 'garantia', nombre: 'Garantía y retención', peso: 0.1, valor: lim((a.mesesGarantia - 12) / 12 * 0.5 + (a.retencion - 5) / 15 * 0.5),
    porque: `${a.mesesGarantia} meses de garantía y un ${a.retencion} % retenido hasta el final (lo habitual en un prototipo: 6–12 meses y 5–10 %).` });
  f.push({ id: 'libro', nombre: 'Libro abierto', peso: 0.1, valor: lim((a.margenMaterial === 0 ? 0.4 : a.margenMaterial > 10 ? -0.4 : 0) + (a.informeDias <= 3 ? 0.3 : 0) + (a.topeSinAprobar < 100 ? 0.2 : 0)),
    porque: `Materiales al coste ${a.margenMaterial ? `más un ${a.margenMaterial} % por gestionar las compras` : 'sin margen (el fabricante no gana nada por comprar)'}; un informe cada ${a.informeDias} días; compras de más de ${a.topeSinAprobar} € con aprobación previa.` });
  const total = Math.round(f.reduce((s, x) => s + x.valor * x.peso, 0) / f.reduce((s, x) => s + x.peso, 0) * 100);
  const veredicto = Math.abs(total) < 12 ? 'Equilibrado' : total > 0 ? (total < 35 ? 'Algo inclinado hacia Luz & Humanidad' : 'Inclinado hacia Luz & Humanidad') : (total > -35 ? 'Algo inclinado hacia el fabricante' : 'Inclinado hacia el fabricante');
  return { factores: f, total, veredicto };
}

// ── the document ────────────────────────────────────────────────────────────────────────────────────────────────────
export const eur = (v: number) => `${Math.round(v).toLocaleString('es-ES')} €`;
const pc = (v: number) => `${v.toLocaleString('es-ES', { maximumFractionDigits: 1 })} %`;
/** what goes into a markdown table cell or list item: no pipes, no line breaks */
const celda = (s: string) => s.replace(/\|/g, '/').replace(/\s*\n\s*/g, ' ').trim();
const o = (s: string, defecto: string) => celda(s) || defecto;

export function documento(a: Acuerdo, d: DatosDiseno, hoy: string): { titulo: string; subtitulo: string; aviso: string; secciones: { titulo: string; md: string }[]; pie: string } {
  const c = calcular(a), ing = o(a.ingenieria, 'LA INGENIERÍA'), fab = o(a.fabricante, 'EL FABRICANTE');
  const exig = EXIGENCIAS.filter(e => !a.sinExigencia.includes(e.id));
  const piTexto = a.pi === 'ingenieria'
    ? `Los resultados del proyecto (diseños, planos, archivos, moldes, útiles, software de configuración, documentación y el propio prototipo) son propiedad de **${ing}**, que paga su desarrollo.`
    : a.pi === 'fabricante'
      ? `Los resultados del proyecto son propiedad de **${fab}**. ${ing} recibe una licencia gratuita, perpetua y no exclusiva para usarlos, modificarlos y publicarlos.`
      : `Los resultados del proyecto son de las dos partes en copropiedad: **${pc(a.pctIngenieria)} ${ing}** y **${pc(100 - a.pctIngenieria)} ${fab}**. Ninguna puede ceder su parte ni dar licencias exclusivas sin el acuerdo escrito de la otra.`;
  const secciones = [
    { titulo: '1. Partes', md: `- **${ing}**, representada por ${o(a.ingenieriaRep, '[por completar: representante]')}, en adelante «la ingeniería».\n- **${fab}**${a.fabricanteNif ? `, NIF ${celda(a.fabricanteNif)}` : ', NIF [por completar: NIF del fabricante]'}, inventor y fabricante, en adelante «el fabricante».\n\nLas dos partes se reconocen capacidad para firmar este acuerdo de desarrollo.` },
    { titulo: '2. Objeto', md: `El fabricante diseña en detalle, construye, prueba y entrega **${a.unidades === 1 ? 'un prototipo funcional' : `${a.unidades} prototipos funcionales`}** de: ${o(a.vehiculo, 'el vehículo')}, a partir del diseño desarrollado por la ingeniería en la aplicación Aeromóvil de humanity.wiki${d.nombre ? ` («${celda(d.nombre)}»)` : ''}.\n\nEl vehículo debe poder clasificarse como **ciclo de pedales con pedaleo asistido (bicicleta, EPAC)**, para no necesitar homologación de vehículo de motor: motor de **250 W nominales continuos**, ayuda solo al pedalear y corte de la ayuda a **25 km/h**. La potencia de pico pedida es de **${a.potPico.toLocaleString('es-ES')} W**, siempre limitada por el controlador.` },
    { titulo: '3. Especificaciones y exigencias', md: GRUPOS_EXIGENCIA.map(g => { const xs = exig.filter(e => e.grupo === g.id); return xs.length ? `### ${g.nombre}\n${xs.map(e => `- ${celda(e.texto(a, d))}`).join('\n')}` : ''; }).filter(Boolean).join('\n\n') },
    { titulo: '4. Plazos', md: `- **Inicio:** ${fechaLarga(a.inicio)}.\n- **Entrega prevista:** ${fechaLarga(c.fin)} (${a.semanas} semanas).\n- **Margen sin penalización:** ${a.holgura} semanas, hasta el ${fechaLarga(c.finConHolgura)}.\n- Los retrasos causados por la ingeniería (cambios de diseño, pagos tarde, decisiones pendientes) o por fuerza mayor alargan el plazo lo mismo que duren, si el fabricante los avisa por escrito en cuanto los conozca.` },
    { titulo: '5. Precio', md: `| Concepto | Importe |\n|---|---|\n| Materiales y componentes (estimación, al coste real${a.margenMaterial ? ` + ${pc(a.margenMaterial)} de gestión` : ''}) | ${eur(c.materialesFact)} |\n| Trabajo del fabricante: ${a.horas.toLocaleString('es-ES')} h × ${eur(a.eurHora)} (${a.manoObra === 'cerrada' ? 'precio cerrado' : 'por horas reales, con este tope'}) | ${eur(c.trabajo)} |\n| **Precio del acuerdo (sin IVA)** | **${eur(c.base)}** |\n| IVA (${pc(a.iva)}) | ${eur(c.ivaEur)} |\n| **Total con IVA** | **${eur(c.conIva)}** |\n| Reserva para imprevistos (${pc(a.contingencia)}), solo con aprobación escrita de cada gasto | hasta ${eur(c.contingenciaEur)} |\n\nLos materiales se pagan **por lo que cuestan de verdad**, contra factura: si cuestan menos, se paga menos. Superar la estimación necesita aprobación escrita de la ingeniería antes de comprar.` },
    { titulo: '6. Forma de pago', md: `| Pago | Condición | Fecha prevista | % | Importe (sin IVA) |\n|---|---|---|---|---|\n${c.pagos.map(p => `| ${p.cuando} | ${celda(p.condicion)} | ${fechaLarga(p.fecha)} | ${pc(p.pct)} | ${eur(p.eur)} |`).join('\n')}\n| **Total** | | | **100 %** | **${eur(c.base)}** |\n\nCada pago se hace en los 10 días siguientes a cumplirse su condición y a recibir la factura. Las fechas son orientativas: lo que decide es la condición.` },
    { titulo: '7. Libro abierto', md: `- El fabricante comparte **todas las facturas** de materiales y componentes, con proveedor, precio y fecha, en una hoja común que la ingeniería puede ver en todo momento.\n- Apunta las **horas por tarea** cada semana.\n- Documenta **todas las técnicas y procesos** usados (materiales, temperaturas, tiempos, utillaje, proveedores, fotos y vídeo) de forma que otra persona pueda repetirlos.\n- Envía un informe de avance **cada ${a.informeDias} días**, con fotos.\n- Las compras de más de **${eur(a.topeSinAprobar)}** que no estén en la lista aprobada necesitan el visto bueno previo de la ingeniería.\n- La ingeniería puede visitar el taller avisando con 48 horas.` },
    { titulo: '8. Cambios', md: `Cualquier cambio sobre el diseño o las especificaciones se pide y se acepta **por escrito** (vale un correo), diciendo cuánto cambia el precio y el plazo. Sin ese escrito, no hay cambio de precio ni de plazo.` },
    { titulo: '9. Aceptación y garantía', md: `- Al entregar, la ingeniería tiene **${a.diasAceptacion} días** para hacer las pruebas de aceptación (las exigencias del punto 3). Si no dice nada en ese plazo, el vehículo se da por aceptado.\n- Lo que no pase las pruebas, el fabricante lo corrige en **${a.diasSubsanar} días** sin coste.\n- **Garantía:** ${a.mesesGarantia} meses desde la aceptación, sobre defectos de fabricación y montaje (no sobre el desgaste normal ni sobre lo que falle por el diseño de la ingeniería, si el fabricante avisó por escrito del riesgo).` },
    { titulo: '10. Plazo: penalización y premio', md: `- **Retraso** (después del margen de ${a.holgura} semanas): ${pc(a.penalSemana)} del precio por semana, con un máximo del ${pc(a.penalTope)} (${eur(c.penalMax)}). Se descuenta del pago de entrega.\n- **Adelanto:** ${a.bonusSemana > 0 && a.bonusTope > 0 ? `${pc(a.bonusSemana)} del precio por semana entregada antes, con un máximo del ${pc(a.bonusTope)} (${eur(c.bonusMax)}), si pasa las pruebas a la primera.` : 'no hay premio.'}` },
    { titulo: '11. Propiedad intelectual y explotación comercial', md: `- **Lo que cada uno trae:** lo que cada parte ya sabía, tenía o había inventado antes de este acuerdo sigue siendo suyo. Si un conocimiento previo del fabricante queda dentro del vehículo, la ingeniería recibe una licencia gratuita para usarlo en este vehículo y sus versiones.\n- **Lo que sale del proyecto:** ${piTexto}\n${a.abierto ? `- **Diseño abierto:** la ingeniería puede publicar los resultados como hardware abierto (por ejemplo con la licencia CERN-OHL-S), para que cualquiera pueda estudiarlos y mejorarlos. El fabricante acepta que su trabajo se publique con su nombre.\n` : ''}- **Reconocimiento:** el fabricante figura como constructor del prototipo en todo lo que se publique de él.\n${a.preferencia ? `- **Preferencia para fabricar:** durante **${a.anosPreferencia} años**, si la ingeniería encarga una serie, el fabricante tiene preferencia: puede igualar la mejor oferta en precio, plazo y calidad en 15 días.\n` : ''}${a.royalty > 0 ? `- **Regalía:** por cada unidad que la ingeniería venda o haga vender basada en este prototipo, el fabricante cobra el **${pc(a.royalty)} del precio de venta sin IVA**, durante **${a.anosRoyalty} años** desde la primera venta. Se liquida cada año con la lista de unidades vendidas.\n` : ''}- El fabricante no puede fabricar ni vender este vehículo ni copias parecidas a terceros sin el acuerdo escrito de la ingeniería.` },
    { titulo: '12. Confidencialidad', md: `Las dos partes guardan en secreto lo que la otra les cuente como confidencial durante **${a.confidencialidad} años**${a.abierto ? ', salvo lo que la ingeniería decida publicar como diseño abierto' : ''}.` },
    { titulo: '13. Si el proyecto se para', md: `- Cualquiera de las dos partes puede terminar el acuerdo avisando con **${a.preaviso} días**.\n- La ingeniería paga el trabajo hecho hasta ese día (por hitos y horas apuntadas) y los materiales comprados; el fabricante devuelve lo cobrado de más.\n- Todo lo construido, los materiales pagados, la documentación y los archivos se entregan a quien los ha pagado en 15 días.\n- Si una parte incumple algo importante y no lo arregla en 15 días desde que se lo piden por escrito, la otra puede terminar el acuerdo sin preaviso.` },
    { titulo: '14. Seguro y responsabilidad', md: `Mientras el vehículo esté en el taller, el fabricante responde de él y de lo que pase en sus instalaciones. Las pruebas en vía pública no se hacen sin el visto bueno de la ingeniería y sin seguro.` },
    { titulo: '15. Ley y conflictos', md: `Se aplica la ley española. Antes de ir al juzgado, las partes intentan una mediación durante 30 días. Si no se resuelve, deciden los juzgados de **${o(a.jurisdiccion, 'Madrid')}**.` },
    ...(a.notas.trim() ? [{ titulo: '16. Otros acuerdos', md: a.notas.trim() }] : []),
    { titulo: 'Firmas', md: `En ${o(a.lugar, '[lugar]')}, a ${hoy}.\n\n| Por la ingeniería | Por el fabricante |\n|---|---|\n| ${o(a.ingenieriaRep, '')} | ${fab} |\n| Firma: ______________________ | Firma: ______________________ |` },
  ];
  return {
    titulo: 'Acuerdo de desarrollo de un prototipo',
    subtitulo: `${ing} y ${fab} · ${o(a.vehiculo, 'vehículo')}`,
    aviso: 'Borrador generado con la herramienta «Acuerdo» del Aeromóvil (humanity.wiki). Es una base para negociar: revisadlo con un abogado antes de firmarlo.',
    secciones,
    pie: `Precio sin IVA ${eur(c.base)} · inicio ${fechaLarga(a.inicio)} · entrega ${fechaLarga(c.fin)}. Generado el ${hoy}.`,
  };
}
