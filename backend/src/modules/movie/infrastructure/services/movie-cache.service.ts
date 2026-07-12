import { Injectable } from '@nestjs/common';

interface CacheEntry<T> {
  data: T;
  expiry: number;
}

@Injectable()
export class MovieCacheService {
  private readonly cache = new Map<string, CacheEntry<unknown>>();
  private readonly DEFAULT_TTL = 60_000; // 60s
  private cleanupTimer: NodeJS.Timeout | null = null;

  get<T>(key: string): T | null {
    const entry = this.cache.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiry) {
      this.cache.delete(key);
      return null;
    }
    return entry.data as T;
  }

  set<T>(key: string, data: T, ttl = this.DEFAULT_TTL): void {
    this.cache.set(key, { data, expiry: Date.now() + ttl });
    this.scheduleCleanup();
  }

  clear(): void {
    this.cache.clear();
  }

  buildKey(...parts: (string | number)[]): string {
    return parts.join(':');
  }

  private scheduleCleanup(): void {
    if (this.cleanupTimer) return;
    this.cleanupTimer = setTimeout(() => {
      this.cleanupTimer = null;
      const now = Date.now();
      for (const [key, entry] of this.cache.entries()) {
        if (now > entry.expiry) this.cache.delete(key);
      }
    }, 120_000);
  }
}
