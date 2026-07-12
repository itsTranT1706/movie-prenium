import { Inject, Injectable } from '@nestjs/common';
import { Result } from '@/shared/domain';
import {
  Watchlist,
  WATCHLIST_REPOSITORY,
  WatchlistRepositoryPort,
} from '../../domain';

export interface GetWatchlistDetailsInput {
  id: string;
  userId?: string; // Optional (e.g. if viewing public lists)
  page?: number;
  limit?: number;
}

export interface GetWatchlistDetailsResult {
  watchlist: Watchlist;
  movies: any[];
  totalMovies: number;
}

@Injectable()
export class GetWatchlistDetailsUseCase {
  constructor(
    @Inject(WATCHLIST_REPOSITORY)
    private readonly watchlistRepository: WatchlistRepositoryPort,
  ) {}

  async execute(
    input: GetWatchlistDetailsInput,
  ): Promise<Result<GetWatchlistDetailsResult>> {
    const watchlist = await this.watchlistRepository.findById(input.id);
    if (!watchlist) {
      return Result.fail(new Error('Không tìm thấy danh sách xem phim.'));
    }

    // Access check: must be public, or requesting user must own it
    const isOwner = input.userId === watchlist.userId;
    if (!watchlist.isPublic && !isOwner) {
      return Result.fail(
        new Error('Danh sách này ở chế độ riêng tư và bạn không có quyền xem.'),
      );
    }

    const page = input.page && input.page > 0 ? input.page : 1;
    const limit = input.limit && input.limit > 0 ? input.limit : 20;
    const skip = (page - 1) * limit;

    const [movies, totalMovies] = await Promise.all([
      this.watchlistRepository.getMoviesInWatchlist(watchlist.id, skip, limit),
      this.watchlistRepository.countMoviesInWatchlist(watchlist.id),
    ]);

    return Result.ok({
      watchlist,
      movies,
      totalMovies,
    });
  }
}
