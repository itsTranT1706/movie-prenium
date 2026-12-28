import { Inject, Injectable } from '@nestjs/common';
import { Redis } from '@upstash/redis';
import { UPSTASH_REDIS_CLIENT } from '@/shared/infrastructure/redis/upstash-redis.module';
import { Timeline, TimelineStorePort } from '../../domain';

const KEEP_SEC = 86_400;
const keyOf = (roomId: string) => `room:state:${roomId}`;

@Injectable()
export class RedisTimelineStore implements TimelineStorePort {
  constructor(@Inject(UPSTASH_REDIS_CLIENT) private readonly redis: Redis) {}

  async save(timelines: Map<string, Timeline>): Promise<void> {
    const pipeline = this.redis.pipeline();
    for (const [roomId, timeline] of timelines) pipeline.set(keyOf(roomId), timeline, { ex: KEEP_SEC });
    await pipeline.exec();
  }

  find(roomId: string): Promise<Timeline | null> {
    return this.redis.get<Timeline>(keyOf(roomId));
  }

  async delete(roomId: string): Promise<void> {
    await this.redis.del(keyOf(roomId));
  }
}
