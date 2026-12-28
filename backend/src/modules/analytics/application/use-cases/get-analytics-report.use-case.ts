import { Inject, Injectable } from '@nestjs/common';
import { CACHE, CachePort } from '@/shared/ports';
import {
  AnalyticsRange,
  DAY_MS,
  startOfVnDay,
  Totals,
  VIEW_STATISTICS_REPOSITORY,
  ViewStatisticsRepositoryPort,
  vnDate,
} from '../../domain';

const CACHE_SEC = 300;
const TOP_MOVIES = 12;
const TOP_GENRES = 5;

/** In percent; null when there is nothing to compare with. */
const change = (now: number | null, before: number | null | undefined) =>
  now !== null && before ? ((now - before) / before) * 100 : null;

@Injectable()
export class GetAnalyticsReportUseCase {
  constructor(
    @Inject(VIEW_STATISTICS_REPOSITORY) private readonly statistics: ViewStatisticsRepositoryPort,
    @Inject(CACHE) private readonly cache: CachePort,
  ) {}

  execute(range: AnalyticsRange) {
    return this.cache.remember(`admin:analytics:report:${range}`, CACHE_SEC, () => this.build(range));
  }

  private async build(range: AnalyticsRange) {
    const to = startOfVnDay(Date.now()) + DAY_MS;
    const from = to - range * DAY_MS;
    const period = { from, to };
    const previous = { from: from - range * DAY_MS, to: from };

    // One after the other on purpose: the connection pool is small and shared with the public API.
    const firstView = (await this.statistics.firstViewAt())?.getTime() ?? null;
    const now = await this.statistics.totals(period);
    // A comparison only makes sense when the whole previous period was recorded.
    const hasPrevious = firstView !== null && firstView < previous.from + DAY_MS;
    const before = hasPrevious ? await this.statistics.totals(previous) : null;
    const perDay = await this.statistics.viewsPerDay({ from: hasPrevious ? previous.from : from, to });
    const perHour = await this.statistics.viewsPerHour(period);
    const topMovies = await this.statistics.topMovies(period, TOP_MOVIES);
    const genres = await this.statistics.viewsPerGenre(period);
    const platforms = await this.statistics.viewsPerPlatform(period);

    const recordedFrom = firstView === null ? from : Math.max(from, startOfVnDay(firstView));
    const recordedDays = Math.max(1, Math.round((to - recordedFrom) / DAY_MS));
    const kpi = (key: keyof Totals) => ({ value: now[key], change: change(now[key], before?.[key]) });
    return {
      range,
      collectingSince: firstView === null ? null : new Date(firstView).toISOString(),
      kpis: {
        views: kpi('views'),
        viewers: kpi('viewers'),
        avgWatchedSeconds: kpi('avgWatchedSeconds'),
        returningRate: kpi('returningRate'),
      },
      daily: Array.from({ length: range }, (_, i) => {
        const at = from + i * DAY_MS;
        return {
          date: vnDate(at),
          views: perDay.get(vnDate(at)) ?? 0,
          previous: hasPrevious ? (perDay.get(vnDate(at - range * DAY_MS)) ?? 0) : null,
        };
      }),
      hourly: Array.from({ length: 24 }, (_, hour) => ({
        hour,
        views: Math.round(((perHour.get(hour) ?? 0) / recordedDays) * 10) / 10,
      })),
      topMovies,
      genres: topGenres(genres),
      platforms: shares(platforms).map(({ platform, share }) => ({ platform, share })),
    };
  }
}

function shares<T extends { views: number }>(rows: T[]): (T & { share: number })[] {
  const total = rows.reduce((sum, row) => sum + row.views, 0);
  return rows.map((row) => ({ ...row, share: (row.views / total) * 100 }));
}

/** The first few by name, the others as one. */
function topGenres(rows: { name: string; views: number }[]) {
  const all = shares(rows).map(({ name, share }) => ({ name, share }));
  const rest = all.slice(TOP_GENRES).reduce((sum, { share }) => sum + share, 0);
  return rest > 0 ? [...all.slice(0, TOP_GENRES), { name: 'Khác', share: rest }] : all;
}
