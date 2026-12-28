import { Inject, Injectable } from '@nestjs/common';
import { SEARCH_HISTORY_REPOSITORY, SearchHistoryRepositoryPort } from '../../domain';

const SHOWN = 10;

/** What others search for; the most popular of all while nothing is typed. */
@Injectable()
export class GetSearchSuggestionsUseCase {
  constructor(@Inject(SEARCH_HISTORY_REPOSITORY) private readonly history: SearchHistoryRepositoryPort) {}

  execute(typed: string): Promise<string[]> {
    return this.history.findPopular(typed, SHOWN);
  }
}
