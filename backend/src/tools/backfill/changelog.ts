import { appendFileSync, existsSync, mkdirSync, readFileSync } from 'fs';
import { dirname } from 'path';

export interface ChangeEntry {
  id: string;
  column: string;
  old: unknown;
  new: unknown;
  via?: string;
  at: string;
}

export const ROLLBACK_COLUMNS = [
  'description',
  'originalTitle',
  'genres',
  'time',
  'duration',
  'rating',
  'releaseDate',
  'externalId',
  'imdbId',
  'originalLanguage',
  'trailerUrl',
  'logoUrl',
  'backdrops',
  'posters',
  'posterUrl',
  'backdropUrl',
] as const;

export class ChangeLog {
  constructor(private readonly file: string) {
    mkdirSync(dirname(file), { recursive: true });
  }
  record(e: Omit<ChangeEntry, 'at'>): void {
    appendFileSync(this.file, JSON.stringify({ ...e, at: new Date().toISOString() }) + '\n');
  }
}

export function readChangeLog(file: string): ChangeEntry[] {
  if (!existsSync(file)) return [];
  return readFileSync(file, 'utf8')
    .split('\n')
    .filter(Boolean)
    .map((l) => JSON.parse(l) as ChangeEntry);
}

export function rollbackStatements(entries: ChangeEntry[]): { sql: string; params: unknown[] }[] {
  return [...entries].reverse().map((e) => {
    // Credit links (phase 3): delete exactly the pair we inserted. The actor/company rows themselves are shared and stay.
    if (e.column === 'link:actor' || e.column === 'link:company') {
      const { a, b } = e.new as { a: string; b: string };
      const table = e.column === 'link:actor' ? '_ActorToMovie' : '_MovieToProductionCompany';
      return { sql: `DELETE FROM public."${table}" WHERE "A" = $1 AND "B" = $2`, params: [a, b] };
    }
    if (!(ROLLBACK_COLUMNS as readonly string[]).includes(e.column))
      throw new Error(`Refusing unknown column in change log: ${e.column}`);
    const c = `"${e.column}"`;
    return {
      sql: `UPDATE public.movies SET ${c} = $1 WHERE id = $2 AND ${c} IS NOT DISTINCT FROM $3`,
      params: [e.old, e.id, e.new],
    };
  });
}
