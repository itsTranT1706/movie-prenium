import type { Alert, Favorite, FavoriteChanges, FavoriteWithMovie } from '../entities/favorite.entity';

export interface FavoriteRepositoryPort {
  /** Without movies the user may not open. */
  findByUser(userId: string): Promise<FavoriteWithMovie[]>;
  findByUserAndMovie(userId: string, movieId: string): Promise<Favorite | null>;
  /** Null when the movie already is a favourite. */
  create(userId: string, movieId: string, alert?: Alert): Promise<Favorite | null>;
  update(id: string, changes: FavoriteChanges): Promise<void>;
  /** False when it was not a favourite. */
  delete(userId: string, movieId: string): Promise<boolean>;
}

export const FAVORITE_REPOSITORY = Symbol('FAVORITE_REPOSITORY');
