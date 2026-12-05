// ============================================================================
// PLANIFICADOR ECONÓMICO DE PROYECTOS — EL MODELO Y EL MOTOR (2026-12-05, Eugenio)
// ============================================================================
// «Una aplicación web para crear un plan financiero… un proyecto tiene diferentes activos; cada activo tiene una
// inversión en euros (partidas, con quién se hace, si el presupuesto está cerrado, cuándo), y una línea de ingresos
// (por ejemplo, en el albergue una tasa de ocupación, para sacar ingresos mensuales y anuales); gastos fijos del
// espacio y gastos variables de cada activo que crecen según avanza; deudas actuales; financiación… y un resumen
// financiero que lo agrega todo.»
//
// This file is the plan: its shape (what is stored, in the page's `config.plan`), its cleaning (the server runs every
// save through `limpiarPlan`, so nothing else reaches the database) and the engine that turns it into months, years
// and the figures an investor asks for. No React, no browser, no Node: the screens, the investor dossier and the
// server import it, so a number is computed one way only. `scripts/probar-planificador.ts` checks the engine.
//
// CONVENTIONS
//  · Money in euros, as numbers. Rates in %, as numbers (5 = 5 %).
//  · A month is 'YYYY-MM'; a day is 'YYYY-MM-DD'. The plan runs `anos` years from `proyecto.inicio`.
//  · Growth is yearly and counts from the start of each line, not from the start of the plan.
//  · What the engine assumes is written where the screen shows the result (Resumen → «Cómo se calcula»).

import { limpiarConfig, type ConfigPrestamo, type Recompensa, type Socios } from '../bloquesDatos/prestamo/contrato';
export type { Recompensa, Socios };

export const VERSION_PLAN = 1;
/** How the tool names itself in the contracts it prepares (`prestamo/contrato.ts`, mode `directo`). */
export const PLATAFORMA = 'Planificador económico de proyectos de Luz & Humanidad';

export type Mes = string;   // 'YYYY-MM'
export type Dia = string;   // 'YYYY-MM-DD'

export type TipoActivo = 'terreno' | 'edificacion' | 'negocio' | 'equipamiento' | 'vehiculo' | 'otro';
export const TIPOS_ACTIVO: Record<TipoActivo, { nombre: string; vidaUtil: number }> = {
  terreno: { nombre: 'Terreno', vidaUtil: 0 },
  edificacion: { nombre: 'Edificación', vidaUtil: 33 },
  negocio: { nombre: 'Actividad o negocio', vidaUtil: 10 },
  equipamiento: { nombre: 'Equipamiento', vidaUtil: 10 },
  vehiculo: { nombre: 'Vehículo', vidaUtil: 6 },
  otro: { nombre: 'Otro', vidaUtil: 10 },
};

export type EstadoPresupuesto = 'por_pedir' | 'pedido' | 'recibido' | 'aceptado' | 'pagado';
export const ESTADOS_PRESUPUESTO: Record<EstadoPresupuesto, string> = {
  por_pedir: 'Por pedir', pedido: 'Pedido', recibido: 'Recibido', aceptado: 'Aceptado', pagado: 'Pagado',
};

/** A budget line: one concrete investment of an asset. */
export type Partida = {
  id: string; concepto: string; importe: number; mes: Mes;
  proveedor: string; estado: EstadoPresupuesto; notas: string;
};
/**
 * An investment of the whole project, tied to no asset (Eugenio, 2026-12-05: «inversiones que puedan ser
 * independientes»): studies, licences, the brand, the website… With no asset to borrow it from, it carries its own
 * useful life (0 = not depreciated, like a deposit).
 */
export type InversionGeneral = Partida & { vidaUtil: number };
/** Default useful life of an independent investment: intangibles (studies, licences, software) are usually 3–10. */
export const VIDA_UTIL_GENERAL = 5;

export type ModeloIngreso =
  /** A fixed amount per month (a rent, a fee). */
  | { tipo: 'fijo'; mensual: number; crecimiento: number }
  /** Places × nights × occupancy × price (a hostel, rooms, plots…). Occupancy by year, the last one stays. */
  | { tipo: 'ocupacion'; plazas: number; precio: number; ocupacion: number[]; estacionalidad: number[]; subidaPrecio: number }
  /** Units sold per month × price (meals, visits, products…). */
  | { tipo: 'unidades'; unidades: number; precio: number; crecimientoUnidades: number; subidaPrecio: number };

export type Ingreso = { id: string; nombre: string; inicio: Mes; fin: Mes | null; modelo: ModeloIngreso };

/** An expense: fixed per month (with optional steps, e.g. a salary that grows with the business) or a % of income. */
export type Gasto = {
  id: string; concepto: string; inicio: Mes; fin: Mes | null;
  modo: 'fijo' | 'porcentaje';
  mensual: number; crecimiento: number;
  /** % of the asset's income (asset expense) or of all income (project expense). */
  porcentaje: number;
  /** From a month on, the monthly amount becomes this (the manager who goes full time…). */
  pasos: { desde: Mes; mensual: number }[];
};

export type Activo = {
  id: string; nombre: string; tipo: TipoActivo; descripcion: string; imagen: string | null;
  /** What the asset is worth today, in €, as the owners value it. */
  valoracion: number;
  /** Years over which its investment is depreciated; 0 = not depreciated (land). */
  vidaUtil: number;
  ubicacion: string;
  partidas: Partida[]; ingresos: Ingreso[]; gastos: Gasto[];
};

export type Deuda = {
  id: string; acreedor: string; concepto: string;
  /** Outstanding capital at `inicio` (today for a debt that already exists). */
  capital: number; interes: number;
  /** Monthly payment including interest; 0 = only interest, all the capital at maturity. */
  cuota: number;
  /** For an existing debt, the plan's start; a later month = a new loan that will come in then. */
  inicio: Mes; vencimiento: Mes; garantia: string;
};

export type Clausula = { titulo: string; texto: string };
export type EstadoRonda = 'borrador' | 'abierta' | 'cerrada';
/** A financing round: what is asked, on which terms, and how investors sign (the `prestamo` block, see server). */
export type Ronda = {
  id: string; nombre: string; importe: number;
  /**
   * The annual interest rates the lender chooses from when signing (Eugenio, 2026-12-05: «darle la opción de invertir
   * al 0 % o al 2 %»). The plan's figures use the highest one (`interesPlan`): the prudent assumption.
   */
  intereses: number[];
  plazoMeses: number; inicio: Mes;
  destino: string; importeMin: number; importeMax: number;
  /** Services a lender may take instead of part of the capital, at a fixed value per use (contract clause). */
  recompensas: Recompensa[];
  /** Lenders become members of the entity while the loan lasts: no annual fee, a discount (contract clause). */
  socios: Socios;
  garantias: string[]; clausulas: Clausula[];
  iban: string; titularCuenta: string; correoAvisos: string;
  /** Counted in the projections (the money comes in at `inicio`, returns with its interest at maturity). */
  enPlan: boolean;
  estado: EstadoRonda;
  /** The owner says a lawyer has read this contract. Without it the round cannot open. */
  revisadoJuridico: boolean;
  /** The id of its `prestamo` block in the dossier page. Stable, so signatures keep pointing at it. */
  bloqueId: string;
};

