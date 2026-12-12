// Saving the content of the pyramid pages of luzhumanidad.com (2026-12-12):
// «La pirámide del amor» and «La escalera de la consciencia». Eugenio: «quiero
// poder editar el contenido desde mi cuenta… en el back puedo editar los textos…
// y configurar los colores, los gradientes».
//
// The content lives in the page itself, `config.piramide`, so it travels with
// the page (backups, history of the row, the page data the site already sends)
// and needs no table. Only whoever can edit the page writes it (its owner, an
// administrator, or someone given edit access): `puedeEditarPagina`, the same
// rule as PUT /api/windows/:id. Only `config.piramide` changes (jsonb_set), so
// the page's other settings and blocks are never touched.
//
// What arrives is free-form JSON shaped by the page (components/piramides/*.ts);
// here it is only bounded: strings, numbers, booleans, arrays and objects, with
// caps on size, length and depth. The page completes and checks it again when
// it reads it (limpiarAmor / limpiarConsciencia, colours by pattern).
import type { Express, Request, Response } from 'express';
import { sql } from 'drizzle-orm';
import { requireLevel, ROLE } from './auth';
import { puedeEditarPagina, quienDe } from './permisos';

const APLICACIONES = new Set(['piramide-amor', 'escalera-consciencia']);
const MAX_JSON = 120_000, MAX_TEXTO = 2_000, MAX_LISTA = 80, MAX_CLAVES = 60, MAX_PROFUNDIDAD = 7;
const CLAVE = /^[A-Za-z][A-Za-z0-9_]{0,40}$/;

/** A bounded copy of `v`, or undefined for anything that is not plain data. */
function acotar(v: any, nivel = 0): any {
  if (nivel > MAX_PROFUNDIDAD) return undefined;
  if (typeof v === 'string') return v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').slice(0, MAX_TEXTO);
  if (typeof v === 'number') return Number.isFinite(v) ? v : undefined;
  if (typeof v === 'boolean') return v;
  if (Array.isArray(v)) return v.slice(0, MAX_LISTA).map(x => acotar(x, nivel + 1)).filter(x => x !== undefined);
  if (v && typeof v === 'object') {
    const r: Record<string, any> = {};
    for (const k of Object.keys(v).slice(0, MAX_CLAVES)) {
      if (!CLAVE.test(k)) continue;
      const x = acotar(v[k], nivel + 1);
      if (x !== undefined) r[k] = x;
    }
    return r;
  }
  return undefined;
}

export function registrarPiramides(app: Express, db: any) {
  app.put('/api/piramides/:pagina', requireLevel(ROLE.USER), async (req: Request, res: Response) => {
    try {
      const id = String(req.params.pagina);
      const fila = (await db.execute(sql`
        SELECT config->>'aplicacion' AS aplicacion FROM knowledge_windows WHERE id = ${id} AND deleted_at IS NULL
      `)).rows[0] as any;
      if (!fila || !APLICACIONES.has(fila.aplicacion)) return res.status(404).json({ error: 'Esa página no es una pirámide.' });
      if (!(await puedeEditarPagina(db, quienDe(req), id))) return res.status(403).json({ error: 'No puedes editar esta página.' });

      const contenido = acotar(req.body?.contenido);
      if (!contenido || typeof contenido !== 'object' || Array.isArray(contenido)) return res.status(400).json({ error: 'Falta el contenido.' });
      const json = JSON.stringify(contenido);
      if (json.length > MAX_JSON) return res.status(413).json({ error: 'El contenido es demasiado largo.' });

      await db.execute(sql`
        UPDATE knowledge_windows
           SET config = jsonb_set(COALESCE(config, '{}'::jsonb), '{piramide}', ${json}::jsonb, true),
               version = version + 1, updated_at = now(), updated_by = ${req.user!.id}
         WHERE id = ${id}
      `);
      res.json({ ok: true, contenido });
    } catch (e: any) {
      console.error('[piramides] guardar:', e?.message || e);
      res.status(500).json({ error: 'No se ha podido guardar.' });
    }
  });
}
