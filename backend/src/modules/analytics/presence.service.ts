import { Inject, Injectable, Logger } from '@nestjs/common';
import { Redis } from '@upstash/redis';
import { UPSTASH_REDIS_CLIENT } from '@/shared/infrastructure/redis/upstash-redis.module';
import { ClientPlatform } from './client-platform';

/** An account counts as online for this long after its last request. */
export const ONLINE_WINDOW_MS = 5 * 60_000;
/** One Redis write per account and state in this period, however many requests arrive. */
const WRITE_INTERVAL_MS = 60_000;
/** Lets the keys disappear when traffic stops. */
const KEY_TTL_SECONDS = 3600;

const ONLINE_KEY = 'presence:online';
const WATCHING_KEY = 'presence:watching';

export interface OnlineReport {
  online: number;
  watching: number;
  /** Accounts by the device they used last. */
  platforms: { platform: ClientPlatform; count: number }[];
  windowMinutes: number;
}

/**
 * Who is using the site now. Sorted sets keep the time of the last request:
 * member "platform:userId" for online, "userId" for watching.
 */
@Injectable()
export class PresenceService {
  private readonly logger = new Logger(PresenceService.name);
  private readonly lastWrite = new Map<string, number>();
  private lastSweep = 0;

  constructor(@Inject(UPSTASH_REDIS_CLIENT) private readonly redis: Redis) {}

  /** Never throws: presence must not break the request that triggered it. */
  async touch(userId: string, platform: ClientPlatform, watching: boolean): Promise<void> {
    const now = Date.now();
    this.sweep(now);
    const online = this.isDue(`o:${platform}:${userId}`, now);
    const watch = watching && this.isDue(`w:${userId}`, now);
    if (!online && !watch) return;
    try {
      const pipe = this.redis.pipeline();
      if (online) this.write(pipe, ONLINE_KEY, `${platform}:${userId}`, now);
      if (watch) this.write(pipe, WATCHING_KEY, userId, now);
      await pipe.exec();
    } catch (e) {
      this.logger.warn(`Could not record presence: ${(e as Error).message}`);
    }
  }

  async getOnline(): Promise<OnlineReport> {
    const since = Date.now() - ONLINE_WINDOW_MS;
    const pipe = this.redis.pipeline();
    pipe.zremrangebyscore(ONLINE_KEY, 0, since);
    pipe.zremrangebyscore(WATCHING_KEY, 0, since);
    pipe.zrange(ONLINE_KEY, 0, -1);
    pipe.zcard(WATCHING_KEY);
    const [, , members, watching] = await pipe.exec<[number, number, string[], number]>();

    // Oldest first, so the device used last wins. "unknown" never replaces a known device.
    const platformByUser = new Map<string, ClientPlatform>();
    for (const member of members) {
      const split = member.indexOf(':');
      const platform = member.slice(0, split) as ClientPlatform;
      const userId = member.slice(split + 1);
      if (platform !== 'unknown' || !platformByUser.has(userId)) platformByUser.set(userId, platform);
    }
    const counts = new Map<ClientPlatform, number>();
    for (const platform of platformByUser.values()) counts.set(platform, (counts.get(platform) ?? 0) + 1);

    return {
      online: platformByUser.size,
      watching,
      platforms: [...counts].map(([platform, count]) => ({ platform, count })).sort((a, b) => b.count - a.count),
      windowMinutes: ONLINE_WINDOW_MS / 60_000,
    };
  }

  private write(pipe: ReturnType<Redis['pipeline']>, key: string, member: string, now: number) {
    pipe.zadd(key, { score: now, member });
    pipe.expire(key, KEY_TTL_SECONDS);
  }

  private isDue(key: string, now: number): boolean {
    if (now - (this.lastWrite.get(key) ?? 0) < WRITE_INTERVAL_MS) return false;
    this.lastWrite.set(key, now);
    return true;
  }

  private sweep(now: number) {
    if (now - this.lastSweep < WRITE_INTERVAL_MS) return;
    this.lastSweep = now;
    for (const [key, at] of this.lastWrite) if (now - at >= WRITE_INTERVAL_MS) this.lastWrite.delete(key);
  }
}
