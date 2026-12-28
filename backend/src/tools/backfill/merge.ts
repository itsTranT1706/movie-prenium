import { imageForStorage } from '@/shared/utils/image-path';
import { computeGaps, Gap, MovieRow } from './gaps';
import { parseMinutes, stripHtml } from './text';

export interface KkDetail {
  content?: string;
  origin_name?: string;
  time?: string;
  year?: number;
  trailer_url?: string;
  category?: { name: string }[];
  tmdb?: { id?: string | null; type?: 'tv' | 'movie' | null; vote_average?: number };
  imdb?: { id?: string | null };
  episode_current?: string;
  quality?: string;
  lang?: string;
  actor?: string[];
}
export interface TmdbDetail {
  overview?: string;
  original_title?: string;
  original_name?: string;
  original_language?: string;
  vote_average?: number;
  release_date?: string;
  first_air_date?: string;
  runtime?: number;
  episode_run_time?: number[];
  genres?: { name: string }[];
  external_ids?: { imdb_id?: string | null };
  videos?: { results?: { site: string; type: string; key: string; official?: boolean; iso_639_1?: string }[] };
}
export interface Stored {
  logoUrl?: string | null;
  posterUrl?: string | null;
  backdropUrl?: string | null;
  backdrops?: string[];
  posters?: string[];
}
export type Patch = Partial<{
  description: string;
  originalTitle: string;
  genres: string[];
  time: string;
  duration: number;
  rating: number;
  releaseDate: Date;
  externalId: string;
  imdbId: string;
  originalLanguage: string;
  trailerUrl: string;
  logoUrl: string;
  backdrops: string[];
  posters: string[];
  posterUrl: string;
  backdropUrl: string;
}>;

const nonEmpty = (v?: string | null) => (v && v.trim() ? v.trim() : undefined);

function trailerFromTmdb(t?: TmdbDetail): string | undefined {
  const yt = (t?.videos?.results ?? []).filter((v) => v.site === 'YouTube' && v.key);
  const best =
    yt.find((v) => v.type === 'Trailer' && v.official) ??
    yt.find((v) => v.type === 'Trailer') ??
    yt.find((v) => v.type === 'Teaser');
  return best ? `https://www.youtube.com/watch?v=${best.key}` : undefined;
}

function utcDate(iso?: string): Date | undefined {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso ?? '');
  return m ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])) : undefined;
}

/**
 * `kkVerified` says KKPhim's own TMDB link for this movie was confirmed against TMDB. KKPhim's imdb id and its copy of the
 * TMDB rating describe that linked title, so they are only taken after that confirmation.
 */
export function buildPatch(
  row: MovieRow,
  src: { kk?: KkDetail; tmdb?: TmdbDetail; tmdbId?: string; stored?: Stored; kkVerified?: boolean; only?: Gap[] },
): Patch {
  const { kk, tmdb, stored } = src;
  const gaps = new Set<Gap>(computeGaps(row, src.only));
  const out: Patch = {};
  const set = <K extends keyof Patch>(gap: Gap, key: K, value: Patch[K] | undefined | null) => {
    if (gaps.has(gap) && value !== undefined && value !== null && !(Array.isArray(value) && value.length === 0))
      out[key] = value;
  };

  set('description', 'description', nonEmpty(stripHtml(kk?.content)) ?? nonEmpty(stripHtml(tmdb?.overview)));
  set(
    'originalTitle',
    'originalTitle',
    nonEmpty(kk?.origin_name) ?? nonEmpty(tmdb?.original_title) ?? nonEmpty(tmdb?.original_name),
  );
  const genres = (kk?.category?.map((c) => c.name) ?? []).filter(Boolean);
  set('genres', 'genres', genres.length ? genres : (tmdb?.genres ?? []).map((g) => g.name).filter(Boolean));
  set('time', 'time', parseMinutes(kk?.time) != null ? nonEmpty(kk?.time) : undefined); // placeholders like "Đang cập nhật" are not data
  set(
    'duration',
    'duration',
    parseMinutes(kk?.time) ??
      (tmdb?.runtime && tmdb.runtime > 0 ? tmdb.runtime : undefined) ??
      tmdb?.episode_run_time?.find((m) => m > 0),
  );
  const rate = (v?: number) => (v && v > 0 ? Math.round(v * 10) / 10 : undefined);
  set('rating', 'rating', rate(tmdb?.vote_average) ?? (src.kkVerified ? rate(kk?.tmdb?.vote_average) : undefined));
  set(
    'releaseDate',
    'releaseDate',
    utcDate(tmdb?.release_date) ??
      utcDate(tmdb?.first_air_date) ??
      (kk?.year ? new Date(Date.UTC(kk.year, 0, 1)) : undefined),
  );
  set('externalId', 'externalId', src.tmdbId);
  set(
    'imdbId',
    'imdbId',
    nonEmpty(tmdb?.external_ids?.imdb_id) ?? (src.kkVerified ? nonEmpty(kk?.imdb?.id) : undefined),
  );
  set('originalLanguage', 'originalLanguage', nonEmpty(tmdb?.original_language));
  set('trailerUrl', 'trailerUrl', nonEmpty(kk?.trailer_url) ?? trailerFromTmdb(tmdb));

  const img = (kind: 'logo' | 'poster' | 'backdrop', v?: string | null) => {
    const r = imageForStorage(kind, v, row);
    return typeof r === 'string' ? r : undefined;
  };
  set('logoUrl', 'logoUrl', img('logo', stored?.logoUrl));
  set('posterUrl', 'posterUrl', img('poster', stored?.posterUrl));
  set('backdropUrl', 'backdropUrl', img('backdrop', stored?.backdropUrl));
  set('backdrops', 'backdrops', stored?.backdrops);
  set('posters', 'posters', stored?.posters);
  return out;
}
