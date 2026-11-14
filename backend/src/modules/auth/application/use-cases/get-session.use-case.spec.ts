import { GetSessionUseCase } from './get-session.use-case';

const future = () => new Date(Date.now() + 60_000);
const past = () => new Date(Date.now() - 60_000);

function build(opts: { valid?: boolean; stored?: unknown }) {
  const tokenService = { verifyRefreshToken: jest.fn().mockReturnValue(opts.valid ? { userId: 'u' } : null) };
  const prisma = { refreshToken: { findUnique: jest.fn().mockResolvedValue(opts.stored ?? null) } };
  return { useCase: new GetSessionUseCase(tokenService as any, prisma as any), prisma };
}

const live = (user: { id: string; role: string; tier: string }) => ({ isRevoked: false, expiresAt: future(), user });
const pro = { id: 'u1', role: 'USER', tier: 'PRO' };

describe('GetSessionUseCase', () => {
  it('fails without a cookie and touches nothing', async () => {
    const { useCase, prisma } = build({ valid: true });
    expect((await useCase.execute(undefined)).isFailure).toBe(true);
    expect(prisma.refreshToken.findUnique).not.toHaveBeenCalled();
  });

  it('rejects a forged or expired token before querying the database', async () => {
    const { useCase, prisma } = build({ valid: false, stored: live(pro) });
    expect((await useCase.execute('forged')).isFailure).toBe(true);
    expect(prisma.refreshToken.findUnique).not.toHaveBeenCalled();
  });

  it.each([
    ['unknown to the database', null],
    ['revoked', { ...live(pro), isRevoked: true }],
    ['expired', { ...live(pro), expiresAt: past() }],
  ])('fails when the token is %s', async (_label, stored) => {
    const { useCase } = build({ valid: true, stored });
    expect((await useCase.execute('t')).isFailure).toBe(true);
  });

  it.each([
    ['PRO user', { id: 'u1', role: 'USER', tier: 'PRO' }, true],
    ['ADMIN', { id: 'u2', role: 'ADMIN', tier: 'FREE' }, true],
    ['FREE user', { id: 'u3', role: 'USER', tier: 'FREE' }, false],
  ])('activation for a %s comes from the database row', async (_label, user, expected) => {
    const { useCase, prisma } = build({ valid: true, stored: live(user) });
    const result = await useCase.execute('t');
    expect(result.isSuccess).toBe(true);
    expect(result.value.isActivated).toBe(expected);
    expect(prisma.refreshToken.findUnique).toHaveBeenCalledTimes(1);
  });
});
