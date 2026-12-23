import { Injectable, Inject, Logger } from '@nestjs/common';
import { PrismaService } from '@/shared/infrastructure/prisma/prisma.service';
import { UPSTASH_REDIS_CLIENT } from '@/shared/infrastructure/redis/upstash-redis.module';
import { Redis } from '@upstash/redis';

@Injectable()
export class DashboardService {
  private readonly logger = new Logger(DashboardService.name);
  private readonly CACHE_KEY = 'admin:dashboard:overview:stats:v2';
  private readonly CACHE_TTL_SECONDS = 300; // 5 minutes

  constructor(
    private readonly prisma: PrismaService,
    @Inject(UPSTASH_REDIS_CLIENT)
    private readonly redis: Redis,
  ) {}

  async getOverviewStats() {
    try {
      // 1. Try to get from cache first
      const cachedStats = await this.redis.get(this.CACHE_KEY);
      if (cachedStats) {
        this.logger.debug('Returning dashboard stats from cache');
        return cachedStats;
      }
      
      this.logger.log('Calculating dashboard stats from database...');

      // 1. Fetch aggregations
      const [
        totalViewsResult,
        totalMovies,
        totalUsers,
        totalWatchHistory,
        recentUsers,
        recentJobs
      ] = await Promise.all([
        this.prisma.movie.aggregate({
          _sum: { viewCount: true },
        }),
        this.prisma.movie.count(),
        this.prisma.user.count(),
        this.prisma.watchHistory.aggregate({
          _avg: { watchedTime: true },
        }),
        this.prisma.user.findMany({
          orderBy: { createdAt: 'desc' },
          take: 5,
          select: { id: true, name: true, email: true, createdAt: true }
        }),
        (this.prisma as any).cronJobLog?.findMany({
          orderBy: { startedAt: 'desc' },
          take: 5,
        }).catch(() => [])
      ]);

      const totalViews = totalViewsResult._sum.viewCount || 0;
      const averageWatchTimeSec = totalWatchHistory._avg.watchedTime || 0;
      const averageWatchTimeMin = Math.round(averageWatchTimeSec / 60);

      // Lượt xem theo ngày, tháng, năm dựa trên WatchHistory lastWatchedAt
      const now = new Date();
      const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      const startOfYear = new Date(now.getFullYear(), 0, 1);

      const [viewsToday, viewsThisMonth, viewsThisYear] = await Promise.all([
        this.prisma.watchHistory.count({
          where: { lastWatchedAt: { gte: startOfDay } }
        }),
        this.prisma.watchHistory.count({
          where: { lastWatchedAt: { gte: startOfMonth } }
        }),
        this.prisma.watchHistory.count({
          where: { lastWatchedAt: { gte: startOfYear } }
        })
      ]);

      // 3. Format recent activities
      const activities: any[] = [];
      
      for (const u of recentUsers) {
        activities.push({
          user: u.name || u.email?.split('@')[0] || 'Người dùng mới',
          action: 'vừa đăng ký tài khoản',
          time: u.createdAt.toISOString(),
          color: 'bg-blue-500',
          timestamp: u.createdAt.getTime()
        });
      }

      if (recentJobs && recentJobs.length > 0) {
        for (const job of recentJobs) {
          activities.push({
            user: 'Hệ thống',
            action: `vừa hoàn thành ${job.jobName} (${job.status})`,
            time: (job.completedAt || job.startedAt).toISOString(),
            color: job.status === 'SUCCESS' ? 'bg-green-500' : (job.status === 'FAILED' ? 'bg-red-500' : 'bg-yellow-500'),
            timestamp: (job.completedAt || job.startedAt).getTime()
          });
        }
      }

      // Sort activities descending by timestamp and take top 5
      activities.sort((a, b) => b.timestamp - a.timestamp);
      const topActivities = activities.slice(0, 5).map(a => {
        const { timestamp, ...rest } = a;
        return rest;
      });

      const result = {
        stats: [
          { name: 'Tổng lượt xem', value: this.formatNumber(totalViews), change: 'All time', trend: 'up' },
          { name: 'Xem hôm nay', value: this.formatNumber(viewsToday), change: '24h qua', trend: 'up' },
          { name: 'Xem tháng này', value: this.formatNumber(viewsThisMonth), change: '30 ngày', trend: 'up' },
          { name: 'Xem năm nay', value: this.formatNumber(viewsThisYear), change: 'Năm nay', trend: 'up' },
          { name: 'Phim & Series', value: this.formatNumber(totalMovies), change: 'Live', trend: 'up' },
          { name: 'Tổng người dùng', value: this.formatNumber(totalUsers), change: 'Live', trend: 'up' },
          { name: 'Thời gian xem TB', value: `${averageWatchTimeMin}m`, change: 'Live', trend: 'up' },
        ],
        activities: topActivities
      };

      // 4. Save to cache
      await this.redis.set(this.CACHE_KEY, result, { ex: this.CACHE_TTL_SECONDS });

      return result;
    } catch (error: any) {
      this.logger.error(`Error calculating dashboard stats: ${error.message}`, error.stack);
      throw error;
    }
  }

  private formatNumber(num: number): string {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
    return num.toString();
  }
}
