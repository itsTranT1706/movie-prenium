import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from '@/shared/infrastructure/prisma/prisma.service';

export interface LogoutResult {
    success: boolean;
}

@Injectable()
export class LogoutUseCase {
    constructor(private readonly prisma: PrismaService) { }

    async execute(refreshToken: string): Promise<void> {
        if (!refreshToken) return;

        try {
            await this.prisma.refreshToken.update({
                where: { token: refreshToken },
                data: { isRevoked: true },
            });
        } catch {
            // Token not found — already logged out or never existed
        }
    }
}
