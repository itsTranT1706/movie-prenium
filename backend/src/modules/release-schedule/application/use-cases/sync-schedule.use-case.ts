import { Inject, Injectable } from '@nestjs/common';
import { CMS_VIDEO, CmsVideoPort } from '@/modules/exclusive/domain';
import { addDays, SCHEDULE_REPOSITORY, ScheduleRepositoryPort, toCmsRelease, vietnamTime } from '../../domain';

const DAYS_BACK = 7;
const DAYS_AHEAD = 60;

/** Copies the release schedule of the CMS. */
@Injectable()
export class SyncScheduleUseCase {
  constructor(
    @Inject(CMS_VIDEO) private readonly cms: CmsVideoPort,
    @Inject(SCHEDULE_REPOSITORY) private readonly schedule: ScheduleRepositoryPort,
  ) {}

  /** How many releases there are; null when the CMS has no schedule to give. Throws when it cannot be reached. */
  async execute(now = Date.now()): Promise<number | null> {
    if (!this.cms.enabled) return null;
    const today = vietnamTime(now).day;
    const to = addDays(today, DAYS_AHEAD);
    const items = await this.cms.schedule(addDays(today, -DAYS_BACK), to);
    const releases = (items ?? []).flatMap((item) => toCmsRelease(item) ?? []);
    // An empty answer is a CMS that lost its data rather than two months without a release: keep what there is.
    if (!releases.length) return null;
    // Days that are over keep what they had, even when the CMS forgot it.
    await this.schedule.replace(today, to, releases);
    return releases.length;
  }
}
