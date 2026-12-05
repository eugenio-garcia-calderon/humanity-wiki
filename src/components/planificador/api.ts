import { limpiarPlan, type Plan } from './modelo';
import { comprimirHasta, esHeic, heicAJpg } from '../../utils/prepararImagen';

// The planner's calls to the server (server/planificador.ts, server/auth.ts, server/prestamos.ts, uploads).
// Every call says what went wrong in Spanish, ready to show; none throws.

export type Sesion = { id: string; email: string; nombre: string } | null;
// Both shapes name every field (the other side's as `undefined`): tsconfig is not `strict`, and without it TypeScript
// does not narrow on `if (!r.ok)`.
type Res<T> = { ok: true; datos: T; error?: undefined; estado?: undefined } | { ok: false; error: string; estado?: number; datos?: undefined };

async function pedir<T>(url: string, init?: RequestInit): Promise<Res<T>> {
  try {
    const r = await fetch(url, { credentials: 'include', ...init });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) return { ok: false, error: j?.error || 'No se ha podido completar. Inténtalo otra vez.', estado: r.status };
    return { ok: true, datos: j as T };
  } catch { return { ok: false, error: 'Sin conexión con el servidor. Comprueba tu conexión e inténtalo otra vez.' }; }
}
const json = (metodo: string, cuerpo: unknown): RequestInit => ({ method: metodo, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo) });

// ── Account ──
export async function miSesion(): Promise<Sesion> {
  const r = await pedir<{ user: any }>('/api/auth/me');
  const u = r.ok ? r.datos.user : null;
  return u ? { id: u.id, email: u.email, nombre: u.displayName || u.name || u.email } : null;
}
export const entrar = (email: string, clave: string) => pedir<{ user: any }>('/api/auth/login', json('POST', { email: email.trim(), password: clave }));
export const registrarse = (nombre: string, email: string, clave: string) =>
  pedir<{ user: any }>('/api/auth/register', json('POST', { name: nombre.trim(), email: email.trim(), password: clave }));
export const salir = () => pedir<unknown>('/api/auth/logout', { method: 'POST' });
/** The invitation behind a sign-up link (`?invitacion=`): the invited address, the plan and who invited. */
export type Invitacion = { email: string; rol: string; plan: string; titulo: string; de: string; yaTieneCuenta: boolean };
export const leerInvitacion = (token: string) => pedir<Invitacion>(`/api/planificador/invitacion?t=${encodeURIComponent(token)}`);

// ── Plans ──
export type ResumenPlan = { id: string; title: string; updated_at: string; mio: boolean; portada: string | null; descripcion: string | null; rol: string };
export const listarPlanes = () => pedir<ResumenPlan[]>('/api/planificador/planes');
export const crearPlan = (titulo?: string) => pedir<{ id: string }>('/api/planificador/planes', json('POST', { titulo }));
export const borrarPlan = (id: string) => pedir<{ ok: true }>(`/api/planificador/planes/${encodeURIComponent(id)}`, { method: 'DELETE' });
export type PlanLeido = { id: string; version: number; plan: Plan; rol: string; puedeEditar: boolean; puedeGestionar: boolean; esDuenyo: boolean };
export async function leerPlan(id: string): Promise<Res<PlanLeido>> {
  const r = await pedir<PlanLeido>(`/api/planificador/planes/${encodeURIComponent(id)}`);
  return r.ok ? { ok: true, datos: { ...r.datos, plan: limpiarPlan(r.datos.plan) } } : r;
}
export type ResultadoGuardar =
  | { ok: true; version: number; dossier: string | null; conflicto?: undefined; plan?: undefined; error?: undefined; estado?: undefined }
  | { ok: false; conflicto: true; version: number; plan: Plan; dossier?: undefined; error?: undefined; estado?: undefined }
  | { ok: false; conflicto?: false; error: string; estado?: number; version?: undefined; plan?: undefined; dossier?: undefined };
