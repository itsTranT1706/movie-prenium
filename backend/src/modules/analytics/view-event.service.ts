import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { Prisma } from '@prisma/client';
import { PrismaService } from '@/shared/infrastructure/prisma/prisma.service';
import { ClientPlatform } from './client-platform';

/** The 90-day range is compared with the 90 days before it, so 180 full days plus a margin are needed. */
export const VIEW_EVENT_RETENTION_DAYS = 185;

export interface ViewProgress {
  userId: string;
  movieId: string;
  episodeNumber: number | null;
  watchedTime: number;
  duration: number;
}

/** Writes view_events. Statistics must never break playback, so failures are logged and swallowed. */
@Injectable()
export class ViewEventService {
  private readonly logger = new Logger(ViewEventService.name);

  constructor(private readonly prisma: PrismaService) {}

  async record(view: { userId: string; movieId: string; episodeNumber: number | null; platform: ClientPlatform }): Promise<void> {
    try {
      await this.prisma.viewEvent.create({ data: view });
    } catch (error: any) {
      this.logger.warn(`Could not record a view: ${error.message}`);
    }
  }

  /** Raises the watched time of the latest view of each user + movie + episode. Unknown views are ignored. */
  async updateProgress(items: ViewProgress[]): Promise<void> {
    const rows = items.filter((i) => Number.isFinite(i.watchedTime) && Number.isFinite(i.duration) && i.duration > 0);
    if (rows.length === 0) return;
    const values = rows.map(
      (i) =>
        Prisma.sql`(${i.userId}::text, ${i.movieId}::text, ${i.episodeNumber ?? null}::int, ${Math.round(i.watchedTime)}::int, ${Math.round(i.duration)}::int)`,
    );
    try {
      await this.prisma.$executeRaw`
        WITH progress("userId", "movieId", "episodeNumber", watched, duration) AS (VALUES ${Prisma.join(values)}),
        target AS (
          SELECT latest.id, p.watched, p.duration
          FROM progress p
          CROSS JOIN LATERAL (
            SELECT e.id FROM public.view_events e
            WHERE e."userId" = p."userId" AND e."movieId" = p."movieId"
              AND e."episodeNumber" IS NOT DISTINCT FROM p."episodeNumber"
            ORDER BY e."createdAt" DESC LIMIT 1
          ) latest
        )
        UPDATE public.view_events v
        SET "watchedSeconds" = GREATEST(v."watchedSeconds", t.watched), "durationSeconds" = t.duration
        FROM target t WHERE v.id = t.id`;
    } catch (error: any) {
      this.logger.warn(`Could not update view progress: ${error.message}`);
    }
  }

  @Cron('30 3 * * *', { timeZone: 'Asia/Ho_Chi_Minh' })
  async purgeOld(): Promise<void> {
    try {
      const before = new Date(Date.now() - VIEW_EVENT_RETENTION_DAYS * 86_400_000);
      const { count } = await this.prisma.viewEvent.deleteMany({ where: { createdAt: { lt: before } } });
      if (count > 0) this.logger.log(`Removed ${count} view events older than ${VIEW_EVENT_RETENTION_DAYS} days`);
    } catch (error: any) {
      this.logger.warn(`Could not purge old view events: ${error.message}`);
    }
  }
}
