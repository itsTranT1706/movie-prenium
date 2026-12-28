import { Injectable, OnApplicationBootstrap } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { Cron, CronExpression, SchedulerRegistry } from '@nestjs/schedule';
import { CronTime } from 'cron';
import { AppSettingsService } from '@/modules/app-settings/application';
import { AppSettings, SCHEDULE_TIMEZONE, SETTINGS_UPDATED } from '@/modules/app-settings/domain';
import { RunBackupUseCase } from '../../application';

const JOB_NAME = 'database-backup';
/** 07:00 in Vietnam is 00:00 UTC, the hour the weekly job has always used on the server. */
const SCHEDULES = { daily: '0 7 * * *', weekly: '0 7 * * 0' };

@Injectable()
export class BackupJob implements OnApplicationBootstrap {
  constructor(
    private readonly settings: AppSettingsService,
    private readonly scheduler: SchedulerRegistry,
    private readonly runBackup: RunBackupUseCase,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    this.applySchedule(await this.settings.get());
  }

  @OnEvent(SETTINGS_UPDATED)
  applySchedule({ backupSchedule }: AppSettings): void {
    // "off" keeps the timer and is checked when it fires.
    const expression = SCHEDULES[backupSchedule === 'off' ? 'weekly' : backupSchedule];
    this.scheduler.getCronJob(JOB_NAME).setTime(new CronTime(expression, SCHEDULE_TIMEZONE));
  }

  @Cron(CronExpression.EVERY_WEEK, { name: JOB_NAME })
  async run(): Promise<void> {
    if ((await this.settings.get()).backupSchedule !== 'off') await this.runBackup.execute('Scheduled Backup');
  }
}
