import type { JobRun, NewUser, Totals } from '../entities/overview.entity';

export interface OverviewRepositoryPort {
  totals(): Promise<Totals>;
  /** How many movies were watched since then, counting a person and movie once. */
  countWatchedSince(since: Date): Promise<number>;
  newestUsers(limit: number): Promise<NewUser[]>;
  latestJobs(limit: number): Promise<JobRun[]>;
}

export const OVERVIEW_REPOSITORY = Symbol('OVERVIEW_REPOSITORY');
