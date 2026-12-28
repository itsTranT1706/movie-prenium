import { MovieIngestService } from '@/modules/movie/application';
import { TestApp, TestUser } from './support/app';

type Body<T> = { success: boolean; error?: string; data: T };

describe('what editors manage', () => {
  let app: TestApp;
  let admin: TestUser;
  let pro: TestUser;
  beforeAll(async () => {
    app = await TestApp.start();
    [admin, pro] = await Promise.all([app.user('ADMIN'), app.user('PRO')]);
  });
  afterAll(() => app.stop());

  describe('banners', () => {
    const TMDB = 'https://image.tmdb.org/t/p/w500/a.jpg';

    it.each(['posterUrl', 'backdropUrl', 'logoUrl'])('never keep a TMDB link in %s', async (field) => {
      const refused = await admin.post('/top-banners', { title: 'T', [field]: TMDB }).expect(201);
      expect(refused.body).toMatchObject({ success: false, error: expect.stringMatching(/storage|TMDB/) });
      const made = (await admin.post('/top-banners', { title: 'T' })).body as Body<{ id: string }>;
      expect((await admin.put(`/top-banners/${made.data.id}`, { [field]: TMDB })).body).toMatchObject({
        success: false,
      });
      expect(await app.prisma.topBanner.count({ where: { [field]: { contains: 'tmdb.org' } } })).toBe(0);
    });

    it('show the texts of their movie, keep their own pictures and drop emptied fields', async () => {
      await app.movie('phim-banner', { title: 'Tên mới', lang: 'Vietsub', posterUrl: 'movies/poster/m.webp' });
      const { data } = (
        await admin.post('/top-banners', {
          title: 'Tên cũ',
          slug: 'phim-banner',
          releaseDate: '2024',
          trailerUrl: 'https://youtu.be/x',
          backdropUrl: 'movies/backdrop/b.webp',
        })
      ).body as Body<{ id: string }>;
      expect(data).toMatchObject({
        title: 'Tên mới',
        lang: 'Vietsub',
        releaseDate: '2024',
        backdropUrl: expect.stringContaining('movies/backdrop/b.webp'),
      });
      await admin.put(`/top-banners/${data.id}`, { trailerUrl: null }).expect(200);
      const shown = (
        (await pro.get('/top-banners').expect(200)).body as Body<{ id: string; trailerUrl: string | null }[]>
      ).data;
      expect(shown.find((b) => b.id === data.id)).toMatchObject({ trailerUrl: null });
    });

    it('take their order from a list of ids', async () => {
      const all = ((await admin.get('/top-banners/admin')).body as Body<{ id: string }[]>).data.map((b) => b.id);
      await admin.post('/top-banners/reorder', { ids: [...all].reverse() }).expect(201);
      const after = ((await admin.get('/top-banners/admin')).body as Body<{ id: string }[]>).data.map((b) => b.id);
      expect(after).toEqual([...all].reverse());
    });
  });

  describe('rows of the home page', () => {
    it('hold movies once, in order, and hide what is switched off', async () => {
      await admin.post('/curated-lists', { key: 'hot', title: 'Phim hot', layoutType: 'POSTER_ROW' }).expect(201);
      expect((await admin.post('/curated-lists', { key: 'hot', title: 'x' })).body).toMatchObject({ success: false });
      await Promise.all(['a', 'b', 'c'].map((slug) => app.movie(`hot-${slug}`)));

      const bulk = await admin.post('/curated-movies/bulk', {
        movies: [
          { listKey: 'hot', slug: 'hot-a', externalId: 'hot-a' },
          { listKey: 'hot', slug: 'hot-b' },
          { listKey: 'hot', slug: 'hot-a' },
        ],
      });
      expect(bulk.body).toMatchObject({
        success: true,
        data: { addedCount: 2, skippedCount: 1, added: [{ order: 0, externalId: null }, { order: 1 }] },
      });
      const off = (await admin.post('/curated-movies', { listKey: 'hot', slug: 'hot-c', isActive: false }))
        .body as Body<{ id: string }>;

      const shown = await pro.get('/curated-movies?listKey=HOT&limit=1&page=1').expect(200);
      expect(shown.body).toMatchObject({ success: true, pagination: { total: 2, totalPages: 2 } });
      expect(((await admin.get('/curated-movies/admin?listKey=hot')).body as Body<object[]>).data).toHaveLength(3);
      await admin.delete(`/curated-movies/${off.data.id}`).expect(200);
      expect((await pro.get('/curated-lists')).body).toMatchObject({ data: [{ key: 'hot', moviesCount: 2 }] });
    });

    it('edit the movie behind an entry, but not with a wrong logo or a TMDB picture', async () => {
      const movie = await app.movie('sua-phim', { logoUrl: 'movies/logo/cu.webp', posterUrl: 'movies/poster/cu.webp' });
      const { data } = (await admin.post('/curated-movies', { listKey: 'hot', slug: 'sua-phim' })).body as Body<{
        id: string;
      }>;
      await admin
        .patch(`/curated-movies/${data.id}`, {
          title: 'Đã sửa',
          logoUrl: 'movies/poster/cu.webp',
          posterUrl: 'https://image.tmdb.org/t/p/w500/x.jpg',
          category: 'KOREA',
        })
        .expect(200);
      expect(await app.prisma.movie.findUnique({ where: { id: movie.id } })).toMatchObject({
        title: 'Đã sửa',
        logoUrl: 'movies/logo/cu.webp',
        posterUrl: 'movies/poster/cu.webp',
      });
    });

    it('refresh a movie through the sync pipeline', async () => {
      const ingest = jest.spyOn(app.nest.get(MovieIngestService), 'ingest').mockResolvedValueOnce(null);
      const [{ id }] = ((await admin.get('/curated-movies/admin?listKey=hot')).body as Body<{ id: string }[]>).data;
      expect((await admin.post(`/curated-movies/${id}/refresh`)).body).toMatchObject({
        success: false,
        error: expect.stringContaining('on any provider'),
      });
      expect(ingest).toHaveBeenCalled();
      ingest.mockRestore();
    });
  });
});
