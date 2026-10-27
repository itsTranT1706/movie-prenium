jest.mock('uuid', () => ({ v4: () => 'stub-uuid' }));
jest.mock('@/shared/infrastructure/prisma', () => ({ PrismaService: class {} }));
jest.mock('@/shared/infrastructure/redis/upstash-redis.module', () => ({ UPSTASH_REDIS_CLIENT: 'UPSTASH_REDIS_CLIENT' }));
jest.mock('./movie-ingest.service', () => ({ MovieIngestService: class {} }));

import { MovieSyncCronService } from './movie-sync.cron';

const NOW = Date.now();
const iso = (minsAgo: number) => new Date(NOW - minsAgo * 60_000).toISOString();
const item = (slug: string, minsAgo: number, o: any = {}) => ({
  name: `N-${slug}`, slug, type: 'single', episode_current: 'Full', lang: 'Vietsub', poster_url: 'p.jpg', thumb_url: 't.jpg',
  modified: { time: iso(minsAgo) }, ...o,
});

function mk(opts: { pages?: any[][]; watermarkMinsAgo?: number | null; enabled?: string; lock?: any; existingSlugs?: string[];
  ingest?: (slug: string) => any; pending?: any[]; backfill?: any[]; states?: Record<string, any>; backfillPerRun?: string } = {}) {
  const pages = opts.pages ?? [[]];
  const existingSlugs = new Set(opts.existingSlugs ?? []);
  const get = jest.fn(async (url: string) => {
    const page = Number(/page=(\d+)/.exec(url)![1]);
    const items = pages[page - 1] ?? [];
    return { data: { status: true, items } };
  });
  const prisma: any = {
    movieSyncState: {
      findFirst: jest.fn(async () => (opts.watermarkMinsAgo == null ? null : { modifiedTime: new Date(NOW - opts.watermarkMinsAgo * 60_000) })),
      findUnique: jest.fn(async ({ where }: any) => opts.states?.[where.movieSlug] ?? null),
      upsert: jest.fn(async () => ({})),
    },
    movie: {
      findFirst: jest.fn(async ({ where }: any) => (existingSlugs.has(where.slug) ? { id: `row-${where.slug}` } : null)),
      findMany: jest.fn(async () => opts.backfill ?? []),
      create: jest.fn(async () => ({})),
      update: jest.fn(async () => ({})),
    },
    favorite: { findMany: jest.fn(async () => opts.pending ?? []) },
    cronJobLog: { create: jest.fn(async () => ({ id: 'log1' })), update: jest.fn(async () => ({})), findMany: jest.fn() },
  };
  const redis: any = { set: jest.fn(async () => (opts.lock === undefined ? 'OK' : opts.lock)), del: jest.fn(async () => 1) };
  const cfg: Record<string, string> = { ENABLE_CRON_JOBS: opts.enabled ?? 'true' };
  if (opts.backfillPerRun) cfg.MOVIE_BACKFILL_PER_RUN = opts.backfillPerRun;
  const config: any = { get: jest.fn((k: string) => cfg[k]) };
  const events: any = { emit: jest.fn() };
  const ingest: any = { ingest: jest.fn(async (slug: string) => (opts.ingest ? opts.ingest(slug) : { id: `row-${slug}`, created: true })) };
  const http: any = { axiosRef: { get } };
  const svc = new MovieSyncCronService(http, config, prisma, events, ingest, redis);
  return { svc, prisma, redis, events, ingest, get };
}
const emitted = (events: any, name: string) => events.emit.mock.calls.filter((c: any[]) => c[0] === name);

