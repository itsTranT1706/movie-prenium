import type { AuthenticatedUser, SessionUser } from '@/shared/domain/authenticated-user';

/** Sent when sessions of a user ended or lost rights. Open connections of that user must be checked again. */
export const SESSION_CHANGED = 'session.changed';
export interface SessionChanged {
  userId: string;
}

/**
 * Sessions on the server. A JWT is only as good as the session it names, which is what makes logout, a password change
 * and a new tier take effect at once.
 */
export interface SessionsPort {
  /** Returns the id of the new session. */
  create(user: SessionUser): Promise<string>;
  /** Null when the session has ended. Throws when the store does not answer: callers must then refuse access. */
  find(sessionId: string, options?: { extend?: boolean }): Promise<AuthenticatedUser | null>;
  /**
   * The user of a long-lived connection. A client that refreshed its tokens has a new session; the connection it opened
   * with the old one goes on under the new one. An open connection counts as use, so it keeps the session alive.
   */
  follow(sessionId: string): Promise<AuthenticatedUser | null>;
  /** Ends [oldId] in favour of [newId]: tokens naming the old session stop working, connections move over. */
  replace(userId: string, oldId: string, newId: string): Promise<void>;
  end(userId: string, sessionId: string): Promise<void>;
  /** Signs a user out everywhere, or everywhere but [keepSessionId]. */
  endAll(userId: string, keepSessionId?: string): Promise<void>;
  /** Makes a new tier count in sessions that are already open. */
  applyTier(userId: string, tier: SessionUser['tier']): Promise<void>;
}

export const SESSIONS = Symbol('SESSIONS');
