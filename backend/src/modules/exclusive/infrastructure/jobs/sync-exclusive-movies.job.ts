import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { SyncExclusiveMoviesUseCase } from '../../application';

@Injectable()
export class SyncExclusiveMoviesJob {
  private readonly logger = new Logger(SyncExclusiveMoviesJob.name);

  constructor(private readonly sync: SyncExclusiveMoviesUseCase) {}

  @Cron(CronExpression.EVERY_10_MINUTES, { waitForCompletion: true })
  async run(): Promise<void> {
    try {
      const changed = await this.sync.execute();
      if (changed) this.logger.log(`${changed} movies follow their new videos`);
    } catch (error) {
      this.logger.warn(`Movies not compared with the CMS: ${(error as Error).message}`);
    }
  }
}
