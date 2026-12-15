// ============================================================================
// DISEÑO 5: WHAT ONE NEEDS TO KNOW, PER SCALE AND AREA, IN THREE LEVELS (2026-12-15, Eugenio)
// ============================================================================
// «En cada una de las escalas tiene que haber una parte pedagógica de lo que tenemos que saber para… tomar decisiones
// inteligentes… no solo de proyectos, sino conocimiento esencial de ese tema a esa escala… lo esencial, lo profundo y
// la maestría.» Started with the aldea's Energía and Política to validate design and content before the other 86.
//
// The texts are markdown files in `saber/<escala>/<area>/<nivel>.md`, written by the `redactor-saber` agent and checked
// by `verificador-saber` (`.claude/agents/`). Each file is its own chunk, fetched only when an area with knowledge is
// opened. The format is fixed (see the writer's instructions): front matter, nine `##` sections, a small markdown
// subset and `[n]` citations that point at the numbered «Fuentes». This file parses that subset into plain data; the
// page draws it with React elements, so nothing in a file can inject HTML.

import type { IdArea, IdEscala } from './escalas';

export type Nivel = 'esencial' | 'profundo' | 'maestria';
export const NIVELES: Array<{ id: Nivel; nombre: string; para: string; puntos: number }> = [
  { id: 'esencial', nombre: 'Esencial', para: 'Para cualquier vecino: lo imprescindible para opinar y votar.', puntos: 1 },
  { id: 'profundo', nombre: 'Profundo', para: 'Para quien lleva el proyecto: cómo se calcula, se elige y se hace.', puntos: 2 },
  { id: 'maestria', nombre: 'Maestría', para: 'Para quien diseña los modelos: teoría, evidencia y lo que falta por inventar.', puntos: 3 },
];
export const esNivel = (x: string | null): x is Nivel => x === 'esencial' || x === 'profundo' || x === 'maestria';

const ARCHIVOS = import.meta.glob('./saber/*/*/*.md', { query: '?raw', import: 'default' }) as Record<string, () => Promise<string>>;
const ruta = (e: IdEscala, a: IdArea, n: Nivel) => `./saber/${e}/${a}/${n}.md`;

/** The levels written for this scale and area, in order (known without fetching anything). */
export function nivelesDe(escala: IdEscala, area: IdArea): Nivel[] {
  return NIVELES.map(n => n.id).filter(n => ARCHIVOS[ruta(escala, area, n)]);
}

/** Every scale and area that has at least one level written, in the order of the scales and areas. */
export function publicados(orden: { escalas: IdEscala[]; areas: IdArea[] }): Array<{ escala: IdEscala; area: IdArea }> {
  const hay = new Set(Object.keys(ARCHIVOS).map(k => k.split('/').slice(2, 4).join('/')));
  return orden.escalas.flatMap(escala => orden.areas.filter(area => hay.has(`${escala}/${area}`)).map(area => ({ escala, area })));
}

// ── The document ──
export type Inline = string;
export type Bloque =
  | { t: 'p'; texto: Inline }
  | { t: 'h3'; texto: Inline }
  | { t: 'ul' | 'ol'; items: Inline[]; desde?: number }
  | { t: 'idea'; texto: Inline }
  | { t: 'tabla'; cabecera: Inline[]; filas: Inline[][] };
export type Tipo = 'normal' | 'ejemplo' | 'espana' | 'decidir' | 'abiertas' | 'fuentes';
export type Seccion = { id: string; titulo: string; tipo: Tipo; bloques: Bloque[] };
export type Fuente = { n: number; texto: Inline };
export type Documento = { titulo: string; nivel: Nivel; resumen: string; palabras: number; minutos: number; secciones: Seccion[]; fuentes: Fuente[] };

