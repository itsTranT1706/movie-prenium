import type { Redis } from '@upstash/redis';
import { RateLimiterService } from './rate-limiter.service';

const RULE = { limit: 3, windowSec: 60 };

/** A client whose every command does [answer]; `addTelemetry` is the one method that is not a command. */
const clientThat = (answer: () => Promise<never>) =>
  new Proxy({} as Redis, { get: (_, method) => (method === 'addTelemetry' ? () => undefined : answer) });

describe('RateLimiterService without Redis', () => {
  const broken = clientThat(() => Promise.reject(new Error('ECONNREFUSED')));

  it('still limits, counting in memory', async () => {
    const limiter = new RateLimiterService(broken);
    for (let i = 0; i < 3; i++) expect(await limiter.consume('pw', 'u1', RULE)).toBe(0);
    expect(await limiter.consume('pw', 'u1', RULE)).toBeGreaterThan(0);
    expect(await limiter.blockedFor('pw', 'u1', RULE)).toBeGreaterThan(0);
    expect(await limiter.consume('pw', 'u2', RULE)).toBe(0);
  });

  it('gives the allowance back on reset', async () => {
    const limiter = new RateLimiterService(broken);
    for (let i = 0; i < 4; i++) await limiter.consume('pw', 'u1', RULE);
    await limiter.reset('pw', 'u1', RULE);
    expect(await limiter.consume('pw', 'u1', RULE)).toBe(0);
  });

  it('does not wait for a Redis that never answers', async () => {
    const silent = clientThat(() => new Promise(() => undefined));
    const limiter = new RateLimiterService(silent);
    const started = Date.now();
    await limiter.consume('pw', 'u1', { limit: 1, windowSec: 60 });
    expect(await limiter.consume('pw', 'u1', { limit: 1, windowSec: 60 })).toBeGreaterThan(0);
    expect(Date.now() - started).toBeLessThan(4000);
  });
});
