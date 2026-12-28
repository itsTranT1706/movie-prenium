import { randomUUID } from 'crypto';
import { isLatin } from '@/shared/utils/is-latin';
import { TmdbFull } from './clients';
import { Gap, GAP_SQL, isOwnedLogo, MovieRow } from './gaps';
import { ImageStore } from './images';
import { Patch } from './merge';

export interface Queryable {
  query<T extends object>(sql: string, params?: unknown[]): Promise<{ rows: T[]; rowCount: number | null }>;
}

export const PATCH_GAP: Record<keyof Patch, Gap> = {
  description: 'description',
  originalTitle: 'originalTitle',
  genres: 'genres',
  time: 'time',
  duration: 'duration',
  rating: 'rating',
  releaseDate: 'releaseDate',
  externalId: 'externalId',
  imdbId: 'imdbId',
  originalLanguage: 'originalLanguage',
  trailerUrl: 'trailerUrl',
  logoUrl: 'logoUrl',
  backdrops: 'backdrops',
  posters: 'posters',
  posterUrl: 'posterUrl',
  backdropUrl: 'backdropUrl',
};
const ARRAY_COLS = new Set(['genres', 'backdrops', 'posters']);

const ALL_GAPS = Object.keys(GAP_SQL) as Gap[];
const NO_ACTOR_LINK = `NOT EXISTS (SELECT 1 FROM public."_ActorToMovie" l WHERE l."B" = public.movies.id)`;

/**
 * Next page of movies to process. By default only movies that still have one of the `gaps` this run can fill; with
 * `withCredits` also movies without an actor link (phase 3). `ids` fetches exactly those rows (for --retry-failed).
 */
export async function selectCandidates(
  db: Queryable,
  afterId: string,
  limit: number,
  gaps: Gap[] = ALL_GAPS,
  withCredits = false,
  ids?: string[],
): Promise<MovieRow[]> {
  const cols =
    `id, slug, title, "originalTitle", "mediaType", description, "externalId", "imdbId", "originalLanguage", "trailerUrl",
            "posterUrl", "backdropUrl", "logoUrl", backdrops, posters, genres, duration, rating, "releaseDate", "time"` +
    (withCredits ? `, ${NO_ACTOR_LINK} AS "needsCredits"` : '');
  if (ids) {
    const { rows } = await db.query<MovieRow>(
      `SELECT ${cols} FROM public.movies WHERE id = ANY($1) ORDER BY id LIMIT $2`,
      [ids, limit],
    );
    return rows;
  }
  const where = [...gaps.map((g) => GAP_SQL[g]), ...(withCredits ? [NO_ACTOR_LINK] : [])].join(' OR ') || 'false';
  const { rows } = await db.query<MovieRow>(
    `SELECT ${cols} FROM public.movies WHERE id > $1 AND (${where}) ORDER BY id LIMIT $2`,
    [afterId, limit],
  );
  return rows;
}

export interface ApplyResult {
  applied: string[];
  old: Record<string, unknown>;
}

export async function applyPatch(db: Queryable, id: string, patch: Patch): Promise<ApplyResult> {
  const cols = (Object.keys(patch) as (keyof Patch)[]).filter((c) => patch[c] !== undefined);
  if (cols.length === 0) return { applied: [], old: {} };
  const sets = cols.map(
    (c, i) =>
      `"${c}" = CASE WHEN ${GAP_SQL[PATCH_GAP[c]]} THEN $${i + 1}${ARRAY_COLS.has(c) ? '::text[]' : ''} ELSE "${c}" END`,
  );
  // A FROM-subquery is evaluated before the update and locks the row, so it carries the pre-update values
  // (a CTE read only from RETURNING would see the row after this very command changed it). Its columns are
  // prefixed so they never shadow the target table's columns inside the gap predicates.
  const snap = cols.map((c) => `"${c}" AS "o_${c}"`).join(', ');
  const n = cols.length + 1;
  const sql =
    `UPDATE public.movies SET ${sets.join(', ')} ` +
    `FROM (SELECT id AS o_id, ${snap} FROM public.movies WHERE id = $${n} FOR UPDATE) old ` +
    `WHERE public.movies.id = old.o_id RETURNING row_to_json(old) AS old`;
  const { rows } = await db.query<{ old: Record<string, unknown> | null }>(sql, [...cols.map((c) => patch[c]), id]);
  const snapshot = rows[0]?.old;
  if (!snapshot) return { applied: [], old: {} };
  const oldOf = (c: string) => snapshot[`o_${c}`];
  const applied = cols.filter((c) => isEmptyOld(oldOf(c), c));
  return { applied, old: Object.fromEntries(applied.map((c) => [c, oldOf(c) ?? null])) };
}

function isEmptyOld(v: unknown, col: string): boolean {
  if (v == null) return true;
  if (Array.isArray(v)) return v.length === 0;
  if (typeof v === 'string') return v.trim() === '' || (col === 'logoUrl' && !isOwnedLogo(v));
  return false;
}

