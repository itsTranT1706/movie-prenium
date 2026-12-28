import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { FlushProgressUseCase } from '../../application';

@Injectable()
export class FlushProgressJob {
  private readonly logger = new Logger(FlushProgressJob.name);

  constructor(private readonly flushProgress: FlushProgressUseCase) {}

  @Cron(CronExpression.EVERY_MINUTE)
  async run(): Promise<void> {
    try {
      await this.flushProgress.execute();
    } catch (error) {
      this.logger.error('Could not store watch progress, trying again next minute', (error as Error).stack);
    }
  }
}
