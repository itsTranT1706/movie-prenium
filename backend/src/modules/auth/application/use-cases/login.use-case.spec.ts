import { LoginUseCase } from './login.use-case';

const setup = (user: object | null, matches = false) => {
  const passwords = { hash: jest.fn(), compare: jest.fn(() => Promise.resolve(matches)) };
  const limiter = { consume: jest.fn(() => Promise.resolve(0)), reset: jest.fn(() => Promise.resolve()) };
  const signIn = { open: jest.fn(() => Promise.resolve({ accessToken: 'a', refreshToken: 'r' })) };
  const users = { findByEmail: jest.fn(() => Promise.resolve(user)) };
  return { login: new LoginUseCase(users as never, passwords, signIn as never, limiter as never), passwords, limiter };
};
const dto = { email: 'A@example.test', password: 'mat-khau' };

describe('LoginUseCase', () => {
  it('compares a hash even when nobody has that email', async () => {
    const { login, passwords } = setup(null);
    expect((await login.execute(dto)).isFailure).toBe(true);
    expect(passwords.compare).toHaveBeenCalledWith('mat-khau', expect.stringMatching(/^\$2b\$10\$.{53}$/));
  });

  it('never opens a session for an unknown email, whatever the comparison says', async () => {
    expect((await setup(null, true).login.execute(dto)).isFailure).toBe(true);
  });

  it('counts by a hash of the email, so no address is stored with the counters', async () => {
    const { login, limiter } = setup({ id: 'u', email: dto.email, password: 'h' }, true);
    await login.execute(dto);
    const [, subject] = limiter.consume.mock.calls[0] as unknown as [string, string];
    expect(subject).toMatch(/^[0-9a-f]{64}$/);
    expect(limiter.reset).toHaveBeenCalledWith('login', subject, expect.anything());
  });
});
