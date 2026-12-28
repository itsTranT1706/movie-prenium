import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { UpdateTasteUseCase } from '../../application';

@Injectable()
export class UpdateTastesJob {
  private readonly logger = new Logger(UpdateTastesJob.name);

  constructor(private readonly updateTaste: UpdateTasteUseCase) {}

  @Cron(CronExpression.EVERY_6_HOURS)
  async run(): Promise<void> {
    try {
      const userIds = await this.updateTaste.findOutdated();
      for (const id of userIds) {
        await this.updateTaste
          .execute(id)
          .catch((error: Error) => this.logger.error(`No taste for user ${id}`, error.stack));
      }
      if (userIds.length) this.logger.log(`Updated the taste of ${userIds.length} users`);
    } catch (error) {
      this.logger.error('Could not look for outdated tastes', (error as Error).stack);
    }
  }
}
