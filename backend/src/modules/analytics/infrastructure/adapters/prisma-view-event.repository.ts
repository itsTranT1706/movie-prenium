import { Injectable, Logger } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '@/shared/infrastructure/prisma/prisma.service';
import { View, ViewEventRepositoryPort, ViewProgress } from '../../domain';

@Injectable()
export class PrismaViewEventRepository implements ViewEventRepositoryPort {
  private readonly logger = new Logger(PrismaViewEventRepository.name);

  constructor(private readonly prisma: PrismaService) {}

  async record(view: View): Promise<void> {
    try {
      await this.prisma.viewEvent.create({ data: view });
    } catch (error) {
      this.logger.warn(`Could not record a view: ${(error as Error).message}`);
    }
  }

  async updateProgress(items: ViewProgress[]): Promise<void> {
    const rows = items.filter((i) => Number.isFinite(i.watchedTime) && Number.isFinite(i.duration) && i.duration > 0);
    if (rows.length === 0) return;
    const values = rows.map(
      (i) =>
        Prisma.sql`(${i.userId}::text, ${i.movieId}::text, ${i.episodeNumber}::int, ${Math.round(i.watchedTime)}::int, ${Math.round(i.duration)}::int)`,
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
    } catch (error) {
      this.logger.warn(`Could not update view progress: ${(error as Error).message}`);
    }
  }

  async deleteOlderThan(before: Date): Promise<number> {
    return (await this.prisma.viewEvent.deleteMany({ where: { createdAt: { lt: before } } })).count;
  }
}
