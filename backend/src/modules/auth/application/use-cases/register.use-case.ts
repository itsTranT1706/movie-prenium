import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'crypto';
import { AppSettingsService } from '@/modules/app-settings/application';
import { User, USER_REPOSITORY, UserRepositoryPort } from '@/modules/user/domain';
import { Result } from '@/shared/domain';
import { PASSWORD_SERVICE, PasswordServicePort } from '@/shared/ports/password.port';
import { RegisterDto } from '../dto/register.dto';
import { SignIn, SignInService } from '../services/sign-in.service';

@Injectable()
export class RegisterUseCase {
  constructor(
    @Inject(USER_REPOSITORY) private readonly users: UserRepositoryPort,
    @Inject(PASSWORD_SERVICE) private readonly passwords: PasswordServicePort,
    private readonly signIn: SignInService,
    private readonly settings: AppSettingsService,
    private readonly config: ConfigService,
  ) {}

  async execute(dto: RegisterDto): Promise<Result<SignIn & { user: User }>> {
    if (!(await this.settings.get()).allowSignup) {
      return Result.fail(new Error('Hệ thống đang tạm dừng đăng ký tài khoản mới'));
    }
    if (await this.users.findByEmail(dto.email)) return Result.fail(new Error('Email already registered'));

    const id = randomUUID();
    const now = new Date();
    const user = User.create(id, {
      email: dto.email,
      password: await this.passwords.hash(dto.password),
      name: dto.name,
      avatar: `${this.config.get<string>('app.avatarFallbackUrl')}?u=${id}`,
      role: 'USER',
      tier: 'FREE',
      createdAt: now,
      updatedAt: now,
    });
    await this.users.create(user);

    const tokens = await this.signIn.open({ userId: id, email: user.email, role: user.role, tier: user.tier }, false);
    return Result.ok({ user, ...tokens });
  }
}
