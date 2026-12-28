import { Inject, Injectable } from '@nestjs/common';
import { HistoryEntry, WATCH_HISTORY_REPOSITORY, WatchHistoryRepositoryPort } from '../../domain';

@Injectable()
export class GetUserHistoryUseCase {
  constructor(@Inject(WATCH_HISTORY_REPOSITORY) private readonly history: WatchHistoryRepositoryPort) {}

  execute(userId: string, limit: number, offset: number): Promise<HistoryEntry[]> {
    return this.history.findByUser(userId, limit, offset);
  }
}
