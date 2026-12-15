// The data of humanity.wiki/contabilidad and the calls to `src/server/contabilidad/`. Amounts are always cents.
import type { Desglose, Linea, Regimen } from '../../utils/contabilidad/facturas';
import type { Modelo, Vencimiento } from '../../utils/contabilidad/impuestos';
import type { Metodo, Sentido } from '../../utils/contabilidad/prestamos';

export type Contraparte = { id?: string; nombre: string; nif: string; pais: string; direccion: string; email: string };
export type Contacto = Contraparte & { id: string; cuenta: string | null; regimen: Regimen | null };
export type Factura = {
  id: string; tipo: 'emitida' | 'recibida'; estado: 'borrador' | 'registrada' | 'anulada'; numero: string | null; fecha: string; fecha_iva: string; vencimiento: string | null;
  contraparte: Contraparte; concepto: string; lineas: Linea[]; desglose: Desglose[]; regimen: Regimen; cuenta: string; actividad: 'economica' | 'propia'; deducible: number;
  base: number; iva: number; retencion_pct: number; retencion: number; total: number; pagado: number; rectifica_id: string | null; notas: string | null; con_archivo: boolean; archivo_nombre: string | null; drive_url: string | null;
  vf: { modo: string; huella: string; estado: string; csv?: string; error?: string; prueba?: { aceptada: boolean; estado: string; error: string | null; cuando: string } } | null;
};
export type Banco = { id: string; nombre: string; ultimos: string | null; saldo: number | null; hasta: string | null };
export type Estado = {
  ajustes: { entidad: { nombre: string; nif: string; direccion: string; email: string; iban: string; representante: string; representante_nif: string }; serie: string; inicio: string; modelos: string[]; compensar_inicial: number; base_202: number; nominas_economica: boolean; verifactu: 'apagado' | 'pruebas' | 'real'; verifactu_probado: string | null; pie_factura: string };
  admin: boolean; conexiones: { drive: boolean; certificado: boolean; certificado_nombre: string | null; correo: boolean; lector: boolean };
  contactos: Contacto[]; cuentas: Array<{ codigo: string; nombre: string }>; bancos: Banco[]; pasos: Array<{ id: string; hecho_at: string | null; nota: string }>; accesos: Array<{ email: string }>;
};
export type Pendiente = { id: string; tipo: 'emitida' | 'recibida'; pendiente: number; fecha: string; nombre: string; numero: string };
export type MovimientoBanco = { id: string; banco_id: string; fecha: string; concepto: string; importe: number; saldo: number | null; estado: 'pendiente' | 'cuadrado'; categoria: string | null; facturas: Array<{ id: string; nombre: string; numero: string | null; tipo: string }> | null; prestamos: Array<{ id: string; nombre: string }> | null; propuestas?: Array<{ id: string; puntos: number; motivo: string }>; sugerida?: string | null };
export type Pago = { id: string; fecha: string; capital: number; interes: number; retencion: number; donado: number; movimiento_id: string | null };
export type Prestamo = { id: string; sentido: Sentido; nombre: string; privado: { nif?: string; iban?: string; direccion?: string; email?: string }; proyecto: string | null; vinculado: boolean; residente: boolean; principal: number; amortizado: number; interes: number; retencion: number; inicio: string; meses: number; cada: number; metodo: Metodo; notas: string | null; pagos: Pago[]; pendiente: number };
export type Presentacion = { id: string; resultado: number; justificante: string | null; por: string; presentada_el: string };
export type VencimientoConDatos = Vencimiento & { titulo: string; pagina: string; presentado: Presentacion | null; calculo: Modelo };
export type Impuestos = { anio: number; hoy: string; inicio: string; vencimientos: VencimientoConDatos[]; nominas: Array<{ id: string; fecha: string; trabajador: string; bruto: number; irpf: number; ss_trabajador: number; ss_empresa: number }> };
export type Libros = { anio: number; anteriores: number; cuentas: Array<{ cuenta: string; nombre: string; debe: number; haber: number; saldo: number }>; diario: Array<{ id: string; n: number; fecha: string; concepto: string; origen: string; anula_id: string | null; anulado: boolean; apuntes: Array<{ cuenta: string; debe: number; haber: number }> }> };
export type Acceso = { sesion: boolean; email: string | null; autorizado: boolean; admin: boolean; hayCodigo: boolean; dentro: boolean; listo: boolean };

/** Fired when the pass has expired while somebody works: the page goes back to the door. */
export const FUERA = 'contabilidad-fuera';
const BASE = '/api/contabilidad';
export async function llamar<T = any>(ruta: string, metodo = 'GET', cuerpo?: unknown, cabeceras: Record<string, string> = {}): Promise<T> {
  const bytes = cuerpo instanceof Blob;
  let r: Response;
  try { r = await fetch(BASE + ruta, { method: metodo, credentials: 'same-origin', headers: { ...(cuerpo === undefined ? {} : { 'Content-Type': bytes ? 'application/octet-stream' : 'application/x-contabilidad-json' }), ...cabeceras }, body: cuerpo === undefined ? undefined : bytes ? cuerpo : JSON.stringify(cuerpo) }); }
  catch { throw new Error('No hay conexión. Nada se ha perdido: vuelve a intentarlo.'); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { if (j?.puerta) window.dispatchEvent(new Event(FUERA)); throw new Error(j?.error || `Error ${r.status}`); }
  return j as T;
}
export const urlArchivo = (id: string, bajar = false) => `${BASE}/facturas/${id}/archivo${bajar ? '?bajar=1' : ''}`;
export const urlRecibo = (p: string, g: string) => `${BASE}/prestamos/${p}/pagos/${g}/recibo`;
export async function traerBytes(ruta: string): Promise<Blob> { const r = await fetch(BASE + ruta, { credentials: 'same-origin' }); if (!r.ok) throw new Error((await r.json().catch(() => ({})))?.error || 'No se ha podido traer el archivo.'); return r.blob(); }
/** A spreadsheet from rows, in the browser. SheetJS is loaded only when somebody asks for one. */
export async function bajarExcel(nombre: string, hojas: Record<string, Array<Array<string | number | null>>>) {
  const X = await import('xlsx'), w = X.utils.book_new();
  for (const [n, f] of Object.entries(hojas)) X.utils.book_append_sheet(w, X.utils.aoa_to_sheet(f), n.slice(0, 31));
  X.writeFile(w, `${nombre}.xlsx`);
}
/** Rows of an Excel or CSV the person chooses. */
export async function leerHoja(f: File): Promise<unknown[][]> {
  if (/\.(csv|txt)$/i.test(f.name)) { const { leerCsv } = await import('../../utils/contabilidad/extracto'); return leerCsv(await textoDe(f)); }
  const X = await import('xlsx'), w = X.read(await f.arrayBuffer());
  return X.utils.sheet_to_json(w.Sheets[w.SheetNames[0]], { header: 1, raw: true, defval: null }) as unknown[][];
}
/** Spanish banks still send Latin-1 text: if it is not valid UTF-8, it is that. */
export async function textoDe(f: File) { const b = await f.arrayBuffer(); try { return new TextDecoder('utf-8', { fatal: true }).decode(b); } catch { return new TextDecoder('windows-1252').decode(b); } }
