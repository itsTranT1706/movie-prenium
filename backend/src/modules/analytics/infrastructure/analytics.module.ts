import { Module } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import {
  GetAnalyticsReportUseCase,
  GetHourlyViewsUseCase,
  GetOnlineAccountsUseCase,
  PurgeViewEventsUseCase,
} from '../application';
import { PRESENCE, VIEW_EVENT_REPOSITORY, VIEW_STATISTICS_REPOSITORY } from '../domain';
import { PrismaViewEventRepository } from './adapters/prisma-view-event.repository';
import { PrismaViewStatisticsRepository } from './adapters/prisma-view-statistics.repository';
import { RedisPresence } from './adapters/redis-presence';
import { AnalyticsController } from './controllers/analytics.controller';
import { PresenceInterceptor } from './interceptors/presence.interceptor';
import { PurgeViewEventsJob } from './jobs/purge-view-events.job';

@Module({
  controllers: [AnalyticsController],
  providers: [
    GetAnalyticsReportUseCase,
    GetHourlyViewsUseCase,
    GetOnlineAccountsUseCase,
    PurgeViewEventsUseCase,
    PurgeViewEventsJob,
    { provide: PRESENCE, useClass: RedisPresence },
    { provide: VIEW_EVENT_REPOSITORY, useClass: PrismaViewEventRepository },
    { provide: VIEW_STATISTICS_REPOSITORY, useClass: PrismaViewStatisticsRepository },
    { provide: APP_INTERCEPTOR, useClass: PresenceInterceptor },
  ],
  exports: [VIEW_EVENT_REPOSITORY],
})
export class AnalyticsModule {}
