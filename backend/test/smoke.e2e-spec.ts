import request from 'supertest';
import { API, PASSWORD, TestApp, TestUser } from './support/app';

/** The parts of the API the website and the app rely on today. Refactoring must keep every one of these. */
describe('existing API behaviour', () => {
  let app: TestApp;
  let free: TestUser;
  let pro: TestUser;
  let admin: TestUser;

  beforeAll(async () => {
    app = await TestApp.start();
    [free, pro, admin] = await Promise.all([app.user('FREE'), app.user('PRO'), app.user('ADMIN')]);
  });
  afterAll(() => app.stop());

  describe('account', () => {
    it('answers the profile of the signed-in user', async () => {
      const res = await free.get('/auth/me').expect(200);
      expect(res.body).toMatchObject({
        success: true,
        data: { id: free.id, email: free.email, role: 'USER', tier: 'FREE', isActivated: false },
      });
      expect(JSON.stringify(res.body)).not.toContain('password');
    });

    it('answers 200 with success false for wrong credentials', async () => {
      const res = await app
        .anonymous()
        .post('/auth/login', { email: free.email, password: 'sai-mat-khau' })
        .expect(200);
      expect(res.body).toEqual({ success: false, error: 'Invalid credentials' });
    });

    it('rotates the refresh token and ends the old session', async () => {
      const user = await app.user('FREE');
      const res = await request(app.url).post(`${API}/auth/refresh`).set('Cookie', user.refreshCookie).expect(200);
      expect(res.body).toMatchObject({ success: true, data: { accessToken: expect.any(String) } });
      expect(res.get('Set-Cookie')![0]).toMatch(/^refreshToken=.+HttpOnly/);
      await user.get('/auth/me').expect(401);
    });

    it('ends the session on logout', async () => {
      const user = await app.user('FREE');
      await user.post('/auth/logout').set('Cookie', user.refreshCookie).expect(200);
      await user.get('/auth/me').expect(401);
    });

    it('signs other devices out after a password change', async () => {
      const user = await app.user('FREE');
      const phone = await app.login(user.email, user.id);
      await user
        .patch(`/users/${user.id}/password`, { currentPassword: PASSWORD, newPassword: 'mat-khau-moi-456' })
        .expect(200);
      await phone.get('/auth/me').expect(401);
      await user.get('/auth/me').expect(200);
    });

    it('hides the email of other users', async () => {
      const res = await free.get(`/users/${pro.id}`).expect(200);
      expect((res.body as { data: object }).data).not.toHaveProperty('email');
      await free.patch(`/users/${pro.id}`, { name: 'x' }).expect(403);
    });

    it('applies a new tier to sessions that are already open', async () => {
      const user = await app.user('FREE');
      await user.get('/movies/top').expect(404);
      await admin.patch(`/users/admin/${user.id}/tier`, { tier: 'PRO' }).expect(200);
      await user.get('/movies/top').expect(200);
    });
  });

  describe('catalog', () => {
    beforeAll(async () => {
      await app.movie('dao-hai-tac', {
        title: 'Đảo Hải Tặc',
        genres: ['Hành Động'],
        genreSlugs: ['hanh-dong'],
        year: 2024,
        kkType: 'series',
      });
    });

    it('is invisible without PRO', async () => {
      await app.anonymous().get('/movies/filter').expect(404);
      await free.get('/movies/filter').expect(404);
    });

    it('filters and searches without accents', async () => {
      const filtered = await pro.get('/movies/filter?genres=hanh-dong').expect(200);
      expect(filtered.body).toMatchObject({
        success: true,
        data: [{ slug: 'dao-hai-tac', title: 'Đảo Hải Tặc' }],
        pagination: { total: 1, page: 1, totalPages: 1 },
      });
      const found = await pro.get('/movies/search/local?q=dao%20hai').expect(200);
      expect(found.body).toMatchObject({ success: true, data: { items: [{ slug: 'dao-hai-tac' }], total: 1 } });
      const unified = await pro.get('/movies/search/unified?q=hai%20tac').expect(200);
      expect(unified.body).toMatchObject({ success: true, data: { movies: [{ slug: 'dao-hai-tac' }], actors: [] } });
    });

    it('explains a movie that is not in the catalog', async () => {
      const res = await pro.get('/movies/khong-co-phim-nay').expect(404);
      expect(res.body).toMatchObject({ success: false, code: 'MOVIE_NOT_RELEASED' });
    });
  });

  describe('personal lists', () => {
    it('adds, lists and removes a favourite', async () => {
      const movie = await app.movie('yeu-thich');
      await pro.post(`/favorites/${movie.id}`, {}).expect(201);
      const list = await pro.get('/favorites').expect(200);
      expect(list.body).toMatchObject({ success: true, data: [{ movieId: movie.id, movie: { slug: 'yeu-thich' } }] });
      await pro.delete(`/favorites/${movie.id}`).expect(200);
      expect((await pro.get('/favorites')).body).toMatchObject({ data: [] });
    });

    it('creates a watchlist, adds a movie and keeps it private to its owner', async () => {
      const movie = await app.movie('trong-danh-sach');
      const created = await pro.post('/watchlists', { name: 'Cuối tuần' }).expect(201);
      const { id } = (created.body as { data: { id: string } }).data;
      await pro.post(`/watchlists/${id}/movies`, { movieId: movie.id }).expect(201);
      expect((await pro.get('/watchlists')).body).toMatchObject({ success: true });
      const other = await app.user('PRO');
      expect((await other.delete(`/watchlists/${id}`)).body).toMatchObject({ success: false });
    });

    it('saves progress and offers to continue', async () => {
      const movie = await app.movie('dang-xem');
      await pro.post('/watch-history', { movieId: movie.id, episodeNumber: 1 }).expect(201);
      const res = await pro.get('/watch-history/continue').expect(200);
      expect(JSON.stringify(res.body)).toContain('dang-xem');
    });
  });

  describe('watch together over REST', () => {
    it('creates a room without exposing the password hash', async () => {
      const res = await pro
        .post('/watch-together/rooms', {
          movieId: 'dao-hai-tac',
          title: 'Phòng thử',
          visibility: 'PRIVATE',
          password: 'bi-mat',
        })
        .expect(201);
      const { data } = res.body as { data: { publicCode: string } };
      expect(data).toMatchObject({ title: 'Phòng thử', publicCode: expect.stringMatching(/^\d{6}$/) });
      expect(data).not.toHaveProperty('password');
      await pro.get(`/watch-together/rooms/code/${data.publicCode}`).expect(200);
    });
  });

  describe('administration', () => {
    it.each(['/users/admin/all', '/movies/sync/logs', '/admin/exclusive/cms-movies'])(
      '%s needs an admin',
      async (path) => {
        await app
          .anonymous()
          .get(path)
          .expect((res) => expect([401, 404]).toContain(res.status));
        await pro.get(path).expect(403);
      },
    );
  });
});
