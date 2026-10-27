import { Injectable, Logger, Inject, Optional } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { VIEW_COUNTER, ViewCounterPort, ViewIncrement } from '../../domain/ports/view-counter.port';
import { Redis } from '@upstash/redis';
import { UPSTASH_REDIS_CLIENT } from '@/shared/infrastructure/redis/upstash-redis.module';

@Injectable()
export class MovieViewJob {
  private readonly logger = new Logger(MovieViewJob.name);

  constructor(
    @Inject(VIEW_COUNTER) private readonly viewCounter: ViewCounterPort,
    @Optional() @Inject(UPSTASH_REDIS_CLIENT) private readonly redis?: Redis,
  ) {}

  @Cron(CronExpression.EVERY_5_MINUTES)
  async syncViewsToDatabase() {
    if (!this.redis) {
      this.logger.warn('Redis is not available. Skipping view sync.');
      return;
    }

    this.logger.log('Starting sync of movie views from Redis to Database...');

    try {
      // Find all view keys
      let cursor = '0';
      const keys: string[] = [];

      do {
        // Using scan instead of keys for better performance if possible, but Upstash Redis scan returns [cursor, keys]
        const result = await this.redis.scan(cursor, {
          match: 'movie:views:*',
          count: 100,
        });
        cursor = result[0];
        keys.push(...result[1]);
      } while (cursor !== '0' && cursor !== (0 as any));

      if (keys.length === 0) {
        this.logger.log('No new views to sync.');
        return;
      }

      this.logger.log(`Found ${keys.length} movies with new views to sync.`);

      // Get values for all keys
      const values = await this.redis.mget<string[]>(...keys);

      const entries: ViewIncrement[] = [];
      let totalSynced = 0;

      for (let i = 0; i < keys.length; i++) {
        const count = parseInt(values[i] || '0', 10);
        if (count > 0) {
          entries.push({ movieId: keys[i].replace('movie:views:', ''), count });
          totalSynced += count;
        }
      }

      await this.viewCounter.addViews(entries);

      // Clear the synced keys from Redis
      await this.redis.del(...keys);

      this.logger.log(
        `Successfully synced ${totalSynced} views across ${keys.length} movies.`,
      );
    } catch (error) {
      this.logger.error('Failed to sync movie views:', error);
    }
  }
}
