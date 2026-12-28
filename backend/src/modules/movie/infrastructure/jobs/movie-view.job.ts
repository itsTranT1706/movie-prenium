import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { StoreViewCountsUseCase } from '../../application';

@Injectable()
export class MovieViewJob {
  private readonly logger = new Logger(MovieViewJob.name);

  constructor(private readonly storeViews: StoreViewCountsUseCase) {}

  @Cron(CronExpression.EVERY_5_MINUTES)
  async run(): Promise<void> {
    try {
      await this.storeViews.execute();
    } catch (error) {
      this.logger.error('Could not store view counts, trying again later', (error as Error).stack);
    }
  }
}
