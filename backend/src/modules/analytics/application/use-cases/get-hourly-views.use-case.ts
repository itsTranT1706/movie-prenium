import { Inject, Injectable } from '@nestjs/common';
import { CACHE, CachePort } from '@/shared/ports';
import {
  DAY_MS,
  parseVnDate,
  startOfVnDay,
  VIEW_STATISTICS_REPOSITORY,
  ViewStatisticsRepositoryPort,
  vnDate,
} from '../../domain';

const CACHE_SEC = 300;

/** Views per hour of one Vietnam day (today by default). */
@Injectable()
export class GetHourlyViewsUseCase {
  constructor(
    @Inject(VIEW_STATISTICS_REPOSITORY) private readonly statistics: ViewStatisticsRepositoryPort,
    @Inject(CACHE) private readonly cache: CachePort,
  ) {}

  execute(date?: string) {
    const from = date ? parseVnDate(date) : startOfVnDay(Date.now());
    const day = vnDate(from);
    return this.cache.remember(`admin:analytics:hourly:${day}`, CACHE_SEC, async () => {
      const collectingSince = (await this.statistics.firstViewAt())?.toISOString() ?? null;
      const views = await this.statistics.viewsPerHour({ from, to: from + DAY_MS });
      return {
        date: day,
        collectingSince,
        hours: Array.from({ length: 24 }, (_, hour) => ({ hour, views: views.get(hour) ?? 0 })),
      };
    });
  }
}
