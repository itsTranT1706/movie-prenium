import {
  Inject,
  Injectable,
  Logger,
  OnApplicationBootstrap,
} from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { v4 as uuidv4 } from 'uuid';
import { MediaType, CrawlerStatus } from '@prisma/client';
import { PrismaService } from '@/shared/infrastructure/prisma';
import { Redis } from '@upstash/redis';
import { UPSTASH_REDIS_CLIENT } from '@/shared/infrastructure/redis/upstash-redis.module';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { MovieSavedEvent } from '@/shared/domain/events/movie.events';
import { ImageService } from '@/modules/image/image.service';

interface KKPhimMovie {
  _id: string;
  name: string;
  slug: string;
  origin_name: string;
  type: string;
  poster_url: string;
  thumb_url: string;
  year: number;
  quality: string;
  lang: string;
  time: string;
  episode_current: string;
  content?: string;
  category: { id: string; name: string; slug: string }[];
  country: { id: string; name: string; slug: string }[];
  tmdb: {
    type: 'tv' | 'movie' | null;
    id: string | null;
    vote_average: number;
  };
  modified: { time: string };
  status?: string;
}

interface KKPhimListResponse {
  status: boolean;
  items: KKPhimMovie[];
  pagination?: {
    totalItems: number;
    totalPages: number;
    currentPage: number;
  };
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

@Injectable()
export class MovieCatalogJob implements OnApplicationBootstrap {
  private readonly logger = new Logger(MovieCatalogJob.name);
  private readonly baseUrl: string;
  private readonly cdnImageUrl: string;
  private isProcessing = false;
  private isPausedByAdmin = false;

  constructor(
    private readonly httpService: HttpService,
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
    @Inject(UPSTASH_REDIS_CLIENT)
    private readonly redis: Redis,
    private readonly eventEmitter: EventEmitter2,
    private readonly imageService: ImageService,
  ) {
    this.baseUrl =
      this.configService.get<string>('kkphim.baseUrl') || 'https://phimapi.com';
    this.cdnImageUrl =
      this.configService.get<string>('kkphim.cdnImageUrl') ||
      'https://phimimg.com';
  }

  async onApplicationBootstrap() {
    this.logger.log(
      '🚀 [MovieCatalogJob] Initializing Job on application start...',
    );

    const enableJobs =
      this.configService.get<string>('ENABLE_CRON_JOBS') === 'true';
    if (!enableJobs) {
      this.logger.log(
        '⏳ [MovieCatalogJob] Cron jobs/sync are disabled (ENABLE_CRON_JOBS=false). Skipping Full Scan.',
      );
      return;
    }

    // Tự động chạy scan ngầm khi khởi động server
    this.runFullScanBackground().catch((err) => {
      this.logger.error(
        `❌ [MovieCatalogJob] Background Full Scan error: ${err.message}`,
        err.stack,
      );
    });
  }

