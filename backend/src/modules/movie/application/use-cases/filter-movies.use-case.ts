import { Inject, Injectable } from '@nestjs/common';
import { Result } from '@/shared/domain';
import { CatalogQuery, MOVIE_CATALOG_READER, Movie, MovieCatalogReaderPort } from '../../domain';

export interface FilterMoviesDto {
  search?: string;
  /** KKPhim category slugs; a movie must have all of them. */
  genres?: string[];
  /** KKPhim country slugs; a movie must have any of them. */
  countries?: string[];
  yearFrom?: number;
  yearTo?: number;
  languages?: string[];
  type?: string;
  page?: number;
  limit?: number;
}

/**
 * Lists/filters the catalog through the reader port. Read-only: the sync pipeline is the only thing that brings movies
 * in, a movie it has not stored yet is simply not listed.
 */
@Injectable()
export class FilterMoviesUseCase {
  constructor(@Inject(MOVIE_CATALOG_READER) private readonly reader: MovieCatalogReaderPort) {}

  async execute(
    filters: FilterMoviesDto,
  ): Promise<Result<{ movies: Movie[]; total: number; page: number; totalPages: number }>> {
    try {
      const query: CatalogQuery = {
        text: filters.search,
        genres: filters.genres,
        countries: filters.countries,
        type: filters.type,
        yearFrom: filters.yearFrom,
        yearTo: filters.yearTo,
        languages: filters.languages,
        page: Math.max(1, filters.page || 1),
        limit: filters.limit || 18,
      };
      const result = await this.reader.list(query);
      return Result.ok({
        movies: result.items,
        total: result.total,
        page: result.page,
        totalPages: result.totalPages,
      });
    } catch (error) {
      return Result.fail(error as Error);
    }
  }
}
