import { Inject, Injectable } from '@nestjs/common';
import { Result } from '@/shared/domain';
import { NOT_YOUR_WATCHLIST, WATCHLIST_REPOSITORY, WatchlistRepositoryPort } from '../../domain';

@Injectable()
export class DeleteWatchlistUseCase {
  constructor(@Inject(WATCHLIST_REPOSITORY) private readonly watchlists: WatchlistRepositoryPort) {}

  async execute(userId: string, id: string): Promise<Result<void>> {
    return (await this.watchlists.delete(userId, id)) ? Result.ok() : Result.fail(new Error(NOT_YOUR_WATCHLIST));
  }
}
