import { Inject, Injectable } from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';
import { Result } from '@/shared/domain';
import { User, UserRole, USER_REPOSITORY, UserRepositoryPort } from '@/modules/user/domain';
import { TOKEN_SERVICE, TokenServicePort, PASSWORD_SERVICE, PasswordServicePort } from '../../domain';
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
        private readonly prisma: PrismaService,
    ) { }

    async execute(dto: RegisterDto): Promise<Result<RegisterResult>> {
        // Check if user already exists
        const existingUser = await this.userRepository.findByEmail(dto.email);
        if (existingUser) {
            return Result.fail(new Error('Email already registered'));
        }

        // Hash password
        const hashedPassword = await this.passwordService.hash(dto.password);

        // Generate user ID
        const userId = uuidv4();
        const avatarUrl = `https://i.pravatar.cc/150?u=${userId}`;

        // Create user entity
        const user = User.create(userId, {
            email: dto.email,
            password: hashedPassword,
            name: dto.name,
            avatar: avatarUrl,
            role: UserRole.USER,
            createdAt: new Date(),
            updatedAt: new Date(),
        });

        // Save user
        await this.userRepository.save(user);

        const payload = { userId: user.id, email: user.email, role: user.role };

        // Generate tokens
        const accessToken = this.tokenService.generateAccessToken(payload);
        const refreshToken = this.tokenService.generateRefreshToken(payload);

        // Store refresh token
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
