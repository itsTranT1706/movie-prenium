import { MovieCacheService } from './movie-cache.service';

describe('MovieCacheService local cache', () => {
  it('stays bounded and evicts the least recently set keys first', async () => {
    const cache = new MovieCacheService(); // no Redis
    for (let i = 0; i < 700; i++) await cache.set(`search:${i}`, { i }, 60_000);

    expect(await cache.get('search:0')).toBeNull(); // oldest evicted
    expect(await cache.get('search:199')).toBeNull();
    expect(await cache.get('search:699')).toEqual({ i: 699 }); // newest kept
    expect(await cache.get('search:200')).toEqual({ i: 200 }); // 500 newest survive (200..699)
  });

  it('refreshing a key keeps it alive while older keys are evicted', async () => {
    const cache = new MovieCacheService();
    await cache.set('hot', 1, 60_000);
    for (let i = 0; i < 499; i++) await cache.set(`k${i}`, i, 60_000);
    await cache.set('hot', 2, 60_000); // moves to the newest end
    for (let i = 499; i < 700; i++) await cache.set(`k${i}`, i, 60_000); // 201 evictions: k0..k200

    expect(await cache.get('hot')).toBe(2); // survived because it was refreshed
    expect(await cache.get('k0')).toBeNull();
    expect(await cache.get('k200')).toBeNull();
    expect(await cache.get('k201')).toBe(201);
  });
});

describe('MovieCacheService.remember', () => {
  it('loads once for requests that arrive together, then answers from memory', async () => {
    const cache = new MovieCacheService();
    const load = jest.fn(() => Promise.resolve({ page: 1 }));
    expect(await Promise.all([cache.remember('k', load), cache.remember('k', load)])).toEqual([
      { page: 1 },
      { page: 1 },
    ]);
    await cache.remember('k', load);
    expect(load).toHaveBeenCalledTimes(1);
  });

  it('keeps neither a failure nor an answer with no lifetime', async () => {
    const cache = new MovieCacheService();
    await expect(cache.remember('k', () => Promise.reject(new Error('down')))).rejects.toThrow('down');
    const load = jest.fn(() => Promise.resolve([] as number[]));
    await cache.remember('k', load, (list) => (list.length ? 1000 : 0));
    await cache.remember('k', load, (list) => (list.length ? 1000 : 0));
    expect(load).toHaveBeenCalledTimes(2);
  });

  it('works without Redis answering', async () => {
    const redis = { get: () => Promise.reject(new Error('x')), set: () => Promise.reject(new Error('x')) };
    const cache = new MovieCacheService(redis as never);
    expect(await cache.remember('k', () => Promise.resolve(7))).toBe(7);
  });
});
