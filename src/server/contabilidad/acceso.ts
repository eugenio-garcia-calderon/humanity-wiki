// ============================================================================
// WHO ENTERS humanity.wiki/contabilidad: an authorised account AND the code
// ============================================================================
// Eugenio asked for a code. `/utilidad-publica` opens with a code alone; this page does not, and the difference is
// deliberate (memory/03_DECISIONS.md, 2026-12-15): here are people's tax numbers and bank accounts, and buttons that
// issue invoices. A short code can be tried from many addresses and the limiter counts per IP. So the code is the second key: first a session of an administrator, or of an account whose verified-by-login
// e-mail an administrator has put on the list (`conta_accesos`).
//   · The code is not in the repository (it is public). An admin sets it the first time; it is kept as scrypt.
//   · Wrong codes go through the house limiter, per account.
//   · The pass is signed, lasts twelve hours, belongs to one account and dies when the code changes.
import type { Request, Response, NextFunction } from 'express';
import { sql } from 'drizzle-orm';
import crypto from 'node:crypto';
import type { Regla } from '../limites/index.js';

export const BASE = '/api/contabilidad';
export const COOKIE = 'conta_pase';
const HORAS = 12;
export const FRENO: Regla = { puerta: 'contabilidad-codigo', gracia: 4, baseSegundos: 30, topeSegundos: 3600, alFallar: 'cerrar' };

export const esAdmin = (req: Request) => !!req.user && (req.user.roleLevel ?? 0) >= 4;
export async function autorizado(db: any, req: Request): Promise<boolean> {
  if (!req.user) return false;
  if (esAdmin(req)) return true;
  // An account registered with somebody else's address must not open this: only a verified e-mail counts.
  if (!req.user.email || !req.user.emailVerified) return false;
  return (await db.execute(sql`SELECT 1 FROM conta_accesos WHERE email = ${req.user.email.toLowerCase()}`)).rows.length > 0;
}
export function hashCodigo(codigo: string) {
  const sal = crypto.randomBytes(16);
  return `scrypt$${sal.toString('hex')}$${crypto.scryptSync(codigo, sal, 32).toString('hex')}`;
}
export function codigoCorrecto(codigo: string, guardado: string) {
  const [tipo, sal, hash] = guardado.split('$');
  if (tipo !== 'scrypt' || !sal || !hash) return false;
  const a = crypto.scryptSync(codigo, Buffer.from(sal, 'hex'), 32), b = Buffer.from(hash, 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
export const codigoGuardado = async (db: any): Promise<string | null> => (await db.execute(sql`SELECT codigo_hash FROM conta_ajustes WHERE id = 1`)).rows[0]?.codigo_hash ?? null;

// The signing key is derived from the master key, never the master key itself (same idea as `redes.ts`).
const llave = () => (process.env.CLAVE_MAESTRA ? crypto.createHash('sha256').update(`contabilidad-pase:${process.env.CLAVE_MAESTRA}`).digest() : null);
export const hayLlave = () => !!llave();
const firma = (cuerpo: string, hash: string) => crypto.createHmac('sha256', llave()!).update(`${cuerpo}|${hash}`).digest('base64url');
export function ponerPase(res: Response, userId: string, hash: string) {
  const cuerpo = Buffer.from(JSON.stringify({ u: userId, c: Date.now() + HORAS * 3600_000 })).toString('base64url');
  cookie(res, `${cuerpo}.${firma(cuerpo, hash)}`, HORAS * 3600);
}
export const quitarPase = (res: Response) => cookie(res, '', 0);
function cookie(res: Response, valor: string, segundos: number) {
  res.setHeader('Set-Cookie', `${COOKIE}=${valor}; Path=${BASE}; HttpOnly; SameSite=Strict; Max-Age=${segundos}${process.env.NODE_ENV === 'production' ? '; Secure' : ''}`);
}
function paseValido(req: Request, hash: string): boolean {
  const valor = (req.headers.cookie || '').split(';').map(x => x.trim()).find(x => x.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1);
  const [cuerpo, f] = String(valor || '').split('.');
  if (!cuerpo || !f || !llave()) return false;
  const a = Buffer.from(f), b = Buffer.from(firma(cuerpo, hash));
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;
  try { const p = JSON.parse(Buffer.from(cuerpo, 'base64url').toString()); return p.u === req.user?.id && p.c > Date.now(); } catch { return false; }
}
export async function dentro(db: any, req: Request): Promise<boolean> {
  const hash = await codigoGuardado(db);
  return !!hash && paseValido(req, hash) && (await autorizado(db, req));
}
/** The gate of every route except the four of the door itself. */
export const puerta = (db: any) => async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (await dentro(db, req)) return next();
    res.status(401).json({ error: 'Escribe el código para entrar.', puerta: true });
  } catch (e: any) { console.error('[contabilidad] acceso:', e?.message || e); res.status(500).json({ error: 'No se ha podido comprobar el acceso.' }); }
};
