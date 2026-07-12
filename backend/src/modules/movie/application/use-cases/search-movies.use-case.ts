import { Inject, Injectable } from '@nestjs/common';
import { Result } from '@/shared/domain';
import { Movie, MOVIE_REPOSITORY, MovieRepositoryPort } from '../../domain';
import { KKPhimMovieProvider } from '../../infrastructure/adapters';

export interface SearchMoviesInput {
  query: string;
  page?: number;
}

@Injectable()
export class SearchMoviesUseCase {
  constructor(
    private readonly kkphimProvider: KKPhimMovieProvider,
    @Inject(MOVIE_REPOSITORY)
    private readonly movieRepository: MovieRepositoryPort,
  ) {}

  async execute(
    input: SearchMoviesInput,
  ): Promise<Result<{ items: Movie[]; total: number }>> {
    try {
      // Fetch movies from KKPhim provider (better Vietnamese search)
      const { items: movies, total } =
        await this.kkphimProvider.searchMoviesWithCount(
          input.query,
          input.page || 1,
        );

      // Return movies directly to controller without blocking to save in DB
      return Result.ok({ items: movies, total });
    } catch (error) {
      return Result.fail(error as Error);
    }
  }
}
