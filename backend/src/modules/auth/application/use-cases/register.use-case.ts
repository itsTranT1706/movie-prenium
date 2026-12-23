import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { v4 as uuidv4 } from 'uuid';
import { Redis } from '@upstash/redis';
import { UPSTASH_REDIS_CLIENT } from '@/shared/infrastructure/redis/upstash-redis.module';
import { Result } from '@/shared/domain';
import { SESSION_TTL_SECONDS } from '../../domain';
import {
  User,
  UserRole,
  UserTier,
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
import { RegisterDto } from '../dto';

export interface RegisterResult {
  user: User;
  accessToken: string;
  refreshToken: string;
}

@Injectable()
export class RegisterUseCase {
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
    private readonly configService: ConfigService,
    private readonly settings: AppSettingsService,
  ) {}

  async execute(dto: RegisterDto): Promise<Result<RegisterResult>> {
    const { allowSignup, sessionDays } = await this.settings.get();
    if (!allowSignup) {
      return Result.fail(new Error('Hệ thống đang tạm dừng đăng ký tài khoản mới'));
    }

    // Check if user already exists
    const existingUser = await this.userRepository.findByEmail(dto.email);
    if (existingUser) {
      return Result.fail(new Error('Email already registered'));
    }

    // Hash password
    const hashedPassword = await this.passwordService.hash(dto.password);

    // Generate user ID
    const userId = uuidv4();
    const avatarFallback = this.configService.get<string>(
      'app.avatarFallbackUrl',
    );
    const avatarUrl = `${avatarFallback}?u=${userId}`;

    // Create user entity
    const user = User.create(userId, {
      email: dto.email,
      password: hashedPassword,
      name: dto.name,
      avatar: avatarUrl,
      role: UserRole.USER,
      tier: UserTier.FREE,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    // Save user
    await this.userRepository.save(user);

    const sessionId = uuidv4();
    const payload = {
      userId: user.id,
      email: user.email,
      sessionId,
      rememberMe: false,
    };

    // Save session in Upstash Redis (TTL = SESSION_TTL_SECONDS, 1 hour, same as the access token)
    await this.redis.set(
      `session:${sessionId}`,
      JSON.stringify({
        userId: user.id,
        email: user.email,
        role: user.role,
        tier: 'FREE',
      }),
      { ex: SESSION_TTL_SECONDS },
    );

    // Generate tokens
    const accessToken = this.tokenService.generateAccessToken(payload);
    const refreshToken = this.tokenService.generateRefreshToken(payload, sessionDays);

    // Store refresh token
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + sessionDays);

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
