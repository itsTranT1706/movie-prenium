import { WatchTogetherGateway } from './watch-together.gateway';

type Fn = jest.Mock;

function makeClient(auth: Record<string, unknown> = {}, id = 's1') {
  const toEmit: Fn = jest.fn();
  const client: any = {
    id,
    handshake: { auth, headers: {} },
    data: {},
    join: jest.fn(),
    leave: jest.fn(),
    emit: jest.fn(),
    disconnect: jest.fn(),
    to: jest.fn(() => ({ emit: toEmit })),
  };
  return { client, toEmit };
}

function makeGateway(overrides: Record<string, any> = {}) {
  const roomEmit: Fn = jest.fn();
  const deps = {
    join: { execute: jest.fn() },
    getRoom: { execute: jest.fn() },
    sync: { execute: jest.fn() },
    chat: { execute: jest.fn() },
    leave: { execute: jest.fn() },
    cache: { getRoomState: jest.fn(), setRoomState: jest.fn(), flushToUpstash: jest.fn().mockResolvedValue(undefined), deleteRoomState: jest.fn() },
    repo: { updateEpisode: jest.fn(), findSyncStateById: jest.fn() },
    tokens: { verifyAccessToken: jest.fn((t: string) => (t === 'good' ? { userId: 'u1', email: 'a@b', sessionId: 's' } : null)) },
    redis: { get: jest.fn(async () => ({ userId: 'u1', role: 'USER', tier: 'PRO' })) },
    ...overrides,
  };
  const gw = new WatchTogetherGateway(
    deps.join as any,
    deps.getRoom as any,
    deps.sync as any,
    deps.chat as any,
    deps.leave as any,
    deps.cache as any,
    deps.repo as any,
    deps.tokens as any,
    deps.redis as any,
  );
  (gw as any).server = {
    to: jest.fn(() => ({ emit: roomEmit })),
    in: jest.fn(() => ({ fetchSockets: async () => [] })),
  };
  return { gw, deps, roomEmit };
}

const joined = (role: string, userId = 'u1') => ({
  room: { id: 'r1', participants: [], syncState: null },
  participant: { userId, roomId: 'r1', role },
  syncState: null,
  messages: [],
});

async function connectAndJoin(gw: WatchTogetherGateway, deps: any, role: string) {
  const { client, toEmit } = makeClient({ token: 'good' });
  gw.handleConnection(client);
  deps.join.execute.mockResolvedValue(joined(role));
  deps.cache.getRoomState.mockResolvedValue(null);
  await gw.handleJoinRoom(client, { roomId: 'r1', userId: 'ignored' } as any);
  return { client, toEmit };
}

const control = (over: Record<string, unknown> = {}) => ({
  roomId: 'r1',
  userId: 'ignored',
  control: { action: 'PLAY', state: 'playing', videoTime: 5, serverTime: 0, playbackRate: 1, ...over },
});

