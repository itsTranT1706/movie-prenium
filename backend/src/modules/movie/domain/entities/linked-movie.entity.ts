import type { MovieCard } from '@/shared/domain';

/** A movie as it is listed with an actor or a company. */
export type LinkedMovie = Omit<MovieCard, 'description' | 'trailerUrl'> & { provider: string; viewCount: number };
