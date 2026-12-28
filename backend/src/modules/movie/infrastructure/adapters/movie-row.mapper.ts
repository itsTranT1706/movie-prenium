import { Movie as MovieModel, Prisma } from '@prisma/client';
import { EXCLUSIVE_SELECT, isExclusiveRow } from '@/shared/infrastructure/prisma/visible-movie';
import { CastMember, Movie } from '../../domain';

/** What a card shows. Lists read only these: `backdrops`, `cast` and the like are tens of KB for a page. */
export const MOVIE_CARD_COLUMNS = [
  'id',
  'externalId',
  'slug',
  'title',
  'originalTitle',
  'mediaType',
  'posterUrl',
  'backdropUrl',
  'logoUrl',
  'releaseDate',
  'duration',
  'rating',
  'genres',
  'quality',
  'lang',
  'episodeCurrent',
  'provider',
  'viewCount',
  'isBilingual',
  'createdAt',
  'updatedAt',
] as const satisfies (keyof MovieModel)[];
type CardColumn = (typeof MOVIE_CARD_COLUMNS)[number];

/** A card and all the rest of a page. Never every column: the two embedding vectors are tens of KB per row. */
export const DETAIL_SELECT = {
  ...(Object.fromEntries(MOVIE_CARD_COLUMNS.map((column) => [column, true])) as Record<CardColumn, true>),
  description: true,
  backdrops: true,
  posters: true,
  trailerUrl: true,
  castNames: true,
  directors: true,
  countries: true,
  imdbId: true,
  originalLanguage: true,
  status: true,
  ...EXCLUSIVE_SELECT,
} satisfies Prisma.MovieSelect;

/** A `movies` row, from Prisma or from a raw query: a card at least. */
export type MovieRow = Pick<MovieModel, CardColumn> &
  Partial<MovieModel> & { isExclusive?: boolean; exclusive?: { isActive: boolean } | null };

export const orUndefined = <T>(value: T | null | undefined): T | undefined => value ?? undefined;

export function rowToMovie(row: MovieRow): Movie {
  return Movie.create(row.id, {
    externalId: orUndefined(row.externalId),
    slug: row.slug || undefined,
    title: row.title,
    originalTitle: orUndefined(row.originalTitle),
    mediaType: row.mediaType === 'TV' ? 'tv' : 'movie',
    description: orUndefined(row.description),
    posterUrl: orUndefined(row.posterUrl),
    backdropUrl: orUndefined(row.backdropUrl),
    logoUrl: row.logoUrl || undefined,
    backdrops: row.backdrops ?? [],
    posters: row.posters ?? [],
    trailerUrl: orUndefined(row.trailerUrl),
    releaseDate: orUndefined(row.releaseDate),
    duration: orUndefined(row.duration),
    rating: orUndefined(row.rating),
    genres: row.genres ?? [],
    cast: row.castNames ?? [],
    director: row.directors ?? [],
    country: row.countries ?? [],
    quality: orUndefined(row.quality),
    lang: orUndefined(row.lang),
    episodeCurrent: orUndefined(row.episodeCurrent),
    imdbId: orUndefined(row.imdbId),
    originalLanguage: orUndefined(row.originalLanguage),
    provider: row.provider,
    status: row.status || undefined,
    viewCount: row.viewCount ?? 0,
    isBilingual: row.isBilingual ?? false,
    isExclusive: row.isExclusive ?? isExclusiveRow(row),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  });
}

/** The cast as stored in the `castDetails` column; empty when only names are known. */
export function toCast(stored: unknown): CastMember[] {
  if (!Array.isArray(stored)) return [];
  return (stored as (Pick<CastMember, 'id' | 'name'> & Partial<CastMember>)[]).map((member, i) => ({
    id: member.id,
    name: member.name,
    originalName: member.originalName ?? member.name,
    character: member.character ?? '',
    profileUrl: member.profileUrl ?? null,
    order: member.order ?? i,
  }));
}
