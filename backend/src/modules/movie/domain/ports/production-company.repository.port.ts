import { CatalogMovieRecord } from './actor.repository.port';

export interface ProductionCompanyRecord {
  id: string;
  externalId?: string | null;
  name: string;
  [key: string]: any;
}

export interface ProductionCompanyWithMovies extends ProductionCompanyRecord {
  movies: CatalogMovieRecord[];
}

export interface IProductionCompanyRepository {
  /** Case-insensitive contains search. Empty query returns []. */
  search(query: string, limit?: number): Promise<ProductionCompanyRecord[]>;
  /** Number of companies matching. Empty query returns 0. */
  count(query: string): Promise<number>;
  /** Companies by name ascending, paginated; empty query means no filter. */
  list(
    query: string,
    limit: number,
    offset: number,
  ): Promise<ProductionCompanyRecord[]>;
  /** Total companies matching; empty query means no filter. */
  countMatching(query: string): Promise<number>;
  /** Company by id or externalId, with movies (newest first). */
  findByIdOrExternalIdWithMovies(
    idOrExternalId: string,
  ): Promise<ProductionCompanyWithMovies | null>;
}

export const PRODUCTION_COMPANY_REPOSITORY = Symbol(
  'PRODUCTION_COMPANY_REPOSITORY',
);
