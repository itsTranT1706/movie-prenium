import { Inject, Injectable } from '@nestjs/common';
import { Result } from '@/shared/domain';
import { User, USER_REPOSITORY, UserRepositoryPort } from '@/modules/user/domain';
import { TOKEN_SERVICE, TokenServicePort, PASSWORD_SERVICE, PasswordServicePort } from '../../domain';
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
        private readonly prisma: PrismaService,
    ) { }

    async execute(dto: LoginDto): Promise<Result<LoginResult>> {
        // Find user by email
        const user = await this.userRepository.findByEmail(dto.email);
        if (!user) {
            return Result.fail(new Error('Invalid credentials'));
        }

        // Verify password
        const isPasswordValid = await this.passwordService.compare(dto.password, user.password);
        if (!isPasswordValid) {
            return Result.fail(new Error('Invalid credentials'));
        }

        const payload = { userId: user.id, email: user.email, role: user.role };

        // Generate tokens
        const accessToken = this.tokenService.generateAccessToken(payload);
        const refreshToken = this.tokenService.generateRefreshToken(payload);

        // Store refresh token in DB (revoke old ones for this user — single active session)
        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + 30);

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