export async function guardarPlan(id: string, plan: Plan, versionBase: number): Promise<ResultadoGuardar> {
  try {
    const r = await fetch(`/api/planificador/planes/${encodeURIComponent(id)}`, {
      method: 'PUT', credentials: 'include', headers: { 'Content-Type': 'application/x-planificador-json' },
      body: JSON.stringify({ plan, version_base: versionBase }),
    });
    const j = await r.json().catch(() => ({}));
    if (r.status === 409 && j?.plan) return { ok: false, conflicto: true, version: Number(j.version), plan: limpiarPlan(j.plan) };
    if (!r.ok) return { ok: false, error: j?.error || 'No se ha podido guardar.', estado: r.status };
    return { ok: true, version: Number(j.version), dossier: j.dossier || null };
  } catch { return { ok: false, error: 'Sin conexión: tus cambios siguen aquí y se guardarán al volver la conexión.' }; }
}

// ── Team ──
export type Equipo = {
  duenyo: { id: string; nombre: string; email?: string } | null;
  personas: { user_id: string; rol: string; nombre: string; email?: string }[];
  /** `enlace`: the signed sign-up link the invitation e-mail carries (null when the server cannot sign). */
  invitaciones: { id: string; email: string; rol: string; created_at: string; enlace: string | null }[];
  puedeGestionar: boolean; correoActivo: boolean;
};
export const leerEquipo = (id: string) => pedir<Equipo>(`/api/planificador/planes/${encodeURIComponent(id)}/equipo`);
export const invitar = (id: string, emails: string, rol: 'editar' | 'ver') =>
  pedir<{ concedidos: number; invitados: number; correos: number; correoActivo: boolean }>(`/api/planificador/planes/${encodeURIComponent(id)}/invitar`, json('POST', { emails, rol }));
export const quitarAcceso = (id: string, userId: string) => pedir<unknown>(`/api/planificador/planes/${encodeURIComponent(id)}/equipo/${encodeURIComponent(userId)}`, { method: 'DELETE' });
export const anularInvitacion = (id: string, inv: string) => pedir<unknown>(`/api/planificador/planes/${encodeURIComponent(id)}/invitacion/${encodeURIComponent(inv)}`, { method: 'DELETE' });

// ── Investors ──
export type Dossier = { pagina: string; planId: string; publicado: boolean; actualizado: string; plan: Plan; bloques: any[]; equipo: boolean };
export async function leerDossier(pagina: string): Promise<Res<Dossier>> {
  const r = await pedir<Dossier>(`/api/planificador/dossier/${encodeURIComponent(pagina)}`);
  return r.ok ? { ok: true, datos: { ...r.datos, plan: limpiarPlan(r.datos.plan) } } : r;
}
export type Firma = {
  id: string; bloque_id: string; nombre: string; documento: string; email: string; telefono: string;
  importe: number; interes: number; plazo_meses: number; estado: string; firmado_at: string; borrado_at: string | null; hay_justificante: boolean;
};
export const firmasDe = (pagina: string) => pedir<{ prestamos: Firma[] }>(`/api/prestamo/${encodeURIComponent(pagina)}/lista`);
export const cambiarEstadoFirma = (id: string, estado: string) => pedir<unknown>(`/api/prestamo/${encodeURIComponent(id)}/estado`, json('PUT', { estado }));

// ── Pictures ──
/** Uploads a picture (HEIC turned into JPG, big ones made smaller) and returns its address. */
export async function subirImagen(f: File): Promise<Res<string>> {
  try {
    let a = f;
    if (esHeic(a)) a = await heicAJpg(a);
    if (!/^image\/(png|jpe?g|webp|gif|avif)$/.test(a.type)) return { ok: false, error: 'Elige una imagen (JPG, PNG o WebP).' };
    if (a.size > 950 * 1024 && a.type !== 'image/gif') a = await comprimirHasta(a);
    const r = await fetch(`/api/uploads?type=${encodeURIComponent(a.type)}`, { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/octet-stream' }, body: a });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.url) return { ok: false, error: j?.error || 'No se ha podido subir la imagen.' };
    return { ok: true, datos: String(j.url) };
  } catch { return { ok: false, error: 'No se ha podido preparar o subir la imagen.' }; }
}
