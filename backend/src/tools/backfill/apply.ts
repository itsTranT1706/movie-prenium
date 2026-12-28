import { ChangeLog } from './changelog';
import { applyPatch, Queryable } from './db';
import { MovieRow } from './gaps';
import { Outcome } from './pipeline';

const valueOf = (from: object, column: string): unknown => (from as Record<string, unknown>)[column] ?? null;

/**
 * Applies one movie's patch and records what really happened. The change log is written AFTER the UPDATE and only
 * for columns that were still empty at write time, so a rollback never touches a value another writer put there.
 * In dry-run nothing is written to the database and every intended column is logged.
 */
export async function applyAndLog(
  db: Queryable,
  log: Pick<ChangeLog, 'record'>,
  row: MovieRow,
  out: Pick<Outcome, 'patch' | 'via'>,
  dry: boolean,
): Promise<{ applied: string[] }> {
  if (dry) {
    const cols = Object.keys(out.patch);
    for (const c of cols)
      log.record({ id: row.id, column: c, old: valueOf(row, c), new: valueOf(out.patch, c), via: out.via });
    return { applied: cols };
  }
  const r = await applyPatch(db, row.id, out.patch);
  for (const c of r.applied)
    log.record({ id: row.id, column: c, old: r.old[c] ?? null, new: valueOf(out.patch, c), via: out.via });
  return { applied: r.applied };
}
