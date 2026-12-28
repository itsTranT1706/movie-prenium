import { createHmac } from 'crypto';

/** No 0/O or 1/I: the code is read off a recording. 32 characters, so a byte maps onto them without bias. */
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const WATERMARK_PATTERN = /^[A-HJ-NP-Z2-9]{8}$/;

/** The code of an account. It names nobody to those without [secret]. [attempt] gives another one if it is taken. */
export function watermarkCode(userId: string, secret: string, attempt = 0): string {
  const digest = createHmac('sha256', secret).update(`${userId}:${attempt}`).digest();
  return Array.from(digest.subarray(0, 8), (byte) => ALPHABET[byte % ALPHABET.length]).join('');
}
