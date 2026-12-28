import { Inject, Injectable } from '@nestjs/common';
import { MOVIE_LOCATOR, MovieLocatorPort } from '@/modules/movie/domain';
import { Result } from '@/shared/domain';
import {
  MAX_MOVIES_IN_WATCHLIST,
  NOT_YOUR_WATCHLIST,
  WATCHLIST_REPOSITORY,
  WatchlistRepositoryPort,
} from '../../domain';
import { AddMovieDto } from '../dto/watchlist.dto';

const fail = (message: string) => Result.fail<never>(new Error(message));

@Injectable()
export class AddMovieToWatchlistUseCase {
  constructor(
    @Inject(WATCHLIST_REPOSITORY) private readonly watchlists: WatchlistRepositoryPort,
    @Inject(MOVIE_LOCATOR) private readonly movies: MovieLocatorPort,
  ) {}

  /** Returns the internal id of the movie that was added. */
  async execute(userId: string, id: string, dto: AddMovieDto): Promise<Result<string>> {
    if (!(await this.watchlists.isOwner(userId, id))) return fail(NOT_YOUR_WATCHLIST);
    if ((await this.watchlists.countMovies(id)) >= MAX_MOVIES_IN_WATCHLIST) {
      return fail(`Danh sách xem phim này đã đạt giới hạn tối đa ${MAX_MOVIES_IN_WATCHLIST} phim.`);
    }
    const movie = await this.movies.find(dto.movieId, dto.externalId, dto.movieData?.slug);
    if (!movie) return fail('Không tìm thấy phim để thêm.');
    const added = await this.watchlists.addMovie(id, movie.id, dto.note);
    return added ? Result.ok(movie.id) : fail('Phim đã có sẵn trong danh sách này.');
  }
}
