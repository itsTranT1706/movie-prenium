import { UnauthorizedException } from '@nestjs/common';
import { GUARDS_METADATA } from '@nestjs/common/constants';
import { ExclusiveAdminController, ExclusiveController } from './exclusive.controller';
import { PLAYBACKS_PER_MINUTE, PlaybackThrottlerGuard } from './playback-throttler.guard';

jest.mock('@/shared/infrastructure/prisma', () => ({ PrismaService: class {} }));
jest.mock('uuid', () => ({ v4: () => 'id' }));

const player = { playback: jest.fn(async () => ({ url: 'u' })), offline: jest.fn(async () => ({ url: 'u' })), episodes: jest.fn() };
const controller = new ExclusiveController(player as any);

describe('ExclusiveController', () => {
  beforeEach(() => jest.clearAllMocks());

  it.each(['playback', 'offline'] as const)('%s refuses a call without a user, such as one holding only the server key', async (method) => {
    await expect(controller[method]('s', 'x', { headers: { 'x-server-api-key': 'valid' } } as any)).rejects.toBeInstanceOf(UnauthorizedException);
    expect(player[method]).not.toHaveBeenCalled();
  });

  it.each(['playback', 'offline'] as const)('%s refuses a FREE user who also sends the server key', async (method) => {
    await expect(controller[method]('s', 'x', { user: { userId: 'u', tier: 'FREE', role: 'USER' }, headers: {} } as any)).rejects.toMatchObject({ status: 404 });
    expect(player[method]).not.toHaveBeenCalled();
  });

  it.each(['playback', 'offline'] as const)('%s serves a PRO user, limited per account and never cached', async (method) => {
    await controller[method]('s.tmdb.1', 'x', { user: { userId: 'u', tier: 'PRO', role: 'USER' }, ip: '1.1.1.1' } as any);
    expect(player[method]).toHaveBeenCalledWith('s', 'x', { userId: 'u', ip: '1.1.1.1' });
    const handler = ExclusiveController.prototype[method];
    expect(Reflect.getMetadata(GUARDS_METADATA, handler)).toContain(PlaybackThrottlerGuard);
    expect(Reflect.getMetadata('__headers__', handler)).toEqual([{ name: 'Cache-Control', value: 'no-store' }]);
    expect(PLAYBACKS_PER_MINUTE).toBe(30);
  });

  it('keeps the admin API to admins', () => {
    expect(Reflect.getMetadata('roles', ExclusiveAdminController)).toEqual(['ADMIN']);
  });
});
