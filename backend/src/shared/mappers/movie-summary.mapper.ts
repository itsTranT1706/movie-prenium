import { isExclusiveRow } from '@/shared/infrastructure/prisma/visible-movie';

/** The movie fields lists of saved titles (favourites, watchlists) send to clients. One definition, used everywhere. */
export interface MovieSummary {
  id: string;
  externalId: string | null;
  title: string;
  mediaType: string;
  description: string | null;
  posterUrl: string | null;
  backdropUrl: string | null;
  releaseDate: Date | null;
  duration: number | null;
  rating: number | null;
  genres: string[];
  slug: string | null;
  isExclusive: boolean;
}

export function toMovieSummary(movie: any | null | undefined): MovieSummary | null {
  if (!movie) return null;
  return {
    id: movie.id,
    externalId: movie.externalId,
    title: movie.title,
    mediaType: movie.mediaType,
    description: movie.description,
    posterUrl: movie.posterUrl,
    backdropUrl: movie.backdropUrl,
    releaseDate: movie.releaseDate,
    duration: movie.duration,
    rating: movie.rating,
    genres: movie.genres,
    slug: movie.slug,
    isExclusive: isExclusiveRow(movie),
  };
}