const TMDB_IMG = 'https://image.tmdb.org/t/p';
// Only names our users can read are stored.
const latinName = (c: { name: string; original_name?: string }) => [c.name, c.original_name].find(isLatin);

export interface CreditLink {
  kind: 'actor' | 'company';
  a: string;
  b: string;
}

/**
 * Links cast and production companies to a movie that has none yet. Each table is ONE statement (insert the people/companies,
 * then the links), so a failure can never leave a half-linked movie, and a movie that already has links is left untouched.
 * Photos/logos are re-hosted on B2 (`actors/{tmdbId}.webp`, `companies/{tmdbId}.webp`); the DB only ever gets our own path, never a TMDB link.
 */
export async function linkCredits(
  db: Queryable,
  movieId: string,
  credits: TmdbFull['credits'],
  companies: TmdbFull['production_companies'],
  images: Pick<ImageStore, 'upload'>,
  opts: { maxCast?: number } = {},
): Promise<{ actors: number; companies: number; links: CreditLink[] }> {
  const links: CreditLink[] = [];

  const seenActors = new Set<number>();
  const people = [...(credits?.cast ?? [])]
    .sort((a, b) => (a.order ?? 999) - (b.order ?? 999))
    .slice(0, opts.maxCast ?? 20)
    .filter((p) => (seenActors.has(p.id) ? false : (seenActors.add(p.id), true)))
    .map((p) => ({ p, name: latinName(p) }))
    .filter((x): x is { p: (typeof x)['p']; name: string } => !!x.name);
  if (people.length) {
    const photos = await Promise.all(
      people.map((x) =>
        x.p.profile_path
          ? images.upload(`actors/${x.p.id}.webp`, `${TMDB_IMG}/w185${x.p.profile_path}`)
          : Promise.resolve(null),
      ),
    );
    const r = await db.query<{ A: string; B: string }>(
      `WITH data AS (
         SELECT * FROM unnest($1::text[], $2::text[], $3::text[], $4::text[], $5::text[]) AS t(gid, ext, name, profile, dept)
         WHERE NOT EXISTS (SELECT 1 FROM public."_ActorToMovie" l WHERE l."B" = $6)
       ), ins AS (
         INSERT INTO public.actors (id, "externalId", name, "profileUrl", "knownForDepartment", "alternativeNames", "createdAt")
         SELECT gid, ext, name, profile, dept, '{}', now() FROM data
         ON CONFLICT ("externalId") DO UPDATE SET name = public.actors.name RETURNING id
       )
       INSERT INTO public."_ActorToMovie" ("A", "B") SELECT id, $6 FROM ins ON CONFLICT DO NOTHING RETURNING "A", "B"`,
      [
        people.map(() => randomUUID()),
        people.map((x) => String(x.p.id)),
        people.map((x) => x.name),
        photos,
        people.map((x) => x.p.known_for_department ?? null),
        movieId,
      ],
    );
    for (const row of r.rows) links.push({ kind: 'actor', a: row.A, b: row.B });
  }

  const seenCompanies = new Set<number>();
  const comps = (companies ?? []).filter((c) => (seenCompanies.has(c.id) ? false : (seenCompanies.add(c.id), true)));
  if (comps.length) {
    const logos = await Promise.all(
      comps.map((c) =>
        c.logo_path ? images.upload(`companies/${c.id}.webp`, `${TMDB_IMG}/w185${c.logo_path}`) : Promise.resolve(null),
      ),
    );
    const r = await db.query<{ A: string; B: string }>(
      `WITH data AS (
         SELECT * FROM unnest($1::text[], $2::text[], $3::text[], $4::text[], $5::text[]) AS t(gid, ext, name, logo, country)
         WHERE NOT EXISTS (SELECT 1 FROM public."_MovieToProductionCompany" l WHERE l."A" = $6)
       ), ins AS (
         INSERT INTO public.production_companies (id, "externalId", name, "logoUrl", "originCountry", "createdAt", "updatedAt")
         SELECT gid, ext, name, logo, country, now(), now() FROM data
         ON CONFLICT ("externalId") DO UPDATE SET name = public.production_companies.name RETURNING id
       )
       INSERT INTO public."_MovieToProductionCompany" ("A", "B") SELECT $6, id FROM ins ON CONFLICT DO NOTHING RETURNING "A", "B"`,
      [
        comps.map(() => randomUUID()),
        comps.map((c) => String(c.id)),
        comps.map((c) => c.name),
        logos,
        comps.map((c) => c.origin_country ?? null),
        movieId,
      ],
    );
    for (const row of r.rows) links.push({ kind: 'company', a: row.A, b: row.B });
  }

  return {
    actors: links.filter((l) => l.kind === 'actor').length,
    companies: links.filter((l) => l.kind === 'company').length,
    links,
  };
}
