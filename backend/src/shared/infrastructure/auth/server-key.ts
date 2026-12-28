import { createHash, timingSafeEqual } from 'crypto';
import type { IncomingHttpHeaders } from 'http';

const digest = (value: string) => createHash('sha256').update(value).digest();

/** True for a call from our own web server, which sends SERVER_API_KEY. Takes the same time for any wrong key. */
export function isServerCall(headers: IncomingHttpHeaders | undefined): boolean {
  const sent = headers?.['x-server-api-key'];
  const secret = process.env.SERVER_API_KEY;
  if (typeof sent !== 'string' || !sent || !secret) return false;
  return timingSafeEqual(digest(sent), digest(secret));
}
