// The shared notes of the Alberche page: points of interest on the map, a note per parcel, the state of
// each document of the checklist and documents the team adds. Saved in `config.alberche` of the page by
// PUT /api/alberche/:pagina (src/server/alberche.ts); whatever arrives is cleaned here before use.
import { DOCUMENTOS, ESTADOS, type EstadoDoc } from './documentos';

export type TipoPunto = 'edificio' | 'agua' | 'acceso' | 'arbolado' | 'cultivo' | 'riesgo' | 'idea' | 'otro';
export const TIPOS_PUNTO: { id: TipoPunto; nombre: string }[] = [
  { id: 'edificio', nombre: 'Edificio' },
  { id: 'agua', nombre: 'Agua (pozo, fuente, balsa)' },
  { id: 'acceso', nombre: 'Acceso o camino' },
  { id: 'arbolado', nombre: 'Árbol o arbolado' },
  { id: 'cultivo', nombre: 'Cultivo' },
  { id: 'riesgo', nombre: 'Riesgo o problema' },
  { id: 'idea', nombre: 'Idea para el proyecto' },
  { id: 'otro', nombre: 'Otro' },
];

export type Punto = { id: string; lat: number; lon: number; titulo: string; tipo: TipoPunto; nota: string };
export type EstadoDocumento = { estado: EstadoDoc; enlace: string; nota: string };
export type DocumentoExtra = EstadoDocumento & { id: string; titulo: string; quien: string };
export type Notas = {
  puntos: Punto[];
  parcelas: Record<string, string>;
  documentos: Record<string, EstadoDocumento>;
  extra: DocumentoExtra[];
};

const texto = (v: any, max = 4000) => (typeof v === 'string' ? v.slice(0, max) : '');
const estadoValido = (v: any): EstadoDoc => (ESTADOS.some(e => e.id === v) ? v : 'pendiente');
const enlaceValido = (v: any) => {
  const s = texto(v, 600).trim();
  return /^https?:\/\//i.test(s) ? s : '';
};

/** What the page shows: the saved notes, completed with the checklist's starting states. */
export function limpiarNotas(g: any): Notas {
  const o = g && typeof g === 'object' ? g : {};
  const puntos: Punto[] = (Array.isArray(o.puntos) ? o.puntos : [])
    .filter((p: any) => p && Number.isFinite(p.lat) && Number.isFinite(p.lon))
    .slice(0, 300)
    .map((p: any) => ({
      id: texto(p.id, 40) || nuevoId(),
      lat: +p.lat, lon: +p.lon,
      titulo: texto(p.titulo, 200),
      tipo: TIPOS_PUNTO.some(t => t.id === p.tipo) ? p.tipo : 'otro',
      nota: texto(p.nota),
    }));
  const parcelas: Record<string, string> = {};
  for (const [k, v] of Object.entries(o.parcelas && typeof o.parcelas === 'object' ? o.parcelas : {})) {
    if (/^[0-9A-Z]{20}$/.test(k) && typeof v === 'string') parcelas[k] = v.slice(0, 4000);
  }
  const guardados = o.documentos && typeof o.documentos === 'object' ? o.documentos : {};
  const documentos: Record<string, EstadoDocumento> = {};
  for (const d of DOCUMENTOS) {
    const s = guardados[d.id];
    documentos[d.id] = s && typeof s === 'object'
      ? { estado: estadoValido(s.estado), enlace: enlaceValido(s.enlace), nota: texto(s.nota) }
      : { estado: d.defecto?.estado || 'pendiente', enlace: d.defecto?.enlace || '', nota: d.defecto?.nota || '' };
  }
  const extra: DocumentoExtra[] = (Array.isArray(o.extra) ? o.extra : []).slice(0, 200).map((x: any) => ({
    id: texto(x?.id, 40) || nuevoId(),
    titulo: texto(x?.titulo, 300),
    quien: texto(x?.quien, 300),
    estado: estadoValido(x?.estado),
    enlace: enlaceValido(x?.enlace),
    nota: texto(x?.nota),
  }));
  return { puntos, parcelas, documentos, extra };
}

export function nuevoId() {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
}
