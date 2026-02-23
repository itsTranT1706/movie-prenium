import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { Result } from '@/shared/domain';
import { TOKEN_SERVICE, TokenServicePort } from '../../domain';
import { PrismaService } from '@/shared/infrastructure/prisma/prisma.service';

export interface RefreshTokenResult {
    accessToken: string;
    refreshToken: string;
}

@Injectable()
export class RefreshTokenUseCase {
    constructor(
        @Inject(TOKEN_SERVICE)
        private readonly tokenService: TokenServicePort,
        private readonly prisma: PrismaService,
    ) { }

    async execute(incomingRefreshToken: string): Promise<Result<RefreshTokenResult>> {
        // Verify JWT signature first
        const payload = this.tokenService.verifyRefreshToken(incomingRefreshToken);
        if (!payload) {
            return Result.fail(new Error('Invalid refresh token'));
        }

        // Check DB: token must exist and not be revoked
        const storedToken = await this.prisma.refreshToken.findUnique({
            where: { token: incomingRefreshToken },
        });

        if (!storedToken || storedToken.isRevoked || storedToken.expiresAt < new Date()) {
            // Possible token reuse — revoke all for this user (security)
            if (storedToken?.isRevoked) {
                await this.prisma.refreshToken.updateMany({
                    where: { userId: payload.userId },
                    data: { isRevoked: true },
                });
            }
            return Result.fail(new Error('Refresh token revoked or expired'));
        }

        const tokenPayload = { userId: payload.userId, email: payload.email, role: payload.role };

        // Token rotation: revoke old, issue new
        const accessToken = this.tokenService.generateAccessToken(tokenPayload);
        const newRefreshToken = this.tokenService.generateRefreshToken(tokenPayload);

        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + 30);

        await this.prisma.$transaction([
            this.prisma.refreshToken.update({
                where: { id: storedToken.id },
                data: { isRevoked: true },
            }),
            this.prisma.refreshToken.create({
                data: {
                    token: newRefreshToken,
                    userId: payload.userId,
                    expiresAt,
                },
            }),
        ]);

        return Result.ok({ accessToken, refreshToken: newRefreshToken });
    }
}
