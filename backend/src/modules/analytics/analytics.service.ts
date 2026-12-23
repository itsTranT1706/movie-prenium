import { Inject, Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { Redis } from '@upstash/redis';
import { PrismaService } from '@/shared/infrastructure/prisma/prisma.service';
import { UPSTASH_REDIS_CLIENT } from '@/shared/infrastructure/redis/upstash-redis.module';

export const ANALYTICS_RANGES = [7, 30, 90] as const;
export type AnalyticsRange = (typeof ANALYTICS_RANGES)[number];

const DAY_MS = 86_400_000;
/** Vietnam is UTC+7 all year. view_events."createdAt" is stored in UTC. */
const VN_OFFSET_MS = 7 * 3_600_000;
const CACHE_SECONDS = 300;
const TOP_MOVIES = 12;
const TOP_GENRES = 5;

const LOCAL_TIME = Prisma.sql`(v."createdAt" + interval '7 hours')`;
const between = (from: number, to: number) =>
  Prisma.sql`v."createdAt" >= to_timestamp(${from / 1000}::float8) AT TIME ZONE 'UTC' AND v."createdAt" < to_timestamp(${to / 1000}::float8) AT TIME ZONE 'UTC'`;

/** Start (epoch ms) of the Vietnam day containing `at`. */
export function startOfVnDay(at: number): number {
  return Math.floor((at + VN_OFFSET_MS) / DAY_MS) * DAY_MS - VN_OFFSET_MS;
}
export const vnDate = (at: number) => new Date(at + VN_OFFSET_MS).toISOString().slice(0, 10);

const percentChange = (now: number, before: number) => (before > 0 ? ((now - before) / before) * 100 : null);

interface Totals { views: number; viewers: number; avgWatchedSeconds: number | null; returningRate: number | null }

@Injectable()
export class AnalyticsService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(UPSTASH_REDIS_CLIENT) private readonly redis: Redis,
  ) {}

  async getReport(range: AnalyticsRange) {
    return this.cached(`admin:analytics:report:${range}`, () => this.buildReport(range));
  }

  /** Views per hour of one Vietnam day (today by default). */
  async getHourly(date?: string) {
    const from = date ? Date.parse(`${date}T00:00:00Z`) - VN_OFFSET_MS : startOfVnDay(Date.now());
    const day = vnDate(from);
    return this.cached(`admin:analytics:hourly:${day}`, async () => ({
      date: day,
      collectingSince: await this.collectingSince(),
      hours: await this.viewsPerHour(from, from + DAY_MS),
    }));
  }

  private async buildReport(range: AnalyticsRange) {
    const to = startOfVnDay(Date.now()) + DAY_MS;
    const from = to - range * DAY_MS;
    const previousFrom = from - range * DAY_MS;

    // Sequential on purpose: the connection pool is small and shared with the public API.
    const collectingSince = await this.collectingSince();
    const now = await this.totals(from, to);
    // A comparison only makes sense when the whole previous period was recorded.
    const hasPrevious = collectingSince !== null && Date.parse(collectingSince) < previousFrom + DAY_MS;
    const before = hasPrevious ? await this.totals(previousFrom, from) : null;
    const perDay = await this.viewsPerDay(hasPrevious ? previousFrom : from, to);
    const hours = await this.viewsPerHour(from, to);
    const topMovies = await this.topMovies(from, to);
    const genres = await this.genres(from, to);
    const platforms = await this.platforms(from, to);

    const recordedFrom = collectingSince ? Math.max(from, startOfVnDay(Date.parse(collectingSince))) : from;
    const recordedDays = Math.max(1, Math.round((to - recordedFrom) / DAY_MS));
    return {
      range,
      collectingSince,
      kpis: {
        views: { value: now.views, change: before && percentChange(now.views, before.views) },
        viewers: { value: now.viewers, change: before && percentChange(now.viewers, before.viewers) },
        avgWatchedSeconds: {
          value: now.avgWatchedSeconds,
          change: before && now.avgWatchedSeconds !== null ? percentChange(now.avgWatchedSeconds, before.avgWatchedSeconds ?? 0) : null,
        },
        returningRate: {
          value: now.returningRate,
          change: before && now.returningRate !== null ? percentChange(now.returningRate, before.returningRate ?? 0) : null,
        },
      },
      daily: Array.from({ length: range }, (_, i) => {
        const at = from + i * DAY_MS;
        return {
          date: vnDate(at),
          views: perDay.get(vnDate(at)) ?? 0,
          previous: hasPrevious ? (perDay.get(vnDate(at - range * DAY_MS)) ?? 0) : null,
        };
      }),
      hourly: hours.map((h) => ({ hour: h.hour, views: Math.round((h.views / recordedDays) * 10) / 10 })),
      topMovies,
      genres,
      platforms,
    };
  }

  private async collectingSince(): Promise<string | null> {
    const first = await this.prisma.viewEvent.findFirst({ orderBy: { createdAt: 'asc' }, select: { createdAt: true } });
    return first ? first.createdAt.toISOString() : null;
  }

  private async totals(from: number, to: number): Promise<Totals> {
    const [row] = await this.prisma.$queryRaw<{ views: number; viewers: number; avg: number | null }[]>`
      SELECT count(*)::int AS views, count(DISTINCT v."userId")::int AS viewers,
             (avg(v."watchedSeconds") FILTER (WHERE v."durationSeconds" > 0))::float8 AS avg
      FROM public.view_events v WHERE ${between(from, to)}`;
    // Returning viewer: watched on two different days at most 7 days apart.
    const [back] = await this.prisma.$queryRaw<{ returning: number }[]>`
      SELECT count(DISTINCT d."userId")::int AS returning FROM (
        SELECT u."userId", u.day - lag(u.day) OVER (PARTITION BY u."userId" ORDER BY u.day) AS gap
        FROM (SELECT DISTINCT v."userId", ${LOCAL_TIME}::date AS day FROM public.view_events v WHERE ${between(from, to)}) u
      ) d WHERE d.gap <= 7`;
    return {
      views: row.views,
      viewers: row.viewers,
      avgWatchedSeconds: row.avg,
      returningRate: row.viewers > 0 ? (back.returning / row.viewers) * 100 : null,
    };
  }

  private async viewsPerDay(from: number, to: number): Promise<Map<string, number>> {
    const rows = await this.prisma.$queryRaw<{ day: string; views: number }[]>`
      SELECT to_char(${LOCAL_TIME}, 'YYYY-MM-DD') AS day, count(*)::int AS views
      FROM public.view_events v WHERE ${between(from, to)} GROUP BY 1`;
    return new Map(rows.map((r) => [r.day, r.views]));
  }

  private async viewsPerHour(from: number, to: number): Promise<{ hour: number; views: number }[]> {
    const rows = await this.prisma.$queryRaw<{ hour: number; views: number }[]>`
      SELECT extract(hour FROM ${LOCAL_TIME})::int AS hour, count(*)::int AS views
      FROM public.view_events v WHERE ${between(from, to)} GROUP BY 1`;
    const byHour = new Map(rows.map((r) => [r.hour, r.views]));
    return Array.from({ length: 24 }, (_, hour) => ({ hour, views: byHour.get(hour) ?? 0 }));
  }

  private async topMovies(from: number, to: number) {
    return this.prisma.$queryRaw<
      { id: string; title: string; mediaType: string; views: number; hours: number; completion: number | null }[]
    >`
      SELECT m.id, m.title, m."mediaType"::text AS "mediaType", count(*)::int AS views,
             (sum(v."watchedSeconds") / 3600.0)::float8 AS hours,
             (avg(LEAST(1.0, v."watchedSeconds"::float8 / v."durationSeconds")) FILTER (WHERE v."durationSeconds" > 0) * 100)::float8 AS completion
      FROM public.view_events v JOIN public.movies m ON m.id = v."movieId"
      WHERE ${between(from, to)} GROUP BY m.id ORDER BY views DESC, m.title LIMIT ${TOP_MOVIES}`;
  }

  /** A view of a movie with three genres counts once for each of them. */
  private async genres(from: number, to: number) {
    const rows = await this.prisma.$queryRaw<{ name: string; views: number }[]>`
      SELECT g.name, count(*)::int AS views
      FROM public.view_events v JOIN public.movies m ON m.id = v."movieId" CROSS JOIN LATERAL unnest(m.genres) AS g(name)
      WHERE ${between(from, to)} GROUP BY g.name ORDER BY views DESC, g.name`;
    const total = rows.reduce((sum, r) => sum + r.views, 0);
    const top = rows.slice(0, TOP_GENRES).map((r) => ({ name: r.name, share: (r.views / total) * 100 }));
    const rest = rows.slice(TOP_GENRES).reduce((sum, r) => sum + r.views, 0);
    return rest > 0 ? [...top, { name: 'Khác', share: (rest / total) * 100 }] : top;
  }

  private async platforms(from: number, to: number) {
    const rows = await this.prisma.$queryRaw<{ platform: string; views: number }[]>`
      SELECT v.platform, count(*)::int AS views FROM public.view_events v
      WHERE ${between(from, to)} GROUP BY v.platform ORDER BY views DESC`;
    const total = rows.reduce((sum, r) => sum + r.views, 0);
    return rows.map((r) => ({ platform: r.platform, share: (r.views / total) * 100 }));
  }

  private async cached<T>(key: string, build: () => Promise<T>): Promise<T> {
    const hit = await this.redis.get<T>(key).catch(() => null);
    if (hit) return hit;
    const value = await build();
    await this.redis.set(key, value as any, { ex: CACHE_SECONDS }).catch(() => undefined);
    return value;
  }
}
