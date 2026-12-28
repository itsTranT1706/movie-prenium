import { API, PASSWORD, randomIp, TestApp, TestUser } from './support/app';
import request from 'supertest';

describe('US5: accounts and input', () => {
  let app: TestApp;
  let user: TestUser;
  beforeAll(async () => {
    app = await TestApp.start();
    user = await app.user('PRO');
  });
  afterAll(() => app.stop());

  const tryLogin = (email: string, password: string) =>
    app.anonymous(randomIp()).post('/auth/login', { email, password });

  it('stops guessing one account from many addresses', async () => {
    const victim = await app.user();
    for (let i = 0; i < 10; i++) await tryLogin(victim.email, `sai-mat-khau-${i}`).expect(200);
    const res = await tryLogin(victim.email, PASSWORD).expect(429);
    expect(res.body).toMatchObject({ code: 'RATE_LIMITED' });
    await tryLogin(user.email, PASSWORD).expect(200);
  });

  it('answers an unknown email exactly like a wrong password', async () => {
    const wrong = await tryLogin(user.email, 'sai-mat-khau');
    const unknown = await tryLogin('khong-ton-tai@example.test', 'sai-mat-khau');
    expect(unknown.body).toEqual(wrong.body);
  });

  it.each<[string, 'post' | 'patch', string, object]>([
    ['a watchlist name that is an object', 'post', '/watchlists', { name: { a: 1 } }],
    ['a watchlist without a name', 'post', '/watchlists', {}],
    ['a very long watchlist name', 'post', '/watchlists', { name: 'a'.repeat(5000) }],
    ['a history entry without a movie', 'post', '/watch-history', { episodeNumber: 1 }],
    ['a negative episode', 'post', '/watch-history', { movieId: 'x', episodeNumber: -3 }],
    ['progress that is text', 'post', '/watch-history/progress', { movieId: 'x', watchedTime: 'abc', duration: 1 }],
    [
      'a registration with a huge password',
      'post',
      '/auth/register',
      { email: 'a@example.test', password: 'a'.repeat(5000) },
    ],
  ])('refuses %s', async (_name, method, path, body) => {
    await user[method](path, body).expect(400);
  });

  it('refuses an oversized profile', async () => {
    await user.patch(`/users/${user.id}`, { bio: 'a'.repeat(5000) }).expect(400);
  });

  it('reads the TMDB id of a collection request', async () => {
    await user.get('/movies/phim.tmdb.123/collection?mediaType=tv').expect(200, { success: true, data: null });
    await user.get('/movies/phim/collection').expect(400);
  });

  it('has no test endpoints', async () => {
    await user.get('/sync/test-me').expect(404);
  });

  it('writes no personal data or credentials to the log', async () => {
    const lines: string[] = [];
    const sinks = [
      jest.spyOn(process.stdout, 'write').mockImplementation((s) => lines.push(String(s)) > 0),
      jest.spyOn(process.stderr, 'write').mockImplementation((s) => lines.push(String(s)) > 0),
      ...(['log', 'warn', 'error', 'info', 'debug'] as const).map((level) =>
        jest
          .spyOn(console, level)
          .mockImplementation(
            (...args: unknown[]) =>
              void lines.push(args.map((a) => (typeof a === 'string' ? a : JSON.stringify(a))).join(' ')),
          ),
      ),
    ];
    const noisy = await TestApp.start({ database: false, logs: true });
    let someone: TestUser;
    try {
      someone = await noisy.user('PRO');
      const admin = await noisy.user('ADMIN');
      const movie = await noisy.movie('nhat-ky');
      await someone.post('/watch-history', { movieId: movie.id, episodeNumber: 1 });
      await someone.post('/watch-history/progress', {
        movieId: movie.id,
        watchedTime: 30,
        duration: 100,
        episodeNumber: 1,
      });
      await someone.post(`/favorites/${movie.id}`, {});
      await admin.patch(`/users/admin/${someone.id}/tier`, { tier: 'PRO' });
      await request(noisy.url).post(`${API}/auth/refresh`).set('Cookie', someone.refreshCookie);
      await noisy.stop();
    } finally {
      sinks.forEach((s) => s.mockRestore());
    }
    const log = lines.join('\n');
    expect(log.length).toBeGreaterThan(0);
    const session = (
      JSON.parse(Buffer.from(someone.token.split('.')[1], 'base64url').toString()) as { sessionId: string }
    ).sessionId;
    for (const secret of [someone.email, someone.token, session, someone.refreshCookie.split('=')[1]]) {
      expect(log).not.toContain(secret);
    }
  });
});
