import { Prisma } from '@prisma/client';
import { MovieRecord, Taxon } from '../../domain';
import { orUndefined, toCast } from './movie-row.mapper';

/** Everything a MovieRecord is made of. */
export const RECORD_SELECT = {
  id: true,
  slug: true,
  externalId: true,
  imdbId: true,
  title: true,
  originalTitle: true,
  mediaType: true,
  kkType: true,
  description: true,
  year: true,
  releaseDate: true,
  duration: true,
  rating: true,
  posterUrl: true,
  backdropUrl: true,
  logoUrl: true,
  trailerUrl: true,
  backdrops: true,
  posters: true,
  genres: true,
  genreSlugs: true,
  countries: true,
  countrySlugs: true,
  castNames: true,
  directors: true,
  castDetails: true,
  quality: true,
  lang: true,
  episodeCurrent: true,
  status: true,
  originalLanguage: true,
  provider: true,
  modifiedAt: true,
  syncedAt: true,
} satisfies Prisma.MovieSelect;
type RecordRow = Prisma.MovieGetPayload<{ select: typeof RECORD_SELECT }>;

/** Names and slugs are stored as two parallel columns; a missing slug becomes ''. */
const zipTaxa = (names: string[], slugs: string[]): Taxon[] => names.map((name, i) => ({ name, slug: slugs[i] ?? '' }));

export function rowToRecord(row: RecordRow): MovieRecord {
  return {
    id: row.id,
    slug: row.slug ?? '',
    tmdbId: orUndefined(row.externalId),
    imdbId: orUndefined(row.imdbId),
    title: row.title,
    originalTitle: orUndefined(row.originalTitle),
    mediaType: row.mediaType === 'TV' ? 'tv' : 'movie',
    kind: orUndefined(row.kkType),
    description: orUndefined(row.description),
    year: orUndefined(row.year),
    releaseDate: orUndefined(row.releaseDate),
    duration: orUndefined(row.duration),
    rating: orUndefined(row.rating),
    posterUrl: orUndefined(row.posterUrl),
    backdropUrl: orUndefined(row.backdropUrl),
    logoUrl: row.logoUrl || undefined,
    trailerUrl: orUndefined(row.trailerUrl),
    backdrops: row.backdrops ?? [],
    posters: row.posters ?? [],
    genres: zipTaxa(row.genres ?? [], row.genreSlugs ?? []),
    countries: zipTaxa(row.countries ?? [], row.countrySlugs ?? []),
    castNames: row.castNames ?? [],
    directors: row.directors ?? [],
    cast: toCast(row.castDetails),
    quality: orUndefined(row.quality),
    lang: orUndefined(row.lang),
    episodeCurrent: orUndefined(row.episodeCurrent),
    status: row.status === 'complete' || row.status === 'ongoing' ? row.status : undefined,
    originalLanguage: orUndefined(row.originalLanguage),
    provider: row.provider,
    modifiedAt: orUndefined(row.modifiedAt),
    syncedAt: row.syncedAt ?? null,
  };
}

/** Columns of a record. An undefined field leaves its column alone; arrays are always written. */
export function recordToColumns(record: MovieRecord) {
  return {
    slug: record.slug,
    title: record.title,
    provider: record.provider,
    mediaType: record.mediaType === 'tv' ? ('TV' as const) : ('MOVIE' as const),
    genres: record.genres.map((taxon) => taxon.name),
    genreSlugs: record.genres.map((taxon) => taxon.slug),
    countries: record.countries.map((taxon) => taxon.name),
    countrySlugs: record.countries.map((taxon) => taxon.slug),
    castNames: record.castNames,
    directors: record.directors,
    backdrops: record.backdrops,
    posters: record.posters,
    ...defined({
      externalId: record.tmdbId,
      imdbId: record.imdbId,
      originalTitle: record.originalTitle,
      kkType: record.kind,
      description: record.description,
      year: record.year,
      releaseDate: record.releaseDate,
      duration: record.duration,
      rating: record.rating,
      posterUrl: record.posterUrl,
      backdropUrl: record.backdropUrl,
      logoUrl: record.logoUrl,
      trailerUrl: record.trailerUrl,
      quality: record.quality,
      lang: record.lang,
      episodeCurrent: record.episodeCurrent,
      status: record.status,
      originalLanguage: record.originalLanguage,
      modifiedAt: record.modifiedAt,
      updatedAt: record.modifiedAt,
      syncedAt: record.syncedAt,
      // An empty cast (a stub from the list) must not wipe a stored one.
      castDetails: record.cast.length ? record.cast.map(({ actorName: _, ...member }) => member) : undefined,
    }),
  };
}

const defined = <T extends object>(fields: T): Partial<T> =>
  Object.fromEntries(Object.entries(fields).filter(([, value]) => value !== undefined)) as Partial<T>;
