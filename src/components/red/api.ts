import type { Ajustes } from '../../data/redIntercambio';

// The Red de Intercambio's calls to the server (src/server/redIntercambio.ts and the platform's own login). Every call
// says what went wrong in Spanish, ready to show; none throws.

export type Precio = { valor: number; comision: number; total: number };
export type Oferta = { id: number; producto_id: string; unidades: number; precio: number; created_at: string; mia: boolean; vendedor: string };
export type Anuncio = { id: number; tipo: 'necesito' | 'ofrezco'; texto: string; horas: number; created_at: string; mia: boolean; autor: string };
export type Movimiento = { tipo: string; puntos: number; producto_id: string | null; cantidad: number | null; detalle: string | null; created_at: string };
export type Yo = { nombre: string; admin: boolean; puntos: number; tenencias: { producto: string; unidades: number }[]; movimientos: Movimiento[] };
export type Estado = { ajustes: Ajustes; precios: Record<string, Precio>; yo: Yo | null; mercado: Oferta[]; tiempo: Anuncio[] };
export type Divisas = { fuente: string; datos: { fecha: string; tasas: Record<string, number> }[] };

type Res<T> = { ok: true; datos: T; error?: undefined } | { ok: false; error: string; datos?: undefined };

async function pedir<T>(url: string, init?: RequestInit): Promise<Res<T>> {
  try {
    const r = await fetch(url, { credentials: 'include', ...init });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) return { ok: false, error: j?.error || 'No se ha podido completar. Inténtalo otra vez.' };
    return { ok: true, datos: j as T };
  } catch { return { ok: false, error: 'Sin conexión con el servidor. Comprueba tu conexión e inténtalo otra vez.' }; }
}
const json = (metodo: string, cuerpo: unknown): RequestInit => ({ method: metodo, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo) });

export const leerEstado = () => pedir<Estado>('/api/red/estado');
export const leerDivisas = () => pedir<Divisas>('/api/red/divisas');
export const comprar = (producto: string, lotes: number) => pedir<{ puntos: number }>('/api/red/comprar', json('POST', { producto, lotes }));
export const ponerALaVenta = (producto: string, unidades: number, precio: number) => pedir<{ id: number }>('/api/red/ofertas', json('POST', { producto, unidades, precio }));
export const comprarOferta = (id: number) => pedir<unknown>(`/api/red/ofertas/${id}/comprar`, { method: 'POST' });
export const retirarOferta = (id: number) => pedir<unknown>(`/api/red/ofertas/${id}`, { method: 'DELETE' });
export const publicarTiempo = (tipo: string, texto: string, horas: number) => pedir<unknown>('/api/red/tiempo', json('POST', { tipo, texto, horas }));
export const retirarTiempo = (id: number) => pedir<unknown>(`/api/red/tiempo/${id}`, { method: 'DELETE' });
export const enviarProveedor = (tipo: string, texto: string) => pedir<unknown>('/api/red/proveedores', json('POST', { tipo, texto }));
export const guardarAjustes = (a: Ajustes) => pedir<{ ajustes: Ajustes }>('/api/red/ajustes', json('PUT', a));

// ── Account: the platform's own (same accounts as humanity.wiki and the planner) ──
export const entrar = (email: string, clave: string) => pedir<{ user: unknown }>('/api/auth/login', json('POST', { email: email.trim(), password: clave }));
export const registrarse = (nombre: string, email: string, clave: string) =>
  pedir<{ user: unknown }>('/api/auth/register', json('POST', { name: nombre.trim(), email: email.trim(), password: clave }));
export const salir = () => pedir<unknown>('/api/auth/logout', { method: 'POST' });
