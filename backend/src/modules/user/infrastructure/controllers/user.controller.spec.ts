import type { AuthenticatedUser } from '@/shared/infrastructure/auth/authenticated-user';
import { UserController } from './user.controller';

const target = { id: 'u1', email: 'secret@example.test', name: 'N', role: 'ADMIN' };
const controller = new UserController(
  { execute: () => Promise.resolve({ isFailure: false, value: target }) } as never,
  null as never,
  null as never,
  null as never,
  null as never,
);
const viewer = (userId: string, role: 'USER' | 'ADMIN'): AuthenticatedUser => ({
  userId,
  role,
  email: '',
  tier: 'FREE',
  sessionId: 's',
});

describe('GET /users/:id', () => {
  it.each([viewer('u2', 'USER'), undefined])('hides email and role from others: %j', async (who) => {
    const { data } = await controller.getUserById(who, 'u1');
    expect(data).toMatchObject({ name: 'N' });
    expect(data).not.toHaveProperty('email');
    expect(data).not.toHaveProperty('role');
  });

  it.each([viewer('u1', 'USER'), viewer('u9', 'ADMIN')])('shows them to $role $userId', async (who) => {
    const { data } = await controller.getUserById(who, 'u1');
    expect(data).toMatchObject({ email: 'secret@example.test', role: 'ADMIN' });
  });
});
