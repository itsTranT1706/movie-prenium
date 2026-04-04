import { Inject, Injectable } from '@nestjs/common';
import { Result } from '@/shared/domain';
import {
  Movie,
  MOVIE_PROVIDER,
  MovieProviderPort,
  MOVIE_REPOSITORY,
  MovieRepositoryPort,
} from '../../domain';

@Injectable()
export class GetTopRatedMoviesUseCase {
  constructor(
    @Inject(MOVIE_PROVIDER)
    private readonly movieProvider: MovieProviderPort,
    @Inject(MOVIE_REPOSITORY)
    private readonly movieRepository: MovieRepositoryPort,
  ) {}

  async execute(
    page = 1,
    mediaType: 'movie' | 'tv' = 'movie',
  ): Promise<Result<Movie[]>> {
    try {
      // Fetch top rated movies from injected MOVIE_PROVIDER (will be TMDB)
      const movies = await this.movieProvider.getTopRatedMovies(
        page,
        mediaType,
      );

      // Cache movies with smart merge strategy and return enriched ones
      const enrichedMovies = await Promise.all(
        movies.map((movie) => this.movieRepository.save(movie)),
      );

      // Return movies to controller
      return Result.ok(enrichedMovies);
    } catch (error) {
      return Result.fail(error as Error);
    }
  }
}
