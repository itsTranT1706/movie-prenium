import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerModule } from '@nestjs/throttler';
import { AuthSupportModule } from './shared/infrastructure/auth/auth-support.module';
import { AppThrottlerGuard } from './shared/infrastructure/http/app-throttler.guard';
import { RateLimitModule } from './shared/infrastructure/rate-limit/rate-limit.module';
import { validateEnv } from './config/env.validation';
import { assertLocalSettings } from './config/local-settings';
import { ConfigModule } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import databaseConfig from './config/database.config';
import appConfig from './config/app.config';
import tmdbConfig from './config/tmdb.config';

import kkphimConfig from './config/kkphim.config';
import b2Config from './config/b2.config';
import { PrismaModule } from '@/shared/infrastructure/prisma/prisma.module';
import { TMDBModule } from './shared/infrastructure/tmdb';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { UpstashRedisModule } from './shared/infrastructure/redis/upstash-redis.module';
import { CryptoModule } from './shared/infrastructure/crypto/crypto.module';
import { CdnModule } from './shared/infrastructure/cdn/cdn.module';

// Domain Modules
import { AuthModule } from './modules/auth/infrastructure/auth.module';
import { UserModule } from './modules/user/infrastructure/user.module';
import { UserEventModule } from './modules/user-event/infrastructure/user-event.module';
import { MovieModule } from './modules/movie/infrastructure/movie.module';
import { FavoriteModule } from './modules/favorite/infrastructure/favorite.module';
import { WatchHistoryModule } from './modules/watch-history/infrastructure/watch-history.module';
import { RecommendationModule } from './modules/recommendation/infrastructure/recommendation.module';
import { CommentModule } from './modules/comment/infrastructure/comment.module';
import { TopBannerModule } from './modules/top-banner/infrastructure/top-banner.module';

import { WatchTogetherModule } from './modules/watch-together/infrastructure/watch-together.module';
import { CuratedMovieModule } from './modules/curated-movie/infrastructure/curated-movie.module';
import { CuratedListModule } from './modules/curated-list/infrastructure/curated-list.module';
import { ImageModule } from './modules/image/infrastructure/image.module';
import { ReviewsModule } from './modules/reviews/infrastructure/reviews.module';
import { NotificationModule } from './modules/notification/infrastructure/notification.module';
import { WatchlistModule } from './modules/watchlist/infrastructure/watchlist.module';
import { CollectionModule } from './modules/collection/infrastructure/collection.module';
import { SubtitleModule } from './modules/subtitle/infrastructure/subtitle.module';
import { SkipIntroModule } from './modules/skip-intro/infrastructure/skip-intro.module';
import { ReportModule } from './modules/report/infrastructure/report.module';
import { BackupModule } from './modules/backup/infrastructure/backup.module';
import { SearchHistoryModule } from './modules/search-history/infrastructure/search-history.module';
import { DashboardModule } from './modules/dashboard/infrastructure/dashboard.module';
import { AppSettingsModule } from './modules/app-settings/infrastructure/app-settings.module';
import { ExclusiveModule } from './modules/exclusive/infrastructure/exclusive.module';
import { ReleaseScheduleModule } from './modules/release-schedule/infrastructure/release-schedule.module';
import { AnalyticsModule } from './modules/analytics/infrastructure/analytics.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: process.env.ENV_FILE ?? '.env',
      // Tests set every variable themselves and must never pick up the keys of a real `.env`.
      ignoreEnvFile: process.env.NODE_ENV === 'test',
      load: [
        () => (assertLocalSettings(), validateEnv()),
        databaseConfig,
        appConfig,
        tmdbConfig,
        kkphimConfig,
        b2Config,
      ],
    }),
    ScheduleModule.forRoot(),
    // Generous global default; abuse-prone routes tighten it with @Throttle.
    ThrottlerModule.forRoot([{ name: 'default', ttl: 60_000, limit: 600 }]),
    PrismaModule,
    TMDBModule,
    UpstashRedisModule,
    RateLimitModule,
    AuthSupportModule,
    CryptoModule,
    EventEmitterModule.forRoot(),
    CdnModule,
    AuthModule,
    UserModule,
    UserEventModule,
    MovieModule,
    FavoriteModule,
    WatchHistoryModule,
    RecommendationModule,
    CommentModule,
    TopBannerModule,

    WatchTogetherModule,
    CuratedMovieModule,
    CuratedListModule,
    ImageModule,
    ReviewsModule,
    NotificationModule,
    WatchlistModule,
    CollectionModule,
    SubtitleModule,
    SkipIntroModule,
    ReportModule,
    BackupModule,
    SearchHistoryModule,
    DashboardModule,
    AppSettingsModule,
    AnalyticsModule,
    ExclusiveModule,
    ReleaseScheduleModule,
  ],
  controllers: [],
  providers: [{ provide: APP_GUARD, useClass: AppThrottlerGuard }],
})
export class AppModule {}
