// The data of humanity.wiki/utilidad-publica (2026-12-15) and the calls to `src/server/utilidadPublica.ts`.

export type Tarea = {
  id: number; fase: number; titulo: string; detalle: string; responsable: string; fecha: string | null;
  puntos: number; orden: number; hecho: boolean; hecho_at: string | null;
};
export type EstadoPapel = 'falta' | 'subido' | 'firmado';
export type Documento = {
  id: number; categoria: string; titulo: string; detalle: string; estado: EstadoPapel; borrador: string | null; tarea_id: number | null;
  nombre: string | null; tipo: string | null; bytes: number | null; orden: number; tiene_archivo: boolean;
  actualizado: string; borrado: string | null;
};
export type Borrador = { clave: string; titulo: string; firma: string; texto: string };
export type Estado = { tareas: Tarea[]; documentos: Documento[]; borradores: Borrador[] };
export type Acceso = { dentro: boolean; hayCodigo: boolean; admin: boolean };

export const BASE = '/api/utilidad-publica';

export async function llamar<T>(ruta: string, opciones: RequestInit & { json?: unknown } = {}): Promise<T> {
  const { json, ...resto } = opciones;
  const r = await fetch(BASE + ruta, {
    credentials: 'same-origin',
    ...resto,
    headers: json !== undefined ? { 'Content-Type': 'application/json', ...(resto.headers || {}) } : resto.headers,
    body: json !== undefined ? JSON.stringify(json) : resto.body,
  });
  const datos = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error((datos as any)?.error || 'Algo ha fallado. Prueba otra vez.'), { status: r.status });
  return datos as T;
}

// Browsers leave `File.type` empty for some office files: the extension decides then.
const POR_EXTENSION: Record<string, string> = {
  pdf: 'application/pdf', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp',
  doc: 'application/msword', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xls: 'application/vnd.ms-excel', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  odt: 'application/vnd.oasis.opendocument.text', ods: 'application/vnd.oasis.opendocument.spreadsheet',
  txt: 'text/plain', csv: 'text/csv',
};
export const ACEPTA = Object.keys(POR_EXTENSION).map(e => '.' + e).join(',');

export async function subirArchivo(documentoId: number, archivo: File): Promise<void> {
  const ext = archivo.name.split('.').pop()?.toLowerCase() || '';
  const tipo = POR_EXTENSION[ext] || archivo.type;
  if (archivo.size > 20 * 1024 * 1024) throw new Error('El archivo supera los 20 MB.');
  const q = new URLSearchParams({ type: tipo, nombre: archivo.name });
  await llamar(`/documentos/${documentoId}/archivo?${q}`, {
    method: 'POST', headers: { 'Content-Type': 'application/octet-stream' }, body: archivo,
  });
}

/** Points for a paper: having it is worth something, having it signed or final is worth more. */
export const PUNTOS_PAPEL: Record<EstadoPapel, number> = { falta: 0, subido: 10, firmado: 20 };

export const HOY = () => new Date().toISOString().slice(0, 10);
export const ENTREGA = '2027-02-26';

export function fechaCorta(f: string | null): string {
  if (!f) return 'sin fecha';
  const [a, m, d] = f.split('-').map(Number);
  return new Date(a, m - 1, d).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
}
export function diasHasta(f: string): number {
  const [a, m, d] = f.split('-').map(Number);
  const hoy = new Date(); hoy.setHours(0, 0, 0, 0);
  return Math.round((new Date(a, m - 1, d).getTime() - hoy.getTime()) / 86400000);
}
