/** Who is asking, once the token and the session behind it were checked. */
export interface AuthenticatedUser {
  userId: string;
  email: string;
  role: 'USER' | 'ADMIN';
  tier: 'FREE' | 'PRO';
  sessionId: string;
}

export type SessionUser = Omit<AuthenticatedUser, 'sessionId'>;
