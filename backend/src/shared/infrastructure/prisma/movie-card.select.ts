import { Prisma } from '@prisma/client';
import type { MovieCard } from '@/shared/domain';
import { EXCLUSIVE_SELECT, isExclusiveRow } from './visible-movie';

/**
 * Columns a movie card needs. Anything joined onto a favourite / watchlist row should use this instead of
 * `movie: true`, which also pulls the large `backdrops[]`, `posters[]` and `cast` columns for every movie.
 */
export const MOVIE_CARD_SELECT = {
  id: true,
  externalId: true,
  slug: true,
  title: true,
  originalTitle: true,
  mediaType: true,
  description: true,
  posterUrl: true,
  backdropUrl: true,
  logoUrl: true,
  trailerUrl: true,
  releaseDate: true,
  duration: true,
  rating: true,
  genres: true,
  quality: true,
  lang: true,
  episodeCurrent: true,
  ...EXCLUSIVE_SELECT,
} satisfies Prisma.MovieSelect;

type Selected = Prisma.MovieGetPayload<{ select: typeof MOVIE_CARD_SELECT }>;

/** Turns a row read with MOVIE_CARD_SELECT (and maybe more columns) into the card the application works with. */
export function toMovieCard<T extends Selected>({ exclusive, ...movie }: T): Omit<T, 'exclusive'> & MovieCard {
  return { ...movie, isExclusive: isExclusiveRow({ exclusive }) };
}
