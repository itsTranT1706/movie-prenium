import type { MovieCard } from '@/shared/domain';

export type RecommendedMovie = Omit<MovieCard, 'description' | 'trailerUrl' | 'isExclusive'>;
