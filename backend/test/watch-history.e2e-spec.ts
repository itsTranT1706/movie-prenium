import { FlushProgressJob } from '@/modules/watch-history/infrastructure/jobs/flush-progress.job';
import { TestApp, TestUser } from './support/app';

describe('watch history', () => {
  let app: TestApp;
  let user: TestUser;
  beforeAll(async () => {
    app = await TestApp.start();
    user = await app.user('PRO');
  });
  afterAll(() => app.stop());

  const flush = () => app.nest.get(FlushProgressJob).run();
  const saved = (userId: string, movieId: string) =>
    app.prisma.watchHistory.findUnique({ where: { userId_movieId: { userId, movieId } } });
  const progress = (watchedTime: number, body: object) => ({ watchedTime, duration: 1000, episodeNumber: 1, ...body });

  it('refuses progress for a movie that does not exist', async () => {
    await user.post('/watch-history/progress', progress(10, { movieId: 'khong-co' })).expect(404);
  });

  it('saves everyone else when one entry can no longer be written', async () => {
    const [gone, kept] = [await app.movie('bi-xoa'), await app.movie('con-lai')];
    const [leaver, stayer] = [await app.user('PRO'), await app.user('PRO')];
    await user.post('/watch-history/progress', progress(10, { movieId: gone.id })).expect(201);
    await leaver.post('/watch-history/progress', progress(10, { movieId: kept.id })).expect(201);
    await stayer.post('/watch-history/progress', progress(20, { movieId: kept.id })).expect(201);
    await app.prisma.movie.delete({ where: { id: gone.id } });
    await app.prisma.user.delete({ where: { id: leaver.id } });
    await flush();
    expect(await saved(stayer.id, kept.id)).toMatchObject({ watchedTime: 20, completed: false });
  });

  it('tries again after the database was away', async () => {
    const movie = await app.movie('thu-lai');
    await user.post('/watch-history/progress', progress(30, { movieId: movie.id })).expect(201);
    const broken = jest.spyOn(app.prisma, '$executeRaw').mockRejectedValueOnce(new Error('connection lost'));
    await flush();
    expect(await saved(user.id, movie.id)).toBeNull();
    broken.mockRestore();
    await flush();
    expect(await saved(user.id, movie.id)).toMatchObject({ watchedTime: 30 });
  });

  it('knows the difference between a finished film and a finished episode', async () => {
    const film = await app.movie('phim-le', { mediaType: 'MOVIE' });
    const show = await app.movie('phim-bo', { mediaType: 'TV', status: 'ongoing' });
    for (const movie of [film, show]) {
      await user.post('/watch-history/progress', progress(990, { movieId: movie.slug, flush: true })).expect(201);
    }
    expect(await saved(user.id, film.id)).toMatchObject({ completed: true });
    expect(await saved(user.id, show.id)).toMatchObject({ completed: false });
  });

  it('shows the newest position before it reaches the database', async () => {
    const viewer = await app.user('PRO');
    const movie = await app.movie('dang-xem-do');
    await viewer.post('/watch-history', { movieId: `${movie.slug}.tmdb.12`, episodeNumber: 1 }).expect(201);
    await viewer.post('/watch-history/progress', progress(77, { movieId: movie.id })).expect(201);
    const res = await viewer.get('/watch-history/continue').expect(200);
    expect(res.body).toMatchObject([{ watchedTime: 77, duration: 1000, movie: { slug: 'dang-xem-do' } }]);
    await viewer.delete('/watch-history', { movieId: movie.id }).expect(200);
    expect((await viewer.get('/watch-history/continue')).body).toEqual([]);
  });
});
