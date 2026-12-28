import { Inject, Injectable, Logger } from '@nestjs/common';
import { Redis } from '@upstash/redis';
import dayjs from 'dayjs';
import isoWeek from 'dayjs/plugin/isoWeek';
import { UPSTASH_REDIS_CLIENT } from '@/shared/infrastructure/redis/upstash-redis.module';
import { LeaderboardsPort, TopTimeframe, ViewIncrement } from '../../domain';

dayjs.extend(isoWeek);

const DAY = 86_400;
/** How long each board is kept, in seconds. */
const BOARDS: Record<TopTimeframe, { format: string; ttl: number }> = {
  daily: { format: 'YYYY-MM-DD', ttl: 7 * DAY },
  weekly: { format: 'YYYY-[W]WW', ttl: 28 * DAY },
  monthly: { format: 'YYYY-MM', ttl: 84 * DAY },
};
const boardKey = (name: TopTimeframe, now = dayjs()) => `leaderboard:${name}:${now.format(BOARDS[name].format)}`;

const VIEWS = 'movie:views:';
const PAGE = 100;

@Injectable()
export class RedisLeaderboards implements LeaderboardsPort {
  private readonly logger = new Logger(RedisLeaderboards.name);

  constructor(@Inject(UPSTASH_REDIS_CLIENT) private readonly redis: Redis) {}

  async countView(movieId: string): Promise<void> {
    try {
      const now = dayjs();
      const pipeline = this.redis.pipeline();
      pipeline.incr(VIEWS + movieId);
      for (const name of Object.keys(BOARDS) as TopTimeframe[]) {
        const key = boardKey(name, now);
        pipeline.zincrby(key, 1, movieId);
        pipeline.expire(key, BOARDS[name].ttl);
      }
      await pipeline.exec();
    } catch (error) {
      this.logger.warn(`Could not count a view of ${movieId}: ${(error as Error).message}`);
    }
  }

  top(timeframe: TopTimeframe, limit: number): Promise<string[]> {
    return this.redis.zrange<string[]>(boardKey(timeframe), 0, limit - 1, { rev: true });
  }

  async drainViews(store: (views: ViewIncrement[]) => Promise<void>): Promise<void> {
    let cursor = '0';
    do {
      const [next, keys] = await this.redis.scan(cursor, { match: `${VIEWS}*`, count: PAGE });
      if (keys.length) await this.drain(keys, store);
      cursor = String(next);
    } while (cursor !== '0');
  }

  private async drain(keys: string[], store: (views: ViewIncrement[]) => Promise<void>): Promise<void> {
    // Read and removed in one step, so no view falls between the two.
    const pipeline = this.redis.pipeline();
    for (const key of keys) pipeline.getdel(key);
    const counts = await pipeline.exec<(number | string | null)[]>();
    const views = keys.flatMap((key, i) => {
      const count = Number(counts[i]);
      return count > 0 ? [{ movieId: key.slice(VIEWS.length), count }] : [];
    });
    if (!views.length) return;
    try {
      await store(views);
    } catch (error) {
      const back = this.redis.pipeline();
      for (const { movieId, count } of views) back.incrby(VIEWS + movieId, count);
      await back.exec();
      throw error;
    }
  }
}
