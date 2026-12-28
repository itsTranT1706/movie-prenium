import { TestApp, TestUser } from './support/app';

interface Handed {
  url: string;
  protection: string;
  drm: object | null;
  watermark: string;
  offlineExpiresAt?: string;
}

describe('US3: exclusive movies and tracing', () => {
  let app: TestApp;
  let pro: TestUser;
  let admin: TestUser;

  beforeAll(async () => {
    app = await TestApp.start();
    [pro, admin] = await Promise.all([app.user('PRO'), app.user('ADMIN')]);
    for (const slug of ['doc-quyen', 'phim-khac']) {
      app.cms.addMovie(slug);
      const movie = await app.movie(slug);
      await app.prisma.exclusiveMovie.create({ data: { movieId: movie.id, cmsMovieId: slug } });
    }
  });
  afterAll(() => app.stop());

  const ask = async (user: TestUser, kind: 'playback' | 'offline', source: string) =>
    ((await user.post(`/movies/doc-quyen/exclusive/${source}/${kind}`).expect(200)).body as { data: Handed }).data;

  it('is hidden from everyone without PRO, the server key included', async () => {
    const free = await app.user('FREE');
    await free.post('/movies/doc-quyen/exclusive/doc-quyen-aes/playback').expect(404);
    await app.anonymous().post('/movies/doc-quyen/exclusive/doc-quyen-aes/playback').expect(404);
    await app
      .anonymous()
      .post('/movies/doc-quyen/exclusive/doc-quyen-aes/playback')
      .set('x-server-api-key', process.env.SERVER_API_KEY!)
      .expect(401);
  });

  it('gives every stream a watermark, the same one for the same account', async () => {
    const [aes, drm] = [await ask(pro, 'playback', 'doc-quyen-aes'), await ask(pro, 'playback', 'doc-quyen-drm')];
    expect(aes).toMatchObject({ protection: 'aes128', drm: null, watermark: expect.stringMatching(/^[A-Z2-9]{8}$/) });
    expect(drm.watermark).toBe(aes.watermark);
    expect((await ask(admin, 'playback', 'doc-quyen-aes')).watermark).not.toBe(aes.watermark);
  });

  it.each(['doc-quyen-aes', 'doc-quyen-drm'])(
    'puts an end date of seven days on the download of %s',
    async (source) => {
      const { offlineExpiresAt } = await ask(pro, 'offline', source);
      const days = (new Date(offlineExpiresAt!).getTime() - Date.now()) / 86_400_000;
      expect(days).toBeGreaterThan(6.99);
      expect(days).toBeLessThanOrEqual(7);
    },
  );

  it('never opens a source through another movie', async () => {
    await pro.post('/movies/doc-quyen/exclusive/phim-khac-aes/playback').expect(404);
  });

  it('gives ordinary movies the same code', async () => {
    const res = await pro.get('/users/me/watermark').expect(200);
    expect(res.body).toMatchObject({
      success: true,
      data: { code: (await ask(pro, 'playback', 'doc-quyen-aes')).watermark },
    });
    await (await app.user('FREE')).get('/users/me/watermark').expect(404);
  });

  it('leads an admin from a code to the account and what it was given', async () => {
    const viewer = await app.user('PRO');
    const { watermark } = await ask(viewer, 'offline', 'doc-quyen-aes');
    const res = await admin.get(`/admin/exclusive/trace/${watermark.toLowerCase()}`).expect(200);
    expect(res.body).toMatchObject({
      success: true,
      data: {
        user: { id: viewer.id, email: viewer.email, tier: 'PRO' },
        playbacks: [
          { movieSlug: 'doc-quyen', sourceId: 'doc-quyen-aes', kind: 'offline', ip: expect.stringMatching(/^10\./) },
        ],
      },
    });
    await pro.get(`/admin/exclusive/trace/${watermark}`).expect(403);
    await admin.get('/admin/exclusive/trace/ZZZZZZZZ').expect(404);
    await admin.get('/admin/exclusive/trace/khong-dung-dang').expect(400);
  });
});
