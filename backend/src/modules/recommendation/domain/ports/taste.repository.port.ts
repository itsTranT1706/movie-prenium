import type { RecommendedMovie } from '../entities/recommended-movie.entity';

export interface TasteRepositoryPort {
  /** What a user watched and liked, as a vector. Null while too little is known about them. */
  findTaste(userId: string): Promise<number[] | null>;
  /** In no particular order, without movies that only exist on our own server. */
  findMovies(ids: string[]): Promise<RecommendedMovie[]>;
}

export const TASTE_REPOSITORY = Symbol('TASTE_REPOSITORY');