  /**
   * Kích hoạt chạy Full Scan ngầm
   */
  async runFullScanBackground() {
    if (this.isProcessing) {
      this.logger.warn('⚠️ [MovieCatalogJob] Job is already running.');
      return;
    }

    const lockKey = 'lock:movie:full_scan';
    const hasLock = await this.redis.set(lockKey, '1', {
      nx: true,
      ex: 120, // 2 minutes lock
    });

    if (!hasLock) {
      this.logger.warn(
        '⚠️ [MovieCatalogJob] Failed to acquire distributed lock for Full Scan. Another instance is running.',
      );
      return;
    }

    const state = await this.getOrCreateState();
    if (state.status === CrawlerStatus.COMPLETED) {
      this.logger.log(
        '✅ [MovieCatalogJob] Full Scan was already COMPLETED. Incremental watch is active.',
      );
      await this.redis.del(lockKey);
      return;
    }

    this.isProcessing = true;
    this.isPausedByAdmin = false;
    this.logger.log(
      `🏁 [MovieCatalogJob] Starting Full Scan. Current Page: ${state.currentPage}`,
    );

    try {
      await this.prisma.crawler_state.update({
        where: { id: 'ophim_full_sync' },
        data: { status: CrawlerStatus.RUNNING, lastUpdated: new Date() },
      });

      let currentPage = state.currentPage || 1;
      let totalPages = state.totalPages || 1;

      while (this.isProcessing && !this.isPausedByAdmin) {
        // Renew Redis lock heartbeat
        await this.redis.expire(lockKey, 120);

        this.logger.log(`📄 [MovieCatalogJob] Fetching page ${currentPage}...`);
        const result = await this.fetchPage(currentPage);

        if (!result || !result.items || result.items.length === 0) {
          this.logger.warn(
            `⚠️ [MovieCatalogJob] No items found on page ${currentPage}. Retrying/Stopping.`,
          );
          break;
        }

        totalPages = result.pagination?.totalPages || totalPages;
        const totalItemsInState = result.pagination?.totalItems || 0;

        // Upsert từng phim vào DB
        for (const item of result.items) {
          if (this.isPausedByAdmin) break;
          await this.upsertMovie(item);
        }

        if (this.isPausedByAdmin) {
          this.logger.log(
            '⏸️ [MovieCatalogJob] Paused by administrator request.',
          );
          break;
        }

        // Cập nhật trạng thái sau mỗi trang thành công
        const currentSyncedCount = await this.prisma.movie.count({
          where: { provider: 'kkphim' },
        });

        await this.prisma.crawler_state.update({
          where: { id: 'ophim_full_sync' },
          data: {
            currentPage,
            totalPages,
            totalItems: currentSyncedCount,
            lastUpdated: new Date(),
          },
        });

        this.logger.log(
          `✅ [MovieCatalogJob] Synced page ${currentPage}/${totalPages}. Total movies synced from KKPhim: ${currentSyncedCount}`,
        );

        if (currentPage >= totalPages) {
          // Hoàn thành Full Scan
          await this.prisma.crawler_state.update({
            where: { id: 'ophim_full_sync' },
            data: {
              status: CrawlerStatus.COMPLETED,
              lastUpdated: new Date(),
            },
          });
          this.logger.log(
            '🎉 [MovieCatalogJob] Full Scan COMPLETED successfully!',
          );
          break;
        }

        currentPage++;
        await sleep(500); // Tránh bị block IP
      }
    } catch (error) {
      this.logger.error(
        `❌ [MovieCatalogJob] Full Scan failed: ${error.message}`,
        error.stack,
      );
      await this.prisma.crawler_state
        .update({
          where: { id: 'ophim_full_sync' },
          data: { status: CrawlerStatus.FAILED, lastUpdated: new Date() },
        })
        .catch(() => {});
    } finally {
      this.isProcessing = false;
      await this.redis.del(lockKey);
    }
  }

