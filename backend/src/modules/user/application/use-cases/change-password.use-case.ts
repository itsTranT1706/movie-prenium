import { Inject, Injectable } from '@nestjs/common';
import { Result } from '@/shared/domain';
import { PASSWORD_SERVICE, PasswordServicePort, SESSIONS, SessionsPort } from '@/shared/ports';
import { USER_REPOSITORY, UserRepositoryPort } from '../../domain';

export interface ChangePasswordInput {
  userId: string;
  currentPassword: string;
  newPassword: string;
  /** Session that asked: it stays signed in, every other device is signed out. */
  currentSessionId?: string;
}

@Injectable()
export class ChangePasswordUseCase {
  constructor(
    @Inject(USER_REPOSITORY) private readonly users: UserRepositoryPort,
    @Inject(PASSWORD_SERVICE) private readonly passwords: PasswordServicePort,
    @Inject(SESSIONS) private readonly sessions: SessionsPort,
  ) {}

  async execute({
    userId,
    currentPassword,
    newPassword,
    currentSessionId,
  }: ChangePasswordInput): Promise<Result<void>> {
    const user = await this.users.findById(userId);
    if (!user) return Result.fail(new Error('User not found'));
    if (!(await this.passwords.compare(currentPassword, user.password))) {
      return Result.fail(new Error('Current password is incorrect'));
    }
    user.updatePassword(await this.passwords.hash(newPassword));
    await this.users.update(user);
    // Whoever knew the old password must not keep a live session.
    await this.sessions.endAll(userId, currentSessionId);
    return Result.ok();
  }
}
