import { Inject, Injectable } from '@nestjs/common';
import { SEARCH_HISTORY_REPOSITORY, SearchHistoryRepositoryPort } from '../../domain';

@Injectable()
export class ClearSearchHistoryUseCase {
  constructor(@Inject(SEARCH_HISTORY_REPOSITORY) private readonly history: SearchHistoryRepositoryPort) {}

  /** One entry, or all of them without an id. */
  execute(userId: string, id?: string): Promise<void> {
    return this.history.delete(userId, id);
  }
}