  /**
   * Phase 2: Định kỳ 30 phút cào phim mới trang 1
   */
  @Cron('*/30 * * * *')
  async runIncrementalWatch() {
    const enableJobs =
      this.configService.get<string>('ENABLE_CRON_JOBS') === 'true';
    if (!enableJobs) {
      this.logger.debug(
        '⏳ [MovieCatalogJob] Skipping Incremental Watch (Cron Jobs are disabled).',
      );
      return;
    }

    const state = await this.getOrCreateState();
    if (state.status !== CrawlerStatus.COMPLETED) {
      this.logger.debug(
        '⏳ [MovieCatalogJob] Skipping Incremental Watch (Full Scan is not COMPLETED yet).',
      );
      return;
    }

    const lockKey = 'lock:movie:incremental_watch';
    const locked = await this.redis.set(lockKey, '1', {
      nx: true,
      ex: 25 * 60, // 25 minutes expiry
    });

    if (!locked) {
      this.logger.debug(
        '⏳ [MovieCatalogJob] Skipping Incremental Watch. Another instance has the lock.',
      );
      return;
    }

    this.logger.log(
      '🔄 [MovieCatalogJob] Running 30-min Incremental Watch for new movies...',
    );

    let logRecord: any = null;
    const startTime = Date.now();

    try {
      logRecord = await this.prisma.cronJobLog.create({
        data: {
          jobName: 'MovieCatalogIncremental',
          status: 'RUNNING',
        },
      });

      // Lấy ngày cập nhật mới nhất của các phim KKPhim trong DB
      const latestMovie = await this.prisma.movie.findFirst({
        where: { provider: 'kkphim' },
        orderBy: { updatedAt: 'desc' },
        select: { updatedAt: true }, // was SELECT * (description, image arrays...) on a 30k-row sort
      });

      // Nếu không có phim nào, đặt mốc xa xưa
      const watermark = latestMovie?.updatedAt ?? new Date(0);
      this.logger.log(
        `💧 [MovieCatalogJob] Watermark for incremental watch: ${watermark.toISOString()}`,
      );

      const result = await this.fetchPage(1);
      if (!result || !result.items || result.items.length === 0) {
        this.logger.warn(
          '⚠️ [MovieCatalogJob] Could not fetch page 1 for incremental sync.',
        );
        return;
      }

      let newOrUpdatedCount = 0;

      for (const item of result.items) {
        const itemModifiedTime = new Date(item.modified?.time || 0);

        // Nếu phim cập nhật muộn hơn watermark, tiến hành upsert
        if (itemModifiedTime > watermark) {
          await this.upsertMovie(item);
          newOrUpdatedCount++;
        }
      }

      this.logger.log(
        `🔄 [MovieCatalogJob] Incremental Watch complete. Synced ${newOrUpdatedCount} updated/new movies.`,
      );

      await this.prisma.cronJobLog.update({
        where: { id: logRecord.id },
        data: {
          status: 'SUCCESS',
          completedAt: new Date(),
          durationMs: Date.now() - startTime,
          processedCount: newOrUpdatedCount,
        },
      });
    } catch (error) {
      this.logger.error(
        `❌ [MovieCatalogJob] Incremental Watch failed: ${error.message}`,
      );
      if (logRecord) {
        await this.prisma.cronJobLog
          .update({
            where: { id: logRecord.id },
            data: {
              status: 'FAILED',
              completedAt: new Date(),
              durationMs: Date.now() - startTime,
              errorMessage: error.message,
            },
          })
          .catch(() => {});
      }
    } finally {
      await this.redis.del(lockKey);
    }
  }

  /**
   * Tạm dừng cào Full Scan
   */
  pause() {
    if (this.isProcessing) {
      this.isPausedByAdmin = true;
      this.isProcessing = false;
      return true;
    }
    return false;
  }

  /**
   * Reset tiến trình về trang 1 và IDLE để cào lại
   */
  async reset() {
    this.pause();
    await this.prisma.crawler_state.update({
      where: { id: 'ophim_full_sync' },
      data: {
        status: CrawlerStatus.IDLE,
        currentPage: 1,
        totalPages: 0,
        totalItems: 0,
        lastUpdated: new Date(),
      },
    });
    this.logger.log('♻️ [MovieCatalogJob] Reset crawler state to IDLE page 1.');
    return true;
  }

  /**
   * Lấy trạng thái Job hiện tại
   */
  async getStatus() {
    const state = await this.getOrCreateState();
    return {
      state,
      isProcessing: this.isProcessing,
      isPausedByAdmin: this.isPausedByAdmin,
    };
  }

  /**
   * Lấy hoặc tạo bản ghi crawler_state duy nhất
   */
  private async getOrCreateState() {
    let state = await this.prisma.crawler_state.findUnique({
      where: { id: 'ophim_full_sync' },
    });

    if (!state) {
      state = await this.prisma.crawler_state.create({
        data: {
          id: 'ophim_full_sync',
          status: CrawlerStatus.IDLE,
          currentPage: 1,
          totalPages: 0,
          totalItems: 0,
          lastUpdated: new Date(),
        },
      });
    }
    return state;
  }

