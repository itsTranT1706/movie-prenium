import { Inject, Injectable } from '@nestjs/common';
import { SEARCH_HISTORY_REPOSITORY, SearchHistoryRepositoryPort } from '../../domain';
import { SaveSearchHistoryDto } from '../dto/search-history.dto';

const DAY_MS = 86_400_000;

@Injectable()
export class SaveSearchUseCase {
  constructor(@Inject(SEARCH_HISTORY_REPOSITORY) private readonly history: SearchHistoryRepositoryPort) {}

  /** Counts for the suggestions once a day per person: nobody can push a keyword to the top alone. */
  async execute(userId: string, { query, mode }: SaveSearchHistoryDto): Promise<void> {
    const before = await this.history.remember(userId, query);
    const countsAgain = !before || Date.now() - before.getTime() >= DAY_MS;
    if (mode !== 'smart' && countsAgain) await this.history.countSearch(query);
  }
}
