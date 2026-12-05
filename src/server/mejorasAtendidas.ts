// ============================================================================
// IMPROVEMENTS ANSWERED FROM THE REPOSITORY (2026-12-05)
// ============================================================================
// Eugenio: «genera un agente que una vez a la semana revise si hay mejoras
// pendientes y las implemente». That agent runs as a scheduled cloud session:
// it has the repository and GitHub, but no platform session and no Hormiguero
// token, so it cannot move a note to «hecha» through `PUT /api/incidencias`.
//
// Instead it writes here, in the same pull request as the change, which notes
// it has answered. When that pull request is deployed the server starts, reads
// this list and moves each note — so a note turns «hecha» the moment its fix is
// live, not when someone remembers to update the board.
//
// WHY A FILE AND NOT A NEW TOKEN. A token is a credential that has to live
// somewhere the agent can read it, and the scheduled session has no private
// place: anything in its prompt or in the repository is readable. This list
// carries no secret; whoever can change it can already push to `main`, which
// is more than moving a note on a public board.
//
// WHAT KEEPS IT FROM UNDOING A PERSON. Every entry carries `cuando`, the moment
// the agent wrote it. A note touched after that (an admin reopened it, or moved
// it on purpose) is left alone, so a later deploy never overwrites a decision
// made by hand. It only ever touches the public board (`area = 'general'`).
import { sql } from 'drizzle-orm';

export type Atendida = {
  /** The Hormiguero note id, `INC…`. */
  id: string;
  /** `hecha`: published. `bloqueada`: needs a person's decision (say which in `necesita`). */
  estado: 'hecha' | 'bloqueada';
  /** What was done, in plain Spanish. It is shown in the «¿Qué mejorarías?» pop-up. */
  respuesta: string;
  /** Required for `bloqueada`: what is missing, and from whom. */
  necesita?: string;
  /** ISO time the entry was written. A note changed after this is left alone. */
  cuando: string;
  /** The pull request that shipped it, for whoever reads this later. */
  pr?: number;
};

/** Newest at the end. Entries are never removed: re-applying one is a no-op. */
export const ATENDIDAS: Atendida[] = [];

const ESTADOS = new Set(['hecha', 'bloqueada']);
export const QUIEN_ATIENDE = 'Agente semanal de mejoras';

/** Checks an entry; returns the reason it is invalid, or null. */
export function fallaAtendida(a: Atendida): string | null {
  if (!/^INC[A-Z0-9]{4,30}$/.test(String(a.id))) return 'id';
  if (!ESTADOS.has(a.estado)) return 'estado';
  if (!String(a.respuesta || '').trim()) return 'respuesta';
  if (a.estado === 'bloqueada' && !String(a.necesita || '').trim()) return 'necesita';
  if (!a.cuando || Number.isNaN(Date.parse(a.cuando))) return 'cuando';
  return null;
}

/** Applies the list to the database. Idempotent; returns how many notes moved. */
export async function aplicarAtendidas(db: any, lista: Atendida[] = ATENDIDAS): Promise<number> {
  let movidas = 0;
  for (const a of lista) {
    const fallo = fallaAtendida(a);
    if (fallo) { console.error(`[mejoras] entrada ${a.id} no válida (${fallo}); se ignora`); continue; }
    const r = await db.execute(sql`
      UPDATE incidencias SET
        estado = ${a.estado},
        respuesta = ${a.respuesta.trim().slice(0, 2000)},
        necesita = ${a.estado === 'bloqueada' ? String(a.necesita).trim().slice(0, 1000) : null},
        respondido_por = ${QUIEN_ATIENDE},
        updated_at = now()
      WHERE id = ${a.id} AND archived_at IS NULL AND area = 'general'
        AND estado <> ${a.estado} AND updated_at < ${new Date(a.cuando).toISOString()}::timestamptz
      RETURNING id
    `);
    movidas += r.rows.length;
  }
  if (movidas) console.log(`[mejoras] ${movidas} nota(s) del Hormiguero atendidas desde el repositorio`);
  return movidas;
}
