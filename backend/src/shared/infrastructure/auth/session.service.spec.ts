import { SESSION_CHANGED } from '@/shared/ports';
import { SessionService, sessionIdOf } from './session.service';

const token = (sessionId: string) => `h.${Buffer.from(JSON.stringify({ sessionId })).toString('base64url')}.s`;

const decode = (value?: string): unknown => {
  if (value === undefined) return null;
  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
};

const setup = (rows: { id: string; token: string }[] = []) => {
  const store = new Map<string, string>();
  const prisma = { refreshToken: { findMany: jest.fn(() => Promise.resolve(rows)), deleteMany: jest.fn() } };
  const redis = {
    set: jest.fn((key: string, value: string) => Promise.resolve(store.set(key, value) && 'OK')),
    // Like the real client, which decodes JSON by itself.
    get: jest.fn((key: string) => Promise.resolve(decode(store.get(key)))),
    getex: jest.fn((key: string) => Promise.resolve(decode(store.get(key)))),
    del: jest.fn((...keys: string[]) => Promise.resolve(keys.filter((k) => store.delete(k)).length)),
  };
  const events = { emit: jest.fn() };
  const service = new SessionService(prisma as never, redis as never, events as never);
  return { service, prisma, redis, events, store };
};
const user = { userId: 'u', email: 'a@example.test', role: 'USER', tier: 'PRO' } as const;

describe('SessionService', () => {
  it('reads the session id, and nothing from a malformed token', () => {
    expect(sessionIdOf(token('s1'))).toBe('s1');
    expect(sessionIdOf('garbage')).toBeNull();
  });

  it('finds what it created, and nothing after the end', async () => {
    const { service, events } = setup();
    const id = await service.create(user);
    expect(await service.find(id)).toEqual({ ...user, sessionId: id });
    await service.end('u', id);
    expect(await service.find(id)).toBeNull();
    expect(events.emit).toHaveBeenCalledWith(SESSION_CHANGED, { userId: 'u' });
  });

  it('moves a connection to the session that replaced its own, while the old one opens nothing', async () => {
    const { service } = setup();
    const [first, second, third] = [await service.create(user), await service.create(user), await service.create(user)];
    await service.replace('u', first, second);
    await service.replace('u', second, third);
    expect(await service.find(first)).toBeNull();
    expect(await service.follow(first)).toMatchObject({ userId: 'u', sessionId: third });
    await service.end('u', third);
    expect(await service.follow(first)).toBeNull();
  });

  it('refuses a stored value it cannot read', async () => {
    const { service, store } = setup();
    store.set('session:x', '{broken');
    expect(await service.find('x')).toBeNull();
  });

  it('ends every session in both the database and Redis', async () => {
    const { service, prisma, redis } = setup([
      { id: '1', token: token('a') },
      { id: '2', token: token('b') },
    ]);
    await service.endAll('u');
    expect(prisma.refreshToken.deleteMany).toHaveBeenCalledWith({ where: { id: { in: ['1', '2'] } } });
    expect(redis.del).toHaveBeenCalledWith('session:a', 'session:b');
  });

  it('keeps the session that asked', async () => {
    const { service, prisma, redis } = setup([
      { id: '1', token: token('a') },
      { id: '2', token: token('b') },
    ]);
    await service.endAll('u', 'a');
    expect(prisma.refreshToken.deleteMany).toHaveBeenCalledWith({ where: { id: { in: ['2'] } } });
    expect(redis.del).toHaveBeenCalledWith('session:b');
  });

  it('changes the tier of live sessions and never revives an ended one', async () => {
    const { service, redis, store } = setup([
      { id: '1', token: token('live') },
      { id: '2', token: token('gone') },
    ]);
    store.set('session:live', JSON.stringify(user));
    await service.applyTier('u', 'FREE');
    expect(redis.set).toHaveBeenCalledTimes(1);
    expect(redis.set).toHaveBeenCalledWith('session:live', JSON.stringify({ ...user, tier: 'FREE' }), {
      xx: true,
      keepTtl: true,
    });
  });
});