describe('MovieSyncCronService.syncLatestMovies', () => {
  it('does nothing when cron jobs are disabled', async () => {
    const m = mk({ enabled: 'false', pages: [[item('a', 1)]] });
    await m.svc.syncLatestMovies();
    expect(m.redis.set).not.toHaveBeenCalled();
    expect(m.get).not.toHaveBeenCalled();
    expect(m.ingest.ingest).not.toHaveBeenCalled();
    expect(m.prisma.cronJobLog.create).not.toHaveBeenCalled();
  });

  it('does nothing and does not release the lock when another instance holds it', async () => {
    const m = mk({ lock: null, pages: [[item('a', 1)]] });
    await m.svc.syncLatestMovies();
    expect(m.get).not.toHaveBeenCalled();
    expect(m.ingest.ingest).not.toHaveBeenCalled();
    expect(m.prisma.cronJobLog.create).not.toHaveBeenCalled();
    expect(m.redis.del).not.toHaveBeenCalled();
  });

  it('walks newest first across pages and stops at the watermark', async () => {
    const m = mk({ watermarkMinsAgo: 30, pages: [[item('new1', 1), item('new2', 5)], [item('new3', 10), item('old1', 40), item('old2', 50)], [item('never', 60)]] });
    const res = await m.svc.syncLatestMovies();
    expect(m.ingest.ingest.mock.calls.map((c: any[]) => c[0])).toEqual(['new1', 'new2', 'new3']);
    expect(m.get).toHaveBeenCalledTimes(2);
    expect(m.prisma.movieSyncState.upsert).toHaveBeenCalledTimes(3);
    expect(res).toMatchObject({ success: true, processed: 3 });
  });

  it('treats an item exactly at the watermark as already synced', async () => {
    const m = mk({ watermarkMinsAgo: 30, pages: [[item('same', 30)]] });
    await m.svc.syncLatestMovies();
    expect(m.ingest.ingest).not.toHaveBeenCalled();
  });

  it.each([
    ['null', () => null],
    ['throw', () => { throw new Error('kk down'); }],
  ])('stores a stub from list data (syncedAt untouched) and advances the watermark when ingest gives %s', async (_n, ing) => {
    const m = mk({ watermarkMinsAgo: 30, pages: [[item('a', 1, { content: 'list text', origin_name: 'A orig' })]], ingest: ing as any });
    await m.svc.syncLatestMovies();
    const data = m.prisma.movie.create.mock.calls[0][0].data;
    expect(data).toMatchObject({ id: 'stub-uuid', slug: 'a', provider: 'kkphim', title: 'N-a', description: 'list text' });
    expect(data).not.toHaveProperty('syncedAt');
    expect(m.prisma.movieSyncState.upsert).toHaveBeenCalledWith(expect.objectContaining({ where: { movieSlug: 'a' } }));
  });

  it('updates the existing row with the stub instead of creating a second one', async () => {
    const m = mk({ watermarkMinsAgo: 30, pages: [[item('a', 1)]], existingSlugs: ['a'], ingest: () => null });
    await m.svc.syncLatestMovies();
    expect(m.prisma.movie.create).not.toHaveBeenCalled();
    const call = m.prisma.movie.update.mock.calls.find((c: any[]) => c[0].where.id === 'row-a');
    expect(call).toBeDefined();
    expect(call[0].data).not.toHaveProperty('syncedAt');
  });

  describe('episode.released', () => {
    const series = (slug: string, ep: string, extra: any = {}) => item(slug, 1, { type: 'series', episode_current: ep, ...extra });

    it('is emitted for a series whose latest episode changed and whose row existed before', async () => {
      const m = mk({ watermarkMinsAgo: 30, pages: [[series('s', 'Tập 5')]], existingSlugs: ['s'], states: { s: { latestEpisode: 'Tập 4' } } });
      const res = await m.svc.syncLatestMovies();
      expect(emitted(m.events, 'episode.released')).toHaveLength(1);
      expect(emitted(m.events, 'episode.released')[0][1]).toMatchObject({ movieId: 'row-s', movieSlug: 's', episodeNumber: 5, isCompleted: false });
      expect(res).toMatchObject({ alerts: 1 });
    });
    it('is not emitted for a brand-new movie (no row before the ingest)', async () => {
      const m = mk({ watermarkMinsAgo: 30, pages: [[series('s', 'Tập 1')]], existingSlugs: [] });
      await m.svc.syncLatestMovies();
      expect(emitted(m.events, 'episode.released')).toHaveLength(0);
    });
    it('is not emitted when the episode did not change', async () => {
      const m = mk({ watermarkMinsAgo: 30, pages: [[series('s', 'Tập 5')]], existingSlugs: ['s'], states: { s: { latestEpisode: 'Tập 5' } } });
      await m.svc.syncLatestMovies();
      expect(emitted(m.events, 'episode.released')).toHaveLength(0);
    });
    it('is not emitted for a single movie', async () => {
      const m = mk({ watermarkMinsAgo: 30, pages: [[item('f', 1, { type: 'single', episode_current: 'Full' })]], existingSlugs: ['f'], states: { f: { latestEpisode: 'HD' } } });
      await m.svc.syncLatestMovies();
      expect(emitted(m.events, 'episode.released')).toHaveLength(0);
    });
    it.each(['hoathinh', 'tvshows'])('is emitted for type %s', async (type) => {
      const m = mk({ watermarkMinsAgo: 30, pages: [[item('x', 1, { type, episode_current: 'Tập 2' })]], existingSlugs: ['x'], states: { x: { latestEpisode: 'Tập 1' } } });
      await m.svc.syncLatestMovies();
      expect(emitted(m.events, 'episode.released')).toHaveLength(1);
    });
  });

  it('gives a pending favorite placeholder the slug before ingest, then emits movie.available without a second row', async () => {
    const order: string[] = [];
    const m = mk({
      watermarkMinsAgo: 30, pages: [[item('real-slug', 1, { tmdb: { id: 777, type: 'movie' } })]],
      pending: [{ movieId: 'ph1', movie: { slug: null, externalId: '777', title: 'Pending' } }],
      ingest: () => { order.push('ingest'); return { id: 'ph1', created: false }; },
    });
    m.prisma.movie.update.mockImplementation(async ({ where, data }: any) => { if (data.slug) order.push(`slug:${where.id}`); return {}; });
    await m.svc.syncLatestMovies();
    expect(order).toEqual(['slug:ph1', 'ingest']);
    expect(m.prisma.movie.update).toHaveBeenCalledWith(expect.objectContaining({ where: { id: 'ph1' }, data: expect.objectContaining({ slug: 'real-slug' }) }));
    const avail = emitted(m.events, 'movie.available');
    expect(avail).toHaveLength(1);
    expect(avail[0][1]).toMatchObject({ movieId: 'ph1', tmdbId: '777', kkSlug: 'real-slug' });
    expect(m.prisma.movie.create).not.toHaveBeenCalled();
  });

  it('does not emit movie.available for a favorite whose TMDB id is not in the list', async () => {
    const m = mk({ watermarkMinsAgo: 30, pages: [[item('other', 1, { tmdb: { id: 1, type: 'movie' } })]],
      pending: [{ movieId: 'ph1', movie: { slug: null, externalId: '777', title: 'Pending' } }] });
    await m.svc.syncLatestMovies();
    expect(emitted(m.events, 'movie.available')).toHaveLength(0);
    expect(m.prisma.movie.update).not.toHaveBeenCalledWith(expect.objectContaining({ where: { id: 'ph1' } }));
  });

  describe('backfill', () => {
    it('ingests rows with syncedAt null, limited by MOVIE_BACKFILL_PER_RUN', async () => {
      const rows = [{ id: 'r1', slug: 'b1' }, { id: 'r2', slug: 'b2' }];
      const m = mk({ backfill: rows, backfillPerRun: '2' });
      const res = await m.svc.syncLatestMovies();
      expect(m.prisma.movie.findMany).toHaveBeenCalledWith(expect.objectContaining({ take: 2, where: expect.objectContaining({ syncedAt: null }) }));
      expect(m.ingest.ingest.mock.calls.map((c: any[]) => c[0])).toEqual(['b1', 'b2']);
      expect(res).toMatchObject({ backfilled: 2 });
    });
    it('defaults to 40 rows per run', async () => {
      const m = mk();
      await m.svc.syncLatestMovies();
      expect(m.prisma.movie.findMany).toHaveBeenCalledWith(expect.objectContaining({ take: 40 }));
    });
    it('marks a movie gone from KKPhim as synced so it is not retried forever', async () => {
      const m = mk({ backfill: [{ id: 'r1', slug: 'gone' }], ingest: () => null });
      await m.svc.syncLatestMovies();
      const call = m.prisma.movie.update.mock.calls.find((c: any[]) => c[0].where.id === 'r1');
      expect(call[0].data.syncedAt).toBeInstanceOf(Date);
    });
    it('leaves a row whose ingest threw for the next run and continues with the others', async () => {
      const m = mk({ backfill: [{ id: 'r1', slug: 'bad' }, { id: 'r2', slug: 'ok' }],
        ingest: (slug) => { if (slug === 'bad') throw new Error('db'); return { id: 'r2', created: false }; } });
      const res = await m.svc.syncLatestMovies();
      expect(m.prisma.movie.update).not.toHaveBeenCalledWith(expect.objectContaining({ where: { id: 'r1' } }));
      expect(m.ingest.ingest).toHaveBeenCalledTimes(2);
      expect(res).toMatchObject({ backfilled: 1 });
    });
  });

  describe('cron log and lock', () => {
    it('ends SUCCESS with counts and releases the lock', async () => {
      const m = mk({ watermarkMinsAgo: 30, pages: [[item('a', 1), item('b', 2)]], backfill: [{ id: 'r1', slug: 'x' }] });
      await m.svc.syncLatestMovies();
      expect(m.prisma.cronJobLog.create).toHaveBeenCalledWith({ data: { jobName: 'MovieSyncCron', status: 'RUNNING' } });
      expect(m.prisma.cronJobLog.update).toHaveBeenCalledWith(expect.objectContaining({
        where: { id: 'log1' }, data: expect.objectContaining({ status: 'SUCCESS', processedCount: 3, alertCount: 0 }),
      }));
      expect(m.redis.del).toHaveBeenCalledWith('lock:movie:sync_cron');
    });
    it('ends FAILED with the error message, rethrows and still releases the lock', async () => {
      const m = mk({ watermarkMinsAgo: 30 });
      m.get.mockRejectedValue(new Error('list endpoint down'));
      await expect(m.svc.syncLatestMovies()).rejects.toThrow('list endpoint down');
      expect(m.prisma.cronJobLog.update).toHaveBeenCalledWith(expect.objectContaining({
        where: { id: 'log1' }, data: expect.objectContaining({ status: 'FAILED', errorMessage: 'list endpoint down' }),
      }));
      expect(m.redis.del).toHaveBeenCalledWith('lock:movie:sync_cron');
    });
    it('still runs when the audit log row cannot be created', async () => {
      const m = mk({ watermarkMinsAgo: 30, pages: [[item('a', 1)]] });
      m.prisma.cronJobLog.create.mockRejectedValue(new Error('db'));
      await expect(m.svc.syncLatestMovies()).resolves.toMatchObject({ success: true });
      expect(m.prisma.cronJobLog.update).not.toHaveBeenCalled();
    });
  });
});
