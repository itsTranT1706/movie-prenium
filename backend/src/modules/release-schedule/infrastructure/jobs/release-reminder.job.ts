import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { SendReleaseRemindersUseCase } from '../../application';

@Injectable()
export class ReleaseReminderJob {
  private readonly logger = new Logger(ReleaseReminderJob.name);

  constructor(private readonly sendReminders: SendReleaseRemindersUseCase) {}

  @Cron(CronExpression.EVERY_5_MINUTES)
  async run(): Promise<void> {
    try {
      const sent = await this.sendReminders.execute();
      if (sent) this.logger.log(`Sent ${sent} reminder(s)`);
    } catch (error) {
      this.logger.error('Release reminders failed', (error as Error).stack);
    }
  }
}
