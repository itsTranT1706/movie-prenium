import { Inject, Injectable } from '@nestjs/common';
import { Result } from '@/shared/domain';
import { WATCHLIST_REPOSITORY, WatchlistRepositoryPort } from '../../domain';

export interface DeleteWatchlistInput {
  id: string;
  userId: string;
}

@Injectable()
export class DeleteWatchlistUseCase {
  constructor(
    @Inject(WATCHLIST_REPOSITORY)
    private readonly watchlistRepository: WatchlistRepositoryPort,
  ) {}

  async execute(input: DeleteWatchlistInput): Promise<Result<void>> {
    const exists = await this.watchlistRepository.findByIdAndUser(
      input.id,
      input.userId,
    );
    if (!exists) {
      return Result.fail(
        new Error('Không tìm thấy danh sách xem phim hoặc bạn không có quyền.'),
      );
    }

    await this.watchlistRepository.delete(input.id);
    return Result.ok();
  }
}
