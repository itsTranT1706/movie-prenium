import { Inject, Injectable } from '@nestjs/common';
import { Movie } from '@/modules/movie/domain';
import { Result } from '@/shared/domain';
import { WATCHLIST_REPOSITORY, WatchlistRepositoryPort } from '../../domain';
import { MOVIE_CATALOG_READER, MovieCatalogReaderPort } from '@/modules/movie/domain';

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
    @Inject(MOVIE_CATALOG_READER)
    private readonly catalog: MovieCatalogReaderPort,
  ) {}

  /** A movie by exact slug (never read as a TMDB id, unlike catalog.find). */
  private async findBySlug(slug: string): Promise<Movie | null> {
    const id = await this.catalog.findIdBySlug(slug);
    return id ? this.catalog.findById(id) : null;
  }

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
    let movie = await this.catalog.findById(input.movieId);
    if (!movie) {
      movie = await this.catalog.findByExternalId(input.movieId);
    }
    if (!movie) {
      movie = await this.findBySlug(input.movieId);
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
