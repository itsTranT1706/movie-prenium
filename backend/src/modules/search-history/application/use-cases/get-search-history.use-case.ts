import { Inject, Injectable } from '@nestjs/common';
import { SEARCH_HISTORY_REPOSITORY, SearchEntry, SearchHistoryRepositoryPort } from '../../domain';

const SHOWN = 10;

@Injectable()
export class GetSearchHistoryUseCase {
  constructor(@Inject(SEARCH_HISTORY_REPOSITORY) private readonly history: SearchHistoryRepositoryPort) {}

  execute(userId: string): Promise<SearchEntry[]> {
    return this.history.findByUser(userId, SHOWN);
  }
}
