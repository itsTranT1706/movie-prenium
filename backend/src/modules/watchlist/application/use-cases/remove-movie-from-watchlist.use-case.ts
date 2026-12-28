import { Inject, Injectable } from '@nestjs/common';
import { MOVIE_LOCATOR, MovieLocatorPort } from '@/modules/movie/domain';
import { Result } from '@/shared/domain';
import { NOT_YOUR_WATCHLIST, WATCHLIST_REPOSITORY, WatchlistRepositoryPort } from '../../domain';

@Injectable()
export class RemoveMovieFromWatchlistUseCase {
  constructor(
    @Inject(WATCHLIST_REPOSITORY) private readonly watchlists: WatchlistRepositoryPort,
    @Inject(MOVIE_LOCATOR) private readonly movies: MovieLocatorPort,
  ) {}

  /** Returns the internal id of the movie that was removed. */
  async execute(userId: string, id: string, name: string): Promise<Result<string>> {
    if (!(await this.watchlists.isOwner(userId, id))) return Result.fail(new Error(NOT_YOUR_WATCHLIST));
    const movieId = (await this.movies.find(name))?.id ?? name;
    const removed = await this.watchlists.removeMovie(id, movieId);
    return removed ? Result.ok(movieId) : Result.fail(new Error('Phim không tồn tại trong danh sách này.'));
  }
}
