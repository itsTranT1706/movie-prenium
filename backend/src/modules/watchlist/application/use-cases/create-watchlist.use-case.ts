import { Inject, Injectable } from '@nestjs/common';
import { Result } from '@/shared/domain';
import { MAX_WATCHLISTS, Watchlist, WATCHLIST_REPOSITORY, WatchlistRepositoryPort } from '../../domain';
import { CreateWatchlistDto } from '../dto/watchlist.dto';

@Injectable()
export class CreateWatchlistUseCase {
  constructor(@Inject(WATCHLIST_REPOSITORY) private readonly watchlists: WatchlistRepositoryPort) {}

  async execute(userId: string, dto: CreateWatchlistDto): Promise<Result<Watchlist>> {
    if ((await this.watchlists.countByUser(userId)) >= MAX_WATCHLISTS) {
      return Result.fail(new Error(`Bạn đã đạt giới hạn tối đa ${MAX_WATCHLISTS} danh sách xem phim.`));
    }
    return Result.ok(await this.watchlists.create({ ...dto, userId }));
  }
}