  /**
   * Gọi API KKPhim lấy trang
   */
  private async fetchPage(page: number): Promise<KKPhimListResponse | null> {
    try {
      const url = `${this.baseUrl}/danh-sach/phim-moi-cap-nhat-v3?page=${page}`;
      const response = await this.httpService.axiosRef.get<KKPhimListResponse>(
        url,
        { timeout: 10000 },
      );
      if (response.status === 200 && response.data?.status) {
        return response.data;
      }
      return null;
    } catch (error) {
      this.logger.error(
        `Failed to fetch page ${page} from KKPhim: ${error.message}`,
      );
      return null;
    }
  }

  /**
   * Đưa phim từ KKPhim vào DB (Tìm trước theo externalId/slug rồi update hoặc create)
   */
  public async upsertMovie(item: KKPhimMovie) {
    try {
      // Xác định media type
      let mediaType: MediaType = MediaType.MOVIE;
      if (item.tmdb?.type) {
        mediaType = item.tmdb.type === 'tv' ? MediaType.TV : MediaType.MOVIE;
      } else if (['series', 'hoathinh', 'tvshows'].includes(item.type)) {
        mediaType = MediaType.TV;
      }

      const externalId = item.tmdb?.id ? String(item.tmdb.id) : null;
      let existing: any = null;

      if (item.slug) {
        existing = await this.prisma.movie.findFirst({
          where: { slug: item.slug },
        });
      }

      const rawPosterUrl = this.buildImageUrl(item.poster_url);
      const rawBackdropUrl = this.buildImageUrl(item.thumb_url);

      // Avoid reverting B2 paths to KKPhim paths if they are already processed
      const posterUrl = (existing && existing.posterUrl?.startsWith('movies/poster/')) ? existing.posterUrl : rawPosterUrl;
      const backdropUrl = (existing && existing.backdropUrl?.startsWith('movies/backdrop/')) ? existing.backdropUrl : rawBackdropUrl;

      const modifiedTime = new Date(item.modified?.time || Date.now());

      const isMovieComplete =
        item.status === 'completed' ||
        item.status === 'complete' ||
        /hoàn\s*tất|hoan\s*tat|full/i.test(item.episode_current || '');

      const data: any = {
        externalId,
        slug: item.slug,
        provider: 'kkphim',
        title: item.name,
        originalTitle: item.origin_name || null,
        description: item.content || null,
        mediaType,
        genres: item.category?.map((c) => c.name) || [],
        rating: item.tmdb?.vote_average || null,
        releaseDate: item.year ? new Date(item.year, 0, 1) : null,
        updatedAt: modifiedTime,
        status: isMovieComplete ? 'complete' : 'ongoing',
        episodeCurrent: item.episode_current || null,
        time: item.time || null,
        quality: item.quality || null,
        lang: item.lang || null,
        modifiedAt: modifiedTime,
      };

      data.posterUrl = posterUrl;
      data.backdropUrl = backdropUrl;

      let savedMovie;
      if (existing) {
        savedMovie = await this.prisma.movie.update({
          where: { id: existing.id },
          data,
        });
      } else {
        savedMovie = await this.prisma.movie.create({
          data: {
            id: uuidv4(),
            ...data,
          },
        });
      }

      // Delegate collection processing via event
      this.eventEmitter.emit(
        'movie.saved',
        new MovieSavedEvent(savedMovie.id, savedMovie.mediaType),
      );
      
      // Delegate async image upload via event
      // [DISABLED TEMPORARILY]
      // this.eventEmitter.emit('movie.image.upload_requested', {
      //   slug: item.slug,
      //   posterUrl: rawPosterUrl,
      //   backdropUrl: rawBackdropUrl,
      // });
    } catch (err) {
      this.logger.error(
        `❌ [MovieCatalogJob] Failed to upsert movie ${item.slug}: ${err.message}`,
      );
      throw err;
    }
  }

  private buildImageUrl(path: string | undefined): string | null {
    if (!path) return null;

    if (path.startsWith('http://') || path.startsWith('https://')) {
      return path;
    }

    const cleanPath = path.startsWith('/') ? path.substring(1) : path;
    return `${this.cdnImageUrl}/${cleanPath}`;
  }
}
