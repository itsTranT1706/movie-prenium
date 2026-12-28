import { Inject, Injectable } from '@nestjs/common';
import { MOVIE_LOCATOR, MovieLocatorPort } from '@/modules/movie/domain';
import { WATCHLIST_REPOSITORY, WatchlistRepositoryPort } from '../../domain';

@Injectable()
export class GetWatchlistsContainingMovieUseCase {
  constructor(
    @Inject(WATCHLIST_REPOSITORY) private readonly watchlists: WatchlistRepositoryPort,
    @Inject(MOVIE_LOCATOR) private readonly movies: MovieLocatorPort,
  ) {}

  /** Ids of the user's lists that hold the movie. */
  async execute(userId: string, movieId: string): Promise<string[]> {
    const movie = await this.movies.find(movieId);
    return movie ? this.watchlists.findIdsContaining(userId, movie.id) : [];
  }
}
