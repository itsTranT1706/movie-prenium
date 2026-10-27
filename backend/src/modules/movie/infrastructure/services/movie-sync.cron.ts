import { Inject, Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { v4 as uuidv4 } from 'uuid';
import { MediaType } from '@prisma/client';
import { PrismaService } from '@/shared/infrastructure/prisma';
import { Redis } from '@upstash/redis';
import { UPSTASH_REDIS_CLIENT } from '@/shared/infrastructure/redis/upstash-redis.module';
import { MovieIngestService } from './movie-ingest.service';
import { buildUpsertData } from './kkphim-upsert';

/** Item of KKPhim's `phim-moi-cap-nhat-v3` list. */
interface ListItem {
  name: string; slug: string; origin_name?: string; type?: string; poster_url?: string; thumb_url?: string; year?: number;
  quality?: string; lang?: string; time?: string; episode_current?: string; content?: string; status?: string;
  category?: { name: string; slug?: string }[]; country?: { name: string; slug?: string }[];
  tmdb?: { type?: 'tv' | 'movie' | null; id?: string | null; vote_average?: number };
  modified?: { time?: string };
}

const MAX_PAGES = 10;
/** A run that was down for longer than this catches up only this far back. */
const MAX_LOOKBACK_MS = 3 * 24 * 60 * 60 * 1000;
const RUN_LOCK_SECONDS = 30 * 60;
/** Movies still without full metadata that one run fills in (oldest rows were stored before the full ingest existed). */
const DEFAULT_BACKFILL_PER_RUN = 40;
const BACKFILL_BUDGET_MS = 10 * 60 * 1000;
const TV_TYPES = ['series', 'hoathinh', 'tvshows'];

/**
 * The single job that keeps the movie catalog up to date. Every run (1) walks KKPhim's "recently updated" list back to the
 * last watermark and fully ingests every changed movie, sending the new-episode / "now available" notifications, then
 * (2) fills in the full metadata of a batch of stored movies that do not have it yet. Nothing else writes movies.
 */
@Injectable()
export class MovieSyncCronService {
  private readonly logger = new Logger(MovieSyncCronService.name);
  private readonly baseUrl: string;
  private readonly cdnImageUrl: string;

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
    private readonly eventEmitter: EventEmitter2,
    private readonly ingest: MovieIngestService,
    @Inject(UPSTASH_REDIS_CLIENT)
    private readonly redis: Redis,
  ) {
    this.baseUrl = this.configService.get<string>('kkphim.baseUrl') || 'https://phimapi.com';
    this.cdnImageUrl = this.configService.get<string>('kkphim.cdnImageUrl') || 'https://phimimg.com';
  }

  // Schedule comes from .env (default: every 15 minutes)
  @Cron(process.env.MOVIE_SYNC_CRON || '*/15 * * * *')
  async syncLatestMovies() {
    if (this.configService.get<string>('ENABLE_CRON_JOBS') !== 'true') {
      this.logger.debug('⏳ [CronJob] Skipping movie sync (Cron Jobs are disabled).');
      return;
    }

    const lockKey = 'lock:movie:sync_cron';
    const locked = await this.redis.set(lockKey, '1', { nx: true, ex: RUN_LOCK_SECONDS });
    if (!locked) {
      this.logger.debug('⏳ [CronJob] Skipping movie sync. Another instance has the lock.');
      return;
    }

    const startTime = Date.now();
    let logRecord: { id: string } | null = null;
    try {
      logRecord = await this.prisma.cronJobLog.create({ data: { jobName: 'MovieSyncCron', status: 'RUNNING' } });
    } catch (dbError) {
      this.logger.error(`❌ [CronJob] Failed to create audit log in DB: ${dbError.message}`);
    }

    try {
      const recent = await this.syncRecentlyUpdated();
      const backfilled = await this.backfillMissingMetadata(startTime);
      this.logger.log(
        `✅ [CronJob] Sync completed. ${recent.processed} changed, ${backfilled} filled in, ${recent.alerts} episode alerts.`,
      );
      await this.finishLog(logRecord, startTime, { status: 'SUCCESS', processedCount: recent.processed + backfilled, alertCount: recent.alerts });
      return { success: true, processed: recent.processed, backfilled, alerts: recent.alerts };
    } catch (error) {
      this.logger.error(`❌ [CronJob] Movie sync failed: ${error.message}`, error.stack);
      await this.finishLog(logRecord, startTime, { status: 'FAILED', errorMessage: error.message || String(error) });
      throw error;
    } finally {
      await this.redis.del(lockKey);
    }
  }

  /** Phase 1: ingest every movie KKPhim reports as changed since the last run. */
  private async syncRecentlyUpdated(): Promise<{ processed: number; alerts: number }> {
    const lastState = await this.prisma.movieSyncState.findFirst({ orderBy: { modifiedTime: 'desc' } });
    const maxCutoff = new Date(Date.now() - MAX_LOOKBACK_MS);
    const lastSyncTime = lastState && new Date(lastState.modifiedTime) > maxCutoff ? new Date(lastState.modifiedTime) : maxCutoff;
    this.logger.log(`🔍 [CronJob] Last sync watermark: ${lastSyncTime.toISOString()}`);

    const pendingTmdbIds = await this.loadPendingFavorites();

    let processed = 0;
    let alerts = 0;
    for (let page = 1; page <= MAX_PAGES; page++) {
      const response = await this.httpService.axiosRef.get(`${this.baseUrl}/danh-sach/phim-moi-cap-nhat-v3?page=${page}`, { timeout: 15000 });
      const items: ListItem[] = response.data?.status ? response.data.items ?? [] : [];
      if (items.length === 0) break;

      for (const item of items) {
        const modifiedTime = new Date(item.modified?.time || Date.now());
        // The list is newest first: the first item at or before the watermark ends the walk.
        if (modifiedTime.getTime() <= lastSyncTime.getTime()) return { processed, alerts };
        processed++;
        if (await this.processItem(item, modifiedTime, pendingTmdbIds)) alerts++;
      }
      if (page === MAX_PAGES) this.logger.warn('[CronJob] Pagination safety limit reached. Stopping sync.');
    }
    return { processed, alerts };
  }

  /** Ingests one changed movie, records the watermark and emits the notifications. True when an episode alert was sent. */
  private async processItem(item: ListItem, modifiedTime: Date, pendingTmdbIds: Map<string, string>): Promise<boolean> {
    const slug = item.slug;
    const existingState = await this.prisma.movieSyncState.findUnique({ where: { movieSlug: slug } });
    const latestEpisode = item.episode_current || '';
    const kkTmdbId = item.tmdb?.id ? String(item.tmdb.id) : null;

    // A movie somebody is waiting for just appeared on KKPhim: its placeholder row takes the real slug first, so the
    // ingest below fills that row in instead of creating a second one.
    const placeholderId = kkTmdbId ? pendingTmdbIds.get(kkTmdbId) : undefined;
    if (placeholderId) await this.prisma.movie.update({ where: { id: placeholderId }, data: { slug, updatedAt: new Date() } });

    const before = await this.prisma.movie.findFirst({ where: { slug }, select: { id: true } });
    const ingested = await this.ingestOrStub(item);

    await this.prisma.movieSyncState.upsert({
      where: { movieSlug: slug },
      update: { latestEpisode, modifiedTime, tmdbId: kkTmdbId },
      create: { movieSlug: slug, latestEpisode, modifiedTime, tmdbId: kkTmdbId },
    });

    if (placeholderId && ingested) {
      this.eventEmitter.emit('movie.available', { movieId: placeholderId, tmdbId: kkTmdbId, kkSlug: slug, movieTitle: item.name, lang: item.lang || 'Vietsub' });
      this.logger.log(`🎬 [CronJob] Movie available: ${item.name} (TMDB: ${kkTmdbId} → slug: ${slug})`);
      pendingTmdbIds.delete(kkTmdbId!);
    }

    const isNewEpisode = !existingState || existingState.latestEpisode !== latestEpisode;
    if (before && isNewEpisode && TV_TYPES.includes(item.type ?? '')) {
      const isCompleted = item.status === 'completed' || item.status === 'complete' || /hoàn\s*tất|hoan\s*tat|full/i.test(latestEpisode);
      this.logger.log(`📢 [CronJob] New episode detected for ${item.name}: ${latestEpisode} (completed: ${isCompleted})`);
      this.eventEmitter.emit('episode.released', {
        movieId: before.id, movieTitle: item.name, episodeNumber: this.parseEpisodeNumber(latestEpisode), movieSlug: slug,
        lang: item.lang || 'Vietsub', isCompleted,
      });
      return true;
    }
    return false;
  }

  /**
   * Full ingest; when KKPhim's detail is unavailable right now the list data is stored as a stub (syncedAt stays null) so
   * the backfill pass completes it later and the movie is never lost behind the watermark.
   */
  private async ingestOrStub(item: ListItem): Promise<boolean> {
    try {
      if (await this.ingest.ingest(item.slug)) return true;
    } catch (e) {
      this.logger.warn(`[CronJob] Full ingest failed for ${item.slug}: ${e.message}`);
    }
    try {
      const existing = await this.prisma.movie.findFirst({ where: { slug: item.slug } });
      const mediaType = item.tmdb?.type ? (item.tmdb.type === 'tv' ? MediaType.TV : MediaType.MOVIE) : TV_TYPES.includes(item.type ?? '') ? MediaType.TV : MediaType.MOVIE;
      const isComplete = item.status === 'completed' || item.status === 'complete' || /hoàn\s*tất|hoan\s*tat|full/i.test(item.episode_current || '');
      const data = buildUpsertData(item, existing, {
        posterUrl: this.cdnUrl(item.poster_url), backdropUrl: this.cdnUrl(item.thumb_url), mediaType, isComplete,
      }) as any;
      if (existing) await this.prisma.movie.update({ where: { id: existing.id }, data });
      else await this.prisma.movie.create({ data: { id: uuidv4(), ...data } });
      return true;
    } catch (e) {
      this.logger.error(`❌ [CronJob] Could not store ${item.slug}: ${e.message}`);
      return false;
    }
  }

  /** Phase 2: complete the metadata of stored movies that were saved before the full ingest existed (newest first). */
  private async backfillMissingMetadata(startTime: number): Promise<number> {
    const perRun = Number(this.configService.get<string>('MOVIE_BACKFILL_PER_RUN')) || DEFAULT_BACKFILL_PER_RUN;
    const rows = await this.prisma.movie.findMany({
      where: { provider: 'kkphim', slug: { not: null }, syncedAt: null },
      orderBy: { modifiedAt: { sort: 'desc', nulls: 'last' } },
      take: perRun,
      select: { id: true, slug: true },
    });

    let done = 0;
    for (const row of rows) {
      if (Date.now() - startTime > BACKFILL_BUDGET_MS) break;
      try {
        const result = await this.ingest.ingest(row.slug!);
        // gone from KKPhim: keep what is stored and stop retrying it every run
        if (!result) await this.prisma.movie.update({ where: { id: row.id }, data: { syncedAt: new Date() } });
        done++;
      } catch (e) {
        this.logger.warn(`[CronJob] Backfill failed for ${row.slug}: ${e.message}`);
      }
    }
    return done;
  }

  /** TMDB id -> movie id for favourites whose movie was not released yet. */
  private async loadPendingFavorites(): Promise<Map<string, string>> {
    const pending = await this.prisma.favorite.findMany({
      where: { notifyWhenAvailable: true, availabilityStatus: 'PENDING' },
      include: { movie: true },
    });
    const waiting = new Map<string, string>();
    for (const fav of pending) {
      // The placeholder already has its slug: it is released, notify right away.
      if (fav.movie.slug) {
        this.logger.log(`📢 [CronJob] Pending movie already has slug: ${fav.movie.title} (Slug: ${fav.movie.slug}). Triggering notification immediately.`);
        this.eventEmitter.emit('movie.available', {
          movieId: fav.movieId, tmdbId: fav.movie.externalId, kkSlug: fav.movie.slug, movieTitle: fav.movie.title, lang: 'Vietsub',
        });
        continue;
      }
      if (fav.movie.externalId) waiting.set(fav.movie.externalId, fav.movieId);
    }
    this.logger.log(`🔍 [CronJob] Found ${waiting.size} pending movies waiting to be released`);
    return waiting;
  }

  private async finishLog(
    record: { id: string } | null,
    startTime: number,
    data: { status: 'SUCCESS' | 'FAILED'; processedCount?: number; alertCount?: number; errorMessage?: string },
  ) {
    if (!record) return;
    await this.prisma.cronJobLog
      .update({ where: { id: record.id }, data: { ...data, completedAt: new Date(), durationMs: Date.now() - startTime } })
      .catch((e) => this.logger.error(`❌ Failed to update ${data.status} log: ${e.message}`));
  }

  /** Lấy lịch sử log của CronJob gần nhất để phục vụ trang Dashboard Admin */
  async getLogs() {
    return this.prisma.cronJobLog.findMany({ orderBy: { startedAt: 'desc' }, take: 50 });
  }

  private cdnUrl(path?: string): string | null {
    if (!path) return null;
    if (path.startsWith('http://') || path.startsWith('https://')) return path;
    return `${this.cdnImageUrl}/${path.startsWith('/') ? path.substring(1) : path}`;
  }

  /** "Tập 12" or "12" -> 12 */
  private parseEpisodeNumber(epStr: string): number {
    const match = epStr.match(/(\d+)/);
    return match ? parseInt(match[1], 10) : 1;
  }
}
