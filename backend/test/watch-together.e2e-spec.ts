import { WatchTogetherGateway } from '@/modules/watch-together/infrastructure/gateways/watch-together.gateway';
import request from 'supertest';
import { RATE_LIMITER, RateLimiterPort } from '@/shared/ports';
import { API, TestApp, TestUser } from './support/app';
import { RoomClient, settle, SocketError } from './support/socket';

const PASSWORD = 'bi-mat-1';

describe('US2: watch together', () => {
  let app: TestApp;
  /** A second server process: its own memory, the same Postgres and Redis. */
  let other: TestApp;
  let owner: TestUser;
  const open: RoomClient[] = [];

  beforeAll(async () => {
    app = await TestApp.start();
    other = await TestApp.start({ database: false });
    owner = await app.user('PRO');
  });
  afterEach(() => open.splice(0).forEach((c) => c.close()));
  afterAll(async () => {
    await other.stop();
    await app.stop();
  });

  const connect = async (user: TestUser | null, server = app) => {
    const client = await RoomClient.connect(server, user);
    open.push(client);
    return client;
  };
  /** The tests make more rooms than one person may. */
  const createRoom = async (body: object = {}, by = owner) => {
    await app.nest.get<RateLimiterPort>(RATE_LIMITER).reset('room-create', by.id, { limit: 5, windowSec: 60 });
    const res = await by
      .post('/watch-together/rooms', { movieId: 'phim', title: 'Phòng', visibility: 'PRIVATE', ...body })
      .expect(201);
    return (res.body as { data: { id: string; publicCode: string; hasPassword?: boolean } }).data;
  };

  describe('getting in', () => {
    it('closes a connection without a valid token or without PRO', async () => {
      for (const user of [null, { ...owner, token: 'sai' }, await app.user('FREE')]) {
        const client = await connect(user);
        expect(await client.next<SocketError>('error')).toMatchObject({ code: 401, reason: 'UNAUTHORIZED' });
        await client.next('disconnect');
      }
    });

    it.each(['PUBLIC', 'PRIVATE'])('asks for the password of a %s room', async (visibility) => {
      const room = await createRoom({ visibility, password: PASSWORD });
      const guest = await connect(await app.user('PRO'));
      expect(await guest.join(room.id)).toMatchObject({ joined: false, error: { reason: 'ROOM_PASSWORD_REQUIRED' } });
      expect(await guest.join(room.id, 'sai-roi')).toMatchObject({
        joined: false,
        error: { reason: 'ROOM_PASSWORD_WRONG' },
      });
      expect(await guest.join(room.id, PASSWORD)).toMatchObject({ joined: true });
    });

    it('tells whether a room has a password, never the password', async () => {
      expect(await createRoom({ password: PASSWORD })).toMatchObject({ hasPassword: true });
      const room = await createRoom();
      expect(room).toMatchObject({ hasPassword: false });
      const client = await connect(owner);
      const res = await client.join(room.id);
      expect(JSON.stringify(res)).not.toMatch(/"password"/);
    });

    it.each(['id', 'slug'] as const)('tells what to open the movie by when the room names it by %s', async (key) => {
      const slug = `phim-goi-bang-${key}`;
      const movie = await app.movie(slug);
      const { id } = await createRoom({ movieId: movie[key] });
      const guest = await connect(await app.user('PRO'));
      expect(await guest.join(id)).toMatchObject({ joined: true, data: { room: { movie: { slug } } } });
    });

    it('refuses a password that is too short to resist guessing', async () => {
      await owner
        .post('/watch-together/rooms', { movieId: 'p', title: 't', visibility: 'PRIVATE', password: '123' })
        .expect(400);
    });

    it('counts wrong passwords across servers and reconnects', async () => {
      const room = await createRoom({ password: PASSWORD });
      const attacker = await app.user('PRO');
      for (let i = 0; i < 5; i++) {
        const client = await connect(attacker, i % 2 ? other : app);
        expect(await client.join(room.id, `sai-${i}`)).toMatchObject({ error: { reason: 'ROOM_PASSWORD_WRONG' } });
      }
      const again = await connect(attacker, other);
      expect(await again.join(room.id, PASSWORD)).toMatchObject({
        error: { reason: 'ROOM_PASSWORD_LOCKED', code: 429 },
      });
    });

    it('locks password entry when many accounts guess, but not the owner', async () => {
      const room = await createRoom({ password: PASSWORD });
      const attackers = await Promise.all(Array.from({ length: 7 }, () => app.user('PRO')));
      for (const attacker of attackers) {
        const client = await connect(attacker);
        for (let i = 0; i < 5; i++) await client.join(room.id, `sai-${i}`);
      }
      const honest = await connect(await app.user('PRO'));
      expect(await honest.join(room.id, PASSWORD)).toMatchObject({ error: { reason: 'ROOM_PASSWORD_LOCKED' } });
      expect(await (await connect(owner)).join(room.id)).toMatchObject({ joined: true });
    }, 20_000);

    it('lets the owner and present members back into a full room', async () => {
      const room = await createRoom({ maxParticipants: 1 });
      const guest = await app.user('PRO');
      expect(await (await connect(guest)).join(room.id)).toMatchObject({ joined: true });
      expect(await (await connect(await app.user('PRO'))).join(room.id)).toMatchObject({
        error: { reason: 'ROOM_FULL' },
      });
      expect(await (await connect(guest)).join(room.id)).toMatchObject({ joined: true });
      expect(await (await connect(owner)).join(room.id)).toMatchObject({ joined: true });
    });

    it('hides the inside of a locked room until one has joined', async () => {
      const room = await createRoom({ password: PASSWORD, movieId: 'phim-bi-mat' });
      const guest = await app.user('PRO');
      const client = await connect(guest);
      const looks = async (user: TestUser) =>
        Promise.all(
          [room.id, `code/${room.publicCode}`].map(async (path) =>
            JSON.stringify((await user.get(`/watch-together/rooms/${path}`).expect(200)).body),
          ),
        );
      await (await connect(owner)).join(room.id);
      for (const seen of await looks(guest)) {
        expect(seen).toContain('"hasPassword":true');
        expect(seen).not.toMatch(/participants"|agoraChannelName|phim-bi-mat|ownerId|syncState/);
      }
      expect(await client.join(room.id, PASSWORD)).toMatchObject({ joined: true });
      for (const user of [guest, owner]) {
        for (const seen of await looks(user)) expect(seen).toMatch(/phim-bi-mat.*participants"/);
      }
    });

    it('limits how many rooms an account makes', async () => {
      const user = await app.user('PRO');
      const make = () => user.post('/watch-together/rooms', { movieId: 'p', title: 't', visibility: 'PUBLIC' });
      for (let i = 0; i < 5; i++) await make().expect(201);
      expect((await make().expect(429)).body).toMatchObject({ code: 'RATE_LIMITED' });
      expect(await app.prisma.watchTogetherRoom.count({ where: { ownerId: user.id } })).toBe(5);
    });

    it('slows down looking rooms up by code', async () => {
      const user = await app.user('PRO');
      const codes = Array.from({ length: 20 }, (_, i) => 100000 + i);
      for (const code of codes) await user.get(`/watch-together/rooms/code/${code}`);
      const res = await user.get('/watch-together/rooms/code/100021').expect(429);
      expect(res.body).toMatchObject({ code: 'RATE_LIMITED' });
    });
  });

  describe('inside the room', () => {
    const control = (action: string) => ({ action, state: 'playing', videoTime: 10, serverTime: 0, playbackRate: 1 });

    it('relays commands of the owner only', async () => {
      const room = await createRoom();
      const [host, viewer] = [await connect(owner), await connect(await app.user('PRO'))];
      await host.join(room.id);
      await viewer.join(room.id);
      await settle();
      const before = host.count('timeline-sync');
      viewer.socket.emit('playbackControl', { roomId: room.id, control: control('PLAY') });
      viewer.socket.emit('changeEpisode', { roomId: room.id, currentEpisode: 2, serverIndex: 0 });
      await settle();
      expect(host.count('timeline-sync')).toBe(before);
      expect(host.count('episodeChanged')).toBe(0);

      viewer.events.length = 0;
      host.socket.emit('playbackControl', { roomId: room.id, control: control('PLAY') });
      expect(await viewer.next<{ serverTime: number }>('timeline-sync')).toMatchObject({
        state: 'playing',
        videoTime: 10,
      });
    });

    it.each([
      [
        'playbackControl',
        { roomId: 'x', control: { action: 'PLAY', state: 'playing', videoTime: 'NaN', playbackRate: 1 } },
      ],
      ['playbackControl', null],
      ['chatMessage', { roomId: 'x', message: { content: { $ne: '' } } }],
      ['joinRoom', { roomId: { a: 1 }, password: ['x'] }],
      ['changeEpisode', 'abc'],
    ])('survives a malformed %s', async (event, payload) => {
      const client = await connect(owner);
      client.socket.emit(event, payload);
      client.socket.emit('ping', {});
      expect(await client.next('pong')).toHaveProperty('serverTime');
    });

    it('moves everyone to the server the owner picks, and tells who was away', async () => {
      const room = await createRoom();
      const [host, viewer] = [await connect(owner), await connect(await app.user('PRO'))];
      await host.join(room.id);
      await viewer.join(room.id);
      host.socket.emit('playbackControl', { roomId: room.id, control: control('PLAY') });
      await settle();

      viewer.events.length = 0;
      host.socket.emit('changeEpisode', { roomId: room.id, currentEpisode: 1, serverIndex: 25 });
      expect(await viewer.next('episodeChanged')).toEqual({ currentEpisode: 1, serverIndex: 25 });
      // The same episode on another server goes on where it was.
      const timeline = await viewer.next<{ state: string; videoTime: number }>('timeline-sync');
      expect(timeline.state).toBe('paused');
      expect(timeline.videoTime).toBeGreaterThanOrEqual(10);

      const answer: unknown = await viewer.socket.emitWithAck('rejoinRoom', { roomId: room.id });
      expect(answer).toMatchObject({ status: 'success', currentEpisode: 1, serverIndex: 25 });
    });

    it('tells everyone when the owner deletes the room', async () => {
      const room = await createRoom();
      const viewer = await connect(await app.user('PRO'));
      await viewer.join(room.id);
      await owner.delete(`/watch-together/rooms/${room.id}`).expect(200);
      await viewer.next('room-closed');
    });
  });

  describe('when the session ends', () => {
    it('drops the connection on logout', async () => {
      const user = await app.user('PRO');
      const client = await connect(user);
      await client.join((await createRoom()).id);
      await user.post('/auth/logout').set('Cookie', user.refreshCookie).expect(200);
      expect(await client.next<SocketError>('error')).toMatchObject({ reason: 'SESSION_ENDED' });
      await client.next('disconnect');
    });

    it('drops the connection when the account loses PRO', async () => {
      const [user, admin] = [await app.user('PRO'), await app.user('ADMIN')];
      const client = await connect(user);
      await client.join((await createRoom()).id);
      await admin.patch(`/users/admin/${user.id}/tier`, { tier: 'FREE' }).expect(200);
      expect(await client.next<SocketError>('error')).toMatchObject({ reason: 'SESSION_ENDED' });
    });

    it('stays connected when the client refreshes its tokens', async () => {
      const user = await app.user('PRO');
      const [here, there] = [await connect(user), await connect(user, other)];
      const room = await createRoom();
      await here.join(room.id);
      await request(app.url).post(`${API}/auth/refresh`).set('Cookie', user.refreshCookie).expect(200);
      await user.get('/auth/me').expect(401);
      await settle();
      await Promise.all([app, other].map((server) => server.nest.get(WatchTogetherGateway).recheckSessions()));
      await settle();
      expect(here.count('disconnect') + there.count('disconnect')).toBe(0);
    });

    it('notices on another server at the next check', async () => {
      const user = await app.user('PRO');
      const client = await connect(user, other);
      await client.join((await createRoom()).id);
      await user.post('/auth/logout').set('Cookie', user.refreshCookie).expect(200);
      await settle();
      expect(client.count('disconnect')).toBe(0);
      await other.nest.get(WatchTogetherGateway).recheckSessions();
      await client.next('disconnect');
    });
  });
});
