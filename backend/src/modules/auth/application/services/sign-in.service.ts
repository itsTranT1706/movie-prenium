import { Inject, Injectable } from '@nestjs/common';
import { AppSettingsService } from '@/modules/app-settings/application';
import { SessionUser } from '@/shared/domain';
import { SESSIONS, SessionsPort } from '@/shared/ports';
import { REFRESH_TOKEN_REPOSITORY, RefreshTokenRepositoryPort, TOKEN_SERVICE, TokenServicePort } from '../../domain';

const DAY_MS = 86_400_000;
/** Revoked tokens stay this long, so that one presented again is recognised as stolen. */
const KEEP_REVOKED_MS = 7 * DAY_MS;

export interface SignIn {
  accessToken: string;
  refreshToken: string;
  sessionId: string;
}

/** Opens a session on one device: the session, both tokens, and the stored refresh token. */
@Injectable()
export class SignInService {
  constructor(
    @Inject(REFRESH_TOKEN_REPOSITORY) private readonly refreshTokens: RefreshTokenRepositoryPort,
    @Inject(SESSIONS) private readonly sessions: SessionsPort,
    private readonly settings: AppSettingsService,
    @Inject(TOKEN_SERVICE) private readonly tokens: TokenServicePort,
  ) {}

  async open(user: SessionUser, rememberMe: boolean): Promise<SignIn> {
    const { userId, email } = user;
    const { sessionDays } = await this.settings.get();
    const sessionId = await this.sessions.create(user);
    const payload = { userId, email, sessionId, rememberMe };
    const accessToken = this.tokens.generateAccessToken(payload);
    const refreshToken = this.tokens.generateRefreshToken(payload, sessionDays);

    const now = Date.now();
    const expiresAt = new Date(now + sessionDays * DAY_MS);
    await this.refreshTokens.add(refreshToken, userId, expiresAt, new Date(now - KEEP_REVOKED_MS));
    return { accessToken, refreshToken, sessionId };
  }
}