const slug = (t: string) => 's-' + t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
function tipoDe(titulo: string): Tipo {
  const t = titulo.toLowerCase();
  if (t.startsWith('ejemplo')) return 'ejemplo';
  if (t.startsWith('en españa')) return 'espana';
  if (t.startsWith('para decidir')) return 'decidir';
  if (t.startsWith('preguntas abiertas')) return 'abiertas';
  if (t.startsWith('fuentes')) return 'fuentes';
  return 'normal';
}
const celdas = (linea: string) => linea.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(c => c.trim());

export function parsear(md: string): Documento {
  const texto = md.replace(/\r\n?/g, '\n');
  const meta: Record<string, string> = {};
  let cuerpo = texto;
  const fm = /^---\n([\s\S]*?)\n---\n?/.exec(texto);
  if (fm) {
    cuerpo = texto.slice(fm[0].length);
    for (const l of fm[1].split('\n')) {
      const m = /^(\w+):\s*(.*)$/.exec(l);
      if (m) meta[m[1]] = m[2].trim();
    }
  }
  const secciones: Seccion[] = [];
  let actual: Seccion = { id: 's-inicio', titulo: '', tipo: 'normal', bloques: [] };
  const lineas = cuerpo.split('\n');
  let i = 0;
  const cerrar = () => { if (actual.titulo || actual.bloques.length) secciones.push(actual); };
  while (i < lineas.length) {
    const l = lineas[i];
    const s = l.trim();
    if (!s) { i++; continue; }
    if (/^#\s/.test(s)) { i++; continue; } // a stray title: the page has its own
    if (/^##\s/.test(s)) {
      cerrar();
      const titulo = s.replace(/^##\s+/, '');
      actual = { id: slug(titulo), titulo, tipo: tipoDe(titulo), bloques: [] };
      i++; continue;
    }
    if (/^###\s/.test(s)) { actual.bloques.push({ t: 'h3', texto: s.replace(/^###\s+/, '') }); i++; continue; }
    if (s.startsWith('|')) {
      const filas: string[][] = [];
      while (i < lineas.length && lineas[i].trim().startsWith('|')) {
        const c = celdas(lineas[i]);
        if (!c.every(x => /^:?-{2,}:?$/.test(x))) filas.push(c);
        i++;
      }
      if (filas.length) actual.bloques.push({ t: 'tabla', cabecera: filas[0], filas: filas.slice(1) });
      continue;
    }
    if (/^>\s?/.test(s)) {
      const partes: string[] = [];
      while (i < lineas.length && /^>\s?/.test(lineas[i].trim())) { partes.push(lineas[i].trim().replace(/^>\s?/, '')); i++; }
      actual.bloques.push({ t: 'idea', texto: partes.join(' ').replace(/^\*\*idea clave[:.]?\*\*\s*/i, '') });
      continue;
    }
    if (/^[-*]\s+/.test(s) || /^\d+[.)]\s+/.test(s)) {
      const ol = /^\d+[.)]\s+/.test(s);
      const desde = ol ? parseInt(s, 10) : undefined;
      const items: string[] = [];
      while (i < lineas.length) {
        const x = lineas[i].trim();
        if (ol ? /^\d+[.)]\s+/.test(x) : /^[-*]\s+/.test(x)) { items.push(x.replace(ol ? /^\d+[.)]\s+/ : /^[-*]\s+/, '')); i++; continue; }
        // A wrapped item continues on the next line (indented, and not a new block).
        if (x && /^\s+/.test(lineas[i]) && !/^([-*]|\d+[.)])\s+/.test(x) && items.length) { items[items.length - 1] += ' ' + x; i++; continue; }
        break;
      }
      actual.bloques.push({ t: ol ? 'ol' : 'ul', items, desde });
      continue;
    }
    // A paragraph: every line until a blank one or another block.
    const partes: string[] = [];
    while (i < lineas.length) {
      const x = lineas[i].trim();
      if (!x || /^(#{1,3}\s|\||>|[-*]\s|\d+[.)]\s)/.test(x)) break;
      partes.push(x); i++;
    }
    actual.bloques.push({ t: 'p', texto: partes.join(' ') });
  }
  cerrar();

  // «Fuentes» becomes a numbered list the citations can point at; it is drawn apart, not as a section.
  const fuentes: Fuente[] = [];
  const ix = secciones.findIndex(x => x.tipo === 'fuentes');
  if (ix >= 0) {
    for (const b of secciones[ix].bloques) {
      if (b.t === 'ol' || b.t === 'ul') b.items.forEach((it, k) => fuentes.push({ n: (b.t === 'ol' ? b.desde || 1 : 1) + k, texto: it }));
      else if (b.t === 'p') { const m = /^(\d+)[.)]\s*(.*)$/.exec(b.texto); if (m) fuentes.push({ n: +m[1], texto: m[2] }); }
    }
    secciones.splice(ix, 1);
  }
  // Reading time: the text, not the list of sources.
  const palabras = cuerpo.split(/\n##\s+Fuentes/i)[0].replace(/\[(\d+(?:\s*[,–-]\s*\d+)*)\]/g, '').split(/\s+/).filter(Boolean).length;
  const nivel = esNivel(meta.nivel || null) ? (meta.nivel as Nivel) : 'esencial';
  return { titulo: meta.titulo || '', nivel, resumen: meta.resumen || '', palabras, minutos: Math.max(1, Math.round(palabras / 200)), secciones, fuentes };
}

