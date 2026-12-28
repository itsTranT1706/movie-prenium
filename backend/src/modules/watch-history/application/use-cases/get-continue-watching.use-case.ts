import { Inject, Injectable } from '@nestjs/common';
import {
  PROGRESS_STORE,
  ProgressStorePort,
  UnfinishedEntry,
  WATCH_HISTORY_REPOSITORY,
  WatchHistoryRepositoryPort,
} from '../../domain';

/** Unfinished movies, newest first, at the position last reported. */
@Injectable()
export class GetContinueWatchingUseCase {
  constructor(
    @Inject(WATCH_HISTORY_REPOSITORY) private readonly history: WatchHistoryRepositoryPort,
    @Inject(PROGRESS_STORE) private readonly store: ProgressStorePort,
  ) {}

  async execute(userId: string, limit: number): Promise<UnfinishedEntry[]> {
    const entries = await this.history.findUnfinished(userId, limit);
    const newest = await this.store.find(
      entries.map(({ movie, episodeNumber }) => ({ userId, movieId: movie.id, episodeNumber })),
    );
    return entries.map((entry, i) => {
      const progress = newest[i];
      if (!progress) return entry;
      return {
        ...entry,
        watchedTime: progress.watchedTime,
        duration: progress.duration,
        lastWatchedAt: new Date(progress.lastWatchedAt),
        serverName: progress.serverName ?? entry.serverName,
        serverDisplayName: progress.serverDisplayName ?? entry.serverDisplayName,
      };
    });
  }
}
