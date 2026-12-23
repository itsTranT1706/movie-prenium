import { Inject, Injectable } from '@nestjs/common';
import { ClientPlatform } from '@/modules/analytics/client-platform';
import { WATCH_HISTORY_REPOSITORY, WatchHistoryRepository } from '../../domain';

@Injectable()
export class AddWatchHistoryUseCase {
  constructor(
    @Inject(WATCH_HISTORY_REPOSITORY)
    private readonly repository: WatchHistoryRepository,
  ) {}

  async execute(
    userId: string,
    movieId: string,
    episodeNumber?: number,
    serverName?: string,
    movieData?: any,
    serverDisplayName?: string,
    platform?: ClientPlatform,
  ) {
    return await this.repository.addOrUpdate(
      userId,
      movieId,
      episodeNumber,
      serverName,
      movieData,
      serverDisplayName,
      platform,
    );
  }
}