describe('WatchTogetherGateway security', () => {
  afterEach(() => jest.useRealTimers());

  it('disconnects sockets without a valid token', () => {
    const { gw } = makeGateway();
    const { client } = makeClient({});
    gw.handleConnection(client);
    expect(client.disconnect).toHaveBeenCalledWith(true);
    const bad = makeClient({ token: 'forged' });
    gw.handleConnection(bad.client);
    expect(bad.client.disconnect).toHaveBeenCalledWith(true);
  });

  it('keeps sockets with a valid token and records the verified user id', () => {
    const { gw } = makeGateway();
    const { client } = makeClient({ token: 'good' });
    gw.handleConnection(client);
    expect(client.disconnect).not.toHaveBeenCalled();
    expect(client.data.userId).toBe('u1');
  });

  it.each([
    ['logged out', null],
    ['not premium', { userId: 'u1', role: 'USER', tier: 'FREE' }],
    ['of someone else', { userId: 'u2', role: 'USER', tier: 'PRO' }],
  ])('refuses a valid token whose session is %s', async (_name, session) => {
    const { gw, deps } = makeGateway({ redis: { get: jest.fn(async () => session) } });
    const { client } = makeClient({ token: 'good' });
    gw.handleConnection(client);
    const res: any = await gw.handleJoinRoom(client, { roomId: 'r1' } as any);
    expect(client.disconnect).toHaveBeenCalledWith(true);
    expect(deps.join.execute).not.toHaveBeenCalled();
    expect(res.event).toBe('error');
  });

  it('refuses the socket when the session cannot be checked', async () => {
    const { gw } = makeGateway({ redis: { get: jest.fn(async () => { throw new Error('redis down'); }) } });
    const { client } = makeClient({ token: 'good' });
    gw.handleConnection(client);
    await client.data.ready;
    expect(client.disconnect).toHaveBeenCalledWith(true);
  });

  it('stops checking room passwords after 5 attempts a minute, across reconnects', async () => {
    const { gw, deps } = makeGateway();
    deps.join.execute.mockRejectedValue(new Error('Invalid password'));
    for (let i = 0; i < 8; i++) {
      const { client } = makeClient({ token: 'good' }, `s${i}`);
      gw.handleConnection(client);
      await gw.handleJoinRoom(client, { roomId: 'r1', password: `p${i}` } as any);
    }
    expect(deps.join.execute).toHaveBeenCalledTimes(5);
  });

  it('joins with the token user, never the payload user', async () => {
    const { gw, deps } = makeGateway();
    await connectAndJoin(gw, deps, 'VIEWER');
    expect(deps.join.execute).toHaveBeenCalledWith('u1', { roomId: 'r1', password: undefined }, 's1');
  });

  it('does not put the socket in the room channel when join is refused (wrong password)', async () => {
    const { gw, deps } = makeGateway();
    const { client } = makeClient({ token: 'good' });
    gw.handleConnection(client);
    deps.join.execute.mockRejectedValue(new Error('Invalid password'));
    const res: any = await gw.handleJoinRoom(client, { roomId: 'r1', password: 'x' } as any);
    expect(client.join).not.toHaveBeenCalled();
    expect(res.event).toBe('error');
  });

  it('joins the channel only after the join succeeds', async () => {
    const { gw, deps } = makeGateway();
    const { client } = await connectAndJoin(gw, deps, 'VIEWER');
    expect(client.join).toHaveBeenCalledWith('r1');
  });

  it('ignores playback control from a socket that is not in the room', async () => {
    const { gw, deps } = makeGateway();
    const { client, toEmit } = makeClient({ token: 'good' });
    gw.handleConnection(client);
    await gw.handlePlaybackControl(client, control() as any);
    expect(deps.cache.setRoomState).not.toHaveBeenCalled();
    expect(toEmit).not.toHaveBeenCalled();
  });

  it('rejects playback control from a viewer', async () => {
    const { gw, deps } = makeGateway();
    const { client, toEmit } = await connectAndJoin(gw, deps, 'VIEWER');
    await gw.handlePlaybackControl(client, control() as any);
    expect(deps.cache.setRoomState).not.toHaveBeenCalled();
    expect(toEmit).not.toHaveBeenCalled();
  });

  it('accepts owner control, stamps server time and broadcasts to the room', async () => {
    jest.useFakeTimers().setSystemTime(new Date(1_000_000));
    const { gw, deps } = makeGateway();
    const { client, toEmit } = await connectAndJoin(gw, deps, 'OWNER');
    await gw.handlePlaybackControl(client, control({ serverTime: 42 }) as any);
    expect(deps.cache.setRoomState).toHaveBeenCalledWith('r1', expect.objectContaining({ state: 'playing', videoTime: 5, serverTime: 1_000_000 }));
    expect(toEmit).toHaveBeenCalledWith('timeline-sync', expect.objectContaining({ serverTime: 1_000_000, videoTime: 5 }));
  });

  it('drops invalid control payloads', async () => {
    const { gw, deps } = makeGateway();
    const { client, toEmit } = await connectAndJoin(gw, deps, 'OWNER');
    await gw.handlePlaybackControl(client, control({ videoTime: NaN }) as any);
    expect(toEmit).not.toHaveBeenCalled();
  });

  it('never drops a PAUSE that follows a PLAY within the throttle window, but throttles SYNC bursts', async () => {
    jest.useFakeTimers().setSystemTime(new Date(1_000_000));
    const { gw, deps } = makeGateway();
    const { client, toEmit } = await connectAndJoin(gw, deps, 'OWNER');
    await gw.handlePlaybackControl(client, control({ action: 'PLAY' }) as any);
    await gw.handlePlaybackControl(client, control({ action: 'PAUSE', state: 'paused' }) as any);
    expect(toEmit).toHaveBeenCalledTimes(2);

    await gw.handlePlaybackControl(client, control({ action: 'SYNC' }) as any);
    await gw.handlePlaybackControl(client, control({ action: 'SYNC' }) as any);
    expect(toEmit).toHaveBeenCalledTimes(3);
  });

  it('chat uses the token user, trims content and rejects over-long text', async () => {
    const { gw, deps } = makeGateway();
    const { client } = await connectAndJoin(gw, deps, 'VIEWER');
    await gw.handleChatMessage(client, { roomId: 'r1', userId: 'ignored', message: { content: '  hi  ', type: 'SYSTEM' } } as any);
    expect(deps.chat.execute).toHaveBeenCalledWith('u1', 'r1', { content: 'hi', type: 'TEXT' });

    deps.chat.execute.mockClear();
    await gw.handleChatMessage(client, { roomId: 'r1', message: { content: 'a'.repeat(501) } } as any);
    expect(deps.chat.execute).not.toHaveBeenCalled();
  });

  it('rate-limits chat floods per user', async () => {
    const { gw, deps } = makeGateway();
    const { client } = await connectAndJoin(gw, deps, 'VIEWER');
    for (let i = 0; i < 10; i++) {
      await gw.handleChatMessage(client, { roomId: 'r1', message: { content: `m${i}` } } as any);
    }
    expect(deps.chat.execute).toHaveBeenCalledTimes(5);
  });

  it('chat from a socket outside the room is ignored', async () => {
    const { gw, deps } = makeGateway();
    const { client } = makeClient({ token: 'good' });
    gw.handleConnection(client);
    await gw.handleChatMessage(client, { roomId: 'r1', message: { content: 'hi' } } as any);
    expect(deps.chat.execute).not.toHaveBeenCalled();
  });

  it('only owner or moderator can change episode, using the token user', async () => {
    const { gw, deps } = makeGateway();
    const { client } = await connectAndJoin(gw, deps, 'VIEWER');
    deps.getRoom.execute.mockResolvedValue({ id: 'r1', currentEpisode: 1, participants: [{ userId: 'u1', role: 'VIEWER' }] });
    await gw.handleChangeEpisode(client, { roomId: 'r1', userId: 'owner-id', currentEpisode: 2, serverIndex: 0 } as any);
    expect(deps.repo.updateEpisode).not.toHaveBeenCalled();
  });

  it('rejects invalid episode numbers', async () => {
    const { gw, deps } = makeGateway();
    const { client } = await connectAndJoin(gw, deps, 'OWNER');
    deps.getRoom.execute.mockResolvedValue({ id: 'r1', currentEpisode: 1, participants: [{ userId: 'u1', role: 'OWNER' }] });
    await gw.handleChangeEpisode(client, { roomId: 'r1', currentEpisode: -3, serverIndex: 0 } as any);
    await gw.handleChangeEpisode(client, { roomId: 'r1', currentEpisode: 1.5, serverIndex: 0 } as any);
    expect(deps.repo.updateEpisode).not.toHaveBeenCalled();
  });

  it('relays an allowed reaction to the others in the room, using the token user', async () => {
    const { gw, deps } = makeGateway();
    const { client, toEmit } = await connectAndJoin(gw, deps, 'VIEWER');
    gw.handleReaction(client, { roomId: 'r1', emoji: '❤️' });
    expect(client.to).toHaveBeenCalledWith('r1');
    expect(toEmit).toHaveBeenCalledWith('reaction', { userId: 'u1', emoji: '❤️' });
  });

  it('ignores reactions outside the allow-list or from a socket not in that room', async () => {
    const { gw, deps } = makeGateway();
    const { client, toEmit } = await connectAndJoin(gw, deps, 'VIEWER');
    gw.handleReaction(client, { roomId: 'r1', emoji: '💩' });
    gw.handleReaction(client, { roomId: 'other-room', emoji: '🔥' });
    expect(toEmit).not.toHaveBeenCalled();
  });

  it('rate-limits reaction floods to 10 per second per user', async () => {
    const { gw, deps } = makeGateway();
    const { client, toEmit } = await connectAndJoin(gw, deps, 'VIEWER');
    for (let i = 0; i < 25; i++) gw.handleReaction(client, { roomId: 'r1', emoji: '👏' });
    expect(toEmit).toHaveBeenCalledTimes(10);
  });

  it('typing from outsiders is not relayed', () => {
    const { gw } = makeGateway();
    const { client, toEmit } = makeClient({ token: 'good' });
    gw.handleConnection(client);
    gw.handleTyping(client, { roomId: 'r1', isTyping: true } as any);
    expect(toEmit).not.toHaveBeenCalled();
  });
});
