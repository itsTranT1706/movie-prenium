import { Inject, Injectable } from '@nestjs/common';
import { WATCH_HISTORY_REPOSITORY, WatchHistoryRepository } from '../../domain';
import { UPSTASH_REDIS_CLIENT } from '@/shared/infrastructure/redis/upstash-redis.module';
import { Redis } from '@upstash/redis';

@Injectable()
export class GetContinueWatchingUseCase {
  constructor(
    @Inject(WATCH_HISTORY_REPOSITORY)
    private readonly repository: WatchHistoryRepository,
    @Inject(UPSTASH_REDIS_CLIENT)
    private readonly redis: Redis,
  ) {}

  async execute(userId: string, limit = 20) {
    // 1. Fetch from PostgreSQL
    const watchList = await this.repository.getContinueWatching(userId, limit);
    if (!watchList || watchList.length === 0) {
      return [];
    }

    // 2. Build progress keys for Redis lookup
    const redisKeys = watchList.map((item) => {
      // Use the same standardization as the controller: (val !== null && val !== undefined) ? val : 0
      const epNum =
        item.episodeNumber !== null && item.episodeNumber !== undefined
          ? item.episodeNumber
          : 0;
      return `user:progress:${userId}:${item.movie.id}:${epNum}`;
    });

    try {
      if (redisKeys.length === 0) return watchList;

      // 3. Batch fetch from Upstash Redis using MGET
      const cachedValues = await this.redis.mget<any[]>(...redisKeys);

      if (!cachedValues || !Array.isArray(cachedValues)) return watchList;

      // 4. Merge cached data (if exists) into db results
      return watchList.map((item, index) => {
        const cached = cachedValues[index];
        if (cached) {
          let data: any = cached;
          if (typeof cached === 'string') {
            try {
              data = JSON.parse(cached);
            } catch {
              data = null;
            }
          }

          if (data && typeof data === 'object') {
            return {
              ...item,
              watchedTime:
                typeof data.watchedTime === 'number'
                  ? data.watchedTime
                  : item.watchedTime,
              duration:
                typeof data.duration === 'number'
                  ? data.duration
                  : item.duration,
              lastWatchedAt: data.lastWatchedAt
                ? new Date(data.lastWatchedAt)
                : item.lastWatchedAt,
              serverName: data.serverName || item.serverName,
              serverDisplayName:
                data.serverDisplayName || item.serverDisplayName,
            };
          }
        }
        return item;
      });
    } catch (error) {
      // Return the fallback DB values if Redis fetch fails to ensure resilience
      return watchList;
    }
  }
}
