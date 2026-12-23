import { Inject, Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { Redis } from '@upstash/redis';
import { UPSTASH_REDIS_CLIENT } from '@/shared/infrastructure/redis/upstash-redis.module';
import { PrismaService } from '@/shared/infrastructure/prisma/prisma.service';
import { Prisma } from '@prisma/client';
import { v4 as uuidv4 } from 'uuid';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { AppSettingsService } from '@/modules/app-settings/app-settings.service';
import { ViewEventService } from '@/modules/analytics/view-event.service';

@Injectable()
export class WatchProgressFlushCron {
  private readonly logger = new Logger(WatchProgressFlushCron.name);

  constructor(
    @Inject(UPSTASH_REDIS_CLIENT)
    private readonly redis: Redis,
    private readonly prisma: PrismaService,
    private readonly eventEmitter: EventEmitter2,
    private readonly settings: AppSettingsService,
    private readonly viewEvents: ViewEventService,
  ) {}

  @Cron('0 * * * * *') // Runs every minute
  async flushProgress() {
    const lockKey = 'cron:flush:lock';

    // 1. Acquire Distributed Lock (ex: 50 seconds to prevent overlapping)
    const locked = await this.redis.set(lockKey, '1', {
      nx: true,
      ex: 50,
    });

    if (!locked) {
      this.logger.debug(
        '[CronJob] Failed to acquire lock. Another instance is running.',
      );
      return;
    }

    this.logger.log(
      '[CronJob] Starting watch progress sync from Redis to PostgreSQL...',
    );
    const startTime = Date.now();

    try {
      // 2. Rename the dirty set to flushing set to isolate the batch
      let totalFlushed = 0;
      let hasRedisData = false;

      try {
        await this.redis.rename(
          'user:progress:dirty',
          'user:progress:flushing',
        );
        hasRedisData = true;
      } catch (err: any) {
        if (err.message && err.message.includes('no such key')) {
          this.logger.debug('[CronJob] No dirty watch progress keys to flush.');
        } else {
          this.logger.error(
            `[CronJob] Failed to rename dirty set: ${err.message}`,
            err.stack,
          );
        }
      }

      if (hasRedisData) {
        let cursor = '0';

        // 3. Process the flushing set in batches using SSCAN
        do {
          const [nextCursor, keys] = await this.redis.sscan(
            'user:progress:flushing',
            cursor,
            { count: 100 },
          );
          cursor = nextCursor;

          if (keys && keys.length > 0) {
            // 4. MGET to fetch all progress data in one call
            const values = await this.redis.mget<any[]>(...(keys as string[]));

            const batchValues: any[] = [];
            for (let i = 0; i < keys.length; i++) {
              const val = values[i];
              if (!val) continue;

              let data: any;
              if (typeof val === 'string') {
                try {
                  data = JSON.parse(val);
                } catch {
                  continue;
                }
              } else {
                data = val;
              }

              if (data && data.userId && data.movieId) {
                this.logger.debug(
                  `[CronJob] Processing progress for user ${data.userId}, movie ${data.movieId}, ep ${data.episodeNumber}: ${data.watchedTime}/${data.duration}`,
                );
                batchValues.push(data);
              }
            }

            if (batchValues.length > 0) {
              // 5. Bulk Upsert via Raw SQL
              // Since we now use unique index on (userId, movieId), we can group by these two.
              // If the same user watches multiple episodes of the same movie in one flush batch (rare but possible),
              // we only care about the latest one.
              const latestProgressMap = new Map<string, any>();
              for (const item of batchValues) {
                const key = `${item.userId}:${item.movieId}`;
                const existing = latestProgressMap.get(key);
                if (
                  !existing ||
                  new Date(item.lastWatchedAt) >
                    new Date(existing.lastWatchedAt)
                ) {
                  latestProgressMap.set(key, item);
                }
              }

              const uniqueBatchValues = Array.from(latestProgressMap.values());

              // Fetch movies to check mediaType and status
              const movieIds = [
                ...new Set(uniqueBatchValues.map((x) => x.movieId)),
              ];
              const dbMovies = await this.prisma.movie.findMany({
                where: { id: { in: movieIds } },
                select: { id: true, slug: true, mediaType: true, status: true },
              });
              const movieMap = new Map(dbMovies.map((m) => [m.id, m]));

              // Fetch sync states for TV shows
              const tvMovieSlugs = dbMovies
                .filter((m) => m.mediaType === 'TV' && m.slug)
                .map((m) => m.slug as string);
              const syncStates = await this.prisma.movieSyncState.findMany({
                where: { movieSlug: { in: tvMovieSlugs } },
                select: { movieSlug: true, latestEpisode: true },
              });
              const syncStateMap = new Map(
                syncStates.map((s) => [s.movieSlug, s]),
              );

              const sqlValues = uniqueBatchValues.map((item) => {
                const id = uuidv4();
                const lastWatched = new Date(item.lastWatchedAt);

                let isEpCompleted = false;
                if (item.watchedTime >= item.duration * 0.93) {
                  const movie = movieMap.get(item.movieId);
                  if (movie && movie.mediaType === 'TV') {
                    let maxEpNum = 1;
                    let isMovieComplete = false;
                    if (movie.slug) {
                      const syncState = syncStateMap.get(movie.slug);
                      if (syncState && syncState.latestEpisode) {
                        const match = syncState.latestEpisode.match(/(\d+)/);
                        if (match) maxEpNum = parseInt(match[1], 10);

                        isMovieComplete =
                          /hoàn\s*tất|hoan\s*tat/i.test(
                            syncState.latestEpisode,
                          ) || movie.status === 'complete';
                      }
                    }
                    if (
                      item.episodeNumber !== null &&
                      item.episodeNumber !== undefined &&
                      item.episodeNumber >= maxEpNum &&
                      isMovieComplete
                    ) {
                      isEpCompleted = true;
                    }
                  } else {
                    isEpCompleted = true;
                  }
                }

                return Prisma.sql`(${id}, ${item.userId}, ${item.movieId}, ${item.episodeNumber}, ${isEpCompleted}, ${item.watchedTime}, ${item.duration}, ${lastWatched}, ${lastWatched}, ${item.serverName}, ${item.serverDisplayName})`;
              });

              await this.prisma.$executeRaw`
                INSERT INTO "watch_history" (
                  "id", "userId", "movieId", "episodeNumber", "completed", "watchedTime", "duration", "firstWatchedAt", "lastWatchedAt", "serverName", "serverDisplayName"
                )
                VALUES ${Prisma.join(sqlValues)}
                ON CONFLICT ("userId", "movieId")
                DO UPDATE SET
                  "episodeNumber" = EXCLUDED."episodeNumber",
                  "watchedTime" = EXCLUDED."watchedTime",
                  "duration"    = EXCLUDED."duration",
                  "completed"   = EXCLUDED."completed",
                  "lastWatchedAt" = EXCLUDED."lastWatchedAt",
                  "serverName"  = COALESCE(EXCLUDED."serverName", "watch_history"."serverName"),
                  "serverDisplayName" = COALESCE(EXCLUDED."serverDisplayName", "watch_history"."serverDisplayName")
              `;

              await this.viewEvents.updateProgress(batchValues);

              totalFlushed += uniqueBatchValues.length;
            }
          }
        } while (cursor !== '0');

        // 6. Delete the temporary flushing set
        await this.redis.del('user:progress:flushing');
        this.logger.log(
          `[CronJob] Successfully flushed ${totalFlushed} items to PostgreSQL in ${Date.now() - startTime}ms.`,
        );
      }

      // ─── Cleanup & Notifications ───
      // Đã loại bỏ cơ chế tự động xóa lịch sử xem phim (đã hoàn thành / xem dở lâu ngày) theo yêu cầu.
      // Lịch sử xem phim sẽ được lưu giữ trọn đời trong cơ sở dữ liệu.

      // Gửi thông báo nhắc nhở thân thiện cho phim đang xem dở sau 5 ngày không tương tác
      // Chỉ chạy check reminder mỗi giờ một lần để tránh quá tải DB (connection pool limit)
      const currentMinutes = new Date().getMinutes();
      if (currentMinutes === 0 && (await this.settings.get()).watchReminderEnabled) {
        const fiveDaysAgo = new Date();
        fiveDaysAgo.setDate(fiveDaysAgo.getDate() - 5);
        const tenDaysAgo = new Date();
        tenDaysAgo.setDate(tenDaysAgo.getDate() - 10);

        const inactiveHistories = await this.prisma.watchHistory.findMany({
          where: {
            completed: false,
            lastWatchedAt: {
              lt: fiveDaysAgo,
              gte: tenDaysAgo,
            },
          },
          include: {
            movie: {
              select: {
                title: true,
                slug: true,
              },
            },
          },
        });

        if (inactiveHistories.length > 0) {
          // Tránh gửi lặp lại thông báo nhắc nhở trong vòng 10 ngày
          const recentReminders = await this.prisma.notification.findMany({
            where: {
              type: 'WATCH_REMINDER',
              createdAt: {
                gte: tenDaysAgo,
              },
            },
            select: {
              userId: true,
              data: true,
            },
          });

          const alreadyWarned = new Set<string>();
          for (const rem of recentReminders) {
            const info = rem.data;
            if (info && info.movieId) {
              alreadyWarned.add(`${rem.userId}:${info.movieId}`);
            }
          }

          for (const history of inactiveHistories) {
            const key = `${history.userId}:${history.movieId}`;
            if (!alreadyWarned.has(key)) {
              this.eventEmitter.emit('notification.create', {
                userId: history.userId,
                type: 'WATCH_REMINDER',
                title: 'Tiếp tục xem phim đi bồ! 🎬',
                message: `Bạn đang xem dở bộ phim "${history.movie.title}", hãy tiếp tục thưởng thức để không bỏ lỡ những diễn biến hấp dẫn nhé! 🍿`,
                data: {
                  movieId: history.movieId,
                  linkUrl: `/movies/${history.movie.slug || history.movieId}`,
                },
              });
              this.logger.log(
                `[CronJob] Sent friendly watch reminder to user ${history.userId} for movie ${history.movie.title}`,
              );
            }
          }
        }
      }
    } catch (error: any) {
      this.logger.error(
        `[CronJob] Failed to flush progress: ${error.message}`,
        error.stack,
      );
    } finally {
      // Release the lock early so other tasks are not blocked next run
      await this.redis.del(lockKey);
    }
  }
}
