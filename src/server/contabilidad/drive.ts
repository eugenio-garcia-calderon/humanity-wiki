// Google Drive, through a small script that lives in the association's own Google account (Apps Script «aplicación web»).
// Why not the platform's Google connection: reading the folders people already use needs Google's full Drive
// permission, which requires a paid security audit of the app. The script only touches the folder it is given, runs as
// the account that owns it and answers only to whoever sends its key. Its text is in
// `src/utils/contabilidad/scriptDrive.ts`; its address and key are stored encrypted.
import { secreto, Aviso } from './nucleo.js';

export const URL_SCRIPT = /^https:\/\/script\.google\.com\/(?:a\/macros\/[\w.-]+|macros)\/s\/[\w-]+\/exec$/;
export async function llamarDrive(db: any, cuerpo: Record<string, unknown>): Promise<any> {
  const s = await secreto(db, 'drive');
  if (!s?.url || !URL_SCRIPT.test(s.url)) throw new Aviso('Drive todavía no está conectado. Se conecta en Ajustes.', 409);
  let j: any = null;
  try {
    const r = await fetch(s.url, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ ...cuerpo, clave: s.clave }), signal: AbortSignal.timeout(45000) });
    j = await r.json().catch(() => null);
  } catch { throw new Aviso('Google Drive no ha contestado. Vuelve a intentarlo en un minuto.', 502); }
  if (!j) throw new Aviso('El script de Drive no contesta como debe. Revisa que esté desplegado con acceso «Cualquier persona» y vuelve a pegar su dirección en Ajustes.', 502);
  if (j.error) throw new Aviso(`Drive: ${String(j.error).slice(0, 200)}`, 502);
  return j;
}
export const guardarEnDrive = (db: any, x: { anio: number; trimestre: number; carpeta: 'Facturas Emitidas' | 'Facturas Recibidas' | 'Resguardo de Impuestos Presentados'; nombre: string; tipo: string; bytes: Buffer }) =>
  llamarDrive(db, { accion: 'guardar', anio: x.anio, trimestre: x.trimestre, carpeta: x.carpeta, nombre: x.nombre, tipo: x.tipo, base64: x.bytes.toString('base64') }) as Promise<{ id: string; url: string }>;
