import { Inject, Injectable } from '@nestjs/common';
import { createHash } from 'crypto';
import { User, USER_REPOSITORY, UserRepositoryPort } from '@/modules/user/domain';
import { RateLimitedError, Result } from '@/shared/domain';
import { PASSWORD_SERVICE, PasswordServicePort, RATE_LIMITER, RateLimiterPort } from '@/shared/ports';
import { LoginDto } from '../dto/login.dto';
import { SignIn, SignInService } from '../services/sign-in.service';

/** Per account, on top of the per-address limit of the route. The right password clears it. */
const ATTEMPTS = { limit: 10, windowSec: 15 * 60 };

/** bcrypt of a random value: checked when the email is unknown, so both answers take equally long. */
const NOBODY = '$2b$10$m31SL2hSSftV11LKMXyasuDAST38YDEoYyiVNDAvSokOufZGViPFG';

@Injectable()
export class LoginUseCase {
  constructor(
    @Inject(USER_REPOSITORY) private readonly users: UserRepositoryPort,
    @Inject(PASSWORD_SERVICE) private readonly passwords: PasswordServicePort,
    private readonly signIn: SignInService,
    @Inject(RATE_LIMITER) private readonly limiter: RateLimiterPort,
  ) {}

  async execute(dto: LoginDto): Promise<Result<SignIn & { user: User }>> {
    // Counted before the check: parallel guesses must not all pass while the first one is still being compared.
    const subject = createHash('sha256').update(dto.email.toLowerCase()).digest('hex');
    const wait = await this.limiter.consume('login', subject, ATTEMPTS);
    if (wait > 0) throw new RateLimitedError(wait, 'Bạn đăng nhập sai quá nhiều lần, hãy thử lại sau ít phút');

    const user = await this.users.findByEmail(dto.email);
    const matches = await this.passwords.compare(dto.password, user?.password ?? NOBODY);
    if (!user || !matches) return Result.fail(new Error('Invalid credentials'));

    await this.limiter.reset('login', subject, ATTEMPTS);
    const tokens = await this.signIn.open(
      { userId: user.id, email: user.email, role: user.role, tier: user.tier },
      !!dto.rememberMe,
    );
    return Result.ok({ user, ...tokens });
  }
}
