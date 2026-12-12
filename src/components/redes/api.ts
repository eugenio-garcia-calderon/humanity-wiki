// The data of humanity.wiki/redes (2026-12-12) and the calls to `src/server/redes.ts`.
import { Instagram, Facebook, Linkedin, Twitter, Youtube, type LucideIcon } from 'lucide-react';

export type Red = 'instagram' | 'facebook' | 'linkedin' | 'x' | 'youtube';
export type InfoRed = { nombre: string; limite: number; disponible: boolean; necesitaImagen?: boolean; estilo: string };

export type Cuenta = {
  id: string; red: Red; externo_id: string; nombre: string | null; usuario: string | null; foto: string | null;
  conectada_at: string; rota_desde: string | null; rota_porque: string | null; con_llave: boolean; leida_at: string | null;
};
export type Estado = {
  redes: Record<Red, InfoRed>;
  meta: { configurada: boolean; faltan: string[]; vuelta: string; permisos: string[]; version: string };
  ia: boolean;
  cuentas: Cuenta[];
};
export type Metricas = { me_gusta?: number; comentarios?: number; compartidos?: number; guardados?: number | null; alcance?: number | null; seguidores?: number | null };
export type Version = {
  id?: string; red: Red; texto: string; activa: boolean;
  estado?: 'pendiente' | 'publicando' | 'publicada' | 'error' | 'sin_cuenta'; enlace?: string | null; error?: string | null;
  publicada_at?: string | null; metricas?: Metricas; cuenta_id?: string | null;
};
export type EstadoPublicacion = 'borrador' | 'aprobada' | 'publicada' | 'parcial' | 'error';
export type Publicacion = {
  id: string; idea: string; imagen: string | null; estado: EstadoPublicacion; programada_at: string | null;
  aprobada_at: string | null; created_at: string; updated_at: string; versiones: Version[];
};
export type Aprendizaje = { id: string; tipo: 'funciona' | 'no_funciona' | 'idea'; texto: string; red: Red | null; autor: 'humano' | 'ia'; created_at: string };
export type Reciente = { id: string; texto: string; fecha: string; enlace: string; imagen: string | null; me_gusta: number; comentarios: number; compartidos: number; guardados?: number | null; alcance?: number | null };
export type CuentaConNumeros = { id: string; red: Red; nombre: string | null; usuario: string | null; foto: string | null; recientes: Reciente[]; leida_at: string | null; serie: Array<{ dia: string; seguidores: number | null; publicaciones: number | null }> };
export type Persona = {
  id: string; red: Red; externo_id: string; usuario: string | null; nombre: string | null; comentarios: number; menciones: number;
  primera_at: string | null; ultima_at: string | null; notas: string; puntos: number;
  ultimas: Array<{ tipo: 'comentario' | 'mencion'; texto: string; enlace: string | null; fecha: string | null }>;
};

export const ICONO: Record<Red, LucideIcon> = { instagram: Instagram, facebook: Facebook, linkedin: Linkedin, x: Twitter, youtube: Youtube };
/** The colour of each network, as Tailwind classes (no hex: src/components/ui/CLAUDE.md). */
export const COLOR: Record<Red, { fondo: string; texto: string; suave: string; anillo: string }> = {
  instagram: { fondo: 'bg-pink-600', texto: 'text-pink-600', suave: 'bg-pink-50', anillo: 'ring-pink-200' },
  facebook: { fondo: 'bg-blue-600', texto: 'text-blue-600', suave: 'bg-blue-50', anillo: 'ring-blue-200' },
  linkedin: { fondo: 'bg-sky-700', texto: 'text-sky-700', suave: 'bg-sky-50', anillo: 'ring-sky-200' },
  x: { fondo: 'bg-slate-900', texto: 'text-slate-900', suave: 'bg-slate-100', anillo: 'ring-slate-300' },
  youtube: { fondo: 'bg-red-600', texto: 'text-red-600', suave: 'bg-red-50', anillo: 'ring-red-200' },
};
export const ORDEN_REDES: Red[] = ['instagram', 'facebook', 'linkedin', 'x', 'youtube'];

export const ETIQUETA_ESTADO: Record<EstadoPublicacion, { texto: string; clase: string }> = {
  borrador: { texto: 'Borrador', clase: 'bg-slate-100 text-slate-700' },
  aprobada: { texto: 'Aprobada', clase: 'bg-amber-100 text-amber-800' },
  publicada: { texto: 'Publicada', clase: 'bg-emerald-100 text-emerald-800' },
  parcial: { texto: 'Publicada en parte', clase: 'bg-orange-100 text-orange-800' },
  error: { texto: 'Con error', clase: 'bg-red-100 text-red-800' },
};

export async function llamar<T = any>(ruta: string, opciones?: { metodo?: string; cuerpo?: any }): Promise<T> {
  const r = await fetch(`/api/redes${ruta}`, {
    method: opciones?.metodo || 'GET', credentials: 'same-origin',
    headers: opciones?.cuerpo !== undefined ? { 'Content-Type': 'application/json' } : undefined,
    body: opciones?.cuerpo !== undefined ? JSON.stringify(opciones.cuerpo) : undefined,
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j?.error || `Error ${r.status}`);
  return j as T;
}

/** «2026-12-14T18:30» for an <input type="datetime-local">, in the browser's own time zone. */
export const aLocal = (iso: string | null) => {
  if (!iso) return '';
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};
export const fechaLarga = (iso: string | null) => iso
  ? new Date(iso).toLocaleString('es-ES', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
  : '';
export const fechaCorta = (iso: string | null) => iso ? new Date(iso).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
export const interacciones = (m?: Metricas | Reciente) => m ? (m.me_gusta || 0) + (m.comentarios || 0) + (m.compartidos || 0) : 0;
