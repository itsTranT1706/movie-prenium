import { Inject, Injectable, Logger } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Redis } from '@upstash/redis';
import { randomUUID } from 'crypto';
import { PrismaService } from '@/shared/infrastructure/prisma/prisma.service';
import { UPSTASH_REDIS_CLIENT } from '@/shared/infrastructure/redis/upstash-redis.module';
import type { AuthenticatedUser, SessionUser } from '@/shared/domain';
import { SESSION_CHANGED, SessionChanged, SessionsPort } from '@/shared/ports';

/**
 * Lifetime of a session in seconds; every authenticated request starts it over. Keep it at least as long as the access
 * token (`JWT_EXPIRES_IN`, 1h): while a JWT is valid its session must exist, or clients that only look at `exp` keep
 * sending a token the server refuses.
 */
export const SESSION_TTL_SECONDS = 3600;

/** Longer than the gateway waits between two checks of its connections. */
const MOVED_TTL_SECONDS = 300;
const MAX_HOPS = 5;
interface Moved {
  movedTo: string;
}

const keyOf = (sessionId: string) => `session:${sessionId}`;

/** The `sessionId` claim of a refresh token we issued and stored ourselves, so the signature is not checked again. */
export function sessionIdOf(refreshToken: string): string | null {
  try {
    const claims = JSON.parse(Buffer.from(refreshToken.split('.')[1], 'base64url').toString('utf8')) as {
      sessionId?: unknown;
    };
    return typeof claims.sessionId === 'string' ? claims.sessionId : null;
  } catch {
    return null;
  }
}

@Injectable()
export class SessionService implements SessionsPort {
  private readonly logger = new Logger(SessionService.name);

  constructor(
    private readonly prisma: PrismaService,
    @Inject(UPSTASH_REDIS_CLIENT) private readonly redis: Redis,
    private readonly events: EventEmitter2,
  ) {}

  async create({ userId, email, role, tier }: SessionUser): Promise<string> {
    const sessionId = randomUUID();
    await this.redis.set(keyOf(sessionId), JSON.stringify({ userId, email, role, tier }), { ex: SESSION_TTL_SECONDS });
    return sessionId;
  }

  async find(sessionId: string, { extend = false } = {}): Promise<AuthenticatedUser | null> {
    const key = keyOf(sessionId);
    const raw = extend ? await this.redis.getex(key, { ex: SESSION_TTL_SECONDS }) : await this.redis.get(key);
    const user = parse(raw);
    return user && { ...user, sessionId };
  }

  async follow(sessionId: string): Promise<AuthenticatedUser | null> {
    let id = sessionId;
    for (let hops = 0; hops < MAX_HOPS; hops++) {
      const raw = await this.redis.get(keyOf(id));
      const next = (typeof raw === 'object' && (raw as Moved | null)?.movedTo) || null;
      if (!next) return this.find(id, { extend: true });
      id = next;
    }
    return null;
  }

  async replace(userId: string, oldId: string, newId: string): Promise<void> {
    await this.redis.set(keyOf(oldId), JSON.stringify({ movedTo: newId } satisfies Moved), { ex: MOVED_TTL_SECONDS });
    this.changed(userId);
  }

  async end(userId: string, sessionId: string): Promise<void> {
    await this.redis.del(keyOf(sessionId));
    this.changed(userId);
  }

  /**
   * Both halves matter: the refresh tokens in the database and the sessions that keep access tokens valid. Rows are
   * deleted, not marked revoked: a revoked token presented later counts as theft and would end the kept session too.
   */
  async endAll(userId: string, keepSessionId?: string): Promise<void> {
    const ended = (await this.tokensOf(userId)).filter((t) => !keepSessionId || t.sessionId !== keepSessionId);
    if (!ended.length) return;
    await this.prisma.refreshToken.deleteMany({ where: { id: { in: ended.map((t) => t.id) } } });
    const keys = ended.flatMap((t) => (t.sessionId ? [keyOf(t.sessionId)] : []));
    if (keys.length) await this.redis.del(...keys);
    this.logger.log(`Ended ${ended.length} session(s) of user ${userId}`);
    this.changed(userId);
  }

  async applyTier(userId: string, tier: SessionUser['tier']): Promise<void> {
    for (const { sessionId } of await this.tokensOf(userId)) {
      const user = sessionId && (await this.find(sessionId));
      if (!user) continue;
      const { userId: id, email, role } = user;
      // xx: a session that ended meanwhile must not come back to life.
      await this.redis.set(keyOf(sessionId), JSON.stringify({ userId: id, email, role, tier }), {
        xx: true,
        keepTtl: true,
      });
    }
    this.changed(userId);
  }

  private async tokensOf(userId: string) {
    const rows = await this.prisma.refreshToken.findMany({ where: { userId }, select: { id: true, token: true } });
    return rows.map(({ id, token }) => ({ id, sessionId: sessionIdOf(token) }));
  }

  private changed(userId: string): void {
    this.events.emit(SESSION_CHANGED, { userId } satisfies SessionChanged);
  }
}

/** The client decodes JSON by itself, but answers the raw text for values it did not write. */
function parse(raw: unknown): SessionUser | null {
  let value = raw;
  if (typeof value === 'string') {
    try {
      value = JSON.parse(value);
    } catch {
      return null;
    }
  }
  return value && typeof (value as SessionUser).userId === 'string' ? (value as SessionUser) : null;
}