const cache = new Map<string, Promise<Documento>>();
export function cargar(escala: IdEscala, area: IdArea, nivel: Nivel): Promise<Documento> | null {
  const r = ruta(escala, area, nivel);
  const f = ARCHIVOS[r];
  if (!f) return null;
  let p = cache.get(r);
  if (!p) {
    p = f().then(parsear);
    p.catch(() => cache.delete(r));
    cache.set(r, p);
  }
  return p;
}

// ── Inline text: **bold**, *italic*, [link](https://…) and [n] citations ──
export type Pieza =
  | { t: 'txt'; v: string }
  | { t: 'b' | 'i'; hijos: Pieza[] }
  | { t: 'a'; href: string; hijos: Pieza[] }
  | { t: 'cita'; ns: number[] };

const RE = /\*\*(.+?)\*\*|\*([^*\s][^*]*?)\*|\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|\[(\d+(?:\s*[,–-]\s*\d+)*)\](?!\()/g;
function numeros(s: string): number[] {
  const out: number[] = [];
  for (const parte of s.split(',')) {
    const m = /^\s*(\d+)\s*(?:[–-]\s*(\d+))?\s*$/.exec(parte);
    if (!m) continue;
    const a = +m[1], b = m[2] ? +m[2] : a;
    for (let k = a; k <= Math.min(b, a + 30); k++) out.push(k);
  }
  return out;
}
export function piezas(texto: string): Pieza[] {
  const out: Pieza[] = [];
  let ultimo = 0;
  // A regular expression of its own for each call: bold and links call this again for what they hold, and a shared
  // global one would have its position reset by the inner call (found the hard way: the page hung on its first bold).
  const re = new RegExp(RE.source, 'g');
  for (let m = re.exec(texto); m; m = re.exec(texto)) {
    if (m.index > ultimo) out.push({ t: 'txt', v: texto.slice(ultimo, m.index) });
    if (m[1] !== undefined) out.push({ t: 'b', hijos: piezas(m[1]) });
    else if (m[2] !== undefined) out.push({ t: 'i', hijos: piezas(m[2]) });
    else if (m[3] !== undefined) out.push({ t: 'a', href: m[4], hijos: piezas(m[3]) });
    else out.push({ t: 'cita', ns: numeros(m[5]) });
    ultimo = re.lastIndex;
  }
  if (ultimo < texto.length) out.push({ t: 'txt', v: texto.slice(ultimo) });
  return out;
}
