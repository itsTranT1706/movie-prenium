import { Inject, Injectable } from '@nestjs/common';
import { Result } from '@/shared/domain';
import { WATCHLIST_REPOSITORY, WatchlistRepositoryPort } from '../../domain';
import { MOVIE_REPOSITORY, MovieRepositoryPort } from '@/modules/movie/domain';

export interface GetWatchlistsContainingMovieInput {
  userId: string;
  movieId: string; // Internal ID, external ID, or slug
}

@Injectable()
export class GetWatchlistsContainingMovieUseCase {
  constructor(
    @Inject(WATCHLIST_REPOSITORY)
    private readonly watchlistRepository: WatchlistRepositoryPort,
    @Inject(MOVIE_REPOSITORY)
    private readonly movieRepository: MovieRepositoryPort,
  ) {}

  async execute(
    input: GetWatchlistsContainingMovieInput,
  ): Promise<Result<string[]>> {
    // Resolve internal movie ID
    let resolvedMovieId = input.movieId;
    let movie = await this.movieRepository.findById(input.movieId);
    if (!movie) {
      movie = await this.movieRepository.findByExternalId(input.movieId);
    }
    if (!movie) {
      movie = await this.movieRepository.findBySlug(input.movieId);
    }
    if (movie) {
      resolvedMovieId = movie.id;
    } else {
      // If the movie is not in our DB, then it cannot be in any watchlist
      return Result.ok([]);
    }

    const listIds =
      await this.watchlistRepository.findWatchlistsContainingMovie(
        input.userId,
        resolvedMovieId,
      );
    return Result.ok(listIds);
  }
}
