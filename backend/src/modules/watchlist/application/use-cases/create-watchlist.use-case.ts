import { Inject, Injectable } from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';
import { Result } from '@/shared/domain';
import {
  Watchlist,
  WATCHLIST_REPOSITORY,
  WatchlistRepositoryPort,
} from '../../domain';

export interface CreateWatchlistInput {
  userId: string;
  name: string;
  description?: string;
  isPublic?: boolean;
  coverImage?: string;
}

@Injectable()
export class CreateWatchlistUseCase {
  constructor(
    @Inject(WATCHLIST_REPOSITORY)
    private readonly watchlistRepository: WatchlistRepositoryPort,
  ) {}

  async execute(input: CreateWatchlistInput): Promise<Result<Watchlist>> {
    const listCount = await this.watchlistRepository.countByUserId(
      input.userId,
    );
    if (listCount >= 10) {
      return Result.fail(
        new Error('Bạn đã đạt giới hạn tối đa 10 danh sách xem phim.'),
      );
    }

    const id = uuidv4();
    const watchlist = Watchlist.create(id, {
      userId: input.userId,
      name: input.name,
      description: input.description ?? null,
      isPublic: input.isPublic ?? false,
      coverImage: input.coverImage ?? null,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const saved = await this.watchlistRepository.save(watchlist);
    return Result.ok(saved);
  }
}