export type EstadoTarea = 'pendiente' | 'en_curso' | 'hecha';
export const ESTADOS_TAREA: Record<EstadoTarea, string> = { pendiente: 'Pendiente', en_curso: 'En curso', hecha: 'Hecha' };
export type Objetivo = { id: string; titulo: string; descripcion: string; activoId: string | null; logrado: boolean };
export type Tarea = {
  id: string; titulo: string; descripcion: string;
  activoId: string | null; objetivoId: string | null; partidaId: string | null;
  responsable: string | null; colaboradores: string[];
  inicio: Dia; fin: Dia; estado: EstadoTarea;
};
export type Persona = { id: string; nombre: string; email: string; rol: string };

export type Entidad = { nombre: string; nif: string; domicilio: string; representante: string; correo: string };

/** How likely or how serious a risk is. Three steps: enough to sort and colour them, few enough to agree on. */
export type Nivel = 'bajo' | 'medio' | 'alto';
export const NIVELES: Record<Nivel, string> = { bajo: 'Bajo', medio: 'Medio', alto: 'Alto' };
/** The same levels for «probabilidad» and «gravedad», which are feminine in Spanish. */
export const NIVELES_F: Record<Nivel, string> = { bajo: 'Baja', medio: 'Media', alto: 'Alta' };
export type EstadoRiesgo = 'abierto' | 'en_marcha' | 'resuelto';
export const ESTADOS_RIESGO: Record<EstadoRiesgo, string> = { abierto: 'Abierto', en_marcha: 'Solución en marcha', resuelto: 'Resuelto' };
/**
 * A risk of the project (Eugenio, 2026-12-05): «los riesgos, cómo se van a solucionar y cuál sería el impacto si no se
 * soluciona… que no aparezca en el informe al inversor de momento, aunque con un botón se pueda elegir riesgo a riesgo».
 * Private by default: only `enDossier` ones reach investors (`planParaInversores`), never with who is responsible or
 * the internal notes (`descripcion`).
 */
export type Riesgo = {
  id: string; titulo: string; descripcion: string;
  /** How it is going to be solved or reduced. */
  solucion: string;
  /** What happens if it is not solved. */
  impacto: string;
  probabilidad: Nivel; gravedad: Nivel; estado: EstadoRiesgo;
  responsable: string | null; activoId: string | null;
  enDossier: boolean;
};
/** Probability × severity on a 1–9 scale (1–3 each): what the list is sorted by and what its colour says. */
export const puntuacionRiesgo = (r: Pick<Riesgo, 'probabilidad' | 'gravedad'>) => ({ bajo: 1, medio: 2, alto: 3 }[r.probabilidad] * { bajo: 1, medio: 2, alto: 3 }[r.gravedad]);
export const nivelRiesgo = (r: Pick<Riesgo, 'probabilidad' | 'gravedad'>): Nivel => { const x = puntuacionRiesgo(r); return x >= 6 ? 'alto' : x >= 3 ? 'medio' : 'bajo'; };
export function riesgoNuevo(titulo = ''): Riesgo {
  return { id: nuevoId('rg'), titulo, descripcion: '', solucion: '', impacto: '', probabilidad: 'medio', gravedad: 'medio', estado: 'abierto', responsable: null, activoId: null, enDossier: false };
}

export type Plan = {
  v: number;
  proyecto: {
    nombre: string; descripcion: string; portada: string | null; ubicacion: string;
    inicio: Mes; anos: number;
    /** Corporate tax on positive profit, % (losses carried forward). */
    impuesto: number;
    /** Rate to discount future flows (VAN), %. */
    descuento: number;
    cajaInicial: number;
    entidad: Entidad;
  };
  activos: Activo[];
  /** Investments of the whole project, tied to no asset. */
  inversiones: InversionGeneral[];
  gastosFijos: Gasto[];
  deudas: Deuda[];
  rondas: Ronda[];
  objetivos: Objetivo[];
  tareas: Tarea[];
  personas: Persona[];
  /** The risk register. Internal unless a risk says `enDossier`. */
  riesgos: Riesgo[];
  dossier: {
    publicado: boolean; paginaId: string | null;
    titular: string; presentacion: string; equipo: string; riesgos: string; contacto: string;
    /** Show each asset's budget lines (concept and amount; never supplier or notes). */
    partidas: boolean;
  };
  cuestionarioHecho: boolean;
};

// ── Ids, dates ───────────────────────────────────────────────────────────────

