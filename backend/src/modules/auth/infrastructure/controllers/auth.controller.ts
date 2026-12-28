import { Body, Controller, Get, HttpCode, HttpStatus, Post, Req, Res, UnauthorizedException } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { CookieOptions, Request, Response } from 'express';
import { AppSettingsService } from '@/modules/app-settings/application';
import { GetUserByIdUseCase } from '@/modules/user/application';
import { toAccount } from '@/modules/user/infrastructure/controllers/user.presenter';
import type { AuthenticatedUser } from '@/shared/infrastructure/auth/authenticated-user';
import { CurrentUser, Public } from '@/shared/infrastructure/auth/decorators';
import {
  ConcurrentRefreshError,
  GetSessionUseCase,
  LoginDto,
  LoginUseCase,
  LogoutUseCase,
  RefreshTokenUseCase,
  RegisterDto,
  RegisterUseCase,
} from '../../application';

const COOKIE = 'refreshToken';
const isProduction = process.env.NODE_ENV === 'production';
const COOKIE_OPTIONS: CookieOptions = {
  httpOnly: true,
  secure: isProduction,
  // The website calls the API from another origin.
  sameSite: isProduction ? 'none' : 'lax',
  path: '/',
};

const refreshTokenOf = (req: Request): string | undefined => {
  const value = (req.cookies as Record<string, unknown> | undefined)?.[COOKIE];
  return typeof value === 'string' && value ? value : undefined;
};

@Controller('auth')
export class AuthController {
  constructor(
    private readonly registerUseCase: RegisterUseCase,
    private readonly loginUseCase: LoginUseCase,
    private readonly refreshTokenUseCase: RefreshTokenUseCase,
    private readonly logoutUseCase: LogoutUseCase,
    private readonly getSessionUseCase: GetSessionUseCase,
    private readonly getUserById: GetUserByIdUseCase,
    private readonly settings: AppSettingsService,
  ) {}

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('register')
  async register(@Body() dto: RegisterDto, @Res({ passthrough: true }) res: Response) {
    const result = await this.registerUseCase.execute(dto);
    if (result.isFailure) return { success: false, error: result.error.message };
    const { user, accessToken, refreshToken } = result.value;
    await this.setCookie(res, refreshToken, true);
    return { success: true, data: { user: toAccount(user), accessToken } };
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(@Body() dto: LoginDto, @Res({ passthrough: true }) res: Response) {
    const result = await this.loginUseCase.execute(dto);
    if (result.isFailure) return { success: false, error: result.error.message };
    const { user, accessToken, refreshToken } = result.value;
    await this.setCookie(res, refreshToken, !!dto.rememberMe);
    return { success: true, data: { user: toAccount(user), accessToken } };
  }

  @Public()
  @Throttle({ default: { limit: 60, ttl: 60_000 } })
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  async refresh(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const token = refreshTokenOf(req);
    if (!token) throw new UnauthorizedException('No refresh token');
    const result = await this.refreshTokenUseCase.execute(token);
    if (result.isFailure) {
      if (!(result.error instanceof ConcurrentRefreshError)) res.clearCookie(COOKIE, COOKIE_OPTIONS);
      return { success: false, error: result.error.message };
    }
    const { accessToken, refreshToken, rememberMe } = result.value;
    await this.setCookie(res, refreshToken, rememberMe);
    return { success: true, data: { accessToken } };
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  async logout(@CurrentUser() user: AuthenticatedUser, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    await this.logoutUseCase.execute(user.userId, user.sessionId, refreshTokenOf(req));
    res.clearCookie(COOKIE, COOKIE_OPTIONS);
    return { success: true };
  }

  /**
   * Server-to-server check for the web server: is the refresh cookie a live session, and is it premium? The browser is
   * never asked. 401 for anything else, and the cookie is left alone (this is not a refresh).
   */
  @Public()
  @Throttle({ default: { limit: 120, ttl: 60_000 } })
  @Get('session')
  async getSession(@Req() req: Request) {
    const result = await this.getSessionUseCase.execute(refreshTokenOf(req));
    if (result.isFailure) throw new UnauthorizedException('No active session');
    const { isActivated, role, tier } = result.value;
    return { success: true, data: { isActivated, role, tier } };
  }

  @Get('me')
  async getMe(@CurrentUser() { userId }: AuthenticatedUser) {
    const result = await this.getUserById.execute({ userId });
    if (result.isFailure) throw new UnauthorizedException('User not found');
    return { success: true, data: toAccount(result.value) };
  }

  /** `persistent` false gives a session cookie, gone when the browser closes. */
  private async setCookie(res: Response, token: string, persistent: boolean): Promise<void> {
    const { sessionDays } = await this.settings.get();
    res.cookie(COOKIE, token, persistent ? { ...COOKIE_OPTIONS, maxAge: sessionDays * 86_400_000 } : COOKIE_OPTIONS);
  }
}
