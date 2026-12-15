// Saving the shared notes of the Alberche project page (2026-12-13, luzhumanidad.com/alberche).
// Eugenio: «haz un mapa interactivo donde podamos agregar la información de interés de este proyecto,
// para poder saber qué tipo de documentación podemos ir recopilando».
//
// Same pattern as piramides.ts: the content lives in the page itself, `config.alberche`, so it travels
// with the page (backups, the row's history, the page data the site already sends) and needs no table.
// Only whoever can edit the page writes it (`puedeEditarPagina`, the rule of PUT /api/windows/:id), and
// only `config.alberche` changes (jsonb_set), never the page's blocks or other settings.
//
// IT IS PUBLIC. The page is public like every other project of luzhumanidad.com, and its config is part of
// the page data anyone can read. The editor says so on screen (components/alberche/Editor.tsx): prices,
// sellers' names and personal data belong in the team's Notion, not here.
//
// What arrives is free-form JSON shaped by the page (components/alberche/notas.ts); here it is only
// bounded. The page cleans it again when it reads it (`limpiarNotas`).
import type { Express, Request, Response } from 'express';
import { sql } from 'drizzle-orm';
import { requireLevel, ROLE } from './auth';
import { puedeEditarPagina, quienDe } from './permisos';

const APLICACION = 'alberche';
const MAX_JSON = 200_000, MAX_TEXTO = 4_000, MAX_LISTA = 300, MAX_CLAVES = 120, MAX_PROFUNDIDAD = 6;
const CLAVE = /^[A-Za-z0-9][A-Za-z0-9_-]{0,40}$/;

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

export function registrarAlberche(app: Express, db: any) {
  app.put('/api/alberche/:pagina', requireLevel(ROLE.USER), async (req: Request, res: Response) => {
    try {
      const id = String(req.params.pagina);
      const fila = (await db.execute(sql`
        SELECT config->>'aplicacion' AS aplicacion FROM knowledge_windows WHERE id = ${id} AND deleted_at IS NULL
      `)).rows[0] as any;
      if (!fila || fila.aplicacion !== APLICACION) return res.status(404).json({ error: 'Esa página no es la del proyecto Alberche.' });
      if (!(await puedeEditarPagina(db, quienDe(req), id))) return res.status(403).json({ error: 'No puedes editar esta página.' });

      const contenido = acotar(req.body?.contenido);
      if (!contenido || typeof contenido !== 'object' || Array.isArray(contenido)) return res.status(400).json({ error: 'Falta el contenido.' });
      const json = JSON.stringify(contenido);
      if (json.length > MAX_JSON) return res.status(413).json({ error: 'Hay demasiado texto para guardarlo de una vez.' });

      await db.execute(sql`
        UPDATE knowledge_windows
           SET config = jsonb_set(COALESCE(config, '{}'::jsonb), '{alberche}', ${json}::jsonb, true),
               version = version + 1, updated_at = now(), updated_by = ${req.user!.id}
         WHERE id = ${id}
      `);
      res.json({ ok: true, contenido });
    } catch (e: any) {
      console.error('[alberche] guardar:', e?.message || e);
      res.status(500).json({ error: 'No se ha podido guardar.' });
    }
  });
}
