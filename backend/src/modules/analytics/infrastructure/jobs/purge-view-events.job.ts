import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { PurgeViewEventsUseCase } from '../../application';

@Injectable()
export class PurgeViewEventsJob {
  private readonly logger = new Logger(PurgeViewEventsJob.name);

  constructor(private readonly purge: PurgeViewEventsUseCase) {}

  @Cron('30 3 * * *', { timeZone: 'Asia/Ho_Chi_Minh' })
  async run(): Promise<void> {
    try {
      const count = await this.purge.execute();
      if (count > 0) this.logger.log(`Removed ${count} old view events`);
    } catch (error) {
      this.logger.warn(`Could not purge old view events: ${(error as Error).message}`);
    }
  }
}
