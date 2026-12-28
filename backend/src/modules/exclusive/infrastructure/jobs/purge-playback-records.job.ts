import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { PurgePlaybackRecordsUseCase } from '../../application';

@Injectable()
export class PurgePlaybackRecordsJob {
  private readonly logger = new Logger(PurgePlaybackRecordsJob.name);

  constructor(private readonly purge: PurgePlaybackRecordsUseCase) {}

  @Cron('45 3 * * *', { timeZone: 'Asia/Ho_Chi_Minh' })
  async run(): Promise<void> {
    try {
      await this.purge.execute();
    } catch (error) {
      this.logger.error('Could not delete old playback records', (error as Error).stack);
    }
  }
}
