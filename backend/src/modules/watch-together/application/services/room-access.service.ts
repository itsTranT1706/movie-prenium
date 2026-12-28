import { Inject, Injectable } from '@nestjs/common';
import { PASSWORD_SERVICE, PasswordServicePort, RATE_LIMITER, RateLimiterPort } from '@/shared/ports';
import { RoomError } from '../../domain';

/** One account, one room. Counted before the password is compared, so parallel guesses count too. */
const PER_USER = { limit: 5, windowSec: 60 };
/** Wrong passwords of everyone together: spreading the guesses over many accounts does not help. */
const PER_ROOM = { limit: 30, windowSec: 10 * 60 };

/**
 * Checks room passwords. They are short, so what protects them is how few can be tried. The counters are shared by every server: a
 * new connection, another server or a restart does not start them over.
 */
@Injectable()
export class RoomAccessService {
  constructor(
    @Inject(RATE_LIMITER) private readonly limiter: RateLimiterPort,
    @Inject(PASSWORD_SERVICE) private readonly passwords: PasswordServicePort,
  ) {}

  hash(password: string): Promise<string> {
    return this.passwords.hash(password);
  }

  async check(room: { id: string; password: string | null }, userId: string, password?: string): Promise<void> {
    if (!room.password) return;
    if (!password) throw new RoomError('ROOM_PASSWORD_REQUIRED');

    const attempt = `${userId}:${room.id}`;
    const wait =
      (await this.limiter.consume('room-pw', attempt, PER_USER)) ||
      (await this.limiter.blockedFor('room-pw-all', room.id, PER_ROOM));
    if (wait > 0) throw new RoomError('ROOM_PASSWORD_LOCKED', wait);

    if (!(await this.passwords.compare(password, room.password))) {
      await this.limiter.consume('room-pw-all', room.id, PER_ROOM);
      throw new RoomError('ROOM_PASSWORD_WRONG');
    }
    await this.limiter.reset('room-pw', attempt, PER_USER);
  }
}
