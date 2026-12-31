import { SendReleaseRemindersUseCase, SyncScheduleUseCase } from '@/modules/release-schedule/application';
import { NotifyAboutMovieUseCase } from '@/modules/notification/application';
import { TestApp, TestUser } from './support/app';

/** 09:00 on 30 December in Vietnam. */
const NOW = Date.parse('2026-12-30T02:00:00Z');
const at = (time: string) => Date.parse(`2026-12-30T${time}:00+07:00`);

const item = (key: string, changes: object = {}) => ({
  key,
  titleKey: key.split(':').slice(0, 2).join(':'),
  kind: key.startsWith('tv') ? 'episode' : 'movie',
  date: '2026-12-30',
  time: null,
  slug: null,
  tmdbId: Number(key.split(':')[1]),
  tmdbType: key.split(':')[0],
  title: `Phim ${key}`,
  episode: key.startsWith('tv') ? Number(key.split(':')[3]) : null,
  season: 1,
  genres: [],
  ...changes,
});

describe('the release schedule', () => {
  let app: TestApp;
  let user: TestUser;
  let seriesId: string;

  const sync = (now = NOW) => app.nest.get(SyncScheduleUseCase).execute(now);
  const list = async (who = user, query = '?from=2026-12-30&to=2027-01-05') =>
    ((await who.get(`/release-schedule${query}`).expect(200)).body as { data: { items: any[] } }).data.items;
  const told = async (type: string) => {
    await new Promise((r) => setTimeout(r, 200));
    return app.prisma.notification.findMany({ where: { userId: user.id, type }, orderBy: { createdAt: 'asc' } });
  };

  beforeAll(async () => {
    app = await TestApp.start();
    user = await app.user('PRO');
    seriesId = (await app.movie('phim-bo', { externalId: '7', mediaType: 'TV' })).id;
    const hosted = await app.movie('cua-minh', { exclusiveOnly: true });
    await app.prisma.exclusiveMovie.create({ data: { cmsMovieId: 'cms-1', movieId: hosted.id } });
    await app.movie('da-an', { exclusiveOnly: true });
  });
  afterAll(() => app.stop());

  it('stays empty with a CMS that has no schedule', async () => {
    expect(await sync()).toBeNull();
    expect(await list()).toEqual([]);
  });

  it('copies the schedule and finds the movies in the catalog', async () => {
    app.cms.schedule = [
      item('tv:7:1:4', { slug: 'phim-bo', lastEpisode: 5 }),
      item('tv:7:1:6', { date: '2027-01-02' }),
      item('tv:8:1:1', { slug: 'cua-minh', time: '20:00' }),
      item('movie:9', { date: '2027-01-02' }),
      item('movie:10', { slug: 'da-an' }),
      item('movie:11', { date: 'hỏng' }),
    ];
    expect(await sync()).toBe(5);
    expect(app.cms.calls.at(-1)).toBe('GET /phephim/schedule?from=2026-12-23&to=2027-02-28');
    const items = await list();
    expect(items.map((i) => [i.id, i.date, i.time, i.movie?.slug ?? null, i.movie?.isExclusive ?? null])).toEqual([
      ['tv:8:1:1', '2026-12-30', '20:00', 'cua-minh', true],
      ['movie:10', '2026-12-30', null, null, null],
      ['tv:7:1:4', '2026-12-30', null, 'phim-bo', false],
      ['movie:9', '2027-01-02', null, null, null],
      ['tv:7:1:6', '2027-01-02', null, 'phim-bo', false],
    ]);
    expect(items[2]).toMatchObject({ episode: 4, lastEpisode: 5, isReminded: false, isFollowed: false });
  });

  it('is for premium accounts and for a month at most', async () => {
    await (await app.user('FREE')).get('/release-schedule').expect(404);
    for (const query of [
      '?from=2026-12-30&to=2026-12-29',
      '?from=2026-12-01&to=2027-12-01',
      '?from=x',
      '?from=2027-13-45',
    ])
      await user.get(`/release-schedule${query}`).expect(400);
    await user.get('/release-schedule').expect(200);
  });

  it('remembers what each person wants to be told of', async () => {
    for (const key of ['tv:7', 'tv:8', 'movie:9']) await user.put(`/release-schedule/reminders/${key}`).expect(200);
    await user.put('/release-schedule/reminders/tv:8').expect(200);
    await user.put('/release-schedule/reminders/movie:404').expect(404);
    const reminded = (await list()).filter((i) => i.isReminded).map((i) => i.id);
    expect(reminded).toEqual(['tv:8:1:1', 'tv:7:1:4', 'movie:9', 'tv:7:1:6']);
    expect((await list(await app.user('PRO'))).some((i) => i.isReminded || i.isFollowed)).toBe(false);

    await user.delete('/release-schedule/reminders/tv:7').expect(200);
    expect((await list()).find((i) => i.titleKey === 'tv:7')).toMatchObject({ isReminded: false, isFollowed: false });
    await app.prisma.favorite.create({ data: { userId: user.id, movieId: seriesId } });
    expect((await list()).find((i) => i.titleKey === 'tv:7')).toMatchObject({
      isReminded: false,
      isFollowed: true,
      movie: { isFavorite: true },
    });
    await user.put('/release-schedule/reminders/tv:7').expect(200);
  });

  it('tells them once, at the time of the release', async () => {
    const send = (time: string) => app.nest.get(SendReleaseRemindersUseCase).execute(at(time));
    expect(await send('19:59')).toBe(0);
    expect(await send('20:00')).toBe(1);
    expect(await send('20:05')).toBe(0);
    // A synced copy of the same day does not start over.
    await sync();
    expect(await send('21:00')).toBe(0);
    const [notice, ...more] = await told('RELEASE_REMINDER');
    expect(more).toEqual([]);
    expect(notice).toMatchObject({
      message: 'Tập 1 của "Phim tv:8:1:1" phát hành hôm nay.',
      data: { linkUrl: '/movies/cua-minh' },
    });
  });

  it('leaves the movies of the catalog to the news of the sync job', async () => {
    const about = app.nest.get(NotifyAboutMovieUseCase);
    const event = { movieId: seriesId, movieTitle: 'Phim', lang: 'Vietsub' };
    await app.prisma.favorite.deleteMany({ where: { userId: user.id } });
    await about.episodeReleased({ ...event, episodeNumber: 4, isCompleted: false });
    expect(await told('EPISODE_RELEASE')).toHaveLength(1);

    const { id } = await app.movie('phim-rap', { externalId: '9', mediaType: 'MOVIE' });
    await about.available({ ...event, movieId: id });
    await about.available({ ...event, movieId: id });
    expect(await told('MOVIE_AVAILABLE')).toHaveLength(1);
  });

  it('follows the CMS, but keeps the past and survives an empty answer', async () => {
    app.cms.schedule = [item('movie:9', { date: '2027-01-03' })];
    await sync(NOW + 86_400_000);
    expect((await list()).map((i) => [i.id, i.date])).toEqual([
      ['tv:8:1:1', '2026-12-30'],
      ['movie:10', '2026-12-30'],
      ['tv:7:1:4', '2026-12-30'],
      ['movie:9', '2027-01-03'],
    ]);
    app.cms.schedule = [];
    expect(await sync()).toBeNull();
    expect(await list()).toHaveLength(4);
  });
});
