import { of } from 'rxjs';
import { PresenceInterceptor } from '../interceptors/presence.interceptor';
import { RedisPresence } from './redis-presence';

/** In-memory sorted sets with the commands the service uses. */
function fakeRedis() {
  const sets = new Map<string, Map<string, number>>();
  const set = (k: string) => sets.get(k) ?? sets.set(k, new Map()).get(k)!;
  let writes = 0;
  const pipeline = () => {
    const out: unknown[] = [];
    return {
      zadd: (k: string, { score, member }: { score: number; member: string }) => {
        writes++;
        set(k).set(member, score);
        out.push(1);
      },
      expire: () => out.push(1),
      zremrangebyscore: (k: string, min: number, max: number) => {
        for (const [m, s] of set(k)) if (s >= min && s <= max) set(k).delete(m);
        out.push(0);
      },
      zrange: (k: string) => out.push([...set(k)].sort((a, b) => a[1] - b[1]).map(([m]) => m)),
      zcard: (k: string) => out.push(set(k).size),
      exec: async () => out,
    };
  };
  return { redis: { pipeline } as any, writes: () => writes };
}

describe('RedisPresence', () => {
  beforeEach(() => jest.useFakeTimers({ now: new Date('2026-12-23T10:00:00Z') }));
  afterEach(() => jest.useRealTimers());

  it('counts accounts once, by the device used last', async () => {
    const service = new RedisPresence(fakeRedis().redis);
    await service.touch('u1', 'web_desktop', false);
    jest.advanceTimersByTime(1000);
    await service.touch('u1', 'app', true);
    await service.touch('u2', 'app', false);
    jest.advanceTimersByTime(1000);
    await service.touch('u1', 'unknown', false);
    expect(await service.getOnline()).toEqual({
      online: 2,
      watching: 1,
      platforms: [{ platform: 'app', count: 2 }],
      windowMinutes: 5,
    });
  });

  it('drops an account 5 minutes after its last request', async () => {
    const service = new RedisPresence(fakeRedis().redis);
    await service.touch('u1', 'app', true);
    jest.advanceTimersByTime(4 * 60_000);
    expect((await service.getOnline()).online).toBe(1);
    jest.advanceTimersByTime(61_000);
    expect(await service.getOnline()).toMatchObject({ online: 0, watching: 0, platforms: [] });
  });

  it('writes to Redis at most once a minute per account', async () => {
    const { redis, writes } = fakeRedis();
    const service = new RedisPresence(redis);
    for (let i = 0; i < 50; i++) await service.touch('u1', 'app', false);
    expect(writes()).toBe(1);
    jest.advanceTimersByTime(60_000);
    await service.touch('u1', 'app', false);
    expect(writes()).toBe(2);
  });

  it('does not throw when Redis is down', async () => {
    const service = new RedisPresence({
      pipeline: () => {
        throw new Error('down');
      },
    } as any);
    await expect(service.touch('u1', 'app', false)).resolves.toBeUndefined();
  });
});

describe('PresenceInterceptor', () => {
  const run = (user: unknown, originalUrl: string) => {
    const touch = jest.fn().mockResolvedValue(undefined);
    const context: any = {
      getType: () => 'http',
      switchToHttp: () => ({
        getRequest: () => ({ user, originalUrl, headers: { 'user-agent': 'Dart/3.5 (dart:io)' } }),
      }),
    };
    new PresenceInterceptor({ touch } as any).intercept(context, { handle: () => of(1) });
    return touch;
  };

  it('marks playback only on the progress route and ignores guests', () => {
    expect(run({ userId: 'u1' }, '/api/v1/watch-history/progress')).toHaveBeenCalledWith('u1', 'app', true);
    expect(run({ userId: 'u1' }, '/api/v1/movies?page=1')).toHaveBeenCalledWith('u1', 'app', false);
    expect(run(undefined, '/api/v1/movies')).not.toHaveBeenCalled();
  });
});
