import { Module } from '@nestjs/common';
import { ExclusiveModule } from '@/modules/exclusive/infrastructure/exclusive.module';
import {
  GetScheduleUseCase,
  SendReleaseRemindersUseCase,
  SetReminderUseCase,
  SyncScheduleUseCase,
} from '../application';
import { SCHEDULE_REPOSITORY } from '../domain';
import { PrismaScheduleRepository } from './adapters/prisma-schedule.repository';
import { ReleaseScheduleController } from './controllers/release-schedule.controller';
import { ReleaseReminderJob } from './jobs/release-reminder.job';
import { ScheduleSyncJob } from './jobs/schedule-sync.job';

/** When movies and episodes come out ("Lịch chiếu"), copied from our CMS, and the reminders people set on them. */
@Module({
  imports: [ExclusiveModule],
  controllers: [ReleaseScheduleController],
  providers: [
    GetScheduleUseCase,
    SetReminderUseCase,
    SyncScheduleUseCase,
    SendReleaseRemindersUseCase,
    ScheduleSyncJob,
    ReleaseReminderJob,
    { provide: SCHEDULE_REPOSITORY, useClass: PrismaScheduleRepository },
  ],
})
export class ReleaseScheduleModule {}
