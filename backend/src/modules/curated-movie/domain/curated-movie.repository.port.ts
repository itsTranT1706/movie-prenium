import { CuratedMovie, CreateCuratedMovieData, UpdateCuratedMovieData } from './curated-movie.entity';

export const CURATED_MOVIE_REPOSITORY = 'CURATED_MOVIE_REPOSITORY';

export interface ICuratedMovieRepository {
  create(data: CreateCuratedMovieData): Promise<CuratedMovie>;
  findById(id: string): Promise<CuratedMovie | null>;
  findByListKey(listKey: string, activeOnly?: boolean): Promise<CuratedMovie[]>;
  update(id: string, data: UpdateCuratedMovieData): Promise<CuratedMovie>;
  delete(id: string): Promise<void>;
  updateOrders(updates: { id: string; order: number }[]): Promise<void>;
  findByExternalId(listKey: string, externalId: string): Promise<CuratedMovie | null>;
}
