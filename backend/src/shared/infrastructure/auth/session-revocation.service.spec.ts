import { SessionRevocationService, sessionIdOf } from './session-revocation.service';

const token = (sessionId: string) => `h.${Buffer.from(JSON.stringify({ sessionId })).toString('base64url')}.s`;

const mk = (rows: { id: string; token: string }[]) => {
  const prisma: any = { refreshToken: { findMany: jest.fn(async () => rows), deleteMany: jest.fn() } };
  const redis: any = { del: jest.fn() };
  return { service: new SessionRevocationService(prisma, redis), prisma, redis };
};

describe('SessionRevocationService', () => {
  it('reads the session id, and returns null for anything malformed', () => {
    expect(sessionIdOf(token('s1'))).toBe('s1');
    expect(sessionIdOf('garbage')).toBeNull();
  });

  it('ends every session in both the database and Redis', async () => {
    const { service, prisma, redis } = mk([{ id: '1', token: token('a') }, { id: '2', token: token('b') }]);
    await service.revokeAll('u');
    expect(prisma.refreshToken.deleteMany).toHaveBeenCalledWith({ where: { id: { in: ['1', '2'] } } });
    expect(redis.del).toHaveBeenCalledWith('session:a', 'session:b');
  });

  it('keeps the session that asked', async () => {
    const { service, prisma, redis } = mk([{ id: '1', token: token('a') }, { id: '2', token: token('b') }]);
    await service.revokeAll('u', 'a');
    expect(prisma.refreshToken.deleteMany).toHaveBeenCalledWith({ where: { id: { in: ['2'] } } });
    expect(redis.del).toHaveBeenCalledWith('session:b');
  });

  it('does nothing when there is nothing to end', async () => {
    const { service, redis } = mk([]);
    await service.revokeAll('u');
    expect(redis.del).not.toHaveBeenCalled();
  });
});
