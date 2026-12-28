import type { View, ViewProgress } from '../entities/view-event.entity';

/** Statistics must never break playback: [record] and [updateProgress] do not throw. */
export interface ViewEventRepositoryPort {
  record(view: View): Promise<void>;
  /** Raises the watched time of the latest view of each user + movie + episode. Unknown views are ignored. */
  updateProgress(items: ViewProgress[]): Promise<void>;
  /** How many were removed. */
  deleteOlderThan(before: Date): Promise<number>;
}

export const VIEW_EVENT_REPOSITORY = Symbol('VIEW_EVENT_REPOSITORY');
