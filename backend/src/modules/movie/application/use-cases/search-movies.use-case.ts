import { Injectable } from '@nestjs/common';
import { Result } from '@/shared/domain';
import { Movie } from '../../domain';
import { FilterMoviesUseCase } from './filter-movies.use-case';

export interface SearchMoviesInput {
  query: string;
  page?: number;
}

/** Title search over the stored catalog (accent-insensitive); the sync cron decides which movies exist. */
@Injectable()
export class SearchMoviesUseCase {
  constructor(private readonly filterMovies: FilterMoviesUseCase) {}

  async execute(input: SearchMoviesInput): Promise<Result<{ items: Movie[]; total: number }>> {
    const result = await this.filterMovies.execute({ search: input.query, page: input.page || 1, limit: 24 });
    if (result.isFailure) return Result.fail(result.error);
    return Result.ok({ items: result.value.movies, total: result.value.total });
  }
}
