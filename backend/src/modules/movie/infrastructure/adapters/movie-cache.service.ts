import { Inject, Injectable, Logger, Optional } from '@nestjs/common';
import { Redis } from '@upstash/redis';
import { UPSTASH_REDIS_CLIENT } from '@/shared/infrastructure/redis/upstash-redis.module';
import { MovieCachePort } from '../../domain';

interface Entry {
  data: unknown;
  expiry: number;
}

const PREFIX = 'movie:cache:';
const DEFAULT_TTL_MS = 60_000;
/** Keys hold what people typed into the search box, so the copy in this process must have a ceiling. */
const MAX_LOCAL = 500;

/** Answers of the catalog API: first in this process, then in Redis. A cache that fails is a cache that is empty. */
@Injectable()
export class MovieCacheService implements MovieCachePort {
  private readonly logger = new Logger(MovieCacheService.name);
  private readonly local = new Map<string, Entry>();
  private readonly loading = new Map<string, Promise<unknown>>();

  constructor(@Optional() @Inject(UPSTASH_REDIS_CLIENT) private readonly redis?: Redis) {}

  buildKey(...parts: (string | number)[]): string {
    return parts.join(':');
  }

  /**
   * The stored answer for [key], else the result of [load], stored for [ttlMs] (0 keeps nothing). Requests that arrive
   * while it loads wait for the same result instead of asking again.
   */
  async remember<T>(
    key: string,
    load: () => Promise<T>,
    ttlMs: number | ((value: T) => number) = DEFAULT_TTL_MS,
  ): Promise<T> {
    const running = this.loading.get(key) as Promise<T> | undefined;
    if (running) return running;
    const answer = (async () => {
      const stored = await this.get<T>(key);
      if (stored !== null) return stored;
      const value = await load();
      const ttl = typeof ttlMs === 'function' ? ttlMs(value) : ttlMs;
      if (ttl > 0) await this.set(key, value, ttl);
      return value;
    })().finally(() => this.loading.delete(key));
    this.loading.set(key, answer);
    return answer;
  }

  async get<T>(key: string): Promise<T | null> {
    const now = Date.now();
    const near = this.local.get(key);
    if (near && now <= near.expiry) return near.data as T;
    this.local.delete(key);

    const far = await this.quietly('read', () => this.redis?.get<Entry>(PREFIX + key));
    if (!far || now > far.expiry) return null;
    this.keepLocally(key, far);
    return far.data as T;
  }

  async set(key: string, data: unknown, ttlMs = DEFAULT_TTL_MS): Promise<void> {
    const entry = { data, expiry: Date.now() + ttlMs };
    this.keepLocally(key, entry);
    await this.quietly('write', () => this.redis?.set(PREFIX + key, entry, { ex: Math.ceil(ttlMs / 1000) }));
  }

  async clear(): Promise<void> {
    this.local.clear();
    await this.quietly('clear', async () => {
      if (!this.redis) return;
      let cursor = '0';
      do {
        const [next, keys] = await this.redis.scan(cursor, { match: `${PREFIX}*`, count: 500 });
        if (keys.length) await this.redis.del(...keys);
        cursor = String(next);
      } while (cursor !== '0');
    });
  }

  private keepLocally(key: string, entry: Entry): void {
    this.local.delete(key); // Set again at the end: a Map keeps its order, so the first key is the oldest.
    this.local.set(key, entry);
    for (const oldest of this.local.keys()) {
      if (this.local.size <= MAX_LOCAL) break;
      this.local.delete(oldest);
    }
  }

  private async quietly<T>(what: string, run: () => Promise<T> | undefined): Promise<T | undefined> {
    try {
      return await run();
    } catch (error) {
      this.logger.warn(`Could not ${what} the movie cache: ${(error as Error).message}`);
      return undefined;
    }
  }
}
