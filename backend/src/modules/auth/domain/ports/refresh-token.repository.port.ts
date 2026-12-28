import type { SessionUser } from '@/shared/domain';

export interface StoredRefreshToken {
  id: string;
  isRevoked: boolean;
  expiresAt: Date;
  /** When it was revoked, for a revoked one. */
  updatedAt: Date;
  /** Its owner, with the role and tier they have now. */
  user: SessionUser;
}

export interface RefreshTokenRepositoryPort {
  find(token: string): Promise<StoredRefreshToken | null>;
  /** Also forgets the expired tokens of the user and those revoked before [forgetRevokedBefore]. */
  add(token: string, userId: string, expiresAt: Date, forgetRevokedBefore: Date): Promise<void>;
  /** False when it was revoked already: of two requests with the same token only one gets true. */
  revoke(token: string): Promise<boolean>;
}

export const REFRESH_TOKEN_REPOSITORY = Symbol('REFRESH_TOKEN_REPOSITORY');
