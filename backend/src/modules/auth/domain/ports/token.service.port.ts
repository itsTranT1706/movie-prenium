export interface TokenPayload {
  userId: string;
  email: string;
  sessionId: string;
  rememberMe?: boolean;
  /** Set only on single-purpose tokens; an access token has none. */
  purpose?: string;
}

export const STREAM_TICKET = 'stream';

export interface TokenServicePort {
  generateAccessToken(payload: TokenPayload): string;
  generateRefreshToken(payload: TokenPayload, days: number): string;
  /** Short-lived token that opens the notification stream and nothing else, safe to put in a URL. */
  generateStreamTicket(payload: TokenPayload): string;
  /** Null unless the token is ours, unexpired and a plain access token. */
  verifyAccessToken(token: string): TokenPayload | null;
  verifyRefreshToken(token: string): TokenPayload | null;
}

export const TOKEN_SERVICE = Symbol('TOKEN_SERVICE');
