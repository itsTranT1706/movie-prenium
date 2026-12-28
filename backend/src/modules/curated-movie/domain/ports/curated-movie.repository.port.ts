import type {
  CuratedMovie,
  CuratedMovieChanges,
  MovieChanges,
  NewCuratedMovie,
} from '../entities/curated-movie.entity';

export interface CuratedMoviePage {
  items: CuratedMovie[];
  total: number;
}

export interface CuratedMovieRepositoryPort {
  findById(id: string): Promise<CuratedMovie | null>;
  /** Newest first. [activeOnly] also leaves out movies users may not open. Everything when there is no [limit]. */
  findByListKey(
    listKey: string,
    options: { activeOnly: boolean; page?: number; limit?: number },
  ): Promise<CuratedMoviePage>;
  /** The key of the active list laid out by country. */
  findCountryListKey(): Promise<string | null>;
  isInList(listKey: string, movie: { externalId?: string; movieId?: string }): Promise<boolean>;
  /** The position after the last entry of a list. */
  nextOrder(listKey: string): Promise<number>;
  create(entry: NewCuratedMovie): Promise<CuratedMovie>;
  update(id: string, changes: CuratedMovieChanges): Promise<CuratedMovie>;
  updateMovie(movieId: string, changes: MovieChanges): Promise<void>;
  /** How many were there to delete. */
  deleteMany(ids: string[]): Promise<number>;
  updateOrders(updates: { id: string; order: number }[]): Promise<void>;
}

export const CURATED_MOVIE_REPOSITORY = Symbol('CURATED_MOVIE_REPOSITORY');
