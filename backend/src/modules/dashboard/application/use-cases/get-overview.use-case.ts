import { Inject, Injectable } from '@nestjs/common';
import { parseVnDate, startOfVnDay, vnDate } from '@/modules/analytics/domain';
import { CACHE, CachePort } from '@/shared/ports';
import { JobRun, NewUser, OVERVIEW_REPOSITORY, OverviewRepositoryPort } from '../../domain';

const CACHE_SEC = 300;
const ACTIVITIES = 5;
const JOB_COLORS: Record<string, string> = { SUCCESS: 'bg-green-500', FAILED: 'bg-red-500' };

/** The numbers and the latest events on the first admin page. */
@Injectable()
export class GetOverviewUseCase {
  constructor(
    @Inject(OVERVIEW_REPOSITORY) private readonly overview: OverviewRepositoryPort,
    @Inject(CACHE) private readonly cache: CachePort,
  ) {}

  execute() {
    return this.cache.remember('admin:dashboard:overview:stats:v2', CACHE_SEC, () => this.build());
  }

  private async build() {
    const today = vnDate(Date.now());
    const [totals, viewsToday, viewsThisMonth, viewsThisYear, users, jobs] = await Promise.all([
      this.overview.totals(),
      this.overview.countWatchedSince(new Date(startOfVnDay(Date.now()))),
      this.overview.countWatchedSince(new Date(parseVnDate(`${today.slice(0, 7)}-01`))),
      this.overview.countWatchedSince(new Date(parseVnDate(`${today.slice(0, 4)}-01-01`))),
      this.overview.newestUsers(ACTIVITIES),
      this.overview.latestJobs(ACTIVITIES),
    ]);
    const stat = (name: string, value: string, change: string) => ({ name, value, change, trend: 'up' });
    return {
      stats: [
        stat('Tổng lượt xem', short(totals.views), 'All time'),
        stat('Xem hôm nay', short(viewsToday), '24h qua'),
        stat('Xem tháng này', short(viewsThisMonth), '30 ngày'),
        stat('Xem năm nay', short(viewsThisYear), 'Năm nay'),
        stat('Phim & Series', short(totals.movies), 'Live'),
        stat('Tổng người dùng', short(totals.users), 'Live'),
        stat('Thời gian xem TB', `${Math.round(totals.averageWatchSeconds / 60)}m`, 'Live'),
      ],
      activities: [...users.map(signedUp), ...jobs.map(finished)]
        .sort((a, b) => b.at.getTime() - a.at.getTime())
        .slice(0, ACTIVITIES)
        .map(({ at, ...activity }) => ({ ...activity, time: at.toISOString() })),
    };
  }
}

const signedUp = ({ name, email, createdAt }: NewUser) => ({
  user: name || email?.split('@')[0] || 'Người dùng mới',
  action: 'vừa đăng ký tài khoản',
  color: 'bg-blue-500',
  at: createdAt,
});

const finished = ({ jobName, status, startedAt, completedAt }: JobRun) => ({
  user: 'Hệ thống',
  action: `vừa hoàn thành ${jobName} (${status})`,
  color: JOB_COLORS[status] ?? 'bg-yellow-500',
  at: completedAt ?? startedAt,
});

function short(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1000) return `${(value / 1000).toFixed(1)}K`;
  return String(value);
}
