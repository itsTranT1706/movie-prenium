import { PlaybackAction } from '../../domain/ports/room-sync.service.port';

export const MAX_CHAT_LENGTH = 500;
const MAX_VIDEO_SECONDS = 24 * 60 * 60;
const MIN_RATE = 0.25;
const MAX_RATE = 4;

export interface HandshakeLike {
  auth?: Record<string, unknown>;
  headers?: Record<string, unknown>;
}

/** JWT from `io(url, { auth: { token } })`, falling back to an `Authorization: Bearer` header. */
export function extractAccessToken(handshake: HandshakeLike): string | null {
  const fromAuth = handshake.auth?.token;
  if (typeof fromAuth === 'string' && fromAuth.trim()) return fromAuth.trim();

  const header = handshake.headers?.authorization;
  if (typeof header === 'string') {
    const match = /^Bearer\s+(.+)$/i.exec(header.trim());
    if (match) return match[1].trim();
  }
  return null;
}

export interface SanitizedControl {
  action: PlaybackAction;
  state: 'playing' | 'paused';
  videoTime: number;
  serverTime: number;
  playbackRate: number;
}

/**
 * Validates a client playback command. `serverTime` is always stamped with the
 * server clock: receivers compute elapsed time against it, so a client-supplied
 * value (wrong clock or hostile) must never reach them.
 */
export function sanitizeControl(raw: unknown, now: number): SanitizedControl | null {
  if (!raw || typeof raw !== 'object') return null;
  const c = raw as Record<string, unknown>;

  if (!Object.values(PlaybackAction).includes(c.action as PlaybackAction)) return null;
  if (c.state !== 'playing' && c.state !== 'paused') return null;

  const videoTime = c.videoTime;
  const rate = c.playbackRate;
  if (typeof videoTime !== 'number' || !Number.isFinite(videoTime)) return null;
  if (videoTime < 0 || videoTime > MAX_VIDEO_SECONDS) return null;
  if (typeof rate !== 'number' || !Number.isFinite(rate)) return null;
  if (rate < MIN_RATE || rate > MAX_RATE) return null;

  return {
    action: c.action as PlaybackAction,
    state: c.state,
    videoTime,
    serverTime: now,
    playbackRate: rate,
  };
}

export function sanitizeChatContent(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const text = raw.trim();
  if (!text || text.length > MAX_CHAT_LENGTH) return null;
  return text;
}

export function canControlPlayback(role: string | undefined): boolean {
  return role === 'OWNER' || role === 'MODERATOR';
}

/** At most `max` events per key within a sliding `windowMs`. */
export class SlidingWindowLimiter {
  private readonly hits = new Map<string, number[]>();

  constructor(
    private readonly max: number,
    private readonly windowMs: number,
  ) {}

  allow(key: string, now: number): boolean {
    // Keys nobody deletes would pile up for ever: drop the idle ones once there are many.
    if (this.hits.size > 5000) {
      for (const [k, times] of this.hits) {
        if (now - times[times.length - 1] >= this.windowMs) this.hits.delete(k);
      }
    }
    const recent = (this.hits.get(key) ?? []).filter((t) => now - t < this.windowMs);
    if (recent.length >= this.max) {
      this.hits.set(key, recent);
      return false;
    }
    recent.push(now);
    this.hits.set(key, recent);
    return true;
  }

  delete(key: string): void {
    this.hits.delete(key);
  }
}
