jest.mock('@/shared/infrastructure/prisma', () => ({ PrismaService: class {} }));
jest.mock('@/shared/infrastructure/redis/upstash-redis.module', () => ({ UPSTASH_REDIS_CLIENT: 'REDIS' }));
jest.mock('./actor-sync.service', () => ({ ActorSyncService: class {} }));

import { ActorSyncJob } from './actor-sync.job';

const settle = () => new Promise((r) => setTimeout(r, 5));

function mk(sync: any) {
  const store = new Map<string, any>();
  const redis: any = {
    set: jest.fn(async (k: string, v: any, o: any) => (o?.nx && store.has(k) ? null : (store.set(k, structuredClone(v)), 'OK'))),
    get: jest.fn(async (k: string) => store.get(k) ?? null),
    exists: jest.fn(async (k: string) => (store.has(k) ? 1 : 0)),
    del: jest.fn(async (k: string) => store.delete(k)),
  };
  const prisma: any = { cronJobLog: { create: jest.fn(async () => ({ id: 'log' })), update: jest.fn(async () => ({})) } };
  const actors: any = { deleteAll: jest.fn(async () => 12) };
  return { store, prisma, actors, job: new ActorSyncJob({ syncPopularActors: sync } as any, prisma, redis, actors) };
}

describe('ActorSyncJob', () => {
  it('returns at once, reports progress, blocks a second run and a deletion, then stores the result', async () => {
    let finish: (v: any) => void = () => undefined;
    const m = mk(async (_pages: number, onProgress: any) => {
      await onProgress({ processedActors: 1, linkedMovies: 4 });
      return new Promise((r) => (finish = r));
    });
    expect(await m.job.start(2)).toMatchObject({ status: 'RUNNING', totalActors: 40 });
    await settle();
    expect(await m.job.getStatus()).toMatchObject({ status: 'RUNNING', processedActors: 1, linkedMovies: 4 });
    await expect(m.job.start(1)).rejects.toThrow('Đang có');
    await expect(m.job.deleteAll()).rejects.toThrow('Đang có');
    expect(m.actors.deleteAll).not.toHaveBeenCalled();

    finish({ processedActors: 40, linkedMovies: 90 });
    await settle();
    expect(await m.job.getStatus()).toMatchObject({ status: 'SUCCESS', processedActors: 40, linkedMovies: 90 });
    expect(m.prisma.cronJobLog.update.mock.calls[0][0].data).toMatchObject({ status: 'SUCCESS', processedCount: 40 });
    expect(await m.job.deleteAll()).toBe(12);
  });

  it('stores the error of a failed run and frees the lock', async () => {
    const m = mk(async () => { throw new Error('TMDB down'); });
    await m.job.start(1);
    await settle();
    expect(await m.job.getStatus()).toMatchObject({ status: 'FAILED', error: 'TMDB down' });
    await expect(m.job.start(1)).resolves.toBeDefined();
  });

  it('reports a run whose lock expired as interrupted', async () => {
    const m = mk(() => new Promise(() => undefined));
    await m.job.start(1);
    m.store.delete('lock:actor:sync');
    expect(await m.job.getStatus()).toMatchObject({ status: 'FAILED' });
  });
});
