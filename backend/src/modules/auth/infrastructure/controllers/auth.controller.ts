import {
  Controller,
  Post,
  Get,
  Body,
  Req,
  Res,
  HttpCode,
  HttpStatus,
  UnauthorizedException,
} from '@nestjs/common';
import { Request, Response } from 'express';
import {
  RegisterUseCase,
  LoginUseCase,
  RefreshTokenUseCase,
  LogoutUseCase,
  GetMeUseCase,
  GetSessionUseCase,
  RegisterDto,
  LoginDto,
} from '../../application';
import { JwtRefreshGuard } from '../guards';
import { Public } from '@/shared/infrastructure/auth/decorators';
import { UseGuards } from '@nestjs/common';
import { TokenPayload } from '../../domain';
import { AppSettingsService } from '@/modules/app-settings/app-settings.service';
import { Throttle } from '@nestjs/throttler';

const REFRESH_COOKIE_NAME = 'refreshToken';
const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite:
    process.env.NODE_ENV === 'production'
      ? ('none' as const)
      : ('lax' as const),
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
    private readonly settings: AppSettingsService,
    private readonly getSessionUseCase: GetSessionUseCase,
  ) {}

  /** `persistent` false gives a session cookie, gone when the browser closes. */
  private async refreshCookieOptions(persistent: boolean) {
    if (!persistent) return COOKIE_OPTIONS;
    const { sessionDays } = await this.settings.get();
    return { ...COOKIE_OPTIONS, maxAge: sessionDays * 24 * 60 * 60 * 1000 };
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('register')
  async register(
    @Body() dto: RegisterDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.registerUseCase.execute(dto);

    if (result.isFailure) {
      return { success: false, error: result.error.message };
    }

    const { user, accessToken, refreshToken } = result.value;
    res.cookie(REFRESH_COOKIE_NAME, refreshToken, await this.refreshCookieOptions(true));

    return {
      success: true,
      data: {
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          avatar: user.avatar,
          backdrop: user.backdrop,
          bio: user.bio,
          gender: user.gender,
          role: user.role,
          tier: user.tier,
          isActivated: user.isActivated,
          createdAt: user.createdAt,
        },
        accessToken,
      },
    };
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(
    @Body() dto: LoginDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.loginUseCase.execute(dto);

    if (result.isFailure) {
      return { success: false, error: result.error.message };
    }

    const { user, accessToken, refreshToken } = result.value;

    res.cookie(REFRESH_COOKIE_NAME, refreshToken, await this.refreshCookieOptions(!!dto.rememberMe));

    return {
      success: true,
      data: {
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          avatar: user.avatar,
          backdrop: user.backdrop,
          bio: user.bio,
          gender: user.gender,
          role: user.role,
          tier: user.tier,
          isActivated: user.isActivated,
          createdAt: user.createdAt,
        },
        accessToken,
      },
    };
  }

  @Public()
  @UseGuards(JwtRefreshGuard)
  @Throttle({ default: { limit: 60, ttl: 60_000 } })
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  async refresh(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    console.log('🔄 [AuthController] Incoming refresh request');
    console.log('🔄 [AuthController] Cookies:', req.cookies);

    const incomingRefreshToken = req.cookies?.[REFRESH_COOKIE_NAME];
    if (!incomingRefreshToken) {
      console.log('❌ [AuthController] No refresh token found in cookies');
      throw new UnauthorizedException('No refresh token');
    }

    const result = await this.refreshTokenUseCase.execute(incomingRefreshToken);

    if (result.isFailure) {
      // Don't clear the cookie if it's a concurrent refresh, another tab might have succeeded
      if (!result.error.message.includes('Concurrent')) {
        res.clearCookie(REFRESH_COOKIE_NAME, { path: '/' });
      }
      return { success: false, error: result.error.message };
    }

    const { accessToken, refreshToken: newRefreshToken } = result.value;

    // Preserve cookie persistence if original login was "Remember Me"
    const rememberMe = !!(req.user as any)?.rememberMe;

    console.log(
      `🔄 [AuthController] Refreshing token. RememberMe: ${rememberMe}`,
    );

    res.cookie(REFRESH_COOKIE_NAME, newRefreshToken, await this.refreshCookieOptions(rememberMe));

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

  /**
   * Server-to-server check for the web server: is the refresh cookie a live session, and is it premium? The browser
   * is never asked. 401 for anything else, and the cookie is left alone (this is not a refresh).
   */
  @Public()
  @Throttle({ default: { limit: 120, ttl: 60_000 } })
  @Get('session')
  async getSession(@Req() req: Request) {
    const result = await this.getSessionUseCase.execute(req.cookies?.[REFRESH_COOKIE_NAME]);
    if (result.isFailure) throw new UnauthorizedException('No active session');
    const { isActivated, role, tier } = result.value;
    return { success: true, data: { isActivated, role, tier } };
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
        backdrop: user.backdrop,
        bio: user.bio,
        gender: user.gender,
        role: user.role,
        tier: user.tier,
        isActivated: user.isActivated,
        createdAt: user.createdAt,
      },
    };
  }
}
