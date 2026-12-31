import { MovieSyncCronService } from './movie-sync.job';
import { DEFAULT_SETTINGS } from '@/modules/app-settings/domain';

const NOW = Date.now();
const iso = (minsAgo: number) => new Date(NOW - minsAgo * 60_000);
const item = (slug: string, minsAgo: number, o: any = {}) => ({
  slug,
  name: `N-${slug}`,
  kind: 'single',
  episodeCurrent: 'Full',
  lang: 'Vietsub',
  modifiedAt: iso(minsAgo),
  stub: {
    record: {
      slug,
      title: `N-${slug}`,
      mediaType: 'movie',
      provider: 'kkphim',
      description: o.content,
      genres: [],
      countries: [],
      castNames: [],
      directors: [],
      cast: [],
      backdrops: [],
      posters: [],
    },
    images: { posters: [], backdrops: [] },
  },
  ...o,
});

function mk(
  opts: {
    pages?: any[][];
    watermarkMinsAgo?: number | null;
    enabled?: string;
    lock?: any;
    existingSlugs?: string[];
    hosted?: string[];
    ingest?: (slug: string) => any;
    pending?: any[];
    backfill?: any[];
    states?: Record<string, any>;
    backfillPerRun?: string;
    settings?: any;
  } = {},
) {
  const pages = opts.pages ?? [[]];
  const existingSlugs = new Set(opts.existingSlugs ?? []);
  const recentlyUpdated = jest.fn(async (page: number) => pages[page - 1] ?? []);
  const get = recentlyUpdated;
  const source: any = { recentlyUpdated };
  const writer: any = {
    findBySlug: jest.fn(async (slug: string) => (existingSlugs.has(slug) ? { id: `row-${slug}`, slug } : null)),
    findHosted: jest.fn(async ({ slug }: any) => (opts.hosted?.includes(slug) ? `row-${slug}` : null)),
    upsert: jest.fn(async () => ({ id: 'x', created: true })),
    findUnsynced: jest.fn(async () => opts.backfill ?? []),
    assignSlug: jest.fn(async () => undefined),
    markSynced: jest.fn(async () => undefined),
  };
  const prisma: any = {
    movieSyncState: {
      findFirst: jest.fn(async () =>
        opts.watermarkMinsAgo == null ? null : { modifiedTime: new Date(NOW - opts.watermarkMinsAgo * 60_000) },
      ),
      findUnique: jest.fn(async ({ where }: any) => opts.states?.[where.movieSlug] ?? null),
      upsert: jest.fn(async () => ({})),
    },
    favorite: { findMany: jest.fn(async () => opts.pending ?? []) },
    cronJobLog: {
      create: jest.fn(async () => ({ id: 'log1' })),
      update: jest.fn(async () => ({})),
      findMany: jest.fn(),
    },
  };
  const redis: any = {
    set: jest.fn(async () => (opts.lock === undefined ? 'OK' : opts.lock)),
    del: jest.fn(async () => 1),
  };
  const cfg: Record<string, string> = { ENABLE_CRON_JOBS: opts.enabled ?? 'true' };
  if (opts.backfillPerRun) cfg.MOVIE_BACKFILL_PER_RUN = opts.backfillPerRun;
  const config: any = { get: jest.fn((k: string) => cfg[k]) };
  const events: any = { emit: jest.fn() };
  const ingest: any = {
    ingest: jest.fn(async (slug: string) => (opts.ingest ? opts.ingest(slug) : { id: `row-${slug}`, created: true })),
  };
  const settings: any = { get: jest.fn(async () => ({ ...DEFAULT_SETTINGS, ...opts.settings })) };
  const job = { setTime: jest.fn() };
  const scheduler: any = { getCronJob: jest.fn(() => job) };
  const svc = new MovieSyncCronService(config, prisma, events, ingest, redis, source, writer, settings, scheduler);
  return { svc, job, prisma, redis, events, ingest, get, writer };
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

  it('skips the scheduled run when turned off in the admin settings', async () => {
    const m = mk({ settings: { movieSyncEnabled: false }, pages: [[item('a', 1)]] });
    await m.svc.syncLatestMovies();
    expect(m.redis.set).not.toHaveBeenCalled();
  });

  it('still runs from the admin button while the schedule is off', async () => {
    const m = mk({
      enabled: 'false',
      settings: { movieSyncEnabled: false },
      watermarkMinsAgo: 30,
      pages: [[item('a', 1)]],
    });
    expect(await m.svc.runSync()).toMatchObject({ success: true, processed: 1 });
  });

  it('applies the schedule chosen in the admin, in Vietnam time', () => {
    const m = mk();
    m.svc.applySchedule({ ...DEFAULT_SETTINGS, movieSyncSchedule: '1d' });
    const time = m.job.setTime.mock.calls[0][0];
    expect(time.source).toBe('0 3 * * *');
    expect(time.timeZone).toBe('Asia/Ho_Chi_Minh');
  });

  it('does nothing and does not release the lock when another instance holds it', async () => {
    const m = mk({ lock: null, pages: [[item('a', 1)]] });
    await m.svc.syncLatestMovies();
    expect(m.get).not.toHaveBeenCalled();
    expect(m.ingest.ingest).not.toHaveBeenCalled();
    expect(m.prisma.cronJobLog.create).not.toHaveBeenCalled();
    expect(m.redis.del).not.toHaveBeenCalled();
  });

  it('takes every change since the watermark, oldest first', async () => {
    const m = mk({
      watermarkMinsAgo: 30,
      pages: [
        [item('new1', 1), item('new2', 5)],
        [item('new3', 10), item('old1', 40), item('old2', 50)],
        [item('never', 60)],
      ],
    });
    const res = await m.svc.syncLatestMovies();
    expect(m.ingest.ingest.mock.calls.map((c: any[]) => c[0])).toEqual(['new3', 'new2', 'new1']);
    expect(m.get).toHaveBeenCalledTimes(2);
    expect(m.prisma.movieSyncState.upsert).toHaveBeenCalledTimes(3);
    expect(res).toMatchObject({ success: true, processed: 3 });
  });

  it('goes back to the last run even when that was weeks ago', async () => {
    const day = 24 * 60;
    const m = mk({
      watermarkMinsAgo: 18 * day,
      pages: [[item('today', 1)], [item('today', 1), item('old', 17 * day), item('done', 19 * day)]],
    });
    await m.svc.syncLatestMovies();
    expect(m.ingest.ingest.mock.calls.map((c: any[]) => c[0])).toEqual(['old', 'today']);
  });

  it('stops when out of time, so that the next run goes on from the last movie stored', async () => {
    const m = mk({ watermarkMinsAgo: 30, pages: [[item('b', 1), item('a', 2)]] });
    const clock = jest.spyOn(Date, 'now');
    m.ingest.ingest.mockImplementation(async () => {
      clock.mockReturnValue(NOW + 21 * 60_000);
      return { id: 'x', created: true };
    });
    const res = await m.svc.syncLatestMovies();
    clock.mockRestore();
    expect(m.prisma.movieSyncState.upsert.mock.calls.map((c: any[]) => c[0].where.movieSlug)).toEqual(['a']);
    expect(res).toMatchObject({ processed: 1 });
  });

  it('writes nothing to a movie we host and tells nobody about it', async () => {
    const m = mk({
      watermarkMinsAgo: 30,
      pages: [[item('ours', 1, { kind: 'series', episodeCurrent: 'Tập 2' })]],
      existingSlugs: ['ours'],
      hosted: ['ours'],
    });
    await m.svc.syncLatestMovies();
    expect(m.ingest.ingest).not.toHaveBeenCalled();
    expect(m.writer.upsert).not.toHaveBeenCalled();
    expect(m.writer.assignSlug).not.toHaveBeenCalled();
    expect(m.events.emit).not.toHaveBeenCalled();
  });

  it('treats an item exactly at the watermark as already synced', async () => {
    const m = mk({ watermarkMinsAgo: 30, pages: [[item('same', 30)]] });
    await m.svc.syncLatestMovies();
    expect(m.ingest.ingest).not.toHaveBeenCalled();
  });

  it.each([
    ['null', () => null],
    [
      'throw',
      () => {
        throw new Error('kk down');
      },
    ],
  ])(
    'stores a stub from list data (syncedAt untouched) and advances the watermark when ingest gives %s',
    async (_n, ing) => {
      const m = mk({
        watermarkMinsAgo: 30,
        pages: [[item('a', 1, { content: 'list text', origin_name: 'A orig' })]],
        ingest: ing as any,
      });
      await m.svc.syncLatestMovies();
      const rec = m.writer.upsert.mock.calls[0][0];
      expect(rec).toMatchObject({ slug: 'a', provider: 'kkphim', title: 'N-a', description: 'list text' });
      expect(rec.syncedAt).toBeUndefined();
      expect(m.prisma.movieSyncState.upsert).toHaveBeenCalledWith(
        expect.objectContaining({ where: { movieSlug: 'a' } }),
      );
    },
  );

  it('updates the existing row with the stub instead of creating a second one', async () => {
    const m = mk({ watermarkMinsAgo: 30, pages: [[item('a', 1)]], existingSlugs: ['a'], ingest: () => null });
    await m.svc.syncLatestMovies();
    expect(m.writer.upsert).toHaveBeenCalledTimes(1);
    const rec = m.writer.upsert.mock.calls[0][0];
    expect(rec.id).toBe('row-a');
    expect(rec.syncedAt).toBeUndefined();
  });

  describe('episode.released', () => {
    const series = (slug: string, ep: string, extra: any = {}) =>
      item(slug, 1, { kind: 'series', episodeCurrent: ep, ...extra });

    it('is emitted for a series whose latest episode changed and whose row existed before', async () => {
      const m = mk({
        watermarkMinsAgo: 30,
        pages: [[series('s', 'Tập 5')]],
        existingSlugs: ['s'],
        states: { s: { latestEpisode: 'Tập 4' } },
      });
      const res = await m.svc.syncLatestMovies();
      expect(emitted(m.events, 'episode.released')).toHaveLength(1);
      expect(emitted(m.events, 'episode.released')[0][1]).toMatchObject({
        movieId: 'row-s',
        episodeNumber: 5,
        isCompleted: false,
      });
      expect(res).toMatchObject({ alerts: 1 });
    });
    it('is not emitted for an episode of more than three days ago', async () => {
      const day = 24 * 60;
      const m = mk({
        watermarkMinsAgo: 10 * day,
        pages: [[item('s', 4 * day, { kind: 'series', episodeCurrent: 'Tập 5' })]],
        existingSlugs: ['s'],
        states: { s: { latestEpisode: 'Tập 4' } },
      });
      await m.svc.syncLatestMovies();
      expect(m.ingest.ingest).toHaveBeenCalledWith('s');
      expect(emitted(m.events, 'episode.released')).toHaveLength(0);
    });
    it('is not emitted for a brand-new movie (no row before the ingest)', async () => {
      const m = mk({ watermarkMinsAgo: 30, pages: [[series('s', 'Tập 1')]], existingSlugs: [] });
      await m.svc.syncLatestMovies();
      expect(emitted(m.events, 'episode.released')).toHaveLength(0);
    });
    it('is not emitted when the episode did not change', async () => {
      const m = mk({
        watermarkMinsAgo: 30,
        pages: [[series('s', 'Tập 5')]],
        existingSlugs: ['s'],
        states: { s: { latestEpisode: 'Tập 5' } },
      });
      await m.svc.syncLatestMovies();
      expect(emitted(m.events, 'episode.released')).toHaveLength(0);
    });
    it('is not emitted for a single movie', async () => {
      const m = mk({
        watermarkMinsAgo: 30,
        pages: [[item('f', 1, { kind: 'single', episodeCurrent: 'Full' })]],
        existingSlugs: ['f'],
        states: { f: { latestEpisode: 'HD' } },
      });
      await m.svc.syncLatestMovies();
      expect(emitted(m.events, 'episode.released')).toHaveLength(0);
    });
    it.each(['hoathinh', 'tvshows'])('is emitted for type %s', async (type) => {
      const m = mk({
        watermarkMinsAgo: 30,
        pages: [[item('x', 1, { kind: type, episodeCurrent: 'Tập 2' })]],
        existingSlugs: ['x'],
        states: { x: { latestEpisode: 'Tập 1' } },
      });
      await m.svc.syncLatestMovies();
      expect(emitted(m.events, 'episode.released')).toHaveLength(1);
    });
  });

  it('gives a pending favorite placeholder the slug before ingest, then emits movie.available without a second row', async () => {
    const order: string[] = [];
    const m = mk({
      watermarkMinsAgo: 30,
      pages: [[item('real-slug', 1, { tmdbId: '777' })]],
      pending: [{ movieId: 'ph1', movie: { slug: null, externalId: '777', title: 'Pending' } }],
      ingest: () => {
        order.push('ingest');
        return { id: 'ph1', created: false };
      },
    });
    m.writer.assignSlug.mockImplementation(async (id: string) => {
      order.push(`slug:${id}`);
    });
    await m.svc.syncLatestMovies();
    expect(order).toEqual(['slug:ph1', 'ingest']);
    expect(m.writer.assignSlug).toHaveBeenCalledWith('ph1', 'real-slug');
    const avail = emitted(m.events, 'movie.available');
    expect(avail).toHaveLength(1);
    expect(avail[0][1]).toMatchObject({ movieId: 'ph1', lang: 'Vietsub' });
    expect(m.writer.upsert).not.toHaveBeenCalled();
  });

  it('does not emit movie.available for a favorite whose TMDB id is not in the list', async () => {
    const m = mk({
      watermarkMinsAgo: 30,
      pages: [[item('other', 1, { tmdbId: '1' })]],
      pending: [{ movieId: 'ph1', movie: { slug: null, externalId: '777', title: 'Pending' } }],
    });
    await m.svc.syncLatestMovies();
    expect(emitted(m.events, 'movie.available')).toHaveLength(0);
    expect(m.writer.assignSlug).not.toHaveBeenCalled();
  });

  describe('backfill', () => {
    it('ingests rows with syncedAt null, limited by MOVIE_BACKFILL_PER_RUN', async () => {
      const rows = [
        { id: 'r1', slug: 'b1' },
        { id: 'r2', slug: 'b2' },
      ];
      const m = mk({ backfill: rows, backfillPerRun: '2' });
      const res = await m.svc.syncLatestMovies();
      expect(m.writer.findUnsynced).toHaveBeenCalledWith(2);
      expect(m.ingest.ingest.mock.calls.map((c: any[]) => c[0])).toEqual(['b1', 'b2']);
      expect(res).toMatchObject({ backfilled: 2 });
    });
    it('defaults to 40 rows per run', async () => {
      const m = mk();
      await m.svc.syncLatestMovies();
      expect(m.writer.findUnsynced).toHaveBeenCalledWith(40);
    });
    it('marks a movie gone from KKPhim as synced so it is not retried forever', async () => {
      const m = mk({ backfill: [{ id: 'r1', slug: 'gone' }], ingest: () => null });
      await m.svc.syncLatestMovies();
      expect(m.writer.markSynced).toHaveBeenCalledWith('r1');
    });
    it('leaves a row whose ingest threw for the next run and continues with the others', async () => {
      const m = mk({
        backfill: [
          { id: 'r1', slug: 'bad' },
          { id: 'r2', slug: 'ok' },
        ],
        ingest: (slug) => {
          if (slug === 'bad') throw new Error('db');
          return { id: 'r2', created: false };
        },
      });
      const res = await m.svc.syncLatestMovies();
      expect(m.writer.markSynced).not.toHaveBeenCalled();
      expect(m.ingest.ingest).toHaveBeenCalledTimes(2);
      expect(res).toMatchObject({ backfilled: 1 });
    });
  });

  describe('cron log and lock', () => {
    it('ends SUCCESS with counts and releases the lock', async () => {
      const m = mk({
        watermarkMinsAgo: 30,
        pages: [[item('a', 1), item('b', 2)]],
        backfill: [{ id: 'r1', slug: 'x' }],
      });
      await m.svc.syncLatestMovies();
      expect(m.prisma.cronJobLog.create).toHaveBeenCalledWith({
        data: { jobName: 'MovieSyncCron', status: 'RUNNING' },
      });
      expect(m.prisma.cronJobLog.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'log1' },
          data: expect.objectContaining({ status: 'SUCCESS', processedCount: 3, alertCount: 0 }),
        }),
      );
      expect(m.redis.del).toHaveBeenCalledWith('lock:movie:sync_cron');
    });
    it('ends FAILED with the error message, rethrows and still releases the lock', async () => {
      const m = mk({ watermarkMinsAgo: 30 });
      m.get.mockRejectedValue(new Error('list endpoint down'));
      await expect(m.svc.syncLatestMovies()).rejects.toThrow('list endpoint down');
      expect(m.prisma.cronJobLog.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'log1' },
          data: expect.objectContaining({ status: 'FAILED', errorMessage: 'list endpoint down' }),
        }),
      );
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
