import { Injectable, Inject, Logger, Optional } from '@nestjs/common';
import { Redis } from '@upstash/redis';
import { UPSTASH_REDIS_CLIENT } from '@/shared/infrastructure/redis/upstash-redis.module';

interface CacheEntry<T> {
  data: T;
  expiry: number;
}

@Injectable()
export class MovieCacheService {
  private static readonly MAX_LOCAL_ENTRIES = 500;
  private readonly logger = new Logger(MovieCacheService.name);
  private readonly localCache = new Map<string, CacheEntry<unknown>>();
  private readonly DEFAULT_TTL = 60_000;
  private readonly KEY_PREFIX = 'movie:cache:';
  private cleanupTimer: NodeJS.Timeout | null = null;

  constructor(
    @Optional() @Inject(UPSTASH_REDIS_CLIENT) private readonly redis?: Redis,
  ) {}

  async get<T>(key: string): Promise<T | null> {
    const localEntry = this.localCache.get(key);
    if (localEntry && Date.now() <= localEntry.expiry) {
      return localEntry.data as T;
    }
    if (localEntry) {
      this.localCache.delete(key);
    }

    if (!this.redis) return null;
    try {
      const redisKey = this.KEY_PREFIX + key;
      const entry = await this.redis.get<{ data: unknown; expiry: number }>(
        redisKey,
      );
      if (entry && Date.now() <= entry.expiry) {
        this.localCache.set(key, { data: entry.data, expiry: entry.expiry });
        this.evictOverflow();
        return entry.data as T;
      }
    } catch (error) {
      this.logger.error(`Redis GET error for key "${key}":`, error);
    }
    return null;
  }

  async set<T>(key: string, data: T, ttl = this.DEFAULT_TTL): Promise<void> {
    const expiry = Date.now() + ttl;

    this.localCache.delete(key); // re-insert so Map order reflects recency
    this.localCache.set(key, { data, expiry });
    this.evictOverflow();
    this.scheduleCleanup();

    if (!this.redis) return;
    try {
      const redisKey = this.KEY_PREFIX + key;
      await this.redis.set(
        redisKey,
        { data, expiry },
        { ex: Math.ceil(ttl / 1000) },
      );
    } catch (error) {
      this.logger.error(`Redis SET error for key "${key}":`, error);
    }
  }

  async clear(): Promise<void> {
    this.localCache.clear();
    if (!this.redis) return;
    try {
      const keys = await this.redis.keys(this.KEY_PREFIX + '*');
      if (keys.length > 0) {
        await this.redis.del(...keys);
      }
    } catch (error) {
      this.logger.error('Redis CLEAR error:', error);
    }
  }

  buildKey(...parts: (string | number)[]): string {
    return parts.join(':');
  }

  /** Keys include user-typed search strings, so the in-process cache must have a ceiling. */
  private evictOverflow(): void {
    while (this.localCache.size > MovieCacheService.MAX_LOCAL_ENTRIES) {
      const oldest = this.localCache.keys().next().value;
      if (oldest === undefined) break;
      this.localCache.delete(oldest);
    }
  }

  private scheduleCleanup(): void {
    if (this.cleanupTimer) return;
    this.cleanupTimer = setTimeout(() => {
      this.cleanupTimer = null;
      const now = Date.now();
      for (const [key, entry] of this.localCache.entries()) {
        if (now > entry.expiry) this.localCache.delete(key);
      }
    }, 120_000);
    this.cleanupTimer.unref?.(); // never keep the process (or a test run) alive just for cache housekeeping
  }
}
