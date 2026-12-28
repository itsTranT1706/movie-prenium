import { Inject, Injectable } from '@nestjs/common';
import { Result } from '@/shared/domain';
import { Watchlist, WATCHLIST_REPOSITORY, WatchlistEntry, WatchlistRepositoryPort } from '../../domain';

export interface WatchlistDetails {
  watchlist: Watchlist;
  entries: WatchlistEntry[];
  total: number;
}

/** Readable by its owner, and by everyone when it is public. */
@Injectable()
export class GetWatchlistDetailsUseCase {
  constructor(@Inject(WATCHLIST_REPOSITORY) private readonly watchlists: WatchlistRepositoryPort) {}

  /** [userId] is null for a reader who gives no name. */
  async execute(id: string, userId: string | null, page: number, limit: number): Promise<Result<WatchlistDetails>> {
    const watchlist = await this.watchlists.findById(id);
    if (!watchlist) return Result.fail(new Error('Không tìm thấy danh sách xem phim.'));
    if (!watchlist.isPublic && watchlist.userId !== userId) {
      return Result.fail(new Error('Danh sách này ở chế độ riêng tư và bạn không có quyền xem.'));
    }
    return Result.ok({ watchlist, ...(await this.watchlists.findEntries(id, page, limit)) });
  }
}
