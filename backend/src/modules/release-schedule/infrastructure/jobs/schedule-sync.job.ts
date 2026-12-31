import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { SyncScheduleUseCase } from '../../application';

@Injectable()
export class ScheduleSyncJob {
  private readonly logger = new Logger(ScheduleSyncJob.name);

  constructor(private readonly sync: SyncScheduleUseCase) {}

  /** More often than the CMS updates its schedule, so that a change there or an hour it was off is soon made up for. */
  @Cron('*/30 * * * *')
  async run(): Promise<void> {
    try {
      await this.sync.execute();
    } catch (error) {
      this.logger.warn(`Release schedule not updated: ${(error as Error).message}`);
    }
  }
}
