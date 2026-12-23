import { Inject, Injectable } from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';
import { Redis } from '@upstash/redis';
import { UPSTASH_REDIS_CLIENT } from '@/shared/infrastructure/redis/upstash-redis.module';
import { Result } from '@/shared/domain';
import { SESSION_TTL_SECONDS } from '../../domain';
import {
  User,
  USER_REPOSITORY,
  UserRepositoryPort,
} from '@/modules/user/domain';
import {
  TOKEN_SERVICE,
  TokenServicePort,
  PASSWORD_SERVICE,
  PasswordServicePort,
} from '../../domain';
import { AppSettingsService } from '@/modules/app-settings/app-settings.service';
import { PrismaService } from '@/shared/infrastructure/prisma/prisma.service';
import { LoginDto } from '../dto';

export interface LoginResult {
  user: User;
  accessToken: string;
  refreshToken: string;
}

@Injectable()
export class LoginUseCase {
  constructor(
    @Inject(USER_REPOSITORY)
    private readonly userRepository: UserRepositoryPort,
    @Inject(TOKEN_SERVICE)
    private readonly tokenService: TokenServicePort,
    @Inject(PASSWORD_SERVICE)
    private readonly passwordService: PasswordServicePort,
    @Inject(UPSTASH_REDIS_CLIENT)
    private readonly redis: Redis,
    private readonly prisma: PrismaService,
    private readonly settings: AppSettingsService,
  ) {}

  async execute(dto: LoginDto): Promise<Result<LoginResult>> {
    // Find user by email
    const user = await this.userRepository.findByEmail(dto.email);
    if (!user) {
      return Result.fail(new Error('Invalid credentials'));
    }

    // Verify password
    const isPasswordValid = await this.passwordService.compare(
      dto.password,
      user.password,
    );
    if (!isPasswordValid) {
      return Result.fail(new Error('Invalid credentials'));
    }

    const sessionId = uuidv4();
    const payload = {
      userId: user.id,
      email: user.email,
      sessionId,
      rememberMe: !!dto.rememberMe,
    };

    // Save session in Upstash Redis (TTL = SESSION_TTL_SECONDS, 1 hour, same as the access token)
    await this.redis.set(
      `session:${sessionId}`,
      JSON.stringify({
        userId: user.id,
        email: user.email,
        role: user.role,
        tier: user.tier,
      }),
      { ex: SESSION_TTL_SECONDS },
    );

    // Generate tokens
    const { sessionDays } = await this.settings.get();
    const accessToken = this.tokenService.generateAccessToken(payload);
    const refreshToken = this.tokenService.generateRefreshToken(payload, sessionDays);

    // Store refresh token in DB (allows multiple active sessions across devices)
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + sessionDays);

    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    // Clean up old tokens first to prevent database bloat
    await this.prisma.refreshToken.deleteMany({
      where: {
        userId: user.id,
        OR: [
          { expiresAt: { lt: new Date() } },
          { isRevoked: true, updatedAt: { lt: sevenDaysAgo } },
        ],
      },
    });

    await this.prisma.refreshToken.create({
      data: {
        token: refreshToken,
        userId: user.id,
        expiresAt,
      },
    });

    return Result.ok({ user, accessToken, refreshToken });
  }
}
