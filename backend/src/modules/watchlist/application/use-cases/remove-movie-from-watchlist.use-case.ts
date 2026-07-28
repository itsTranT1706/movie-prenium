import { Inject, Injectable } from '@nestjs/common';
import { Result } from '@/shared/domain';
import { WATCHLIST_REPOSITORY, WatchlistRepositoryPort } from '../../domain';
import { MOVIE_REPOSITORY, MovieRepositoryPort } from '@/modules/movie/domain';

export interface RemoveMovieFromWatchlistInput {
  watchlistId: string;
  userId: string;
  movieId: string;
}

@Injectable()
export class RemoveMovieFromWatchlistUseCase {
  constructor(
    @Inject(WATCHLIST_REPOSITORY)
    private readonly watchlistRepository: WatchlistRepositoryPort,
    @Inject(MOVIE_REPOSITORY)
    private readonly movieRepository: MovieRepositoryPort,
  ) {}

  async execute(input: RemoveMovieFromWatchlistInput): Promise<Result<string>> {
    const watchlist = await this.watchlistRepository.findByIdAndUser(
      input.watchlistId,
      input.userId,
    );
    if (!watchlist) {
      return Result.fail(
        new Error('Không tìm thấy danh sách xem phim hoặc bạn không có quyền.'),
      );
    }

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
    }

    const isInList = await this.watchlistRepository.isMovieInWatchlist(
      input.watchlistId,
      resolvedMovieId,
    );
    if (!isInList) {
      return Result.fail(new Error('Phim không tồn tại trong danh sách này.'));
    }

    await this.watchlistRepository.removeMovie(
      input.watchlistId,
      resolvedMovieId,
    );
    return Result.ok(resolvedMovieId);
  }
}
