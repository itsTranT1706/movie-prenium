import { Inject, Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { Redis } from '@upstash/redis';
import { UPSTASH_REDIS_CLIENT } from '@/shared/infrastructure/redis/upstash-redis.module';
import { PrismaService } from '@/shared/infrastructure/prisma/prisma.service';
import { Prisma } from '@prisma/client';
import { v4 as uuidv4 } from 'uuid';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class WatchProgressFlushCron {
  private readonly logger = new Logger(WatchProgressFlushCron.name);

  constructor(
    @Inject(UPSTASH_REDIS_CLIENT)
    private readonly redis: Redis,
    private readonly prisma: PrismaService,
    private readonly eventEmitter: EventEmitter2,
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
      this.logger.debug('[CronJob] Failed to acquire lock. Another instance is running.');
      return;
    }

    this.logger.log('[CronJob] Starting watch progress sync from Redis to PostgreSQL...');
    const startTime = Date.now();

    try {
      // 2. Rename the dirty set to flushing set to isolate the batch
      let totalFlushed = 0;
      let hasRedisData = false;

      try {
        await this.redis.rename('user:progress:dirty', 'user:progress:flushing');
        hasRedisData = true;
      } catch (err) {
        // user:progress:dirty key does not exist, nothing to flush from Redis
        this.logger.debug('[CronJob] No dirty watch progress keys to flush.');
      }

      if (hasRedisData) {
        let cursor = '0';

        // 3. Process the flushing set in batches using SSCAN
        do {
          const [nextCursor, keys] = await this.redis.sscan('user:progress:flushing', cursor, { count: 100 });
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
                this.logger.debug(`[CronJob] Processing progress for user ${data.userId}, movie ${data.movieId}, ep ${data.episodeNumber}: ${data.watchedTime}/${data.duration}`);
                batchValues.push(data);
              }
            }

            if (batchValues.length > 0) {
              // Split into TV Episodes (episodeNumber !== null) and Movies (episodeNumber === null)
              // due to PostgreSQL UNIQUE constraint behavior with NULL values on ON CONFLICT.
              const tvEpisodes = batchValues.filter(
                (x) => x.episodeNumber !== null && x.episodeNumber !== undefined,
              );
              const movies = batchValues.filter(
                (x) => x.episodeNumber === null || x.episodeNumber === undefined,
              );

              // 5a. Bulk Upsert TV Episodes via Raw SQL
              if (tvEpisodes.length > 0) {
                // Fetch movies to check mediaType
                const movieIds = [...new Set(tvEpisodes.map((x) => x.movieId))];
                const dbMovies = await this.prisma.movie.findMany({
                  where: { id: { in: movieIds } },
                  select: { id: true, slug: true, mediaType: true },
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
                const syncStateMap = new Map(syncStates.map((s) => [s.movieSlug, s]));

                const completedPairs: { userId: string; movieId: string }[] = [];

                const sqlValues = tvEpisodes.map((item) => {
                  const id = uuidv4();
                  const lastWatched = new Date(item.lastWatchedAt);
                  
                  let isEpCompleted = false;
                  if (item.watchedTime >= item.duration * 0.93) {
                    const movie = movieMap.get(item.movieId);
                    if (movie && movie.mediaType === 'TV') {
                      let maxEpNum = 1;
                      if (movie.slug) {
                        const syncState = syncStateMap.get(movie.slug);
                        if (syncState && syncState.latestEpisode) {
                          const match = syncState.latestEpisode.match(/(\d+)/);
                          if (match) maxEpNum = parseInt(match[1], 10);
                        }
                      }
                      if (item.episodeNumber !== null && item.episodeNumber !== undefined && item.episodeNumber >= maxEpNum) {
                        isEpCompleted = true;
                      }
                    } else {
                      isEpCompleted = true;
                    }
                  }

                  if (isEpCompleted) {
                    completedPairs.push({ userId: item.userId, movieId: item.movieId });
                  }

                  return Prisma.sql`(${id}, ${item.userId}, ${item.movieId}, ${item.episodeNumber}, ${isEpCompleted}, ${item.watchedTime}, ${item.duration}, ${lastWatched}, ${lastWatched}, ${item.serverName}, ${item.serverDisplayName})`;
                });

                await this.prisma.$executeRaw`
                  INSERT INTO "watch_history" (
                    "id", "userId", "movieId", "episodeNumber", "completed", "watchedTime", "duration", "firstWatchedAt", "lastWatchedAt", "serverName", "serverDisplayName"
                  )
                  VALUES ${Prisma.join(sqlValues)}
                  ON CONFLICT ("userId", "movieId", "episodeNumber")
                  DO UPDATE SET
                    "watchedTime" = EXCLUDED."watchedTime",
                    "duration"    = EXCLUDED."duration",
                    "completed"   = EXCLUDED."completed",
                    "lastWatchedAt" = EXCLUDED."lastWatchedAt",
                    "serverName"  = COALESCE(EXCLUDED."serverName", "watch_history"."serverName"),
                    "serverDisplayName" = COALESCE(EXCLUDED."serverDisplayName", "watch_history"."serverDisplayName")
                `;

                // Mark all episodes of completed TV shows as completed for the users
                for (const pair of completedPairs) {
                  await this.prisma.watchHistory.updateMany({
                    where: {
                      userId: pair.userId,
                      movieId: pair.movieId,
                    },
                    data: {
                      completed: true,
                    },
                  });
                }
              }

              // 5b. Upsert Movies via transaction (guarantees safe UPSERT on NULL unique constraints)
              if (movies.length > 0) {
                await this.prisma.$transaction(
                  movies.map((item) =>
                    this.prisma.watchHistory.upsert({
                      where: {
                        userId_movieId_episodeNumber: {
                          userId: item.userId,
                          movieId: item.movieId,
                          episodeNumber: null as any,
                        },
                      },
                      update: {
                        watchedTime: item.watchedTime,
                        duration: item.duration,
                        lastWatchedAt: new Date(item.lastWatchedAt),
                        completed: item.watchedTime >= item.duration * 0.93,
                        serverName: item.serverName || undefined,
                        serverDisplayName: item.serverDisplayName || undefined,
                      },
                      create: {
                        userId: item.userId,
                        movieId: item.movieId,
                        episodeNumber: null as any,
                        watchedTime: item.watchedTime,
                        duration: item.duration,
                        lastWatchedAt: new Date(item.lastWatchedAt),
                        firstWatchedAt: new Date(item.lastWatchedAt),
                        completed: item.watchedTime >= item.duration * 0.93,
                        serverName: item.serverName || undefined,
                        serverDisplayName: item.serverDisplayName || undefined,
                      },
                    }),
                  ),
                );
              }

              totalFlushed += batchValues.length;
            }
          }
        } while (cursor !== '0');

        // 6. Delete the temporary flushing set
        await this.redis.del('user:progress:flushing');
        this.logger.log(`[CronJob] Successfully flushed ${totalFlushed} items to PostgreSQL in ${Date.now() - startTime}ms.`);
      }

      // ─── Cleanup & Notifications (luôn chạy dù có hay không có Redis data) ───

      // 7. Delete completed watch history records older than 1 week
      const oneWeekAgo = new Date();
      oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
      
      const deleteResult = await this.prisma.watchHistory.deleteMany({
        where: {
          completed: true,
          lastWatchedAt: {
            lt: oneWeekAgo,
          },
        },
      });
      if (deleteResult.count > 0) {
        this.logger.log(`[CronJob] Cleaned up ${deleteResult.count} completed watch history records older than 1 week.`);
      }

      // 8. Handle 5-day warning notifications for inactive incomplete histories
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
        // Query recent reminders to avoid duplicate notifications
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
          const info = rem.data as any;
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
              message: `Bạn đang xem dở bộ phim "${history.movie.title}", hãy tiếp tục hoàn thành nếu không chúng tôi sẽ xóa khỏi danh sách sau 5 ngày nữa.`,
              data: {
                movieId: history.movieId,
                linkUrl: `/movies/${history.movie.slug || history.movieId}`,
              },
            });
            this.logger.log(`[CronJob] Sent watch reminder to user ${history.userId} for movie ${history.movie.title}`);
          }
        }
      }

      // 9. Handle 10-day deletion for inactive incomplete histories
      const expiredResult = await this.prisma.watchHistory.deleteMany({
        where: {
          completed: false,
          lastWatchedAt: {
            lt: tenDaysAgo,
          },
        },
      });
      if (expiredResult.count > 0) {
        this.logger.log(`[CronJob] Deleted ${expiredResult.count} incomplete watch histories older than 10 days.`);
      }

    } catch (error) {
      this.logger.error(`[CronJob] Failed to flush progress: ${error.message}`, error.stack);
    } finally {
      // Release the lock early so other tasks are not blocked next run
      await this.redis.del(lockKey);
    }
  }
}
