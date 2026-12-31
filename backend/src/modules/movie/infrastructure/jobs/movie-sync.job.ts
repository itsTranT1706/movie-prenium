import { Inject, Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { Cron, SchedulerRegistry } from '@nestjs/schedule';
import { CronTime } from 'cron';
import { ConfigService } from '@nestjs/config';
import { EventEmitter2, OnEvent } from '@nestjs/event-emitter';
import { AppSettings, SCHEDULE_TIMEZONE, SETTINGS_UPDATED, SyncSchedule } from '@/modules/app-settings/domain';
import { AppSettingsService } from '@/modules/app-settings/application';
import {
  EPISODE_RELEASED,
  EpisodeReleased,
  MOVIE_AVAILABLE,
  MovieAvailable,
} from '@/shared/domain/events/movie.events';
import { PrismaService } from '@/shared/infrastructure/prisma';
import { Redis } from '@upstash/redis';
import { UPSTASH_REDIS_CLIENT } from '@/shared/infrastructure/redis/upstash-redis.module';
import { MovieIngestService } from '../../application';
import {
  MOVIE_CATALOG_WRITER,
  MOVIE_SOURCE,
  MovieCatalogWriterPort,
  MovieSourcePort,
  SourceListItem,
  mergeMovieRecord,
} from '../../domain';

/** About 2400 movies, more than two months of changes. */
const MAX_PAGES = 100;
/** How far back the very first run looks. Later runs go back to the last one, however long ago it was. */
const FIRST_LOOKBACK_MS = 3 * 24 * 60 * 60 * 1000;
/** Episodes older than this are stored without telling the followers, so catching up does not flood them. */
const ALERT_MAX_AGE_MS = 3 * 24 * 60 * 60 * 1000;
const RUN_LOCK_SECONDS = 30 * 60;
/** Stops well before the lock ends; the next run goes on from there. */
const CATCH_UP_BUDGET_MS = 20 * 60 * 1000;
/** Movies still without full metadata that one run fills in (oldest rows were stored before the full ingest existed). */
const DEFAULT_BACKFILL_PER_RUN = 40;
const BACKFILL_BUDGET_MS = 10 * 60 * 1000;
const JOB_NAME = 'movie-sync';
const ENV_SCHEDULE = process.env.MOVIE_SYNC_CRON || '*/15 * * * *';
const SCHEDULES: Record<Exclude<SyncSchedule, 'env'>, string> = {
  '15m': '*/15 * * * *',
  '1h': '0 * * * *',
  '6h': '0 */6 * * *',
  '1d': '0 3 * * *',
};
const TV_TYPES = ['series', 'hoathinh', 'tvshows'];

/**
 * The single job that keeps the movie catalog up to date. Every run (1) walks KKPhim's "recently updated" list back to the
 * last watermark and fully ingests every changed movie, oldest first so that a run cut short loses none, sending the
 * new-episode / "now available" notifications; movies we host are left alone. Then it (2)
 * fills in the full metadata of a batch of stored movies that do not have it yet. Nothing else writes movies.
 */
@Injectable()
export class MovieSyncCronService implements OnApplicationBootstrap {
  private readonly logger = new Logger(MovieSyncCronService.name);

  constructor(
    private readonly configService: ConfigService,
    /** Only for non-catalog state: sync watermark, cron audit log, favourites. Movies go through the ports. */
    private readonly prisma: PrismaService,
    private readonly eventEmitter: EventEmitter2,
    private readonly ingest: MovieIngestService,
    @Inject(UPSTASH_REDIS_CLIENT)
    private readonly redis: Redis,
    @Inject(MOVIE_SOURCE) private readonly source: MovieSourcePort,
    @Inject(MOVIE_CATALOG_WRITER) private readonly writer: MovieCatalogWriterPort,
    private readonly settings: AppSettingsService,
    private readonly scheduler: SchedulerRegistry,
  ) {}

  async onApplicationBootstrap() {
    this.applySchedule(await this.settings.get());
  }

  @OnEvent(SETTINGS_UPDATED)
  applySchedule({ movieSyncSchedule }: AppSettings) {
    const time =
      movieSyncSchedule === 'env'
        ? new CronTime(ENV_SCHEDULE)
        : new CronTime(SCHEDULES[movieSyncSchedule], SCHEDULE_TIMEZONE);
    this.scheduler.getCronJob(JOB_NAME).setTime(time);
  }

  // Starts on the .env schedule (default: every 15 minutes); applySchedule() switches to the one chosen in the admin.
  @Cron(ENV_SCHEDULE, { name: JOB_NAME })
  async syncLatestMovies() {
    if (this.configService.get<string>('ENABLE_CRON_JOBS') !== 'true') {
      this.logger.debug('⏳ [CronJob] Skipping movie sync (Cron Jobs are disabled).');
      return;
    }
    if (!(await this.settings.get()).movieSyncEnabled) {
      this.logger.debug('⏳ [CronJob] Skipping movie sync (turned off in the admin settings).');
      return;
    }
    return this.runSync();
  }

  /** One sync run, also used by the admin button, which works while the schedule is off. Undefined when a run is already in progress. */
  async runSync() {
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
      this.logger.error(`❌ [CronJob] Failed to create audit log in DB: ${(dbError as Error).message}`);
    }

    try {
      const recent = await this.syncRecentlyUpdated(startTime);
      const backfilled = await this.backfillMissingMetadata(startTime);
      this.logger.log(
        `✅ [CronJob] Sync completed. ${recent.processed} changed, ${backfilled} filled in, ${recent.alerts} episode alerts.`,
      );
      await this.finishLog(logRecord, startTime, {
        status: 'SUCCESS',
        processedCount: recent.processed + backfilled,
        alertCount: recent.alerts,
      });
      return { success: true, processed: recent.processed, backfilled, alerts: recent.alerts };
    } catch (error) {
      this.logger.error(`❌ [CronJob] Movie sync failed: ${(error as Error).message}`, (error as Error).stack);
      await this.finishLog(logRecord, startTime, {
        status: 'FAILED',
        errorMessage: (error as Error).message || String(error),
      });
      throw error;
    } finally {
      await this.redis.del(lockKey);
    }
  }

  /** Phase 1: ingest every movie KKPhim reports as changed since the last run. */
  private async syncRecentlyUpdated(startTime: number): Promise<{ processed: number; alerts: number }> {
    const lastState = await this.prisma.movieSyncState.findFirst({ orderBy: { modifiedTime: 'desc' } });
    const lastSyncTime = lastState ? new Date(lastState.modifiedTime) : new Date(Date.now() - FIRST_LOOKBACK_MS);
    this.logger.log(`🔍 [CronJob] Last sync watermark: ${lastSyncTime.toISOString()}`);

    const changed = await this.listChangedSince(lastSyncTime);
    const pendingTmdbIds = await this.loadPendingFavorites();

    let processed = 0;
    let alerts = 0;
    for (const item of changed) {
      if (Date.now() - startTime > CATCH_UP_BUDGET_MS) {
        this.logger.warn(`[CronJob] Out of time: ${changed.length - processed} changed movies left for the next run.`);
        break;
      }
      processed++;
      if (await this.writer.findHosted(item.stub.record)) continue;
      if (await this.processItem(item, item.modifiedAt, pendingTmdbIds)) alerts++;
    }
    return { processed, alerts };
  }

  /** Oldest first. A movie can show up on two pages when the list moves while it is read. */
  private async listChangedSince(since: Date): Promise<SourceListItem[]> {
    const changed = new Map<string, SourceListItem>();
    const inOrder = () => [...changed.values()].sort((a, b) => a.modifiedAt.getTime() - b.modifiedAt.getTime());
    for (let page = 1; page <= MAX_PAGES; page++) {
      const items = await this.source.recentlyUpdated(page);
      if (items.length === 0) return inOrder();
      for (const item of items) {
        // The list is newest first: the first item at or before the watermark ends the walk.
        if (item.modifiedAt.getTime() <= since.getTime()) return inOrder();
        if (!changed.has(item.slug)) changed.set(item.slug, item);
      }
    }
    this.logger.warn('[CronJob] Pagination safety limit reached: older changes are left out.');
    return inOrder();
  }

  /** Ingests one changed movie, records the watermark and emits the notifications. True when an episode alert was sent. */
  private async processItem(
    item: SourceListItem,
    modifiedTime: Date,
    pendingTmdbIds: Map<string, string>,
  ): Promise<boolean> {
    const slug = item.slug;
    const existingState = await this.prisma.movieSyncState.findUnique({ where: { movieSlug: slug } });
    const latestEpisode = item.episodeCurrent || '';
    const kkTmdbId = item.tmdbId ?? null;

    // A movie somebody is waiting for just appeared on KKPhim: its placeholder row takes the real slug first, so the
    // ingest below fills that row in instead of creating a second one.
    const placeholderId = kkTmdbId ? pendingTmdbIds.get(kkTmdbId) : undefined;
    if (placeholderId) await this.writer.assignSlug(placeholderId, slug);

    const before = await this.writer.findBySlug(slug);
    const ingested = await this.ingestOrStub(item);

    await this.prisma.movieSyncState.upsert({
      where: { movieSlug: slug },
      update: { latestEpisode, modifiedTime, tmdbId: kkTmdbId },
      create: { movieSlug: slug, latestEpisode, modifiedTime, tmdbId: kkTmdbId },
    });

    if (placeholderId && ingested) {
      this.eventEmitter.emit(MOVIE_AVAILABLE, {
        movieId: placeholderId,
        movieTitle: item.name,
        lang: item.lang || 'Vietsub',
      } satisfies MovieAvailable);
      this.logger.log(`🎬 [CronJob] Movie available: ${item.name} (TMDB: ${kkTmdbId} → slug: ${slug})`);
      pendingTmdbIds.delete(kkTmdbId!);
    }

    const isNewEpisode = !existingState || existingState.latestEpisode !== latestEpisode;
    const isRecent = Date.now() - modifiedTime.getTime() <= ALERT_MAX_AGE_MS;
    if (before && isNewEpisode && isRecent && TV_TYPES.includes(item.kind ?? '')) {
      const isCompleted =
        item.status === 'completed' || item.status === 'complete' || /hoàn\s*tất|hoan\s*tat|full/i.test(latestEpisode);
      this.logger.log(
        `📢 [CronJob] New episode detected for ${item.name}: ${latestEpisode} (completed: ${isCompleted})`,
      );
      this.eventEmitter.emit(EPISODE_RELEASED, {
        movieId: before.id!,
        movieTitle: item.name,
        episodeNumber: this.parseEpisodeNumber(latestEpisode),
        lang: item.lang || 'Vietsub',
        isCompleted,
      } satisfies EpisodeReleased);
      return true;
    }
    return false;
  }

  /**
   * Full ingest; when KKPhim's detail is unavailable right now the list data is stored as a stub (syncedAt stays null) so
   * the backfill pass completes it later and the movie is never lost behind the watermark.
   */
  private async ingestOrStub(item: SourceListItem): Promise<boolean> {
    try {
      if (await this.ingest.ingest(item.slug)) return true;
    } catch (e) {
      this.logger.warn(`[CronJob] Full ingest failed for ${item.slug}: ${(e as Error).message}`);
    }
    try {
      const existing = await this.writer.findBySlug(item.slug);
      // syncedAt stays untouched (null for a new movie) so the backfill completes it later.
      await this.writer.upsert(mergeMovieRecord(existing, item.stub.record));
      return true;
    } catch (e) {
      this.logger.error(`❌ [CronJob] Could not store ${item.slug}: ${(e as Error).message}`);
      return false;
    }
  }

  /** Phase 2: complete the metadata of stored movies that were saved before the full ingest existed (newest first). */
  private async backfillMissingMetadata(startTime: number): Promise<number> {
    const perRun = Number(this.configService.get<string>('MOVIE_BACKFILL_PER_RUN')) || DEFAULT_BACKFILL_PER_RUN;
    const rows = await this.writer.findUnsynced(perRun);

    let done = 0;
    for (const row of rows) {
      if (Date.now() - startTime > BACKFILL_BUDGET_MS) break;
      try {
        const result = await this.ingest.ingest(row.slug);
        // gone from KKPhim: keep what is stored and stop retrying it every run
        if (!result) await this.writer.markSynced(row.id);
        done++;
      } catch (e) {
        this.logger.warn(`[CronJob] Backfill failed for ${row.slug}: ${(e as Error).message}`);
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
        this.logger.log(
          `📢 [CronJob] Pending movie already has slug: ${fav.movie.title} (Slug: ${fav.movie.slug}). Triggering notification immediately.`,
        );
        this.eventEmitter.emit(MOVIE_AVAILABLE, {
          movieId: fav.movieId,
          movieTitle: fav.movie.title,
          lang: 'Vietsub',
        } satisfies MovieAvailable);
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
      .update({
        where: { id: record.id },
        data: { ...data, completedAt: new Date(), durationMs: Date.now() - startTime },
      })
      .catch((e: Error) => this.logger.error(`❌ Failed to update ${data.status} log: ${e.message}`));
  }

  /** Lấy lịch sử log của CronJob gần nhất để phục vụ trang Dashboard Admin */
  async getLogs() {
    return this.prisma.cronJobLog.findMany({ orderBy: { startedAt: 'desc' }, take: 50 });
  }

  /** "Tập 12" or "12" -> 12 */
  private parseEpisodeNumber(epStr: string): number {
    const match = epStr.match(/(\d+)/);
    return match ? parseInt(match[1], 10) : 1;
  }
}
