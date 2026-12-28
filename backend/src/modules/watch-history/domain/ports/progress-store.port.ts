import type { Progress } from '../entities/progress.entity';
import type { WatchedEpisode } from '../entities/watch-history.entity';

/** Positions on their way to the database: players report every few seconds, the database is written once a minute. */
export interface ProgressStorePort {
  /** [stored] says that the database already has this position. */
  save(progress: Progress, options: { stored: boolean }): Promise<void>;
  /** The newest positions, which may be ahead of the database. Null where there is none. */
  find(episodes: WatchedEpisode[]): Promise<(Progress | null)[]>;
  forget(episode: WatchedEpisode): Promise<void>;
  /**
   * Hands every position that is not in the database to [write], in batches. What [write] fails on comes again next
   * time. One server at a time: does nothing while another one drains.
   */
  drain(write: (batch: Progress[]) => Promise<void>): Promise<void>;
}

export const PROGRESS_STORE = Symbol('PROGRESS_STORE');
