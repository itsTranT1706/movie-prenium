import type { ViewIncrement } from './view-counter.port';

export const TOP_TIMEFRAMES = ['daily', 'weekly', 'monthly'] as const;
export type TopTimeframe = (typeof TOP_TIMEFRAMES)[number];

/** Views as they come in: the daily, weekly and monthly top, and the counts that still have to reach the database. */
export interface LeaderboardsPort {
  /** Never throws: a counter must not stop anyone from watching. */
  countView(movieId: string): Promise<void>;
  /** Movie ids, most watched first. */
  top(timeframe: TopTimeframe, limit: number): Promise<string[]>;
  /**
   * Hands the counts not yet stored to [store] and forgets them. When it fails they are put back. A view that arrives
   * meanwhile is counted next time.
   */
  drainViews(store: (views: ViewIncrement[]) => Promise<void>): Promise<void>;
}

export const LEADERBOARDS = Symbol('LEADERBOARDS');
