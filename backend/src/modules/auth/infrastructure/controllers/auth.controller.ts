import {
    Controller, Post, Get, Body, Req, Res,
    HttpCode, HttpStatus, UnauthorizedException
} from '@nestjs/common';
import { Request, Response } from 'express';
import {
    RegisterUseCase, LoginUseCase,
    RefreshTokenUseCase, LogoutUseCase, GetMeUseCase,
    RegisterDto, LoginDto
} from '../../application';
import { JwtRefreshGuard } from '../guards';
import { Public } from '../decorators/public.decorator';
import { UseGuards } from '@nestjs/common';
import { TokenPayload } from '../../domain';

const REFRESH_COOKIE_NAME = 'refreshToken';
const COOKIE_OPTIONS = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict' as const,
    maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days in ms
    path: '/',
};

@Controller('auth')
export class AuthController {
    constructor(
        private readonly registerUseCase: RegisterUseCase,
        private readonly loginUseCase: LoginUseCase,
        private readonly refreshTokenUseCase: RefreshTokenUseCase,
        private readonly logoutUseCase: LogoutUseCase,
        private readonly getMeUseCase: GetMeUseCase,
    ) { }

    @Public()
    @Post('register')
    async register(@Body() dto: RegisterDto, @Res({ passthrough: true }) res: Response) {
        const result = await this.registerUseCase.execute(dto);

        if (result.isFailure) {
            return { success: false, error: result.error.message };
        }

        const { user, accessToken, refreshToken } = result.value;
        res.cookie(REFRESH_COOKIE_NAME, refreshToken, COOKIE_OPTIONS);

        return {
            success: true,
            data: {
                user: {
                    id: user.id,
                    email: user.email,
                    name: user.name,
                    avatar: user.avatar,
                    role: user.role,
                },
                accessToken,
            },
        };
    }

    @Public()
    @Post('login')
    @HttpCode(HttpStatus.OK)
    async login(@Body() dto: LoginDto, @Res({ passthrough: true }) res: Response) {
        const result = await this.loginUseCase.execute(dto);

        if (result.isFailure) {
            return { success: false, error: result.error.message };
        }

        const { user, accessToken, refreshToken } = result.value;
        res.cookie(REFRESH_COOKIE_NAME, refreshToken, COOKIE_OPTIONS);

        return {
            success: true,
            data: {
                user: {
                    id: user.id,
                    email: user.email,
                    name: user.name,
                    avatar: user.avatar,
                    role: user.role,
                },
                accessToken,
            },
        };
    }

    @Public()
    @UseGuards(JwtRefreshGuard)
    @Post('refresh')
    @HttpCode(HttpStatus.OK)
    async refresh(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
        const incomingRefreshToken = req.cookies?.[REFRESH_COOKIE_NAME];
        if (!incomingRefreshToken) {
            throw new UnauthorizedException('No refresh token');
        }

        const result = await this.refreshTokenUseCase.execute(incomingRefreshToken);

        if (result.isFailure) {
            res.clearCookie(REFRESH_COOKIE_NAME, { path: '/' });
            return { success: false, error: result.error.message };
        }

        const { accessToken, refreshToken: newRefreshToken } = result.value;
        res.cookie(REFRESH_COOKIE_NAME, newRefreshToken, COOKIE_OPTIONS);

        return { success: true, data: { accessToken } };
    }

    @Post('logout')
    @HttpCode(HttpStatus.OK)
    async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
        const refreshToken = req.cookies?.[REFRESH_COOKIE_NAME];
        await this.logoutUseCase.execute(refreshToken);
        res.clearCookie(REFRESH_COOKIE_NAME, { path: '/' });
        return { success: true };
    }

    @Get('me')
    async getMe(@Req() req: Request & { user: TokenPayload }) {
        const result = await this.getMeUseCase.execute(req.user);

        if (result.isFailure) {
            throw new UnauthorizedException('User not found');
        }

        const user = result.value;
        return {
            success: true,
            data: {
                id: user.id,
                email: user.email,
                name: user.name,
                avatar: user.avatar,
                role: user.role,
            },
        };
    }
}
