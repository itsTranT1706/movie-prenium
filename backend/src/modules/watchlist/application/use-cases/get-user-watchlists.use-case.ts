import { Inject, Injectable } from '@nestjs/common';
import { WATCHLIST_REPOSITORY, WatchlistRepositoryPort } from '../../domain';

@Injectable()
export class GetUserWatchlistsUseCase {
  constructor(@Inject(WATCHLIST_REPOSITORY) private readonly watchlists: WatchlistRepositoryPort) {}

  execute(userId: string, page: number, limit: number) {
    return this.watchlists.findByUser(userId, page, limit);
  }
}
