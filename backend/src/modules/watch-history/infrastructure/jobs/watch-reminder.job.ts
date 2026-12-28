import { Inject, Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { Redis } from '@upstash/redis';
import { AppSettingsService } from '@/modules/app-settings/application';
import { UPSTASH_REDIS_CLIENT } from '@/shared/infrastructure/redis/upstash-redis.module';
import { SendWatchRemindersUseCase } from '../../application';

const LOCK = 'cron:reminder:lock';
const LOCK_SEC = 600;

@Injectable()
export class WatchReminderJob {
  private readonly logger = new Logger(WatchReminderJob.name);

  constructor(
    @Inject(UPSTASH_REDIS_CLIENT) private readonly redis: Redis,
    private readonly settings: AppSettingsService,
    private readonly sendReminders: SendWatchRemindersUseCase,
  ) {}

  @Cron(CronExpression.EVERY_HOUR)
  async run(): Promise<void> {
    try {
      if (!(await this.settings.get()).watchReminderEnabled) return;
      if (!(await this.redis.set(LOCK, '1', { nx: true, ex: LOCK_SEC }))) return;
      const sent = await this.sendReminders.execute();
      if (sent) this.logger.log(`Sent ${sent} reminder(s)`);
    } catch (error) {
      this.logger.error('Watch reminders failed', (error as Error).stack);
    }
  }
}
