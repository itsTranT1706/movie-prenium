import { Inject, Injectable } from '@nestjs/common';
import { DAY_MS, VIEW_EVENT_REPOSITORY, ViewEventRepositoryPort } from '../../domain';

/** The 90-day range is compared with the 90 days before it, so 180 full days plus a margin are needed. */
export const VIEW_EVENT_RETENTION_DAYS = 185;

@Injectable()
export class PurgeViewEventsUseCase {
  constructor(@Inject(VIEW_EVENT_REPOSITORY) private readonly views: ViewEventRepositoryPort) {}

  /** How many were removed. */
  execute(now = Date.now()): Promise<number> {
    return this.views.deleteOlderThan(new Date(now - VIEW_EVENT_RETENTION_DAYS * DAY_MS));
  }
}
