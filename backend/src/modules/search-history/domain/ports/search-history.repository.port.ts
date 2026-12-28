import type { SearchEntry } from '../entities/search-entry.entity';

export interface SearchHistoryRepositoryPort {
  /** Latest first. */
  findByUser(userId: string, limit: number): Promise<SearchEntry[]>;
  /** Puts a query on top of the history. Returns when the user searched for it before, if they did. */
  remember(userId: string, query: string): Promise<Date | null>;
  /** One entry, or all of them without an id. */
  delete(userId: string, id?: string): Promise<void>;

  /** Keywords many people search for. With [part] those that contain it, with or without accents. */
  findPopular(part: string, limit: number): Promise<string[]>;
  countSearch(keyword: string): Promise<void>;
}

export const SEARCH_HISTORY_REPOSITORY = Symbol('SEARCH_HISTORY_REPOSITORY');
