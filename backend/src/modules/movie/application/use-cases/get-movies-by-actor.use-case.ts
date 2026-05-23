import { Injectable, Inject } from '@nestjs/common';
import { Result } from '@/shared/domain';
import { Movie, MOVIE_PROVIDER, MovieProviderPort } from '../../domain';
import { TMDBMovieProvider } from '../../infrastructure/adapters';

@Injectable()
export class GetMoviesByActorUseCase {
  constructor(
    private readonly tmdbProvider: TMDBMovieProvider,
  ) {}

  async execute(actorId: string): Promise<Result<Movie[]>> {
    try {
      if (!this.tmdbProvider.getMoviesByActor) {
        return Result.fail(
          new Error('Provider does not support fetching movies by actor'),
        );
      }

      const movies = await this.tmdbProvider.getMoviesByActor(actorId);
      return Result.ok(movies);
    } catch (error) {
      return Result.fail(error as Error);
    }
  }
}
