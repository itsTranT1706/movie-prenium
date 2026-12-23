import { Module } from '@nestjs/common';
import { PrismaModule } from '@/shared/infrastructure/prisma/prisma.module';
import { WATCH_HISTORY_REPOSITORY } from '../domain';
import { PrismaWatchHistoryRepository } from './adapters/prisma-watch-history.repository';
import {
  AddWatchHistoryUseCase,
  GetContinueWatchingUseCase,
  GetUserHistoryUseCase,
  RemoveWatchHistoryUseCase,
} from '../application';
import { WatchHistoryController } from './controllers/watch-history.controller';
import { WatchProgressFlushCron } from './crons/watch-progress-flush.cron';

import { AnalyticsModule } from '@/modules/analytics/analytics.module';
import { UpstashRedisModule } from '@/shared/infrastructure/redis/upstash-redis.module';

@Module({
  imports: [PrismaModule, UpstashRedisModule, AnalyticsModule],
  controllers: [WatchHistoryController],
  providers: [
    {
      provide: WATCH_HISTORY_REPOSITORY,
      useClass: PrismaWatchHistoryRepository,
    },
    AddWatchHistoryUseCase,
    GetContinueWatchingUseCase,
    GetUserHistoryUseCase,
    RemoveWatchHistoryUseCase,
    WatchProgressFlushCron,
  ],
  exports: [
    AddWatchHistoryUseCase,
    GetContinueWatchingUseCase,
    GetUserHistoryUseCase,
    RemoveWatchHistoryUseCase,
  ],
})
export class WatchHistoryModule {}
