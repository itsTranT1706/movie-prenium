import { MediaType } from '@prisma/client';
import { isExclusiveRow } from '@/shared/infrastructure/prisma/visible-movie';
import { Movie } from '../../domain';

/** Columns a list/detail read needs. Never `SELECT *`: the two embedding vectors are tens of KB per row. */
export const MOVIE_READ_COLUMNS = [
  'id', 'externalId', 'slug', 'title', 'originalTitle', 'mediaType', 'description', 'posterUrl', 'backdropUrl', 'logoUrl',
  'backdrops', 'posters', 'trailerUrl', 'releaseDate', 'duration', 'rating', 'genres', 'castNames', 'directors', 'countries',
  'quality', 'lang', 'episodeCurrent', 'imdbId', 'originalLanguage', 'provider', 'streamUrl', 'status', 'viewCount', 'isBilingual', 'createdAt', 'updatedAt',
] as const;

/**
 * Columns a card (list, top, by-ids) needs: exactly what toMovieCardResponse / get-top-movies' toCard read, plus
 * provider and the timestamps the entity requires. No description, backdrops, posters, cast, directors, trailer, imdbId, stream.
 */
export const MOVIE_CARD_COLUMNS = [
  'id', 'externalId', 'slug', 'title', 'originalTitle', 'mediaType', 'posterUrl', 'backdropUrl', 'logoUrl', 'releaseDate',
  'duration', 'rating', 'genres', 'quality', 'lang', 'episodeCurrent', 'provider', 'viewCount', 'isBilingual', 'createdAt', 'updatedAt',
] as const;

/** A `movies` row (Prisma model or raw query result) as the domain entity; the cron stored every field, so nothing is fetched live. */
export function rowToMovie(raw: any): Movie {
  return Movie.create(raw.id, {
    externalId: raw.externalId ?? undefined,
    slug: raw.slug || undefined,
    title: raw.title,
    originalTitle: raw.originalTitle ?? undefined,
    mediaType: raw.mediaType === MediaType.TV ? 'tv' : 'movie',
    description: raw.description ?? undefined,
    posterUrl: raw.posterUrl ?? undefined,
    backdropUrl: raw.backdropUrl ?? undefined,
    logoUrl: raw.logoUrl || undefined,
    backdrops: raw.backdrops ?? [],
    posters: raw.posters ?? [],
    trailerUrl: raw.trailerUrl ?? undefined,
    releaseDate: raw.releaseDate ?? undefined,
    duration: raw.duration ?? undefined,
    rating: raw.rating ?? undefined,
    genres: raw.genres ?? [],
    cast: raw.castNames ?? [],
    director: raw.directors ?? [],
    country: raw.countries ?? [],
    quality: raw.quality ?? undefined,
    lang: raw.lang ?? undefined,
    episodeCurrent: raw.episodeCurrent ?? undefined,
    imdbId: raw.imdbId ?? undefined,
    originalLanguage: raw.originalLanguage ?? undefined,
    provider: raw.provider,
    streamUrl: raw.streamUrl ?? undefined,
    status: raw.status || undefined,
    viewCount: raw.viewCount ?? 0,
    isBilingual: raw.isBilingual ?? false,
    isExclusive: raw.isExclusive ?? isExclusiveRow(raw),
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  });
}
