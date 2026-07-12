import {
  CuratedMovie,
  CreateCuratedMovieData,
  UpdateCuratedMovieData,
} from './curated-movie.entity';

export const CURATED_MOVIE_REPOSITORY = 'CURATED_MOVIE_REPOSITORY';

export interface ICuratedMovieRepository {
  create(data: CreateCuratedMovieData): Promise<CuratedMovie>;
  findById(id: string): Promise<CuratedMovie | null>;
  findByListKey(listKey: string, activeOnly?: boolean): Promise<CuratedMovie[]>;
  findPaginatedByListKey(
    listKey: string,
    activeOnly?: boolean,
    page?: number,
    limit?: number,
  ): Promise<{ items: CuratedMovie[]; total: number }>;
  update(id: string, data: UpdateCuratedMovieData): Promise<CuratedMovie>;
  delete(id: string): Promise<void>;
  deleteMany(ids: string[]): Promise<void>;
  updateOrders(updates: { id: string; order: number }[]): Promise<void>;
  findByExternalId(
    listKey: string,
    externalId: string,
  ): Promise<CuratedMovie | null>;
  findBySlug(slug: string): Promise<CuratedMovie | null>;
}
