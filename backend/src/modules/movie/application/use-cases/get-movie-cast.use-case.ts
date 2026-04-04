import { Injectable, Inject } from '@nestjs/common';
import { Result } from '@/shared/domain';
import {
  MovieProviderPort,
  MOVIE_PROVIDER,
  MovieRepositoryPort,
  MOVIE_REPOSITORY,
} from '../../domain';
import { MovieCastDTO } from '../dtos/movie-cast.dto';

@Injectable()
export class GetMovieCastUseCase {
  constructor(
    @Inject(MOVIE_PROVIDER) private readonly movieProvider: MovieProviderPort,
    @Inject(MOVIE_REPOSITORY)
    private readonly movieRepository: MovieRepositoryPort,
  ) { }

  private isTmdbId(identifier: string): boolean {
    return /^\d+$/.test(identifier);
  }

  async execute(movieId: string): Promise<Result<MovieCastDTO[]>> {
    try {
      if (!this.movieProvider.getMovieCast) {
        return Result.fail(
          new Error('Provider does not support fetching cast'),
        );
      }

      let tmdbId = movieId;

      // If not a numeric TMDB ID, it must be a slug
      if (!this.isTmdbId(movieId)) {
        const movie = await this.movieRepository.findBySlug(movieId);
        if (movie && movie.externalId && this.isTmdbId(movie.externalId)) {
          tmdbId = movie.externalId;
        }
      }

      const cast = await this.movieProvider.getMovieCast(tmdbId);
      return Result.ok(cast);
    } catch (error) {
      return Result.fail(error as Error);
    }
  }
}
