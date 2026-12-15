// ============================================================================
// RED DE INTERCAMBIO: the demo's server (2026-12-15, Eugenio). See src/data/redIntercambio.ts and migration 0273.
// ============================================================================
// A PILOT WITH TEST POINTS. Nothing here moves money or the platform's own points (`puntos`); the wallet is
// `red_carteras`, filled with a 100-point gift the first time an account opens the page.
//
// Prices are never taken from the browser: every purchase is priced here with `precioProducto` and the saved
// reference values, inside a transaction that locks the buyer's wallet (and the seller's, on the resale market), so
// two clicks cannot spend the same points twice.
//
// Second version (same day, Eugenio): participations are bought in EUROS (simulated in this pilot: nothing is charged)
// and produce every year a quantity of one measure; what their owner does not use is a surplus, which becomes points;
// points buy other measures from the network or from other people. No time bank.
//
// Routes (`/api/red/…`):
//   GET  estado            reference values, the open market, and — with a session — the wallet (created with the gift
//                          on the first call), participations, production not yet used, and last movements
//   POST comprar           { participacion, unidades }            buy participations (simulated payment in euros)
//   POST excedente         { medida, cantidad }                   turn part of one's production into points
//   POST intercambiar      { medida, cantidad }                   get production from the network with points (+ commission)
//   POST ofertas           { medida, cantidad, precio }           put part of one's production on sale for points
//   POST ofertas/:id/comprar                                      buy someone's offer; the seller gets it minus the commission
//   DELETE ofertas/:id                                            withdraw an own offer (the production comes back)
//   POST proveedores       { tipo, texto }                        «vendo una finca…»
//   GET  proveedores                                              administrators only
//   PUT  ajustes           Ajustes                                administrators only
//   GET  divisas                                                  the ECB's euro reference rates, last 90 days
import type { Express, Request, Response } from 'express';
import { sql } from 'drizzle-orm';
import { ROLE } from './auth.js';
import {
  MEDIDA, PARTICIPACION, limpiarAjustes, puntosDeExcedente, puntosDeIntercambio, redondear, type Ajustes, type IdMedida,
} from '../data/redIntercambio';

const REGALO = 100;
const MAX_PROVEEDORES_DIA = 5;      // per person and day
const MAX_UNIDADES = 20;          // participations per purchase
const esMedida = (m: unknown): m is IdMedida => typeof m === 'string' && m in MEDIDA;

/** Adds (or, negative, takes) production of one measure; false if there is not enough. Inside a transaction. */
async function moverExistencias(tx: any, userId: string, medida: IdMedida, cantidad: number): Promise<boolean> {
  if (cantidad >= 0) {
    await tx.execute(sql`INSERT INTO red_existencias (user_id, medida, cantidad) VALUES (${userId}, ${medida}, ${cantidad})
      ON CONFLICT (user_id, medida) DO UPDATE SET cantidad = red_existencias.cantidad + EXCLUDED.cantidad, updated_at = now()`);
    return true;
  }
  const r = filas(await tx.execute(sql`UPDATE red_existencias SET cantidad = cantidad + ${cantidad}, updated_at = now()
    WHERE user_id = ${userId} AND medida = ${medida} AND cantidad >= ${-cantidad} RETURNING cantidad`));
  return r.length > 0;
}

const err = (res: Response, estado: number, error: string) => res.status(estado).json({ error });
const esAdmin = (req: Request) => (req.user?.roleLevel ?? 0) >= ROLE.ADMIN;
const filas = (r: any) => (r?.rows ?? r ?? []) as any[];
const n = (v: unknown) => Number(v ?? 0);

async function leerAjustes(db: any): Promise<Ajustes> {
  const r = filas(await db.execute(sql`SELECT valores FROM red_ajustes WHERE id = 1`).catch(() => null));
  return limpiarAjustes(r[0]?.valores ?? null);
}

/** The wallet, created with the gift if this account has none yet. Idempotent: two calls at once give one gift. */
async function cartera(db: any, userId: string): Promise<number> {
  const nueva = filas(await db.execute(sql`
    INSERT INTO red_carteras (user_id, puntos) VALUES (${userId}, ${REGALO})
    ON CONFLICT (user_id) DO NOTHING RETURNING puntos`));
  if (nueva.length) {
    await db.execute(sql`INSERT INTO red_movimientos (user_id, tipo, puntos, detalle)
      VALUES (${userId}, 'regalo', ${REGALO}, 'Regalo de bienvenida a la Red de Intercambio')`);
    return REGALO;
  }
  return n(filas(await db.execute(sql`SELECT puntos FROM red_carteras WHERE user_id = ${userId}`))[0]?.puntos);
}

