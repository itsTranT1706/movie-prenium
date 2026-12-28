import { Module } from '@nestjs/common';
import { AnalyticsModule } from '@/modules/analytics/infrastructure/analytics.module';
import { MovieModule } from '@/modules/movie/infrastructure/movie.module';
import {
  FlushProgressUseCase,
  GetContinueWatchingUseCase,
  GetUserHistoryUseCase,
  RemoveWatchHistoryUseCase,
  ReportProgressUseCase,
  SaveProgressUseCase,
  SendWatchRemindersUseCase,
  StartWatchingUseCase,
} from '../application';
import { PROGRESS_STORE, WATCH_HISTORY_REPOSITORY } from '../domain';
import { PrismaWatchHistoryRepository } from './adapters/prisma-watch-history.repository';
import { RedisProgressStore } from './adapters/redis-progress-store';
import { WatchHistoryController } from './controllers/watch-history.controller';
import { FlushProgressJob } from './jobs/flush-progress.job';
import { WatchReminderJob } from './jobs/watch-reminder.job';

@Module({
  imports: [AnalyticsModule, MovieModule],
  controllers: [WatchHistoryController],
  providers: [
    StartWatchingUseCase,
    ReportProgressUseCase,
    SaveProgressUseCase,
    FlushProgressUseCase,
    GetContinueWatchingUseCase,
    GetUserHistoryUseCase,
    RemoveWatchHistoryUseCase,
    SendWatchRemindersUseCase,
    FlushProgressJob,
    WatchReminderJob,
    { provide: WATCH_HISTORY_REPOSITORY, useClass: PrismaWatchHistoryRepository },
    { provide: PROGRESS_STORE, useClass: RedisProgressStore },
  ],
})
export class WatchHistoryModule {}
