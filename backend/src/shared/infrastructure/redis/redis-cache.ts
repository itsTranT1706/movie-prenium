import { Inject, Injectable } from '@nestjs/common';
import { Redis } from '@upstash/redis';
import type { CachePort } from '@/shared/ports';
import { UPSTASH_REDIS_CLIENT } from './upstash-redis.token';

@Injectable()
export class RedisCache implements CachePort {
  constructor(@Inject(UPSTASH_REDIS_CLIENT) private readonly redis: Redis) {}

  async remember<T>(key: string, ttlSec: number, load: () => Promise<T>): Promise<T> {
    const stored = await this.redis.get<T>(key).catch(() => null);
    if (stored !== null) return stored;
    const value = await load();
    await this.redis.set(key, value, { ex: ttlSec }).catch(() => undefined);
    return value;
  }
}