// ECB reference rates, kept for six hours. The page shows the point against currencies with them.
let divisas: { cuando: number; datos: { fecha: string; tasas: Record<string, number> }[] } | null = null;
async function leerDivisas() {
  if (divisas && Date.now() - divisas.cuando < 6 * 3600_000) return divisas.datos;
  const r = await fetch('https://www.ecb.europa.eu/stats/eurofxref/eurofxref-hist-90d.xml', { signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error(`BCE ${r.status}`);
  const xml = await r.text();
  const datos: { fecha: string; tasas: Record<string, number> }[] = [];
  for (const m of xml.matchAll(/<Cube time=['"](\d{4}-\d{2}-\d{2})['"]>([\s\S]*?)<\/Cube>/g)) {
    const tasas: Record<string, number> = {};
    for (const t of m[2].matchAll(/currency=['"]([A-Z]{3})['"]\s+rate=['"]([\d.]+)['"]/g)) tasas[t[1]] = Number(t[2]);
    datos.push({ fecha: m[1], tasas });
  }
  if (!datos.length) throw new Error('BCE sin datos');
  datos.sort((a, b) => a.fecha.localeCompare(b.fecha));
  divisas = { cuando: Date.now(), datos };
  return datos;
}

export function registrarRedIntercambio(app: Express, db: any) {
  app.get('/api/red/estado', async (req: Request, res: Response) => {
    try {
      const a = await leerAjustes(db);
      const [mercado] = await Promise.all([
        db.execute(sql`
          SELECT o.id, o.producto_id, o.unidades, o.precio, o.created_at, o.vendedor_id = ${req.user?.id ?? ''} AS mia,
                 COALESCE(NULLIF(u.display_name, ''), split_part(u.name, ' ', 1), 'Alguien de la red') AS vendedor
            FROM red_ofertas o LEFT JOIN users u ON u.id = o.vendedor_id
           WHERE o.estado = 'abierta' ORDER BY o.created_at DESC LIMIT 60`),
      ]);
      let yo: any = null;
      if (req.user) {
        const puntos = await cartera(db, req.user.id);
        const [ten, ex, mov] = await Promise.all([
          db.execute(sql`SELECT producto_id, unidades FROM red_tenencias WHERE user_id = ${req.user.id} AND unidades > 0`),
          db.execute(sql`SELECT medida, cantidad FROM red_existencias WHERE user_id = ${req.user.id} AND cantidad > 0`),
          db.execute(sql`SELECT tipo, puntos, euros, producto_id, cantidad, detalle, created_at FROM red_movimientos WHERE user_id = ${req.user.id} ORDER BY created_at DESC, id DESC LIMIT 30`),
        ]);
        yo = {
          nombre: req.user.displayName || req.user.name || '',
          admin: esAdmin(req),
          puntos,
          participaciones: filas(ten).filter(t => PARTICIPACION[t.producto_id]).map(t => ({ id: t.producto_id, unidades: n(t.unidades) })),
          existencias: filas(ex).filter(e => esMedida(e.medida)).map(e => ({ medida: e.medida, cantidad: n(e.cantidad) })),
          movimientos: filas(mov).map(m => ({ ...m, puntos: n(m.puntos), euros: m.euros == null ? null : n(m.euros), cantidad: m.cantidad == null ? null : n(m.cantidad) })),
        };
      }
      res.set('Cache-Control', 'no-store');
      res.json({
        ajustes: a, yo,
        mercado: filas(mercado).filter(o => esMedida(o.producto_id)).map(o => ({ id: o.id, medida: o.producto_id, cantidad: n(o.unidades), precio: n(o.precio), mia: o.mia, vendedor: o.vendedor, created_at: o.created_at })),
      });
    } catch (e: any) { console.error('red/estado', e); err(res, 500, 'No se ha podido cargar la red.'); }
  });

  // ── Buy participations (simulated payment in euros) ──
  app.post('/api/red/comprar', async (req: Request, res: Response) => {
    if (!req.user) return err(res, 401, 'Inicia sesión para comprar.');
    const p = PARTICIPACION[String(req.body?.participacion || '')];
    const unidades = Math.floor(Number(req.body?.unidades ?? 1));
    if (!p) return err(res, 400, 'Esa participación no existe.');
    if (!(unidades >= 1 && unidades <= MAX_UNIDADES)) return err(res, 400, `Puedes comprar entre 1 y ${MAX_UNIDADES} a la vez.`);
    try {
      await cartera(db, req.user.id);
      const produce = p.produce ? redondear(p.produce.cantidad * unidades) : 0;
      await db.transaction(async (tx: any) => {
        await tx.execute(sql`INSERT INTO red_tenencias (user_id, producto_id, unidades) VALUES (${req.user!.id}, ${p.id}, ${unidades})
          ON CONFLICT (user_id, producto_id) DO UPDATE SET unidades = red_tenencias.unidades + EXCLUDED.unidades, updated_at = now()`);
        if (p.produce) await moverExistencias(tx, req.user!.id, p.produce.medida, produce);
        await tx.execute(sql`INSERT INTO red_movimientos (user_id, tipo, puntos, euros, producto_id, cantidad, detalle)
          VALUES (${req.user!.id}, 'compra', 0, ${p.euros * unidades}, ${p.id}, ${unidades}, ${p.nombre})`);
      });
      res.json({ ok: true });
    } catch (e: any) { console.error('red/comprar', e); err(res, 500, 'No se ha podido completar la compra.'); }
  });

  // ── Surplus → points ──
  app.post('/api/red/excedente', async (req: Request, res: Response) => {
    if (!req.user) return err(res, 401, 'Inicia sesión.');
    const medida = req.body?.medida; const cantidad = redondear(Number(req.body?.cantidad));
    if (!esMedida(medida)) return err(res, 400, 'Esa medida no existe.');
    if (!(cantidad > 0)) return err(res, 400, 'Indica cuánto te sobra.');
    try {
      const a = await leerAjustes(db);
      const puntos = puntosDeExcedente(medida, cantidad, a);
      await cartera(db, req.user.id);
      const ok = await db.transaction(async (tx: any) => {
        if (!(await moverExistencias(tx, req.user!.id, medida, -cantidad))) return false;
        await tx.execute(sql`UPDATE red_carteras SET puntos = puntos + ${puntos}, updated_at = now() WHERE user_id = ${req.user!.id}`);
        await tx.execute(sql`INSERT INTO red_movimientos (user_id, tipo, puntos, producto_id, cantidad, detalle)
          VALUES (${req.user!.id}, 'excedente', ${puntos}, ${medida}, ${cantidad}, ${'Excedente: ' + MEDIDA[medida].corta})`);
        return true;
      });
      if (!ok) return err(res, 409, 'No tienes tanto de eso.');
      res.json({ ok: true, puntos });
    } catch (e: any) { console.error('red/excedente', e); err(res, 500, 'No se ha podido convertir.'); }
  });

  // ── Points → production from the network ──
  app.post('/api/red/intercambiar', async (req: Request, res: Response) => {
    if (!req.user) return err(res, 401, 'Inicia sesión para intercambiar.');
    const medida = req.body?.medida; const cantidad = redondear(Number(req.body?.cantidad));
    if (!esMedida(medida)) return err(res, 400, 'Esa medida no existe.');
    if (!(cantidad > 0 && cantidad <= 100000)) return err(res, 400, 'Indica cuánto quieres.');
    try {
      const a = await leerAjustes(db);
      const precio = puntosDeIntercambio(medida, cantidad, a);
      await cartera(db, req.user.id);
      const r = await db.transaction(async (tx: any) => {
        const c = filas(await tx.execute(sql`SELECT puntos FROM red_carteras WHERE user_id = ${req.user!.id} FOR UPDATE`))[0];
        if (!c || n(c.puntos) < precio) return { falta: true, saldo: n(c?.puntos) };
        await tx.execute(sql`UPDATE red_carteras SET puntos = puntos - ${precio}, updated_at = now() WHERE user_id = ${req.user!.id}`);
        await moverExistencias(tx, req.user!.id, medida, cantidad);
        await tx.execute(sql`INSERT INTO red_movimientos (user_id, tipo, puntos, producto_id, cantidad, detalle)
          VALUES (${req.user!.id}, 'intercambio', ${-precio}, ${medida}, ${cantidad}, ${'Intercambio: ' + MEDIDA[medida].corta})`);
        return { falta: false, saldo: redondear(n(c.puntos) - precio) };
      });
      if (r.falta) return err(res, 409, `No tienes puntos suficientes: cuesta ${precio} y tienes ${r.saldo}.`);
      res.json({ ok: true, puntos: r.saldo });
    } catch (e: any) { console.error('red/intercambiar', e); err(res, 500, 'No se ha podido intercambiar.'); }
  });

  // ── Resale market ──
  app.post('/api/red/ofertas', async (req: Request, res: Response) => {
    if (!req.user) return err(res, 401, 'Inicia sesión para vender.');
    const medida = req.body?.medida;
    const unidades = redondear(Number(req.body?.cantidad));
    const precio = redondear(Number(req.body?.precio));
    if (!esMedida(medida)) return err(res, 400, 'Esa medida no existe.');
    if (!(unidades > 0)) return err(res, 400, 'Indica cuánto vendes.');
    if (!(precio > 0 && precio <= 1_000_000)) return err(res, 400, 'Indica un precio en puntos mayor que cero.');
    try {
      const id = await db.transaction(async (tx: any) => {
        if (!(await moverExistencias(tx, req.user!.id, medida, -unidades))) return null;
        return filas(await tx.execute(sql`INSERT INTO red_ofertas (vendedor_id, producto_id, unidades, precio) VALUES (${req.user!.id}, ${medida}, ${unidades}, ${precio}) RETURNING id`))[0].id;
      });
      if (!id) return err(res, 409, 'No tienes tanto de eso.');
      res.json({ ok: true, id });
    } catch (e: any) { console.error('red/ofertas', e); err(res, 500, 'No se ha podido poner a la venta.'); }
  });

  app.post('/api/red/ofertas/:id/comprar', async (req: Request, res: Response) => {
    if (!req.user) return err(res, 401, 'Inicia sesión para comprar.');
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) return err(res, 400, 'Oferta no válida.');
    try {
      const a = await leerAjustes(db);
      await cartera(db, req.user.id);
      const r = await db.transaction(async (tx: any) => {
        const o = filas(await tx.execute(sql`SELECT * FROM red_ofertas WHERE id = ${id} FOR UPDATE`))[0];
        if (!o || o.estado !== 'abierta') return { error: 'Esa oferta ya no está a la venta.', estado: 410 };
        if (o.vendedor_id === req.user!.id) return { error: 'Es tu propia oferta: puedes retirarla.', estado: 400 };
        const precio = n(o.precio);
        const comision = redondear(precio * a.comision);
        // Lock both wallets in a fixed order, so two people buying from each other at once cannot deadlock.
        const ids = [req.user!.id, o.vendedor_id].sort();
        await tx.execute(sql`SELECT 1 FROM red_carteras WHERE user_id IN (${ids[0]}, ${ids[1]}) ORDER BY user_id FOR UPDATE`);
        const c = filas(await tx.execute(sql`SELECT puntos FROM red_carteras WHERE user_id = ${req.user!.id}`))[0];
        if (!c || n(c.puntos) < precio) return { error: `No tienes puntos suficientes: cuesta ${precio}.`, estado: 409 };
        const nombre = MEDIDA[o.producto_id as IdMedida]?.corta || o.producto_id;
        await tx.execute(sql`UPDATE red_carteras SET puntos = puntos - ${precio}, updated_at = now() WHERE user_id = ${req.user!.id}`);
        await tx.execute(sql`INSERT INTO red_carteras (user_id, puntos) VALUES (${o.vendedor_id}, 0) ON CONFLICT (user_id) DO NOTHING`);
        await tx.execute(sql`UPDATE red_carteras SET puntos = puntos + ${redondear(precio - comision)}, updated_at = now() WHERE user_id = ${o.vendedor_id}`);
        await moverExistencias(tx, req.user!.id, o.producto_id, n(o.unidades));
        await tx.execute(sql`UPDATE red_ofertas SET estado = 'vendida', comprador_id = ${req.user!.id}, cerrada_at = now() WHERE id = ${id}`);
        await tx.execute(sql`INSERT INTO red_movimientos (user_id, tipo, puntos, producto_id, cantidad, detalle) VALUES
          (${req.user!.id}, 'compra_mercado', ${-precio}, ${o.producto_id}, ${o.unidades}, ${nombre}),
          (${o.vendedor_id}, 'venta', ${redondear(precio - comision)}, ${o.producto_id}, ${o.unidades}, ${nombre + ' (menos la comisión de la red)'})`);
        return { ok: true };
      });
      if ((r as any).error) return err(res, (r as any).estado, (r as any).error);
      res.json({ ok: true });
    } catch (e: any) { console.error('red/ofertas/comprar', e); err(res, 500, 'No se ha podido completar la compra.'); }
  });

  app.delete('/api/red/ofertas/:id', async (req: Request, res: Response) => {
    if (!req.user) return err(res, 401, 'Inicia sesión.');
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) return err(res, 400, 'Oferta no válida.');
    try {
      const ok = await db.transaction(async (tx: any) => {
        const o = filas(await tx.execute(sql`SELECT * FROM red_ofertas WHERE id = ${id} AND vendedor_id = ${req.user!.id} AND estado = 'abierta' FOR UPDATE`))[0];
        if (!o) return false;
        await tx.execute(sql`UPDATE red_ofertas SET estado = 'retirada', cerrada_at = now() WHERE id = ${id}`);
        await moverExistencias(tx, req.user!.id, o.producto_id, n(o.unidades));
        return true;
      });
      if (!ok) return err(res, 404, 'No hay ninguna oferta tuya abierta con ese número.');
      res.json({ ok: true });
    } catch (e: any) { console.error('red/ofertas/retirar', e); err(res, 500, 'No se ha podido retirar.'); }
  });

  // ── Providers: «we buy farms, olive groves, solar surplus, used vehicles» ──
  app.post('/api/red/proveedores', async (req: Request, res: Response) => {
    if (!req.user) return err(res, 401, 'Inicia sesión para enviar tu oferta: así sabemos cómo responderte.');
    const tipo = String(req.body?.tipo || '');
    const texto = String(req.body?.texto || '').trim();
    if (!['finca', 'olivar', 'encinar', 'solar', 'vehiculo', 'otro'].includes(tipo)) return err(res, 400, 'Elige qué ofreces.');
    if (texto.length < 10 || texto.length > 2000) return err(res, 400, 'Cuéntanos lo que ofreces (de 10 a 2.000 letras).');
    try {
      const hoy = n(filas(await db.execute(sql`SELECT count(*)::int AS n FROM red_proveedores WHERE user_id = ${req.user.id} AND created_at > now() - interval '1 day'`))[0]?.n);
      if (hoy >= MAX_PROVEEDORES_DIA) return err(res, 429, 'Ya has enviado varias ofertas hoy. Inténtalo mañana.');
      await db.execute(sql`INSERT INTO red_proveedores (user_id, tipo, texto) VALUES (${req.user.id}, ${tipo}, ${texto})`);
      res.json({ ok: true });
    } catch (e: any) { console.error('red/proveedores', e); err(res, 500, 'No se ha podido enviar.'); }
  });

  app.get('/api/red/proveedores', async (req: Request, res: Response) => {
    if (!req.user) return err(res, 401, 'Inicia sesión.');
    if (!esAdmin(req)) return err(res, 403, 'Solo para la administración.');
    try {
      const r = await db.execute(sql`
        SELECT p.id, p.tipo, p.texto, p.estado, p.created_at, u.display_name, u.name, u.email
          FROM red_proveedores p LEFT JOIN users u ON u.id = p.user_id
         ORDER BY p.created_at DESC LIMIT 200`);
      res.set('Cache-Control', 'no-store');
      res.json(filas(r));
    } catch (e: any) { console.error('red/proveedores/lista', e); err(res, 500, 'No se ha podido cargar.'); }
  });

  // ── Reference values ──
  app.put('/api/red/ajustes', async (req: Request, res: Response) => {
    if (!req.user) return err(res, 401, 'Inicia sesión.');
    if (!esAdmin(req)) return err(res, 403, 'Solo la administración puede guardar los valores de referencia.');
    try {
      const a = limpiarAjustes(req.body);
      await db.execute(sql`INSERT INTO red_ajustes (id, valores, updated_by) VALUES (1, ${JSON.stringify(a)}::jsonb, ${req.user.id})
        ON CONFLICT (id) DO UPDATE SET valores = EXCLUDED.valores, updated_by = EXCLUDED.updated_by, updated_at = now()`);
      res.json({ ok: true, ajustes: a });
    } catch (e: any) { console.error('red/ajustes', e); err(res, 500, 'No se han podido guardar.'); }
  });

  // ── Currencies ──
  app.get('/api/red/divisas', async (_req: Request, res: Response) => {
    try {
      const datos = await leerDivisas();
      res.set('Cache-Control', 'public, max-age=3600');
      res.json({ fuente: 'Banco Central Europeo, tipos de cambio de referencia del euro', datos });
    } catch (e: any) { console.error('red/divisas', e?.message); err(res, 502, 'No se han podido leer los tipos de cambio del Banco Central Europeo.'); }
  });
}
