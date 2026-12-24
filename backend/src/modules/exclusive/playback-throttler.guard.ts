import { Injectable } from '@nestjs/common';
import { ThrottlerGuard, ThrottlerRequest } from '@nestjs/throttler';

export const PLAYBACKS_PER_MINUTE = 30;

/** Counts per account, not per IP, and on top of the global limiter. Runs after login, so the user is known. */
@Injectable()
export class PlaybackThrottlerGuard extends ThrottlerGuard {
  protected async getTracker(req: Record<string, any>): Promise<string> {
    return req.user?.userId ? `user:${req.user.userId}` : super.getTracker(req);
  }

  protected handleRequest(props: ThrottlerRequest): Promise<boolean> {
    // Not @Throttle: that would lower the per-IP limit of the global guard as well.
    return super.handleRequest({ ...props, limit: PLAYBACKS_PER_MINUTE, ttl: 60_000, blockDuration: 60_000 });
  }
}
