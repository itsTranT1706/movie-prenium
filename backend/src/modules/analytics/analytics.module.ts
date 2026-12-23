import { Module } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { PrismaModule } from '@/shared/infrastructure/prisma/prisma.module';
import { AnalyticsController } from './analytics.controller';
import { AnalyticsService } from './analytics.service';
import { PresenceInterceptor } from './presence.interceptor';
import { PresenceService } from './presence.service';
import { ViewEventService } from './view-event.service';

@Module({
  imports: [PrismaModule],
  controllers: [AnalyticsController],
  providers: [AnalyticsService, ViewEventService, PresenceService, { provide: APP_INTERCEPTOR, useClass: PresenceInterceptor }],
  exports: [ViewEventService],
})
export class AnalyticsModule {}
