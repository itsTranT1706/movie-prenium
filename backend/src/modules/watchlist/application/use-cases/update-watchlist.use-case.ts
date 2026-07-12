import { Inject, Injectable } from '@nestjs/common';
import { Result } from '@/shared/domain';
import {
  Watchlist,
  WATCHLIST_REPOSITORY,
  WatchlistRepositoryPort,
} from '../../domain';

export interface UpdateWatchlistInput {
  id: string;
  userId: string;
  name?: string;
  description?: string;
  isPublic?: boolean;
  coverImage?: string;
}

@Injectable()
export class UpdateWatchlistUseCase {
  constructor(
    @Inject(WATCHLIST_REPOSITORY)
    private readonly watchlistRepository: WatchlistRepositoryPort,
  ) {}

  async execute(input: UpdateWatchlistInput): Promise<Result<Watchlist>> {
    const watchlist = await this.watchlistRepository.findByIdAndUser(
      input.id,
      input.userId,
    );
    if (!watchlist) {
      return Result.fail(
        new Error('Không tìm thấy danh sách xem phim hoặc bạn không có quyền.'),
      );
    }

    const updated = Watchlist.create(watchlist.id, {
      userId: watchlist.userId,
      name: input.name ?? watchlist.name,
      description:
        input.description !== undefined
          ? input.description
          : watchlist.description,
      isPublic:
        input.isPublic !== undefined ? input.isPublic : watchlist.isPublic,
      coverImage:
        input.coverImage !== undefined
          ? input.coverImage
          : watchlist.coverImage,
      createdAt: watchlist.createdAt,
      updatedAt: new Date(),
    });

    const saved = await this.watchlistRepository.save(updated);
    return Result.ok(saved);
  }
}
