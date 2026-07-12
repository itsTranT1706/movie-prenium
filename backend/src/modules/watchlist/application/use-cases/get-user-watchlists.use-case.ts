import { Inject, Injectable } from '@nestjs/common';
import { Result } from '@/shared/domain';
import {
  Watchlist,
  WATCHLIST_REPOSITORY,
  WatchlistRepositoryPort,
} from '../../domain';

export interface GetUserWatchlistsInput {
  userId: string;
  page?: number;
  limit?: number;
}

export interface GetUserWatchlistsResult {
  watchlists: Watchlist[];
  totalCount: number;
}

@Injectable()
export class GetUserWatchlistsUseCase {
  constructor(
    @Inject(WATCHLIST_REPOSITORY)
    private readonly watchlistRepository: WatchlistRepositoryPort,
  ) {}

  async execute(
    input: GetUserWatchlistsInput,
  ): Promise<Result<GetUserWatchlistsResult>> {
    const page = input.page && input.page > 0 ? input.page : 1;
    const limit = input.limit && input.limit > 0 ? input.limit : 10;
    const skip = (page - 1) * limit;

    const [watchlists, totalCount] = await Promise.all([
      this.watchlistRepository.findByUserId(input.userId, skip, limit),
      this.watchlistRepository.countByUserId(input.userId),
    ]);

    return Result.ok({
      watchlists,
      totalCount,
    });
  }
}
