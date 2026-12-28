import { JwtService } from '@nestjs/jwt';
import request from 'supertest';
import { API, PASSWORD, randomIp, TestApp, TestUser } from './support/app';
import { caseTable, dataOf, http } from './support/case-table';

/** Attacks on accounts, sessions, roles and exclusive movies. */
describe('security cases: access', () => {
  const { check, save } = caseTable('security-cases-access.json');
  let app: TestApp;
  let an: TestUser;
  let binh: TestUser;
  let free: TestUser;
  let admin: TestUser;

  beforeAll(async () => {
    app = await TestApp.start();
    [an, binh, free, admin] = await Promise.all([
      app.user('PRO'),
      app.user('PRO'),
      app.user('FREE'),
      app.user('ADMIN'),
    ]);
    for (const slug of ['doc-quyen', 'phim-khac']) {
      app.cms.addMovie(slug);
      const movie = await app.movie(slug);
      await app.prisma.exclusiveMovie.create({ data: { movieId: movie.id, cmsMovieId: slug } });
    }
  });
  afterAll(async () => {
    save();
    await app.stop();
  });

  const handed = (userId: string) => app.prisma.exclusivePlayback.count({ where: { userId } });
  const play = (user: TestUser, source = 'doc-quyen-aes', kind = 'playback') =>
    user.post(`/movies/doc-quyen/exclusive/${source}/${kind}`);

  describe('PHIM', () => {
    check('PHIM-1', 'Hợp lệ', 'Tài khoản PRO xin link xem phim độc quyền', 'HTTP 200, có link và mã', async () => {
      const res = await play(an);
      const { url, watermark } = dataOf<{ url: string; watermark: string }>(res);
      return {
        ok: res.status === 200 && !!url && /^[A-Z2-9]{8}$/.test(watermark) && (await handed(an.id)) === 1,
        actual: http(res),
        data: `${await handed(an.id)} lượt cấp được ghi`,
      };
    });
    check('PHIM-2', 'Vi phạm', 'Tài khoản miễn phí xin cùng link đó', 'HTTP 404, không ghi lượt cấp', async () => {
      const res = await play(free);
      return {
        ok: res.status === 404 && !(await handed(free.id)),
        actual: http(res),
        data: `${await handed(free.id)} lượt cấp`,
      };
    });
    check('PHIM-3', 'Vi phạm', 'Dùng khóa của máy chủ web để xin link, không có người dùng', 'HTTP 401', async () => {
      const before = await app.prisma.exclusivePlayback.count();
      const res = await app
        .anonymous()
        .post('/movies/doc-quyen/exclusive/doc-quyen-aes/playback')
        .set('x-server-api-key', process.env.SERVER_API_KEY!);
      const after = await app.prisma.exclusivePlayback.count();
      return { ok: res.status === 401 && after === before, actual: http(res), data: `vẫn ${after} lượt cấp` };
    });
    check('PHIM-4', 'Vi phạm', 'Mượn trang phim này để mở nguồn của phim khác', 'HTTP 404', async () => {
      const before = await handed(an.id);
      const res = await play(an, 'phim-khac-aes');
      return {
        ok: res.status === 404 && (await handed(an.id)) === before,
        actual: http(res),
        data: `vẫn ${before} lượt cấp`,
      };
    });
    check('PHIM-5', 'Vi phạm', 'Xin link 31 lần trong một phút', 'Lần thứ 31 nhận HTTP 429', async () => {
      const user = await app.user('PRO');
      const codes: number[] = [];
      for (let i = 0; i < 31; i++) codes.push((await play(user)).status);
      return {
        ok: codes.slice(0, 30).every((c) => c === 200) && codes[30] === 429,
        actual: `30 lần HTTP 200, lần 31 HTTP ${codes[30]}`,
        data: `${await handed(user.id)} lượt cấp`,
      };
    });
    check('PHIM-6', 'Hợp lệ', 'Xin link để tải về', 'HTTP 200, có hạn xem 7 ngày', async () => {
      const res = await play(an, 'doc-quyen-aes', 'offline');
      const days = (Date.parse(dataOf<{ offlineExpiresAt: string }>(res).offlineExpiresAt) - Date.now()) / 86_400_000;
      const kept = await app.prisma.exclusivePlayback.count({ where: { userId: an.id, kind: 'offline' } });
      return {
        ok: res.status === 200 && Math.round(days) === 7 && kept === 1,
        actual: http(res),
        data: `hạn ${days.toFixed(1)} ngày; ${kept} lượt loại offline`,
      };
    });
  });

  describe('VET', () => {
    const codeOf = async (user: TestUser) =>
      dataOf<{ code: string }>(await user.get('/users/me/watermark').expect(200)).code;
    check(
      'VET-1',
      'Hợp lệ',
      'Hai tài khoản xin mã, mỗi tài khoản hai lần',
      'Mã khác nhau, gọi lại không đổi',
      async () => {
        const [a, again, b] = [await codeOf(an), await codeOf(an), await codeOf(binh)];
        const kept = await app.prisma.user.findUnique({ where: { id: an.id } });
        return {
          ok: a === again && a !== b && kept?.watermarkCode === a,
          actual: `${a}, ${again} và ${b}`,
          data: 'mã đã lưu theo tài khoản',
        };
      },
    );
    check('VET-2', 'Hợp lệ', 'Quản trị viên tra mã đọc được trên bản quay lén', 'Ra đúng tài khoản', async () => {
      const res = await admin.get(`/admin/exclusive/trace/${await codeOf(an)}`);
      const found = dataOf<{ user: { id: string }; playbacks: unknown[] }>(res);
      return {
        ok: res.status === 200 && found.user.id === an.id,
        actual: `${http(res)}, đúng tài khoản`,
        data: `${found.playbacks.length} lượt cấp gần nhất`,
      };
    });
    check('VET-3', 'Vi phạm', 'Người dùng thường tra mã của người khác', 'HTTP 403', async () => {
      const res = await binh.get(`/admin/exclusive/trace/${await codeOf(an)}`);
      return {
        ok: res.status === 403 && !JSON.stringify(res.body).includes(an.email),
        actual: http(res),
        data: 'phản hồi không có email',
      };
    });
  });

  describe('PHIEN', () => {
    const me = (token: string) =>
      request(app.url).get(`${API}/auth/me`).set('Authorization', `Bearer ${token}`).set('X-Forwarded-For', randomIp());
    const refresh = (cookie: string) =>
      request(app.url).post(`${API}/auth/refresh`).set('Cookie', cookie).set('X-Forwarded-For', randomIp());
    const tokensOf = (userId: string) => app.prisma.refreshToken.count({ where: { userId, isRevoked: false } });
    const isRevoked = async (cookie: string) =>
      !!(await app.prisma.refreshToken.findUnique({ where: { token: cookie.split('=')[1] } }))?.isRevoked;
    const part = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url');

    check('PHIEN-1', 'Hợp lệ', 'Gọi API bằng token vừa cấp', 'HTTP 200', async () => {
      const res = await me(an.token);
      return { ok: res.status === 200, actual: http(res), data: 'đúng người gọi' };
    });
    check('PHIEN-2', 'Vi phạm', 'Token đổi phần đầu thành alg none, bỏ chữ ký', 'HTTP 401', async () => {
      const res = await me(`${part({ alg: 'none', typ: 'JWT' })}.${an.token.split('.')[1]}.`);
      return { ok: res.status === 401, actual: http(res), data: 'không đọc được gì' };
    });
    check('PHIEN-3', 'Vi phạm', 'Tự ký token bằng khóa đoán', 'HTTP 401', async () => {
      const claims = JSON.parse(Buffer.from(an.token.split('.')[1], 'base64url').toString()) as object;
      const res = await me(new JwtService().sign(claims, { secret: 'default-secret' }));
      return { ok: res.status === 401, actual: http(res), data: 'không đọc được gì' };
    });
    check('PHIEN-4', 'Vi phạm', 'Dùng tiếp token còn hạn sau khi đăng xuất', 'HTTP 401 ngay', async () => {
      const user = await app.user('FREE');
      await user.post('/auth/logout').set('Cookie', user.refreshCookie).expect(200);
      const res = await me(user.token);
      return {
        ok: res.status === 401 && (await isRevoked(user.refreshCookie)),
        actual: http(res),
        data: 'refresh token của phiên đã bị hủy',
      };
    });
    check('PHIEN-5', 'Hợp lệ', 'Làm mới phiên bằng refresh token', 'HTTP 200, nhận token mới', async () => {
      const user = await app.user('FREE');
      const res = await refresh(user.refreshCookie);
      const ok = res.status === 200 && (await me(dataOf<{ accessToken: string }>(res).accessToken)).status === 200;
      return {
        ok: ok && (await isRevoked(user.refreshCookie)),
        actual: http(res),
        data: 'token cũ được đánh dấu đã dùng',
      };
    });
    check(
      'PHIEN-6',
      'Vi phạm',
      'Kẻ trộm dùng lại refresh token đã bị thay',
      'Bị từ chối, mọi phiên bị thu hồi',
      async () => {
        const user = await app.user('FREE');
        const fresh = dataOf<{ accessToken: string }>(await refresh(user.refreshCookie).expect(200)).accessToken;
        // Past the minute in which two tabs may refresh at once; only the clock of the row moves, the server's code is untouched.
        await app.prisma
          .$executeRaw`UPDATE refresh_tokens SET "updatedAt" = now() - interval '61 seconds' WHERE "userId" = ${user.id} AND "isRevoked"`;
        const res = await refresh(user.refreshCookie);
        const after = await me(fresh);
        return {
          ok:
            (res.body as { success?: boolean }).success === false && after.status === 401 && !(await tokensOf(user.id)),
          actual: `bị từ chối; phiên đang dùng nhận HTTP ${after.status}`,
          data: `${await tokensOf(user.id)} refresh token còn hiệu lực`,
        };
      },
    );
    check('PHIEN-7', 'Vi phạm', 'Sai mật khẩu 10 lần từ 10 địa chỉ mạng, lần 11 nhập đúng', 'HTTP 429', async () => {
      const user = await app.user('FREE');
      const login = (password: string) =>
        app.anonymous(randomIp()).post('/auth/login', { email: user.email, password });
      const before = await tokensOf(user.id);
      for (let i = 0; i < 10; i++) await login('sai-mat-khau').expect(200);
      const res = await login(PASSWORD);
      return {
        ok: res.status === 429 && (await tokensOf(user.id)) === before,
        actual: http(res),
        data: 'không có phiên mới',
      };
    });
    check(
      'PHIEN-8',
      'Vi phạm',
      'Máy khác dùng tiếp phiên cũ sau khi chủ tài khoản đổi mật khẩu',
      'Máy khác HTTP 401, máy vừa đổi HTTP 200',
      async () => {
        const mine = await app.user('FREE');
        const stolen = await app.login(mine.email, mine.id);
        await mine
          .patch(`/users/${mine.id}/password`, { currentPassword: PASSWORD, newPassword: 'mat-khau-moi-456' })
          .expect(200);
        const [a, b] = [await me(stolen.token), await me(mine.token)];
        return {
          ok: a.status === 401 && b.status === 200,
          actual: `HTTP ${a.status} và HTTP ${b.status}`,
          data: `còn ${await tokensOf(mine.id)} phiên`,
        };
      },
    );
  });

  describe('QUYEN', () => {
    check(
      'QUYEN-1',
      'Hợp lệ',
      'Quản trị viên đổi hạng một tài khoản sang PRO',
      'HTTP 200, có hiệu lực ngay',
      async () => {
        const user = await app.user('FREE');
        const res = await admin.patch(`/users/admin/${user.id}/tier`, { tier: 'PRO' });
        const after = await user.get('/users/me/watermark');
        return {
          ok: res.status === 200 && after.status === 200,
          actual: http(res),
          data: 'tier = PRO, không cần đăng nhập lại',
        };
      },
    );
    check('QUYEN-2', 'Vi phạm', 'Người dùng thường tự đổi hạng của mình', 'HTTP 403', async () => {
      const res = await free.patch(`/users/admin/${free.id}/tier`, { tier: 'PRO' });
      const kept = await app.prisma.user.findUnique({ where: { id: free.id } });
      return { ok: res.status === 403 && kept?.tier === 'FREE', actual: http(res), data: `tier = ${kept?.tier}` };
    });
    check('QUYEN-3', 'Vi phạm', 'Đăng ký kèm role = ADMIN, tier = PRO', 'Trường lạ bị bỏ', async () => {
      const email = `thu-${Date.now()}@example.test`;
      const res = await app
        .anonymous()
        .post('/auth/register', { email, password: PASSWORD, role: 'ADMIN', tier: 'PRO' });
      const kept = await app.prisma.user.findUnique({ where: { email } });
      return {
        ok: kept?.role === 'USER' && kept.tier === 'FREE',
        actual: http(res),
        data: `role = ${kept?.role}, tier = ${kept?.tier}`,
      };
    });
    check('QUYEN-4', 'Vi phạm', 'Sửa hồ sơ của người khác', 'HTTP 403, tên giữ nguyên', async () => {
      const res = await binh.patch(`/users/${an.id}`, { name: 'bị đổi' });
      const kept = await app.prisma.user.findUnique({ where: { id: an.id } });
      return { ok: res.status === 403 && kept?.name === 'Người thử', actual: http(res), data: `tên = ${kept?.name}` };
    });
    check('QUYEN-5', 'Vi phạm', 'Mở danh sách phim riêng tư của người khác', 'Bị từ chối', async () => {
      const { id } = dataOf<{ id: string }>(
        await an.post('/watchlists', { name: 'Riêng của An', isPublic: false }).expect(201),
      );
      const res = await binh.get(`/watchlists/${id}`);
      return {
        ok: (res.body as { success?: boolean }).success === false && !JSON.stringify(res.body).includes('Riêng của An'),
        actual: 'bị từ chối vì danh sách riêng tư',
        data: 'phản hồi không có tên danh sách',
      };
    });
  });
});
