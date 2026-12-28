import { Inject, Injectable, Logger } from '@nestjs/common';
import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';
import { RateLimiterPort, RateRule } from '@/shared/ports';
import { UPSTASH_REDIS_CLIENT } from '@/shared/infrastructure/redis/upstash-redis.module';
import { SlidingWindowLimiter } from './sliding-window-limiter';

const REDIS_TIMEOUT_MS = 1500;

/** Counts in Redis, so a restart or a second instance does not hand out a new allowance. */
@Injectable()
export class RateLimiterService implements RateLimiterPort {
  private readonly logger = new Logger(RateLimiterService.name);
  private readonly shared = new Map<string, Ratelimit>();
  private readonly local = new Map<string, SlidingWindowLimiter>();

  constructor(@Inject(UPSTASH_REDIS_CLIENT) private readonly redis: Redis) {}

  async consume(name: string, subject: string, rule: RateRule): Promise<number> {
    try {
      const result = await this.sharedLimiter(name, rule).limit(subject);
      // The library lets a request through when Redis is slow. For password guessing that would be the way in.
      if (result.reason !== 'timeout') return result.success ? 0 : secondsUntil(result.reset);
      this.logger.warn(`Redis is slow, counting "${name}" in this process`);
    } catch (error) {
      this.logger.warn(`Redis is unavailable, counting "${name}" in this process: ${(error as Error).name}`);
    }
    const limiter = this.localLimiter(name, rule);
    return limiter.allow(subject) ? 0 : Math.max(1, Math.ceil(limiter.retryAfterMs(subject) / 1000));
  }

  async blockedFor(name: string, subject: string, rule: RateRule): Promise<number> {
    try {
      const { remaining, reset } = await this.sharedLimiter(name, rule).getRemaining(subject);
      return remaining > 0 ? 0 : secondsUntil(reset);
    } catch {
      return Math.ceil(this.localLimiter(name, rule).retryAfterMs(subject) / 1000);
    }
  }

  async reset(name: string, subject: string, rule: RateRule): Promise<void> {
    this.localLimiter(name, rule).delete(subject);
    await this.sharedLimiter(name, rule)
      .resetUsedTokens(subject)
      .catch((error: Error) => this.logger.warn(`Could not reset "${name}": ${error.name}`));
  }

  private sharedLimiter(name: string, rule: RateRule): Ratelimit {
    const id = idOf(name, rule);
    let limiter = this.shared.get(id);
    if (!limiter) {
      limiter = new Ratelimit({
        redis: this.redis,
        prefix: `rl:${id}`,
        limiter: Ratelimit.slidingWindow(rule.limit, `${rule.windowSec} s`),
        timeout: REDIS_TIMEOUT_MS,
        // A block remembered in memory would outlive reset() on the other processes.
        ephemeralCache: false,
      });
      this.shared.set(id, limiter);
    }
    return limiter;
  }

  private localLimiter(name: string, rule: RateRule): SlidingWindowLimiter {
    const id = idOf(name, rule);
    let limiter = this.local.get(id);
    if (!limiter) {
      limiter = new SlidingWindowLimiter(rule.limit, rule.windowSec * 1000);
      this.local.set(id, limiter);
    }
    return limiter;
  }
}

const idOf = (name: string, rule: RateRule) => `${name}:${rule.limit}/${rule.windowSec}`;
const secondsUntil = (timestampMs: number) => Math.max(1, Math.ceil((timestampMs - Date.now()) / 1000));
