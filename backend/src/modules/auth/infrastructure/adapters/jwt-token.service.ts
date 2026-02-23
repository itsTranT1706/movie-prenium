import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { TokenServicePort, TokenPayload } from '../../domain';

@Injectable()
export class JwtTokenService implements TokenServicePort {
    constructor(
        private readonly jwtService: JwtService,
        private readonly configService: ConfigService,
    ) { }

    generateAccessToken(payload: TokenPayload): string {
        return this.jwtService.sign(payload);
    }

    generateRefreshToken(payload: TokenPayload): string {
        const refreshSecret = this.configService.get<string>('JWT_REFRESH_SECRET') || 'default-refresh-secret';
        return this.jwtService.sign(payload, {
            secret: refreshSecret,
            expiresIn: '30d',
        });
    }

    verifyAccessToken(token: string): TokenPayload | null {
        try {
            return this.jwtService.verify<TokenPayload>(token);
        } catch {
            return null;
        }
    }

    verifyRefreshToken(token: string): TokenPayload | null {
        try {
            const refreshSecret = this.configService.get<string>('JWT_REFRESH_SECRET') || 'default-refresh-secret';
            return this.jwtService.verify<TokenPayload>(token, { secret: refreshSecret });
        } catch {
            return null;
        }
    }

    /** @deprecated use verifyAccessToken */
    verifyToken(token: string): TokenPayload | null {
        return this.verifyAccessToken(token);
    }
}
