import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/shared/infrastructure/prisma';
import { JobRun, NewUser, OverviewRepositoryPort, Totals } from '../../domain';

@Injectable()
export class PrismaOverviewRepository implements OverviewRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  async totals(): Promise<Totals> {
    const [views, movies, users, watched] = await Promise.all([
      this.prisma.movie.aggregate({ _sum: { viewCount: true } }),
      this.prisma.movie.count(),
      this.prisma.user.count(),
      this.prisma.watchHistory.aggregate({ _avg: { watchedTime: true } }),
    ]);
    return {
      views: views._sum.viewCount ?? 0,
      movies,
      users,
      averageWatchSeconds: watched._avg.watchedTime ?? 0,
    };
  }

  countWatchedSince(since: Date): Promise<number> {
    return this.prisma.watchHistory.count({ where: { lastWatchedAt: { gte: since } } });
  }

  newestUsers(take: number): Promise<NewUser[]> {
    return this.prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
      take,
      select: { name: true, email: true, createdAt: true },
    });
  }

  latestJobs(take: number): Promise<JobRun[]> {
    return this.prisma.cronJobLog.findMany({
      orderBy: { startedAt: 'desc' },
      take,
      select: { jobName: true, status: true, startedAt: true, completedAt: true },
    });
  }
}
