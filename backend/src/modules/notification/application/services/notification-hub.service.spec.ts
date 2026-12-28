import { Notification } from '../../domain';
import { NotificationHub } from './notification-hub.service';

const flush = () => new Promise((resolve) => setImmediate(resolve));
const note = (userId: string, type = 'EPISODE_RELEASE'): Notification => ({
  id: `n-${userId}`,
  userId,
  type,
  title: 'Tập mới',
  message: 'Tập 5',
  data: { linkUrl: '/movies/a' },
  isRead: false,
  createdAt: new Date(),
});

describe('NotificationHub', () => {
  const setup = ({ isEnabled = true, pushEnabled = true } = {}) => {
    const push = { isEnabled, send: jest.fn(async () => ['dead']), sendToEveryone: jest.fn(async () => undefined) };
    const devices = {
      findByUsers: jest.fn(async () => [
        { userId: 'u1', token: 'live' },
        { userId: 'u1', token: 'dead' },
      ]),
      deleteMany: jest.fn(async () => undefined),
    };
    const hub = new NotificationHub(push, devices as any, { get: async () => ({ pushEnabled }) } as any);
    const seen: string[] = [];
    hub.streamFor('u1').subscribe((n) => seen.push(n.id));
    return { hub, push, devices, seen };
  };

  it('reaches open clients of the user only', () => {
    const { hub, seen } = setup();
    hub.publish([note('u1'), note('u2')]);
    hub.publishToEveryone(note('x'));
    expect(seen).toEqual(['n-u1', 'n-x']);
  });

  it('pushes to every device of the user and forgets dead ones', async () => {
    const { hub, push, devices } = setup();
    hub.publish([note('u1')]);
    await flush();
    expect((push.send.mock.calls as any)[0][0].map((m: any) => m.token)).toEqual(['live', 'dead']);
    expect(devices.deleteMany).toHaveBeenCalledWith(['dead']);
  });

  it.each([
    ['push is not configured', { isEnabled: false }],
    ['an admin turned push off', { pushEnabled: false }],
  ])('pushes nothing while %s', async (_name, options) => {
    const { hub, push, devices } = setup(options);
    hub.publish([note('u1')]);
    hub.publishToEveryone(note('x'));
    await flush();
    expect(devices.findByUsers).not.toHaveBeenCalled();
    expect(push.sendToEveryone).not.toHaveBeenCalled();
  });

  it('never pushes a signal that is meant for open clients, and survives a push that fails', async () => {
    const { hub, push } = setup();
    hub.publish([note('u1', 'SYNC_LAYOUT')]);
    await flush();
    expect(push.send).not.toHaveBeenCalled();
    push.send.mockRejectedValueOnce(new Error('FCM down'));
    hub.publish([note('u1')]);
    await flush();
  });
});
