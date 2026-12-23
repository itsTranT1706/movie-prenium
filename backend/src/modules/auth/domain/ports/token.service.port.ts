/**
 * Token Service Port - Abstraction for token generation/validation
 */
export interface TokenServicePort {
  generateAccessToken(payload: TokenPayload): string;
  generateRefreshToken(payload: TokenPayload, days: number): string;
  verifyAccessToken(token: string): TokenPayload | null;
  verifyRefreshToken(token: string): TokenPayload | null;
  /** @deprecated use verifyAccessToken */
  verifyToken(token: string): TokenPayload | null;
}

export interface TokenPayload {
  userId: string;
  email: string;
  sessionId: string;
  rememberMe?: boolean;
}

export const TOKEN_SERVICE = Symbol('TOKEN_SERVICE');
