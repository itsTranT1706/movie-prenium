import { randomUUID } from 'crypto';
import { TmdbFull } from './clients';
import { ANY_GAP_SQL, Gap, GAP_SQL, MovieRow } from './gaps';
import { Patch } from './merge';

export interface Queryable { query(sql: string, params?: unknown[]): Promise<{ rows: any[]; rowCount: number | null }> }

export const PATCH_GAP: Record<keyof Patch, Gap> = {
  description: 'description', originalTitle: 'originalTitle', genres: 'genres', time: 'time', duration: 'duration', rating: 'rating',
  releaseDate: 'releaseDate', externalId: 'externalId', imdbId: 'imdbId', originalLanguage: 'originalLanguage', trailerUrl: 'trailerUrl',
  logoUrl: 'logoUrl', backdrops: 'backdrops', posters: 'posters', posterUrl: 'posterUrl', backdropUrl: 'backdropUrl',
};
const ARRAY_COLS = new Set(['genres', 'backdrops', 'posters']);

export async function selectCandidates(db: Queryable, afterId: string, limit: number): Promise<MovieRow[]> {
  const { rows } = await db.query(
    `SELECT id, slug, title, "originalTitle", "mediaType", description, "externalId", "imdbId", "originalLanguage", "trailerUrl",
            "posterUrl", "backdropUrl", "logoUrl", backdrops, posters, genres, duration, rating, "releaseDate", "time"
       FROM public.movies WHERE id > $1 AND ${ANY_GAP_SQL} ORDER BY id LIMIT $2`,
    [afterId, limit],
  );
  return rows as MovieRow[];
}

export async function applyPatch(db: Queryable, id: string, patch: Patch): Promise<{ applied: string[] }> {
  const cols = (Object.keys(patch) as (keyof Patch)[]).filter((c) => patch[c] !== undefined);
  if (cols.length === 0) return { applied: [] };
  const sets = cols.map((c, i) => `"${c}" = CASE WHEN ${GAP_SQL[PATCH_GAP[c]]} THEN $${i + 1}${ARRAY_COLS.has(c) ? '::text[]' : ''} ELSE "${c}" END`);
  const before = cols.map((c) => `"${c}"`).join(', ');
  // Old values come from a CTE snapshot so we can tell which columns were truly empty at write time.
  const sql =
    `WITH old AS (SELECT ${before} FROM public.movies WHERE id = $${cols.length + 1} FOR UPDATE) ` +
    `UPDATE public.movies SET ${sets.join(', ')} WHERE id = $${cols.length + 1} RETURNING (SELECT row_to_json(old) FROM old) AS old`;
  const params = [...cols.map((c) => patch[c]), id];
  const { rows } = await db.query(sql, params);
  return { applied: cols.filter((c) => isEmptyOld((rows[0]?.old ?? rows[0] ?? {})[c], c)) };
}

function isEmptyOld(v: unknown, col: string): boolean {
  if (v == null) return true;
  if (Array.isArray(v)) return v.length === 0;
  if (typeof v === 'string') return v.trim() === '' || (col === 'logoUrl' && !/^(movies\/logo\/|https:\/\/image\.tmdb\.org\/)/.test(v));
  return false;
}

const TMDB_IMG = 'https://image.tmdb.org/t/p';

export async function linkCredits(
  db: Queryable, movieId: string, credits: TmdbFull['credits'], companies: TmdbFull['production_companies'], opts: { maxCast?: number } = {},
): Promise<{ actors: number; companies: number }> {
  const out = { actors: 0, companies: 0 };

  const hasActors = Number((await db.query(`SELECT count(*)::int AS n FROM public."_ActorToMovie" WHERE "B" = $1`, [movieId])).rows[0]?.n ?? 0) > 0;
  if (!hasActors) {
    const cast = [...(credits?.cast ?? [])].sort((a, b) => (a.order ?? 999) - (b.order ?? 999)).slice(0, opts.maxCast ?? 20);
    for (const p of cast) {
      const r = await db.query(
        `INSERT INTO public.actors (id, "externalId", name, "profileUrl", "knownForDepartment", "alternativeNames", "createdAt")
         VALUES ($1, $2, $3, $4, $5, '{}', now())
         ON CONFLICT ("externalId") DO UPDATE SET name = public.actors.name RETURNING id`,
        [randomUUID(), String(p.id), p.name, p.profile_path ? `${TMDB_IMG}/w185${p.profile_path}` : null, p.known_for_department ?? null],
      );
      await db.query(`INSERT INTO public."_ActorToMovie" ("A","B") VALUES ($1,$2) ON CONFLICT DO NOTHING`, [r.rows[0].id, movieId]);
      out.actors++;
    }
  }

  const hasCompanies = Number((await db.query(`SELECT count(*)::int AS n FROM public."_MovieToProductionCompany" WHERE "A" = $1`, [movieId])).rows[0]?.n ?? 0) > 0;
  if (!hasCompanies) {
    for (const c of companies ?? []) {
      const r = await db.query(
        `INSERT INTO public.production_companies (id, "externalId", name, "logoUrl", "originCountry", "createdAt", "updatedAt")
         VALUES ($1, $2, $3, $4, $5, now(), now())
         ON CONFLICT ("externalId") DO UPDATE SET name = public.production_companies.name RETURNING id`,
        [randomUUID(), String(c.id), c.name, c.logo_path ? `${TMDB_IMG}/w185${c.logo_path}` : null, c.origin_country ?? null],
      );
      await db.query(`INSERT INTO public."_MovieToProductionCompany" ("A","B") VALUES ($1,$2) ON CONFLICT DO NOTHING`, [movieId, r.rows[0].id]);
      out.companies++;
    }
  }
  return out;
}
