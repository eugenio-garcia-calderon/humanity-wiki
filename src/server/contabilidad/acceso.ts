// ============================================================================
// WHO ENTERS humanity.wiki/contabilidad: whoever has the code
// ============================================================================
// The first version asked for an account AND the code. Eugenio asked for the code alone («haz que no tenga que entrar con
// la cuenta, solo con el código», 2026-12-15; memory/03_DECISIONS.md). What holds the door now:
//   · The code is not in the repository (it is public). Only an administrator, with a session, sets or changes it; it is
//     kept as scrypt. Settings, connections and the certificate also stay with an administrator's session.
//   · Wrong codes are counted twice: per address, and all strangers TOGETHER. The second count is the one that matters: a
//     short code falls in minutes to whoever tries from many addresses. An administrator's session is counted on its own,
//     so nobody can lock Eugenio out by failing on purpose.
//   · The pass is signed, lasts twelve hours and dies when the code changes.
import type { Request, Response, NextFunction } from 'express';
import { sql } from 'drizzle-orm';
import crypto from 'node:crypto';
import { anotarFallo, esperaPendiente, ipDe, levantarFreno, ritmo, type Regla } from '../limites/index.js';

export const BASE = '/api/contabilidad';
export const COOKIE = 'conta_pase';
const HORAS = 12;
export const FRENO: Regla = { puerta: 'contabilidad-codigo', gracia: 4, baseSegundos: 30, topeSegundos: 3600, alFallar: 'cerrar' };
const FRENO_TODOS: Regla = { puerta: 'contabilidad-codigo-todos', gracia: 8, baseSegundos: 60, topeSegundos: 3600, alFallar: 'cerrar' };

export const esAdmin = (req: Request) => !!req.user && (req.user.roleLevel ?? 0) >= 4;
/** Who did it, for the books. Nobody's name when they entered with the code alone. */
export const quien = (req: Request): string | null => req.user?.id ?? null;

/** One attempt at the code. Strangers go one at a time (a burst would be checked before the first failure is counted) and
 *  share one count, which a right code does not clear: it fades after a day without failures. */
export async function probarCodigo(db: any, req: Request, codigo: string, hash: string): Promise<{ bien: boolean; espera: number }> {
  const ip = ipDe(req);
  if (esAdmin(req)) {
    const espera = await esperaPendiente(db, FRENO, `admin-${req.user!.id}`); if (espera > 0) return { bien: false, espera };
    const bien = codigoCorrecto(codigo, hash);
    await (bien ? levantarFreno(db, FRENO, `admin-${req.user!.id}`) : anotarFallo(db, FRENO, `admin-${req.user!.id}`)); return { bien, espera: 0 };
  }
  return db.transaction(async (tx: any) => {
    if (!(await tx.execute(sql`SELECT pg_try_advisory_xact_lock(hashtext('contabilidad-codigo')) AS mio`)).rows[0].mio) return { bien: false, espera: 2 };
    await tx.execute(sql`DELETE FROM frenos WHERE clave LIKE ${`${FRENO_TODOS.puerta}:%`} AND actualizado < now() - interval '1 day'`);
    const espera = Math.max(await esperaPendiente(tx, FRENO, ip), await esperaPendiente(tx, FRENO_TODOS, 'todos')); if (espera > 0) return { bien: false, espera };
    const bien = codigoCorrecto(codigo, hash);
    if (bien) await levantarFreno(tx, FRENO, ip); else { await anotarFallo(tx, FRENO, ip); await ritmo(tx, FRENO_TODOS, 'todos'); }
    return { bien, espera: 0 };
  });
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
export function ponerPase(res: Response, hash: string) {
  const cuerpo = Buffer.from(JSON.stringify({ c: Date.now() + HORAS * 3600_000 })).toString('base64url');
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
  try { const p = JSON.parse(Buffer.from(cuerpo, 'base64url').toString()); return p.c > Date.now(); } catch { return false; }
}
export async function dentro(db: any, req: Request): Promise<boolean> {
  const hash = await codigoGuardado(db);
  return !!hash && paseValido(req, hash);
}
/** The gate of every route except the four of the door itself. */
export const puerta = (db: any) => async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (await dentro(db, req)) return next();
    res.status(401).json({ error: 'Escribe el código para entrar.', puerta: true });
  } catch (e: any) { console.error('[contabilidad] acceso:', e?.message || e); res.status(500).json({ error: 'No se ha podido comprobar el acceso.' }); }
};
