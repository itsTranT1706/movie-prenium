import { Inject, Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { PrismaService } from '@/shared/infrastructure/prisma';
import { Redis } from '@upstash/redis';
import { UPSTASH_REDIS_CLIENT } from '@/shared/infrastructure/redis/upstash-redis.module';

@Injectable()
export class MovieSyncCronService {
  private readonly logger = new Logger(MovieSyncCronService.name);
  private readonly baseUrl: string;

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
    private readonly eventEmitter: EventEmitter2,
    @Inject(UPSTASH_REDIS_CLIENT)
    private readonly redis: Redis,
  ) {
    this.baseUrl =
      this.configService.get<string>('kkphim.baseUrl') || 'https://phimapi.com';
  }

  // Quét theo lịch trình cấu hình ở .env (Mặc định: 0h sáng và 12h trưa)
  @Cron(process.env.MOVIE_SYNC_CRON || CronExpression.EVERY_12_HOURS)
  async syncLatestMovies() {
    const enableJobs =
      this.configService.get<string>('ENABLE_CRON_JOBS') === 'true';
    if (!enableJobs) {
      this.logger.debug(
        '⏳ [CronJob] Skipping movie sync (Cron Jobs are disabled).',
      );
      return;
    }

    const lockKey = 'lock:movie:sync_cron';
    const locked = await this.redis.set(lockKey, '1', {
      nx: true,
      ex: 2 * 60 * 60, // 2 hours lock
    });

    if (!locked) {
      this.logger.debug(
        '⏳ [CronJob] Skipping movie sync. Another instance has the lock.',
      );
      return;
    }

    this.logger.log(
      '🤖 [CronJob] Starting movie sync with KKPhim (12-hour batch)...',
    );

    // Khởi tạo bản ghi giám sát tiến trình
    let logRecord: any = null;
    const startTime = Date.now();

    try {
      logRecord = await this.prisma.cronJobLog.create({
        data: {
          jobName: 'MovieSyncCron',
          status: 'RUNNING',
        },
      });
    } catch (dbError) {
      this.logger.error(
        `❌ [CronJob] Failed to create audit log in DB: ${dbError.message}`,
      );
    }

    try {
      // 1. Lấy lastSyncTime từ DB (lấy modifiedTime lớn nhất của các phim đã đồng bộ)
      const lastState = await this.prisma.movieSyncState.findFirst({
        orderBy: { modifiedTime: 'desc' },
      });

      // Giới hạn tối đa để xác định phim "mới" trong trường hợp server bị sập/crash dài ngày.
      // Cho phép quét bù tối đa 3 ngày (72 tiếng) để không bị sót thông báo nếu server bảo trì.
      // Nếu server hoạt động bình thường, khoảng cách giữa 2 lần chạy luôn là 12 tiếng.
      const maxCutoff = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000);

      // Nếu đã có vết quét cũ và vết đó chưa quá 3 ngày, ta dùng chính xác vết quét đó để quét bù.
      // Nếu chưa có vết hoặc server sập quá 3 ngày, ta chỉ lấy mốc 3 ngày trước làm điểm dừng an toàn.
      const lastSyncTime =
        lastState && new Date(lastState.modifiedTime) > maxCutoff
          ? new Date(lastState.modifiedTime)
          : maxCutoff;

      this.logger.log(
        `🔍 [CronJob] Last sync watermark (12h schedule, 3d max-lookback): ${lastSyncTime.toISOString()}`,
      );

      // BEFORE loop: batch load all pending TMDB IDs into Map (1 query)
      const pendingFavorites = await this.prisma.favorite.findMany({
        where: {
          notifyWhenAvailable: true,
          availabilityStatus: 'PENDING',
        },
        include: {
          movie: true,
        },
      });

      const watchedTmdbIds = new Map<string, string>(); // externalId -> movieId
      for (const fav of pendingFavorites) {
        // Nếu phim đã có slug sẵn trong hệ thống (đã ra mắt)
        if (fav.movie.slug) {
          this.logger.log(
            `📢 [CronJob] Pending movie already has slug: ${fav.movie.title} (Slug: ${fav.movie.slug}). Triggering notification immediately.`,
          );
          this.eventEmitter.emit('movie.available', {
            movieId: fav.movieId,
            tmdbId: fav.movie.externalId,
            kkSlug: fav.movie.slug,
            movieTitle: fav.movie.title,
            lang: 'Vietsub',
          });
          continue;
        }

        if (fav.movie.externalId) {
          watchedTmdbIds.set(fav.movie.externalId, fav.movieId);
        }
      }

      this.logger.log(
        `🔍 [CronJob] Found ${watchedTmdbIds.size} pending movies waiting to be released`,
      );

      let page = 1;
      let shouldContinue = true;
      let newEpisodesFound = 0;
      let totalProcessed = 0;

      while (shouldContinue) {
        const url = `${this.baseUrl}/danh-sach/phim-moi-cap-nhat-v3?page=${page}`;
        this.logger.log(`[CronJob] Fetching page ${page}: ${url}`);

        const response = await this.httpService.axiosRef.get(url);
        if (
          !response.data?.status ||
          !response.data?.items ||
          response.data.items.length === 0
        ) {
          this.logger.log(
            `[CronJob] No items found on page ${page}. Stopping pagination.`,
          );
          break;
        }

        const items = response.data.items;

        for (const item of items) {
          totalProcessed++;
          const modifiedTime = new Date(item.modified?.time || Date.now());

          // So sánh time: Nếu thời gian sửa đổi cũ hơn hoặc bằng lần quét cuối, ta dừng hoàn toàn việc quét phân trang!
          if (modifiedTime.getTime() <= lastSyncTime.getTime()) {
            this.logger.log(
              `🛑 [CronJob] Hit old movie processed at: ${modifiedTime.toISOString()} <= ${lastSyncTime.toISOString()}. Stopping pagination sync.`,
            );
            shouldContinue = false;
            break;
          }
          const movieSlug = item.slug;

          // Lấy trạng thái đã lưu trước đó của phim này trong DB bằng movieSlug
          const existingState = await this.prisma.movieSyncState.findUnique({
            where: { movieSlug },
          });

          // --- CƠ CHẾ MỚI: Phim sắp chiếu vừa xuất hiện trên KKPhim ---
          const kkTmdbId = item.tmdb?.id ? String(item.tmdb.id) : null;
          if (kkTmdbId && watchedTmdbIds.has(kkTmdbId)) {
            const movieId = watchedTmdbIds.get(kkTmdbId)!;

            // 1. Cập nhật slug thực cho Movie placeholder
            await this.prisma.movie.update({
              where: { id: movieId },
              data: { slug: item.slug, updatedAt: new Date() },
            });

            // 2. Cập nhật slug cho CuratedMovie (nếu có)
            await this.prisma.curatedMovie.updateMany({
              where: { externalId: kkTmdbId, slug: null },
              data: { slug: item.slug },
            });

            // 3. Emit event 'movie.available'
            this.eventEmitter.emit('movie.available', {
              movieId,
              tmdbId: kkTmdbId,
              kkSlug: item.slug,
              movieTitle: item.name,
              lang: item.lang || 'Vietsub',
            });

            this.logger.log(
              `🎬 [CronJob] Movie available: ${item.name} (TMDB: ${kkTmdbId} → slug: ${item.slug})`,
            );

            // Xóa khỏi Map để không xử lý trùng lặp trong trang tiếp theo
            watchedTmdbIds.delete(kkTmdbId);
          }

          const latestEpisodeStr = item.episode_current || '';
          const isMovieCompleteFromStr =
            item.status === 'completed' ||
            item.status === 'complete' ||
            /hoàn\s*tất|hoan\s*tat|full/i.test(latestEpisodeStr);

          // Lưu hoặc cập nhật trạng thái đồng bộ bằng movieSlug
          await this.prisma.movieSyncState.upsert({
            where: { movieSlug },
            update: {
              latestEpisode: latestEpisodeStr,
              modifiedTime,
              tmdbId: kkTmdbId,
            },
            create: {
              movieSlug,
              latestEpisode: latestEpisodeStr,
              modifiedTime,
              tmdbId: kkTmdbId,
            },
          });

          // Chỉ gửi thông báo nếu là phim bộ (TV Series) và số tập thực sự thay đổi!
          const isTVSeries = ['series', 'hoathinh', 'tvshows'].includes(
            item.type,
          );

          // Cập nhật trạng thái phim trong bảng movies nếu tìm thấy phim local
          const localMovie = await this.prisma.movie.findFirst({
            where: { slug: item.slug },
          });

          if (localMovie) {
            await this.prisma.movie.update({
              where: { id: localMovie.id },
              data: {
                status: isMovieCompleteFromStr ? 'complete' : 'ongoing',
                episodeCurrent: latestEpisodeStr,
                time: item.time,
                quality: item.quality,
                lang: item.lang,
                modifiedAt: modifiedTime,
              },
            });
          }

          if (isTVSeries) {
            const isNewEpisode =
              !existingState ||
              existingState.latestEpisode !== latestEpisodeStr;

            if (isNewEpisode) {
              const episodeNumber = this.parseEpisodeNumber(latestEpisodeStr);

              if (localMovie) {
                newEpisodesFound++;
                this.logger.log(
                  `📢 [CronJob] New episode detected for ${item.name}: ${latestEpisodeStr} (completed: ${isMovieCompleteFromStr})`,
                );

                this.eventEmitter.emit('episode.released', {
                  movieId: localMovie.id,
                  movieTitle: item.name,
                  episodeNumber,
                  movieSlug: item.slug,
                  lang: item.lang || 'Vietsub',
                  isCompleted: isMovieCompleteFromStr,
                });
              }
            }
          }
        }

        if (shouldContinue) {
          page++;
          // Giới hạn an toàn tránh loop vô tận nếu API bên thứ 3 gặp lỗi phản hồi sai phân trang
          if (page > 10) {
            this.logger.warn(
              '[CronJob] Pagination safety limit reached (> 10 pages). Stopping sync.',
            );
            break;
          }
        }
      }

      this.logger.log(
        `✅ [CronJob] Sync completed. Processed ${totalProcessed} movies. Triggered ${newEpisodesFound} new episode alerts.`,
      );

      // Cập nhật log thành công
      if (logRecord) {
        const durationMs = Date.now() - startTime;
        await this.prisma.cronJobLog
          .update({
            where: { id: logRecord.id },
            data: {
              status: 'SUCCESS',
              completedAt: new Date(),
              durationMs,
              processedCount: totalProcessed,
              alertCount: newEpisodesFound,
            },
          })
          .catch((e) =>
            this.logger.error(`❌ Failed to update success log: ${e.message}`),
          );
      }

      return {
        success: true,
        processed: totalProcessed,
        alerts: newEpisodesFound,
      };
    } catch (error) {
      this.logger.error(
        `❌ [CronJob] Movie sync failed: ${error.message}`,
        error.stack,
      );

      // Cập nhật log thất bại
      if (logRecord) {
        const durationMs = Date.now() - startTime;
        await this.prisma.cronJobLog
          .update({
            where: { id: logRecord.id },
            data: {
              status: 'FAILED',
              completedAt: new Date(),
              durationMs,
              errorMessage: error.message || String(error),
            },
          })
          .catch((e) =>
            this.logger.error(`❌ Failed to update error log: ${e.message}`),
          );
      }

      throw error;
    } finally {
      await this.redis.del(lockKey);
    }
  }

  /**
   * Lấy lịch sử log của CronJob gần nhất để phục vụ trang Dashboard Admin
   */
  async getLogs() {
    return this.prisma.cronJobLog.findMany({
      orderBy: { startedAt: 'desc' },
      take: 50,
    });
  }

  /**
   * Helper to parse episode number from string like "Tập 12" or "12"
   */
  private parseEpisodeNumber(epStr: string): number {
    const match = epStr.match(/(\d+)/);
    return match ? parseInt(match[1], 10) : 1;
  }
}
