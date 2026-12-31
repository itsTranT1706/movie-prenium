import type { CmsRelease, DueRelease, ScheduledRelease } from '../entities/schedule-entry.entity';

export interface ScheduleRepositoryPort {
  /** Stores [releases] and forgets those from [from] to [to] that are no longer among them. */
  replace(from: string, to: string, releases: CmsRelease[]): Promise<void>;
  /** From one day to another, both included, in the order in which they come out. */
  find(from: string, to: string, userId: string): Promise<ScheduledRelease[]>;
  hasTitle(titleKey: string): Promise<boolean>;
  setReminder(userId: string, titleKey: string, isOn: boolean): Promise<void>;
  /**
   * Releases of [day] that are out at [time], or at [defaultTime] when theirs is unknown. Without the movies the sync job
   * brings in, which announces them itself. They are marked as told, so each is only ever returned once.
   */
  takeDue(day: string, time: string, defaultTime: string): Promise<DueRelease[]>;
}

export const SCHEDULE_REPOSITORY = Symbol('SCHEDULE_REPOSITORY');
