const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001').replace(/\/$/, '');
const SESSION_URL = `${API_BASE_URL.includes('/api/v1') ? API_BASE_URL : `${API_BASE_URL}/api/v1`}/auth/session`;
const SERVER_API_KEY = process.env.SERVER_API_KEY || '';

export const REFRESH_COOKIE = 'refreshToken';

/** Long enough for a cold backend to wake up, short enough that a dead one does not hang every page. */
const TIMEOUT_MS = 8000;

/**
 * Every navigation and every <Link> prefetch passes the proxy (proxy.ts), so answers are remembered briefly per refresh
 * token instead of costing the backend a query each. A downgrade or revocation still takes effect within the TTL; a
 * new login brings a new token and so a fresh check. Failures (timeouts, 5xx) are not remembered.
 */
const ACTIVE_TTL_MS = 60_000;
const INACTIVE_TTL_MS = 15_000;
const MAX_ENTRIES = 1000;
const cache = new Map<string, { session: ServerSession; expiresAt: number }>();

export interface ServerSession {
    isActivated: boolean;
    role?: string;
    tier?: string;
}

const NOT_ACTIVATED: ServerSession = { isActivated: false };

function remember(token: string, session: ServerSession) {
    if (cache.size >= MAX_ENTRIES) cache.delete(cache.keys().next().value as string);
    cache.set(token, { session, expiresAt: Date.now() + (session.isActivated ? ACTIVE_TTL_MS : INACTIVE_TTL_MS) });
}

/**
 * Asks the backend who the refresh cookie belongs to. The answer comes from the backend alone: no cookie or header the
 * browser can set by hand is believed. Fails closed: no cookie, a rejected cookie or an unreachable backend all mean
 * "not activated".
 */
export async function fetchServerSession(refreshToken: string | undefined | null): Promise<ServerSession> {
    if (!refreshToken) return NOT_ACTIVATED;

    const hit = cache.get(refreshToken);
    if (hit && hit.expiresAt > Date.now()) return hit.session;
    cache.delete(refreshToken);

    try {
        const res = await fetch(SESSION_URL, {
            cache: 'no-store',
            headers: {
                Cookie: `${REFRESH_COOKIE}=${refreshToken}`,
                // Every user's check comes from this one server IP; the key exempts it from the per-IP rate limit.
                'x-server-api-key': SERVER_API_KEY,
            },
            signal: AbortSignal.timeout(TIMEOUT_MS),
        });
        if (res.status === 401) {
            remember(refreshToken, NOT_ACTIVATED);
            return NOT_ACTIVATED;
        }
        if (!res.ok) return NOT_ACTIVATED;

        const body = await res.json();
        const session: ServerSession = {
            isActivated: body?.data?.isActivated === true,
            role: body?.data?.role,
            tier: body?.data?.tier,
        };
        remember(refreshToken, session);
        return session;
    } catch {
        return NOT_ACTIVATED;
    }
}
