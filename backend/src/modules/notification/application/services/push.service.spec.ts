jest.mock('@/modules/app-settings/app-settings.service', () => ({ AppSettingsService: class {} }));

import { PushService, PUSH_TOPIC_ALL } from './push.service';

const settings = { get: jest.fn(async () => ({ pushEnabled: true })) };

function setup() {
  const prisma = {
    deviceToken: {
      findMany: jest.fn().mockResolvedValue([{ token: 'live' }, { token: 'dead' }]),
      deleteMany: jest.fn().mockResolvedValue({ count: 1 }),
      upsert: jest.fn().mockResolvedValue({}),
    },
  };
  const messaging = {
    send: jest.fn().mockResolvedValue('id'),
    sendEachForMulticast: jest.fn().mockResolvedValue({
      responses: [
        { success: true },
        { success: false, error: { code: 'messaging/registration-token-not-registered' } },
      ],
    }),
  };
  const service = new PushService(prisma as any, settings as any);
  (service as any).messaging = messaging;
  return { service, prisma, messaging };
}

const flush = () => new Promise((r) => setImmediate(r));

describe('PushService', () => {
  it('is a no-op without Firebase credentials', async () => {
    const prisma = { deviceToken: { findMany: jest.fn() } };
    const service = new PushService(prisma as any, settings as any);
    delete process.env.FIREBASE_SERVICE_ACCOUNT;
    service.onModuleInit();
    service.send({ userId: 'u1', title: 't', message: 'm' });
    await flush();
    expect(service.enabled).toBe(false);
    expect(prisma.deviceToken.findMany).not.toHaveBeenCalled();
  });

  it('sends to every device of the user as a heads-up notification and drops dead tokens', async () => {
    const { service, prisma, messaging } = setup();
    service.send({ id: 'n1', userId: 'u1', type: 'EPISODE_RELEASE', title: 'Tập mới', message: 'Tập 5', data: { linkUrl: '/movies/a' } });
    await flush();
    await flush();
    const msg = messaging.sendEachForMulticast.mock.calls[0][0];
    expect(msg.tokens).toEqual(['live', 'dead']);
    expect(msg.notification).toEqual({ title: 'Tập mới', body: 'Tập 5' });
    expect(msg.android.priority).toBe('high');
    expect(msg.android.notification.channelId).toBe('phephim_general');
    expect(msg.data).toEqual({ type: 'EPISODE_RELEASE', id: 'n1', linkUrl: '/movies/a' });
    expect(prisma.deviceToken.deleteMany).toHaveBeenCalledWith({ where: { token: { in: ['dead'] } } });
  });

  it('sends nothing while push is turned off in the admin settings', async () => {
    const { service, messaging, prisma } = setup();
    settings.get.mockResolvedValueOnce({ pushEnabled: false });
    service.send({ userId: 'u1', title: 't', message: 'm' });
    await flush();
    expect(prisma.deviceToken.findMany).not.toHaveBeenCalled();
    expect(messaging.sendEachForMulticast).not.toHaveBeenCalled();
  });

  it('broadcasts to the all-users topic', async () => {
    const { service, messaging, prisma } = setup();
    service.send({ userId: 'ALL', title: 'Phim mới', message: 'Xem ngay' });
    await flush();
    expect(messaging.send.mock.calls[0][0].topic).toBe(PUSH_TOPIC_ALL);
    expect(prisma.deviceToken.findMany).not.toHaveBeenCalled();
  });

  it('never pushes internal sync events', async () => {
    const { service, messaging } = setup();
    service.send({ userId: 'u1', type: 'SYNC_LAYOUT', title: '', message: '' });
    await flush();
    expect(messaging.sendEachForMulticast).not.toHaveBeenCalled();
  });

  it('moves a token to the user who registered it last', async () => {
    const { service, prisma } = setup();
    await service.registerToken('u2', 'tok');
    expect(prisma.deviceToken.upsert).toHaveBeenCalledWith({
      where: { token: 'tok' },
      create: { userId: 'u2', token: 'tok', platform: 'android' },
      update: { userId: 'u2', platform: 'android' },
    });
  });
});
