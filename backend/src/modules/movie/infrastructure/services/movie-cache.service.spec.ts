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
