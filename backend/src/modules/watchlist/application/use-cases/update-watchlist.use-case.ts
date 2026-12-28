import { Inject, Injectable } from '@nestjs/common';
import { Result } from '@/shared/domain';
import { NOT_YOUR_WATCHLIST, Watchlist, WATCHLIST_REPOSITORY, WatchlistRepositoryPort } from '../../domain';
import { UpdateWatchlistDto } from '../dto/watchlist.dto';

@Injectable()
export class UpdateWatchlistUseCase {
  constructor(@Inject(WATCHLIST_REPOSITORY) private readonly watchlists: WatchlistRepositoryPort) {}

  async execute(userId: string, id: string, dto: UpdateWatchlistDto): Promise<Result<Watchlist>> {
    if (!(await this.watchlists.isOwner(userId, id))) return Result.fail(new Error(NOT_YOUR_WATCHLIST));
    return Result.ok(await this.watchlists.update(id, { ...dto }));
  }
}
