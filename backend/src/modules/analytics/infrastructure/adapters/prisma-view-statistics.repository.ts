import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '@/shared/infrastructure/prisma';
import { Period, TopMovie, Totals, ViewStatisticsRepositoryPort } from '../../domain';

/** view_events."createdAt" is stored in UTC; days and hours are those of Vietnam (UTC+7 all year). */
const LOCAL_TIME = Prisma.sql`(v."createdAt" + interval '7 hours')`;
const between = ({ from, to }: Period) =>
  Prisma.sql`v."createdAt" >= to_timestamp(${from / 1000}::float8) AT TIME ZONE 'UTC' AND v."createdAt" < to_timestamp(${to / 1000}::float8) AT TIME ZONE 'UTC'`;

@Injectable()
export class PrismaViewStatisticsRepository implements ViewStatisticsRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  async firstViewAt(): Promise<Date | null> {
    const first = await this.prisma.viewEvent.findFirst({ orderBy: { createdAt: 'asc' }, select: { createdAt: true } });
    return first?.createdAt ?? null;
  }

  async totals(period: Period): Promise<Totals> {
    const [row] = await this.prisma.$queryRaw<{ views: number; viewers: number; avg: number | null }[]>`
      SELECT count(*)::int AS views, count(DISTINCT v."userId")::int AS viewers,
             (avg(v."watchedSeconds") FILTER (WHERE v."durationSeconds" > 0))::float8 AS avg
      FROM public.view_events v WHERE ${between(period)}`;
    // Returning viewer: watched on two different days at most 7 days apart.
    const [back] = await this.prisma.$queryRaw<{ returning: number }[]>`
      SELECT count(DISTINCT d."userId")::int AS returning FROM (
        SELECT u."userId", u.day - lag(u.day) OVER (PARTITION BY u."userId" ORDER BY u.day) AS gap
        FROM (SELECT DISTINCT v."userId", ${LOCAL_TIME}::date AS day FROM public.view_events v WHERE ${between(period)}) u
      ) d WHERE d.gap <= 7`;
    return {
      views: row.views,
      viewers: row.viewers,
      avgWatchedSeconds: row.avg,
      returningRate: row.viewers > 0 ? (back.returning / row.viewers) * 100 : null,
    };
  }

  async viewsPerDay(period: Period): Promise<Map<string, number>> {
    const rows = await this.prisma.$queryRaw<{ day: string; views: number }[]>`
      SELECT to_char(${LOCAL_TIME}, 'YYYY-MM-DD') AS day, count(*)::int AS views
      FROM public.view_events v WHERE ${between(period)} GROUP BY 1`;
    return new Map(rows.map((r) => [r.day, r.views]));
  }

  async viewsPerHour(period: Period): Promise<Map<number, number>> {
    const rows = await this.prisma.$queryRaw<{ hour: number; views: number }[]>`
      SELECT extract(hour FROM ${LOCAL_TIME})::int AS hour, count(*)::int AS views
      FROM public.view_events v WHERE ${between(period)} GROUP BY 1`;
    return new Map(rows.map((r) => [r.hour, r.views]));
  }

  topMovies(period: Period, limit: number): Promise<TopMovie[]> {
    return this.prisma.$queryRaw<TopMovie[]>`
      SELECT m.id, m.title, m."mediaType"::text AS "mediaType", count(*)::int AS views,
             (sum(v."watchedSeconds") / 3600.0)::float8 AS hours,
             (avg(LEAST(1.0, v."watchedSeconds"::float8 / v."durationSeconds")) FILTER (WHERE v."durationSeconds" > 0) * 100)::float8 AS completion
      FROM public.view_events v JOIN public.movies m ON m.id = v."movieId"
      WHERE ${between(period)} GROUP BY m.id ORDER BY views DESC, m.title LIMIT ${limit}`;
  }

  viewsPerGenre(period: Period): Promise<{ name: string; views: number }[]> {
    return this.prisma.$queryRaw<{ name: string; views: number }[]>`
      SELECT g.name, count(*)::int AS views
      FROM public.view_events v JOIN public.movies m ON m.id = v."movieId" CROSS JOIN LATERAL unnest(m.genres) AS g(name)
      WHERE ${between(period)} GROUP BY g.name ORDER BY views DESC, g.name`;
  }

  viewsPerPlatform(period: Period): Promise<{ platform: string; views: number }[]> {
    return this.prisma.$queryRaw<{ platform: string; views: number }[]>`
      SELECT v.platform, count(*)::int AS views FROM public.view_events v
      WHERE ${between(period)} GROUP BY v.platform ORDER BY views DESC`;
  }
}
