export interface MovieRow {
  id: string;
  slug: string;
  title: string;
  originalTitle: string | null;
  mediaType: 'MOVIE' | 'TV';
  description: string | null;
  externalId: string | null;
  imdbId: string | null;
  originalLanguage: string | null;
  trailerUrl: string | null;
  posterUrl: string | null;
  backdropUrl: string | null;
  logoUrl: string | null;
  backdrops: string[];
  posters: string[];
  genres: string[];
  duration: number | null;
  rating: number | null;
  releaseDate: Date | null;
  time: string | null;
  /** Set by selectCandidates when credits are requested: the movie has no actor link yet. */
  needsCredits?: boolean;
}

// The DB stores our own format only. A logo counts as present only when it is a file we host (movies/logo/..., as a
// stored path or a CDN URL); a link to another site (e.g. TMDB) is a gap so it gets re-hosted on B2.
const OWNED_LOGO = /^(https?:\/\/[^/]+)?\/*movies\/logo\//i;
export const isOwnedLogo = (v: string | null | undefined): boolean => !!v && OWNED_LOGO.test(v.trim());

export type Gap =
  | 'description'
  | 'originalTitle'
  | 'genres'
  | 'time'
  | 'duration'
  | 'rating'
  | 'releaseDate'
  | 'externalId'
  | 'imdbId'
  | 'originalLanguage'
  | 'trailerUrl'
  | 'logoUrl'
  | 'backdrops'
  | 'posters'
  | 'posterUrl'
  | 'backdropUrl';

const blank = (v: string | null | undefined) => v == null || v.trim() === '';
const emptyArr = (v: string[] | null | undefined) => !v || v.length === 0;

export function computeGaps(r: MovieRow, only?: Gap[]): Gap[] {
  const g: Gap[] = [];
  if (blank(r.description)) g.push('description');
  if (blank(r.originalTitle)) g.push('originalTitle');
  if (emptyArr(r.genres)) g.push('genres');
  if (blank(r.time)) g.push('time');
  if (r.duration == null) g.push('duration');
  if (r.rating == null) g.push('rating');
  if (r.releaseDate == null) g.push('releaseDate');
  if (blank(r.externalId)) g.push('externalId');
  if (blank(r.imdbId)) g.push('imdbId');
  if (blank(r.originalLanguage)) g.push('originalLanguage');
  if (blank(r.trailerUrl)) g.push('trailerUrl');
  if (blank(r.logoUrl) || !isOwnedLogo(r.logoUrl)) g.push('logoUrl');
  if (emptyArr(r.backdrops)) g.push('backdrops');
  if (emptyArr(r.posters)) g.push('posters');
  if (blank(r.posterUrl)) g.push('posterUrl');
  if (blank(r.backdropUrl)) g.push('backdropUrl');
  return only ? g.filter((x) => only.includes(x)) : g;
}

const KKPHIM_GAPS: Gap[] = ['description', 'originalTitle', 'genres', 'time', 'duration', 'releaseDate', 'trailerUrl'];
const TMDB_GAPS: Gap[] = [
  'description',
  'originalTitle',
  'genres',
  'duration',
  'releaseDate',
  'trailerUrl',
  'externalId',
  'imdbId',
  'originalLanguage',
  'rating',
  'logoUrl',
  'posterUrl',
  'backdropUrl',
];

/**
 * The gaps a run can actually fill. A gap it cannot fill (e.g. `posters` with `--posters 0`, TMDB-only fields in phase 1) must not
 * make a movie a candidate, otherwise every re-run would re-fetch the whole catalogue for nothing.
 */
export function activeGaps(phases: Set<1 | 2 | 3>, gallery: { backdrops: number; posters: number }): Gap[] {
  const out = new Set<Gap>();
  if (phases.has(1)) KKPHIM_GAPS.forEach((g) => out.add(g));
  if (phases.has(2)) {
    TMDB_GAPS.forEach((g) => out.add(g));
    if (gallery.backdrops > 0) out.add('backdrops');
    if (gallery.posters > 0) out.add('posters');
  }
  return [...out];
}

const txt = (c: string) => `("${c}" IS NULL OR "${c}" ~ '^\\s*$')`;
const arr = (c: string) => `("${c}" IS NULL OR cardinality("${c}") = 0)`;
// Same rule as isOwnedLogo.
export const LOGO_OK_REGEX = '^((https?://[^/]+)?/*movies/logo/)';

export const GAP_SQL: Record<Gap, string> = {
  description: txt('description'),
  originalTitle: txt('originalTitle'),
  genres: arr('genres'),
  time: txt('time'),
  duration: '"duration" IS NULL',
  rating: '"rating" IS NULL',
  releaseDate: '"releaseDate" IS NULL',
  externalId: txt('externalId'),
  imdbId: txt('imdbId'),
  originalLanguage: txt('originalLanguage'),
  trailerUrl: txt('trailerUrl'),
  logoUrl: `(${txt('logoUrl')} OR "logoUrl" !~* '${LOGO_OK_REGEX}')`,
  backdrops: arr('backdrops'),
  posters: arr('posters'),
  posterUrl: txt('posterUrl'),
  backdropUrl: txt('backdropUrl'),
};

export const ANY_GAP_SQL = `(${Object.values(GAP_SQL).join(' OR ')})`;
