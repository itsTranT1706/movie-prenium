import { Prisma } from '@prisma/client';
import { EXCLUSIVE_SELECT } from './visible-movie';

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
