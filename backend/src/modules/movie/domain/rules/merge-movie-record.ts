import { MovieRecord } from '../entities/movie-record';
import { Enrichment } from '../ports/movie-enricher.port';

const has = (v?: string | null): v is string => !!v && v.trim() !== '';
const filled = <T>(list?: T[] | null): list is T[] => !!list && list.length > 0;

/**
 * Folds what a sync run just read from the source ([incoming]) into the stored record ([existing]; null for a new movie).
 * Fields that other sources enrich (description, rating, release date, TMDB id, images, logo, cast...) are written only
 * when the incoming record has a value AND the stored one is empty; title, genres, countries, kind and the per-update
 * fields (status, episode, quality, language) follow the incoming non-empty value. A run can never erase enriched data.
 */
export function mergeMovieRecord(existing: MovieRecord | null, incoming: MovieRecord): MovieRecord {
  const e = existing;
  const r: MovieRecord = {
    ...(e ?? {}),
    id: e?.id ?? incoming.id,
    slug: incoming.slug,
    provider: incoming.provider,
    title: has(incoming.title) ? incoming.title : (e?.title ?? incoming.title),
    mediaType: incoming.mediaType,
    status: incoming.status ?? e?.status,
    episodeCurrent: has(incoming.episodeCurrent) ? incoming.episodeCurrent : e?.episodeCurrent,
    quality: has(incoming.quality) ? incoming.quality : e?.quality,
    lang: has(incoming.lang) ? incoming.lang : e?.lang,
    modifiedAt: incoming.modifiedAt ?? e?.modifiedAt,
    originalTitle: has(incoming.originalTitle) ? incoming.originalTitle : e?.originalTitle,
    kind: has(incoming.kind) ? incoming.kind : e?.kind,
    trailerUrl: has(incoming.trailerUrl) ? incoming.trailerUrl : e?.trailerUrl,
    description: has(e?.description)
      ? e.description
      : has(incoming.description)
        ? incoming.description.trim()
        : e?.description,
    tmdbId: has(e?.tmdbId) ? e.tmdbId : (incoming.tmdbId ?? e?.tmdbId),
    imdbId: has(e?.imdbId) ? e.imdbId : incoming.imdbId,
    originalLanguage: has(e?.originalLanguage) ? e.originalLanguage : incoming.originalLanguage,
    duration: e?.duration ?? incoming.duration,
    rating: e?.rating ?? (incoming.rating && incoming.rating > 0 ? incoming.rating : undefined),
    releaseDate: e?.releaseDate ?? incoming.releaseDate,
    year: incoming.year && incoming.year > 0 ? incoming.year : e?.year,
    genres: filled(incoming.genres) ? incoming.genres : (e?.genres ?? []),
    countries: filled(incoming.countries) ? incoming.countries : (e?.countries ?? []),
    castNames: filled(incoming.castNames) ? incoming.castNames : (e?.castNames ?? []),
    directors: filled(incoming.directors) ? incoming.directors : (e?.directors ?? []),
    cast: filled(incoming.cast) ? incoming.cast : (e?.cast ?? []),
    backdrops: filled(e?.backdrops) ? e.backdrops : (incoming.backdrops ?? []),
    posters: filled(e?.posters) ? e.posters : (incoming.posters ?? []),
    // Our own B2 paths are never replaced.
    posterUrl: e?.posterUrl?.startsWith('movies/poster/') ? e.posterUrl : incoming.posterUrl || e?.posterUrl,
    backdropUrl: e?.backdropUrl?.startsWith('movies/backdrop/')
      ? e.backdropUrl
      : incoming.backdropUrl || e?.backdropUrl,
    logoUrl: has(incoming.logoUrl) ? incoming.logoUrl : e?.logoUrl,
    syncedAt: e?.syncedAt ?? incoming.syncedAt,
  };
  return r;
}

/**
 * Adds what the enricher found (images already re-hosted by the pipeline) to [record]: TMDB's rating wins, original
 * title / imdb id / original language / trailer fill only when the record has none, logo and cast are set when given.
 */
export function applyEnrichment(record: MovieRecord, enrichment: Enrichment): MovieRecord {
  const r: MovieRecord = { ...record };
  if (enrichment.rating && enrichment.rating > 0) r.rating = enrichment.rating;
  if (has(enrichment.originalTitle) && !has(record.originalTitle)) r.originalTitle = enrichment.originalTitle;
  if (has(enrichment.imdbId) && !has(record.imdbId)) r.imdbId = enrichment.imdbId;
  if (has(enrichment.originalLanguage) && !has(record.originalLanguage))
    r.originalLanguage = enrichment.originalLanguage;
  if (has(enrichment.trailerUrl) && !has(record.trailerUrl)) r.trailerUrl = enrichment.trailerUrl;
  if (has(enrichment.logo)) r.logoUrl = enrichment.logo;
  if (filled(enrichment.cast)) r.cast = enrichment.cast;
  return r;
}
