import { UserController } from './user.controller';

const target = { id: 'u1', email: 'secret@x.y', name: 'N', role: 'ADMIN', avatar: null, createdAt: new Date() };
const controller = new UserController(
  { execute: async () => ({ isFailure: false, value: target }) } as any,
  null as any, null as any, null as any, null as any, null as any, null as any,
);

describe('GET /users/:id', () => {
  it('hides email and role from other users', async () => {
    const res: any = await controller.getUserById({ user: { userId: 'u2', role: 'USER' } }, 'u1');
    expect(res.data.name).toBe('N');
    expect(res.data).not.toHaveProperty('email');
    expect(res.data).not.toHaveProperty('role');
  });

  it.each([{ userId: 'u1', role: 'USER' }, { userId: 'u9', role: 'ADMIN' }])('shows them to %o', async (user) => {
    const res: any = await controller.getUserById({ user }, 'u1');
    expect(res.data).toMatchObject({ email: 'secret@x.y', role: 'ADMIN' });
  });
});