export const nuevoId = (p = 'x') => `${p}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

export function mesActual(d = new Date()): Mes {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}
export function hoy(d = new Date()): Dia {
  return `${mesActual(d)}-${String(d.getDate()).padStart(2, '0')}`;
}
const RE_MES = /^(\d{4})-(0[1-9]|1[0-2])$/;
const RE_DIA = /^(\d{4})-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
export const esMes = (v: unknown): v is Mes => typeof v === 'string' && RE_MES.test(v);
export const esDia = (v: unknown): v is Dia => typeof v === 'string' && RE_DIA.test(v);
/** Months between two 'YYYY-MM' (b − a). */
export function mesesEntre(a: Mes, b: Mes): number {
  const [ya, ma] = a.split('-').map(Number), [yb, mb] = b.split('-').map(Number);
  return (yb - ya) * 12 + (mb - ma);
}
export function sumarMeses(m: Mes, n: number): Mes {
  const [y, mm] = m.split('-').map(Number);
  const t = y * 12 + (mm - 1) + n;
  return `${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, '0')}`;
}
const diasDelMes = (m: Mes) => { const [y, mm] = m.split('-').map(Number); return new Date(y, mm, 0).getDate(); };
const MESES_CORTOS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
export const MESES_LARGOS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
export const nombreMes = (m: Mes, largo = false) => {
  const [y, mm] = m.split('-').map(Number);
  return `${(largo ? MESES_LARGOS : MESES_CORTOS)[mm - 1]} ${y}`;
};

// ── Formatting, shared by the screens, the dossier and the PDF ───────────────

export function euros(n: number, decimales = 0): string {
  if (!Number.isFinite(n)) return '—';
  return `${n.toLocaleString('es-ES', { minimumFractionDigits: decimales, maximumFractionDigits: decimales })} €`;
}
/** 1.234.567 € → «1,23 M€»; 45.300 € → «45,3 k€». For tiles and axes. */
export function eurosCorto(n: number): string {
  if (!Number.isFinite(n)) return '—';
  const a = Math.abs(n);
  if (a >= 1e6) return `${(n / 1e6).toLocaleString('es-ES', { maximumFractionDigits: 2 })} M€`;
  if (a >= 1e4) return `${(n / 1e3).toLocaleString('es-ES', { maximumFractionDigits: 1 })} k€`;
  return euros(n);
}
export const pct = (n: number | null, d = 1) => (n === null || !Number.isFinite(n) ? '—' : `${n.toLocaleString('es-ES', { maximumFractionDigits: d })} %`);
/** «1 activo», «3 activos». */
export const cuantos = (n: number, uno: string, varios: string) => `${n.toLocaleString('es-ES')} ${n === 1 ? uno : varios}`;
/** 2.4 years → «2 años y 5 meses». Null → the plan never gets there. */
export function plazoTexto(anos: number | null): string {
  if (anos === null) return 'Más allá del plan';
  let a = Math.floor(anos), m = Math.round((anos - a) * 12);
  if (m === 12) { a += 1; m = 0; }
  return `${a ? `${a} año${a === 1 ? '' : 's'}` : ''}${a && m ? ' y ' : ''}${m ? `${m} mes${m === 1 ? '' : 'es'}` : ''}` || 'Menos de un mes';
}


// ── Defaults ─────────────────────────────────────────────────────────────────

export const ESTACIONALIDAD_PLANA = [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1];
/** A rural hostel in Spain: busy summer, Easter and long weekends, quiet winter. A starting point to adjust. */
export const ESTACIONALIDAD_TURISMO = [0.55, 0.6, 0.8, 1.05, 1.0, 1.2, 1.6, 1.75, 1.15, 0.95, 0.65, 0.7];

export function gastoNuevo(inicio: Mes, concepto = ''): Gasto {
  return { id: nuevoId('g'), concepto, inicio, fin: null, modo: 'fijo', mensual: 0, crecimiento: 0, porcentaje: 0, pasos: [] };
}
export function ingresoNuevo(inicio: Mes, tipo: ModeloIngreso['tipo'] = 'fijo', nombre = ''): Ingreso {
  const modelo: ModeloIngreso = tipo === 'ocupacion'
    ? { tipo, plazas: 20, precio: 25, ocupacion: [30, 45, 55], estacionalidad: [...ESTACIONALIDAD_TURISMO], subidaPrecio: 2 }
    : tipo === 'unidades' ? { tipo, unidades: 100, precio: 10, crecimientoUnidades: 5, subidaPrecio: 2 }
    : { tipo: 'fijo', mensual: 0, crecimiento: 2 };
  return { id: nuevoId('i'), nombre, inicio, fin: null, modelo };
}
export function partidaNueva(mes: Mes, concepto = '', importe = 0): Partida {
  return { id: nuevoId('p'), concepto, importe, mes, proveedor: '', estado: 'por_pedir', notas: '' };
}
export function inversionNueva(mes: Mes, concepto = '', importe = 0): InversionGeneral {
  return { ...partidaNueva(mes, concepto, importe), vidaUtil: VIDA_UTIL_GENERAL };
}

/** Every budget line of the plan, each with where it lives: an asset, or the project (`activo: null`). */
export function todasLasPartidas(plan: Plan): { q: Partida; activo: Activo | null; vidaUtil: number }[] {
  return [
    ...plan.activos.flatMap(a => a.partidas.map(q => ({ q, activo: a, vidaUtil: a.vidaUtil }))),
    ...plan.inversiones.map(q => ({ q, activo: null, vidaUtil: q.vidaUtil })),
  ];
}

/**
 * Moves a budget line to another asset, or to the project (`destino = null`). Tasks tied to it follow it. Taking it
 * out of an asset gives it that asset's useful life, so the figures do not jump; into an asset, it takes the asset's.
 */
export function moverPartida(plan: Plan, partidaId: string, destino: string | null): void {
  let q: Partida | undefined, vida = VIDA_UTIL_GENERAL;
  for (const a of plan.activos) {
    const i = a.partidas.findIndex(x => x.id === partidaId);
    if (i >= 0) { if (a.id === destino) return; q = a.partidas.splice(i, 1)[0]; vida = a.vidaUtil; break; }
  }
  if (!q) {
    const i = plan.inversiones.findIndex(x => x.id === partidaId);
    if (i < 0 || destino === null) return;
    const { vidaUtil: _, ...resto } = plan.inversiones.splice(i, 1)[0];
    q = resto;
  }
  const a = destino === null ? null : plan.activos.find(x => x.id === destino);
  if (destino !== null && !a) return;
  if (a) a.partidas.push(q); else plan.inversiones.push({ ...q, vidaUtil: vida });
  for (const t of plan.tareas) if (t.partidaId === partidaId) t.activoId = destino;
}
export function activoNuevo(nombre = '', tipo: TipoActivo = 'negocio'): Activo {
  return { id: nuevoId('a'), nombre, tipo, descripcion: '', imagen: null, valoracion: 0, vidaUtil: TIPOS_ACTIVO[tipo].vidaUtil, ubicacion: '', partidas: [], ingresos: [], gastos: [] };
}
/** The minimum loan of a new round (Eugenio, 2026-12-05: «la inversión mínima vamos a colocarla en 3.000 euros»). */
export const IMPORTE_MINIMO_RONDA = 3000;
/** The interest options of a new round, and the members' discount (same day: «al 0 % o al 2 %», «un 10 %»). */
export const INTERESES_RONDA = [0, 2];
export const DESCUENTO_SOCIOS = 10;
/** The rate the plan's figures assume for a round: the highest it offers. */
export const interesPlan = (r: Pick<Ronda, 'intereses'>) => (r.intereses.length ? Math.max(...r.intereses) : 0);

export function rondaNueva(inicio: Mes, n = 1): Ronda {
  return {
    id: nuevoId('r'), nombre: `Ronda de financiación ${n}`, importe: 50000, intereses: [...INTERESES_RONDA], plazoMeses: 36, inicio,
    destino: '', importeMin: IMPORTE_MINIMO_RONDA, importeMax: 50000, garantias: [], clausulas: [],
    recompensas: [], socios: { activo: true, cuota: 0, descuento: DESCUENTO_SOCIOS },
    iban: '', titularCuenta: '', correoAvisos: '', enPlan: true, estado: 'borrador', revisadoJuridico: false,
    bloqueId: nuevoId('BPR'),
  };
}

export function planNuevo(nombre = 'Mi proyecto', inicio = mesActual()): Plan {
  return {
    v: VERSION_PLAN,
    proyecto: {
      nombre, descripcion: '', portada: null, ubicacion: '', inicio, anos: 10, impuesto: 25, descuento: 6, cajaInicial: 0,
      entidad: { nombre: '', nif: '', domicilio: '', representante: '', correo: '' },
    },
    activos: [], inversiones: [], gastosFijos: [], deudas: [], rondas: [], objetivos: [], tareas: [], personas: [], riesgos: [],
    dossier: { publicado: false, paginaId: null, titular: '', presentacion: '', equipo: '', riesgos: '', contacto: '', partidas: true },
    cuestionarioHecho: false,
  };
}

// ── Cleaning: what any save may contain ─────────────────────────────────────
// The server runs every incoming plan through this: unknown keys go, strings are cut, numbers are bounded, dates
// must be dates. A plan that comes back from `limpiarPlan` is safe to store and safe to compute.

const LIM = { activos: 60, partidas: 300, inversiones: 300, ingresos: 30, gastos: 60, deudas: 60, rondas: 20, objetivos: 300, tareas: 2000, personas: 200, riesgos: 200 };
const s = (v: unknown, max = 200) => (typeof v === 'string' ? v.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').slice(0, max) : '');
const n = (v: unknown, min = -1e12, max = 1e12, def = 0) => { const x = Number(v); return Number.isFinite(x) ? Math.min(Math.max(x, min), max) : def; };
const id = (v: unknown, p: string) => { const x = s(v, 40).replace(/[^A-Za-z0-9_-]/g, ''); return x || nuevoId(p); };
const mes = (v: unknown, def: Mes) => (esMes(v) ? v : def);
const dia = (v: unknown, def: Dia) => (esDia(v) ? v : def);
const lista = <T>(v: unknown, max: number, f: (x: any) => T): T[] => (Array.isArray(v) ? v.slice(0, max).map(f) : []);
const url = (v: unknown) => { const x = s(v, 600); return /^(\/uploads\/|https:\/\/)[^\s"'<>]+$/.test(x) ? x : null; };
const uno = <T extends string>(v: unknown, permitidos: readonly T[], def: T): T => (permitidos.includes(v as T) ? (v as T) : def);

function limpiarGasto(g: any, inicio: Mes): Gasto {
  return {
    id: id(g?.id, 'g'), concepto: s(g?.concepto, 160), inicio: mes(g?.inicio, inicio), fin: esMes(g?.fin) ? g.fin : null,
    modo: uno(g?.modo, ['fijo', 'porcentaje'] as const, 'fijo'),
    mensual: n(g?.mensual, 0, 1e9), crecimiento: n(g?.crecimiento, -50, 100), porcentaje: n(g?.porcentaje, 0, 100),
    pasos: lista(g?.pasos, 24, p => ({ desde: mes(p?.desde, inicio), mensual: n(p?.mensual, 0, 1e9) })),
  };
}
function limpiarModelo(m: any): ModeloIngreso {
  const t = uno(m?.tipo, ['fijo', 'ocupacion', 'unidades'] as const, 'fijo');
  if (t === 'ocupacion') {
    const est = lista(m?.estacionalidad, 12, x => n(x, 0, 10, 1));
    return {
      tipo: t, plazas: n(m?.plazas, 0, 1e6), precio: n(m?.precio, 0, 1e6),
      ocupacion: (lista(m?.ocupacion, 30, x => n(x, 0, 100)) as number[]).length ? lista(m?.ocupacion, 30, x => n(x, 0, 100)) : [50],
      estacionalidad: est.length === 12 ? est : [...ESTACIONALIDAD_PLANA], subidaPrecio: n(m?.subidaPrecio, -50, 100),
    };
  }
  if (t === 'unidades') return { tipo: t, unidades: n(m?.unidades, 0, 1e9), precio: n(m?.precio, 0, 1e9), crecimientoUnidades: n(m?.crecimientoUnidades, -100, 1000), subidaPrecio: n(m?.subidaPrecio, -50, 100) };
  return { tipo: 'fijo', mensual: n(m?.mensual, 0, 1e9), crecimiento: n(m?.crecimiento, -50, 100) };
}

export function limpiarPlan(x: any): Plan {
  const base = planNuevo();
  const p = x?.proyecto || {};
  const inicio = mes(p.inicio, base.proyecto.inicio);
  const hoyD = hoy();
  // One budget line, the same for an asset's and for an independent investment.
  const limpiarPartida = (q: any): Partida => ({
    id: id(q?.id, 'p'), concepto: s(q?.concepto, 200), importe: n(q?.importe, 0, 1e11), mes: mes(q?.mes, inicio),
    proveedor: s(q?.proveedor, 160), estado: uno(q?.estado, Object.keys(ESTADOS_PRESUPUESTO) as EstadoPresupuesto[], 'por_pedir'), notas: s(q?.notas, 2000),
  });
  const plan: Plan = {
    v: VERSION_PLAN,
    proyecto: {
      nombre: s(p.nombre, 140) || 'Mi proyecto', descripcion: s(p.descripcion, 4000), portada: url(p.portada), ubicacion: s(p.ubicacion, 200),
      inicio, anos: Math.round(n(p.anos, 1, 30, 10)), impuesto: n(p.impuesto, 0, 60, 25), descuento: n(p.descuento, 0, 50, 6), cajaInicial: n(p.cajaInicial, -1e10, 1e10),
      entidad: {
        nombre: s(p.entidad?.nombre, 200), nif: s(p.entidad?.nif, 20), domicilio: s(p.entidad?.domicilio, 200),
        representante: s(p.entidad?.representante, 200), correo: s(p.entidad?.correo, 254),
      },
    },
    activos: lista(x?.activos, LIM.activos, (a: any) => {
      const tipo = uno(a?.tipo, Object.keys(TIPOS_ACTIVO) as TipoActivo[], 'otro');
      return {
        id: id(a?.id, 'a'), nombre: s(a?.nombre, 140), tipo, descripcion: s(a?.descripcion, 3000), imagen: url(a?.imagen),
        valoracion: n(a?.valoracion, 0, 1e11), vidaUtil: Math.round(n(a?.vidaUtil, 0, 100, TIPOS_ACTIVO[tipo].vidaUtil)), ubicacion: s(a?.ubicacion, 200),
        partidas: lista(a?.partidas, LIM.partidas, limpiarPartida),
        ingresos: lista(a?.ingresos, LIM.ingresos, (i: any) => ({ id: id(i?.id, 'i'), nombre: s(i?.nombre, 160), inicio: mes(i?.inicio, inicio), fin: esMes(i?.fin) ? i.fin : null, modelo: limpiarModelo(i?.modelo) })),
        gastos: lista(a?.gastos, LIM.gastos, (g: any) => limpiarGasto(g, inicio)),
      };
    }),
    inversiones: lista(x?.inversiones, LIM.inversiones, (q: any) => ({ ...limpiarPartida(q), vidaUtil: Math.round(n(q?.vidaUtil, 0, 100, VIDA_UTIL_GENERAL)) })),
    gastosFijos: lista(x?.gastosFijos, LIM.gastos, (g: any) => limpiarGasto(g, inicio)),
    deudas: lista(x?.deudas, LIM.deudas, (d: any) => ({
      id: id(d?.id, 'd'), acreedor: s(d?.acreedor, 160), concepto: s(d?.concepto, 200), capital: n(d?.capital, 0, 1e11), interes: n(d?.interes, 0, 100),
      cuota: n(d?.cuota, 0, 1e10), inicio: mes(d?.inicio, inicio), vencimiento: mes(d?.vencimiento, sumarMeses(inicio, 60)), garantia: s(d?.garantia, 600),
    })),
    rondas: lista(x?.rondas, LIM.rondas, (r: any) => {
      const imin = n(r?.importeMin, 1, 1e8, IMPORTE_MINIMO_RONDA);
      // A round saved before 2026-12-05 had one `interes`: it becomes its only option.
      const ofrecidos = (Array.isArray(r?.intereses) ? r.intereses : typeof r?.interes === 'number' ? [r.interes] : INTERESES_RONDA)
        .map((v: unknown) => Math.round(n(v, 0, 20) * 100) / 100);
      return {
        id: id(r?.id, 'r'), nombre: s(r?.nombre, 140) || 'Ronda de financiación', importe: n(r?.importe, 0, 1e10),
        intereses: [...new Set<number>(ofrecidos)].sort((a, b) => a - b).slice(0, 4),
        recompensas: lista(r?.recompensas, 30, (q: any) => ({ nombre: s(q?.nombre, 120), descripcion: s(q?.descripcion, 600), valor: n(q?.valor, 0, 1e6), unidad: s(q?.unidad, 40) || 'por uso' })),
        // Membership is off for a round saved before it existed: only new rounds start with it on.
        socios: r?.socios?.activo === true ? { activo: true, cuota: n(r.socios.cuota, 0, 1e5), descuento: n(r.socios.descuento, 0, 100, DESCUENTO_SOCIOS) } : { activo: false, cuota: n(r?.socios?.cuota, 0, 1e5), descuento: n(r?.socios?.descuento, 0, 100, DESCUENTO_SOCIOS) },
        plazoMeses: Math.round(n(r?.plazoMeses, 1, 120, 36)), inicio: mes(r?.inicio, inicio), destino: s(r?.destino, 600),
        importeMin: imin, importeMax: Math.max(imin, n(r?.importeMax, 1, 1e8, 50000)),
        garantias: lista(r?.garantias, 20, g => s(g, 1500)).filter(Boolean),
        clausulas: lista(r?.clausulas, 20, c => ({ titulo: s(c?.titulo, 120), texto: s(c?.texto, 3000) })).filter(c => c.titulo || c.texto),
        iban: s(r?.iban, 40).toUpperCase().replace(/[^A-Z0-9]/g, ''), titularCuenta: s(r?.titularCuenta, 200), correoAvisos: s(r?.correoAvisos, 254),
        enPlan: r?.enPlan !== false, estado: uno(r?.estado, ['borrador', 'abierta', 'cerrada'] as const, 'borrador'),
        revisadoJuridico: r?.revisadoJuridico === true, bloqueId: id(r?.bloqueId, 'BPR'),
      };
    }),
    objetivos: lista(x?.objetivos, LIM.objetivos, (o: any) => ({ id: id(o?.id, 'o'), titulo: s(o?.titulo, 200), descripcion: s(o?.descripcion, 2000), activoId: o?.activoId ? s(o.activoId, 40) : null, logrado: o?.logrado === true })),
    tareas: lista(x?.tareas, LIM.tareas, (t: any) => {
      const ini = dia(t?.inicio, hoyD);
      const fin = dia(t?.fin, ini);
      return {
        id: id(t?.id, 't'), titulo: s(t?.titulo, 200), descripcion: s(t?.descripcion, 3000),
        activoId: t?.activoId ? s(t.activoId, 40) : null, objetivoId: t?.objetivoId ? s(t.objetivoId, 40) : null, partidaId: t?.partidaId ? s(t.partidaId, 40) : null,
        responsable: t?.responsable ? s(t.responsable, 40) : null, colaboradores: lista(t?.colaboradores, 30, c => s(c, 40)).filter(Boolean),
        inicio: ini, fin: fin < ini ? ini : fin, estado: uno(t?.estado, ['pendiente', 'en_curso', 'hecha'] as const, 'pendiente'),
      };
    }),
    personas: lista(x?.personas, LIM.personas, (q: any) => ({ id: id(q?.id, 'h'), nombre: s(q?.nombre, 120), email: s(q?.email, 254), rol: s(q?.rol, 120) })),
    riesgos: lista(x?.riesgos, LIM.riesgos, (r: any) => ({
      id: id(r?.id, 'rg'), titulo: s(r?.titulo, 200), descripcion: s(r?.descripcion, 3000), solucion: s(r?.solucion, 3000), impacto: s(r?.impacto, 3000),
      probabilidad: uno(r?.probabilidad, ['bajo', 'medio', 'alto'] as const, 'medio'), gravedad: uno(r?.gravedad, ['bajo', 'medio', 'alto'] as const, 'medio'),
      estado: uno(r?.estado, ['abierto', 'en_marcha', 'resuelto'] as const, 'abierto'),
      responsable: r?.responsable ? s(r.responsable, 40) : null, activoId: r?.activoId ? s(r.activoId, 40) : null,
      // Only an explicit yes publishes a risk: anything else (a missing field, an old plan) stays internal.
      enDossier: r?.enDossier === true,
    })),
    dossier: {
      publicado: x?.dossier?.publicado === true, paginaId: x?.dossier?.paginaId ? s(x.dossier.paginaId, 40) : null,
      titular: s(x?.dossier?.titular, 300), presentacion: s(x?.dossier?.presentacion, 6000), equipo: s(x?.dossier?.equipo, 4000),
      riesgos: s(x?.dossier?.riesgos, 4000), contacto: s(x?.dossier?.contacto, 400), partidas: x?.dossier?.partidas !== false,
    },
    cuestionarioHecho: x?.cuestionarioHecho === true,
  };
  return plan;
}

// ── The engine ───────────────────────────────────────────────────────────────

/** Monthly figures of one month of the plan. All amounts positive except where noted. */
export type FilaMes = {
  mes: Mes;
  inversion: number; ingresos: number; gastosActivos: number; gastosFijos: number; ebitda: number;
  amortizacion: number; intereses: number;
  /** Money in from new debts and rounds; capital repaid. */
  entradaFinanciacion: number; devolucionCapital: number; interesesPagados: number;
};
export type FilaAno = Omit<FilaMes, 'mes'> & {
  ano: number; etiqueta: string;
  bai: number; impuesto: number; beneficioNeto: number;
  /** Before financing: −investment + EBITDA − tax. */
  flujoProyecto: number;
  /** After financing. */
  flujoNeto: number; cajaFinal: number; deudaViva: number;
};
export type ResultadoActivo = {
  id: string; nombre: string; inversion: number;
  anos: { ingresos: number; gastos: number; resultado: number }[];
  ingresosTotales: number; resultadoTotal: number;
  /** Average yearly result / investment, %. */
  rentabilidad: number | null;
  /** First year (1-based) in which the asset's own cumulative result covers its investment. */
  recuperacion: number | null;
};
export type Resultado = {
  meses: FilaMes[]; anos: FilaAno[]; activos: ResultadoActivo[];
  inversionTotal: number; valorActivos: number; deudaHoy: number;
  tir: number | null; van: number; recuperacion: number | null;
  beneficioAcumulado: number; cajaMinima: { valor: number; mes: Mes };
  margenMedio: number | null;
  avisos: string[];
};

const FACTOR = (tasa: number, anos: number) => Math.pow(1 + tasa / 100, Math.max(0, anos));

/** The value of a fixed expense in month `m` (steps and yearly growth applied). */
function gastoFijoEn(g: Gasto, m: Mes): number {
  const desdeInicio = mesesEntre(g.inicio, m);
  if (desdeInicio < 0 || (g.fin && mesesEntre(m, g.fin) < 0)) return 0;
  let base = g.mensual, desdeBase = desdeInicio;
  for (const p of [...g.pasos].sort((a, b) => mesesEntre(b.desde, a.desde))) {
    if (mesesEntre(p.desde, m) >= 0) { base = p.mensual; desdeBase = mesesEntre(p.desde, m); }
  }
  return base * FACTOR(g.crecimiento, Math.floor(desdeBase / 12));
}
const activoEn = (inicio: Mes, fin: Mes | null, m: Mes) => mesesEntre(inicio, m) >= 0 && !(fin && mesesEntre(m, fin) < 0);

/** One income line's money in month `m`. Exported: the asset screen draws its preview with it. */
export function ingresoEn(i: Ingreso, m: Mes): number {
  if (!activoEn(i.inicio, i.fin, m)) return 0;
  const y = Math.floor(mesesEntre(i.inicio, m) / 12);
  const md = i.modelo;
  if (md.tipo === 'fijo') return md.mensual * FACTOR(md.crecimiento, y);
  if (md.tipo === 'unidades') return md.unidades * FACTOR(md.crecimientoUnidades, y) * md.precio * FACTOR(md.subidaPrecio, y);
  const occ = (md.ocupacion[Math.min(y, md.ocupacion.length - 1)] ?? 0) / 100;
  const est = md.estacionalidad.length === 12 ? md.estacionalidad : ESTACIONALIDAD_PLANA;
  const media = est.reduce((a, b) => a + b, 0) / 12 || 1;
  const factor = (est[Number(m.slice(5, 7)) - 1] ?? 1) / media;
  return md.plazas * diasDelMes(m) * Math.min(1, occ * factor) * md.precio * FACTOR(md.subidaPrecio, y);
}

/** The schedule of a debt or round: per month index of the plan, money in, interest due and paid, capital repaid. */
type Calendario = { entrada: number[]; interesDevengado: number[]; interesPagado: number[]; capital: number[]; viva: number[] };
function calendarioDeuda(d: Deuda, inicioPlan: Mes, total: number): Calendario {
  const c: Calendario = { entrada: Array(total).fill(0), interesDevengado: Array(total).fill(0), interesPagado: Array(total).fill(0), capital: Array(total).fill(0), viva: Array(total).fill(0) };
  const k0 = mesesEntre(inicioPlan, d.inicio);
  const kv = mesesEntre(inicioPlan, d.vencimiento);
  let saldo = d.capital;
  // A debt that exists already (it starts on or before the plan's first month) is counted from month 0 with its
  // outstanding capital, and brings no money in. One that starts later is a new loan: its money comes in at k0.
  const desde = Math.max(0, k0);
  if (k0 > 0 && k0 < total) c.entrada[k0] = d.capital;
  for (let k = desde; k < total && saldo > 0.005; k++) {
    if (k > kv) break;
    // A new loan starts earning interest the month after its money comes in, like a round.
    const interes = k0 > 0 && k === k0 ? 0 : saldo * d.interes / 100 / 12;
    c.interesDevengado[k] = interes; c.interesPagado[k] = interes;
    let amort = d.cuota > 0 ? Math.max(0, Math.min(saldo, d.cuota - interes)) : 0;
    if (k === kv) amort = saldo;
    c.capital[k] = amort; saldo -= amort;
    c.viva[k] = saldo;
  }
  return c;
}
function calendarioRonda(r: Ronda, inicioPlan: Mes, total: number): Calendario {
  const c: Calendario = { entrada: Array(total).fill(0), interesDevengado: Array(total).fill(0), interesPagado: Array(total).fill(0), capital: Array(total).fill(0), viva: Array(total).fill(0) };
  const k0 = mesesEntre(inicioPlan, r.inicio), kv = k0 + r.plazoMeses;
  if (!r.enPlan || r.importe <= 0) return c;
  // The contract (`prestamo/contrato.ts`): simple interest, capital and interest in one payment at maturity.
  for (let k = Math.max(0, k0); k < total && k <= kv; k++) {
    if (k === k0) c.entrada[k] = r.importe;
    if (k > k0) c.interesDevengado[k] = r.importe * interesPlan(r) / 100 / 12;
    c.viva[k] = k < kv ? r.importe : 0;
    if (k === kv) { c.capital[k] = r.importe; c.interesPagado[k] = r.importe * interesPlan(r) / 100 * r.plazoMeses / 12; }
  }
  return c;
}

/** Internal rate of return of yearly flows (t = 0, 1, 2…), %. Null when it does not exist. */
export function tir(flujos: number[]): number | null {
  const van = (r: number) => flujos.reduce((a, f, t) => a + f / Math.pow(1 + r, t), 0);
  if (!flujos.some(f => f < 0) || !flujos.some(f => f > 0)) return null;
  let lo = -0.99, hi = 10;
  let flo = van(lo), fhi = van(hi);
  if (flo * fhi > 0) return null;
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2, fm = van(mid);
    if (Math.abs(fm) < 1e-7) return mid * 100;
    if (flo * fm < 0) { hi = mid; fhi = fm; } else { lo = mid; flo = fm; }
  }
  return ((lo + hi) / 2) * 100;
}

export function calcular(plan: Plan): Resultado {
  const ini = plan.proyecto.inicio;
  const total = Math.max(1, plan.proyecto.anos) * 12;
  const avisos: string[] = [];
  const meses: FilaMes[] = Array.from({ length: total }, (_, k) => ({
    mes: sumarMeses(ini, k), inversion: 0, ingresos: 0, gastosActivos: 0, gastosFijos: 0, ebitda: 0,
    amortizacion: 0, intereses: 0, entradaFinanciacion: 0, devolucionCapital: 0, interesesPagados: 0,
  }));
  const porActivo = plan.activos.map(() => ({ ing: Array(total).fill(0), gas: Array(total).fill(0) }));
  let antesDelPlan = 0;

  // One investment: its money leaves in its month, and it is depreciated straight line from the month after.
  const invertir = (q: Partida, vidaUtil: number) => {
    const k = mesesEntre(ini, q.mes);
    if (k < 0) { antesDelPlan += q.importe; return; }
    if (k >= total) return;
    meses[k].inversion += q.importe;
    if (vidaUtil > 0) {
      const cuota = q.importe / (vidaUtil * 12);
      for (let j = k + 1; j < total && j <= k + vidaUtil * 12; j++) meses[j].amortizacion += cuota;
    }
  };
  // The project's own investments (tied to no asset), with their own useful life.
  for (const q of plan.inversiones) invertir(q, q.vidaUtil);

  plan.activos.forEach((a, ia) => {
    for (const q of a.partidas) invertir(q, a.vidaUtil);
    for (let k = 0; k < total; k++) {
      const m = meses[k].mes;
      const ing = a.ingresos.reduce((t, i) => t + ingresoEn(i, m), 0);
      porActivo[ia].ing[k] = ing;
    }
    for (let k = 0; k < total; k++) {
      const m = meses[k].mes;
      const gas = a.gastos.reduce((t, g) => t + (g.modo === 'porcentaje' ? (activoEn(g.inicio, g.fin, m) ? porActivo[ia].ing[k] * g.porcentaje / 100 : 0) : gastoFijoEn(g, m)), 0);
      porActivo[ia].gas[k] = gas;
      meses[k].ingresos += porActivo[ia].ing[k];
      meses[k].gastosActivos += gas;
    }
  });
  if (antesDelPlan > 0) avisos.push(`Hay ${euros(antesDelPlan)} de partidas fechadas antes del inicio del plan: no se cuentan en los años del plan.`);

  for (let k = 0; k < total; k++) {
    const m = meses[k].mes;
    meses[k].gastosFijos = plan.gastosFijos.reduce((t, g) => t + (g.modo === 'porcentaje' ? (activoEn(g.inicio, g.fin, m) ? meses[k].ingresos * g.porcentaje / 100 : 0) : gastoFijoEn(g, m)), 0);
    meses[k].ebitda = meses[k].ingresos - meses[k].gastosActivos - meses[k].gastosFijos;
  }

  const calendarios = [
    ...plan.deudas.map(d => calendarioDeuda(d, ini, total)),
    ...plan.rondas.map(r => calendarioRonda(r, ini, total)),
  ];
  const viva = Array(total).fill(0);
  for (const c of calendarios) for (let k = 0; k < total; k++) {
    meses[k].entradaFinanciacion += c.entrada[k];
    meses[k].intereses += c.interesDevengado[k];
    meses[k].interesesPagados += c.interesPagado[k];
    meses[k].devolucionCapital += c.capital[k];
    viva[k] += c.viva[k];
  }
  // Existing debts that start before the plan: their balance is debt today, not money coming in.
  const deudaHoy = plan.deudas.filter(d => mesesEntre(ini, d.inicio) <= 0).reduce((t, d) => t + d.capital, 0);

  // Years
  const anos: FilaAno[] = [];
  let caja = plan.proyecto.cajaInicial, perdidas = 0;
  for (let y = 0; y < plan.proyecto.anos; y++) {
    const tramo = meses.slice(y * 12, y * 12 + 12);
    const sum = (f: keyof FilaMes) => tramo.reduce((t, x) => t + (x[f] as number), 0);
    const fila = {
      inversion: sum('inversion'), ingresos: sum('ingresos'), gastosActivos: sum('gastosActivos'), gastosFijos: sum('gastosFijos'),
      ebitda: sum('ebitda'), amortizacion: sum('amortizacion'), intereses: sum('intereses'),
      entradaFinanciacion: sum('entradaFinanciacion'), devolucionCapital: sum('devolucionCapital'), interesesPagados: sum('interesesPagados'),
    };
    const bai = fila.ebitda - fila.amortizacion - fila.intereses;
    // Losses are carried forward against later profits (the Spanish corporate tax allows it, with limits not modelled).
    let base = bai;
    if (base < 0) { perdidas += -base; base = 0; }
    else { const usa = Math.min(perdidas, base); perdidas -= usa; base -= usa; }
    const impuesto = base * plan.proyecto.impuesto / 100;
    const flujoProyecto = -fila.inversion + fila.ebitda - impuesto;
    const flujoNeto = flujoProyecto + fila.entradaFinanciacion - fila.devolucionCapital - fila.interesesPagados;
    caja += flujoNeto;
    anos.push({
      ...fila, ano: y + 1, etiqueta: tramo[0] ? `Año ${y + 1} · ${tramo[0].mes.slice(0, 4)}${tramo[0].mes.slice(5) !== '01' ? `–${String(Number(tramo[0].mes.slice(0, 4)) + 1).slice(2)}` : ''}` : `Año ${y + 1}`,
      bai, impuesto, beneficioNeto: bai - impuesto, flujoProyecto, flujoNeto, cajaFinal: caja, deudaViva: viva[Math.min(total - 1, y * 12 + 11)],
    });
  }

  // The lowest cash of the plan, month by month (tax paid in the last month of each year).
  let c = plan.proyecto.cajaInicial, minima = { valor: Infinity, mes: ini };
  meses.forEach((x, k) => {
    c += -x.inversion + x.ebitda + x.entradaFinanciacion - x.devolucionCapital - x.interesesPagados;
    if (k % 12 === 11) c -= anos[Math.floor(k / 12)]?.impuesto || 0;
    if (c < minima.valor) minima = { valor: c, mes: x.mes };
  });
  if (minima.valor < 0) avisos.push(`La caja se queda en negativo en ${nombreMes(minima.mes, true)} (${euros(minima.valor)}): hace falta más financiación o retrasar inversiones.`);

  const flujos = anos.map(a => a.flujoProyecto);
  const tirProyecto = tir(flujos);
  const van = flujos.reduce((t, f, i) => t + f / Math.pow(1 + plan.proyecto.descuento / 100, i + 1), 0);
  let acumulado = 0, recuperacion: number | null = null;
  for (let i = 0; i < flujos.length; i++) {
    const antes = acumulado; acumulado += flujos[i];
    if (recuperacion === null && antes < 0 && acumulado >= 0 && flujos[i] > 0) recuperacion = i + (-antes / flujos[i]);
  }
  const inversionTotal = plan.activos.reduce((t, a) => t + a.partidas.reduce((u, q) => u + q.importe, 0), 0) + plan.inversiones.reduce((t, q) => t + q.importe, 0);
  const ingresosTot = anos.reduce((t, a) => t + a.ingresos, 0);
  const beneficioAcumulado = anos.reduce((t, a) => t + a.beneficioNeto, 0);

  const activos: ResultadoActivo[] = plan.activos.map((a, ia) => {
    const inv = a.partidas.reduce((t, q) => t + q.importe, 0);
    const porAno = Array.from({ length: plan.proyecto.anos }, (_, y) => {
      const ing = porActivo[ia].ing.slice(y * 12, y * 12 + 12).reduce((t: number, v: number) => t + v, 0);
      const gas = porActivo[ia].gas.slice(y * 12, y * 12 + 12).reduce((t: number, v: number) => t + v, 0);
      return { ingresos: ing, gastos: gas, resultado: ing - gas };
    });
    const resultadoTotal = porAno.reduce((t, x) => t + x.resultado, 0);
    let acc = 0, rec: number | null = null;
    porAno.forEach((x, i) => { acc += x.resultado; if (rec === null && inv > 0 && acc >= inv) rec = i + 1; });
    return {
      id: a.id, nombre: a.nombre || 'Activo sin nombre', inversion: inv, anos: porAno,
      ingresosTotales: porAno.reduce((t, x) => t + x.ingresos, 0), resultadoTotal,
      rentabilidad: inv > 0 ? (resultadoTotal / porAno.length) / inv * 100 : null, recuperacion: rec,
    };
  });

  if (!plan.activos.length) avisos.push(plan.inversiones.length ? 'Todavía no hay activos: sin ellos el plan no tiene ingresos.' : 'Todavía no hay activos: añade el primero para ver inversiones e ingresos.');
  return {
    meses, anos, activos, inversionTotal,
    valorActivos: plan.activos.reduce((t, a) => t + a.valoracion, 0), deudaHoy,
    tir: tirProyecto, van, recuperacion, beneficioAcumulado,
    cajaMinima: minima.valor === Infinity ? { valor: plan.proyecto.cajaInicial, mes: ini } : minima,
    margenMedio: ingresosTot > 0 ? beneficioAcumulado / ingresosTot * 100 : null,
    avisos,
  };
}

// ── Budget lines by state, for the CRM view ──────────────────────────────────
export function partidasPorEstado(plan: Plan): Record<EstadoPresupuesto, { n: number; importe: number }> {
  const r = Object.fromEntries(Object.keys(ESTADOS_PRESUPUESTO).map(k => [k, { n: 0, importe: 0 }])) as Record<EstadoPresupuesto, { n: number; importe: number }>;
  for (const { q } of todasLasPartidas(plan)) { r[q.estado].n++; r[q.estado].importe += q.importe; }
  return r;
}

// ── What an investor sees: the plan without the team's internal work ────────
/** The dossier's copy of the plan: no tasks, objectives, people, suppliers, notes, creditors' names, internal risks or draft rounds' terms. */
export function planParaInversores(p: Plan): Plan {
  const q = limpiarPlan(p);
  // A budget line as investors see it: never who it is with, its notes or its budget's state; with the dossier's
  // «partidas» off, not even its concept (the amounts stay: the figures need them).
  const paraInversor = (x: Partida): Partida => ({ ...x, concepto: q.dossier.partidas ? x.concepto : 'Inversión', proveedor: '', notas: '', estado: 'por_pedir' });
  return {
    ...q,
    activos: q.activos.map(a => ({ ...a, partidas: a.partidas.map(paraInversor) })),
    inversiones: q.inversiones.map(x => ({ ...paraInversor(x), vidaUtil: x.vidaUtil })),
    // Who the project owes is not the investor's business (it can be a relative): the concept, amount and terms are.
    deudas: q.deudas.map(d => ({ ...d, acreedor: '' })),
    // A draft round counted in the plan keeps only what the figures need (so the dossier's cash matches the plan's)
    // and none of its terms, account or name; one not counted is not sent at all.
    rondas: q.rondas.filter(r => r.estado !== 'borrador' || r.enPlan).map(r => (r.estado === 'borrador'
      ? { ...r, nombre: 'Financiación prevista', destino: '', garantias: [], clausulas: [], iban: '', titularCuenta: '', correoAvisos: '', revisadoJuridico: false, recompensas: [], socios: { activo: false, cuota: 0, descuento: 0 } }
      : { ...r, correoAvisos: '' })),
    objetivos: [], tareas: [], personas: [],
    // Risk by risk, only those the team chose to show; who handles each one and the internal notes stay inside.
    riesgos: q.riesgos.filter(r => r.enDossier).map(r => ({ ...r, responsable: null, descripcion: '' })),
    proyecto: { ...q.proyecto, entidad: { ...q.proyecto.entidad, correo: q.proyecto.entidad.correo } },
  };
}

// ── A round as the loan block stores it (mode `directo`). One mapping for the screen's preview and the server ──
export function configPrestamoDeRonda(r: Ronda, p: Plan): ConfigPrestamo {
  const e = p.proyecto.entidad;
  return limpiarConfig({
    abierto: r.estado === 'abierta', modo: 'directo', plataforma: PLATAFORMA,
    entidad: e.nombre, entidadNif: e.nif, entidadDomicilio: e.domicilio, representante: e.representante,
    titularCuenta: r.titularCuenta || e.nombre, iban: r.iban, destino: r.destino || `Las inversiones de ${p.proyecto.nombre}.`, subvencion: '',
    intereses: r.intereses.length ? r.intereses : [0], plazoMin: r.plazoMeses, plazoMax: r.plazoMeses, anticipadaDesde: Math.min(6, r.plazoMeses),
    importeMin: r.importeMin, importeMax: r.importeMax,
    avisar: r.correoAvisos || e.correo, correoEntidad: e.correo, contacto: p.dossier.contacto || e.correo,
    garantias: r.garantias, clausulas: r.clausulas, revisado: r.revisadoJuridico,
    recompensas: r.recompensas.filter(x => x.nombre.trim() && x.valor > 0), socios: r.socios,
  });
}
