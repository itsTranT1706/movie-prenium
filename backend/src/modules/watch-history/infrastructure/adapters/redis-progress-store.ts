import { Inject, Injectable } from '@nestjs/common';
import { Redis } from '@upstash/redis';
import { UPSTASH_REDIS_CLIENT } from '@/shared/infrastructure/redis/upstash-redis.module';
import { Progress, ProgressStorePort, WatchedEpisode } from '../../domain';

/** Keys whose progress has not reached the database. */
const DIRTY = 'user:progress:dirty';
/** The part of DIRTY that is being written now, or was when a run failed. */
const FLUSHING = 'user:progress:flushing';
const LOCK = 'cron:flush:lock';
const LOCK_SEC = 50;
const KEEP_SEC = 7 * 86_400;
const BATCH = 100;

const keyOf = (episode: WatchedEpisode) =>
  `user:progress:${episode.userId}:${episode.movieId}:${episode.episodeNumber ?? 0}`;

@Injectable()
export class RedisProgressStore implements ProgressStorePort {
  constructor(@Inject(UPSTASH_REDIS_CLIENT) private readonly redis: Redis) {}

  async save(progress: Progress, { stored }: { stored: boolean }): Promise<void> {
    const key = keyOf(progress);
    await this.redis.set(key, progress, { ex: KEEP_SEC });
    await (stored ? this.redis.srem(DIRTY, key) : this.redis.sadd(DIRTY, key));
  }

  async find(episodes: WatchedEpisode[]): Promise<(Progress | null)[]> {
    if (!episodes.length) return [];
    try {
      return await this.redis.mget<(Progress | null)[]>(...episodes.map(keyOf));
    } catch {
      return episodes.map(() => null);
    }
  }

  async forget(episode: WatchedEpisode): Promise<void> {
    const key = keyOf(episode);
    await this.redis.del(key);
    await this.redis.srem(DIRTY, key);
  }

  async drain(write: (batch: Progress[]) => Promise<void>): Promise<void> {
    // The lock ends by itself should this process die.
    if (!(await this.redis.set(LOCK, '1', { nx: true, ex: LOCK_SEC }))) return;
    try {
      // Joined with whatever a failed run left behind, in one step, so nothing is dropped on the way.
      const transaction = this.redis.multi();
      transaction.sunionstore(FLUSHING, FLUSHING, DIRTY);
      transaction.del(DIRTY);
      await transaction.exec();
      for (;;) {
        const keys = (await this.redis.srandmember<string[]>(FLUSHING, BATCH)) ?? [];
        if (!keys.length) break;
        const values = await this.redis.mget<(Progress | null)[]>(...keys);
        await write(values.filter((v): v is Progress => !!v?.userId && !!v.movieId));
        await this.redis.srem(FLUSHING, ...keys);
      }
    } finally {
      await this.redis.del(LOCK);
    }
  }
}
