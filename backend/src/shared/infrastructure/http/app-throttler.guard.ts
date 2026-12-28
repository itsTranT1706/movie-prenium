import { ExecutionContext, Injectable } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import type { RequestWithUser } from '../auth/authenticated-user';
import { isServerCall } from '../auth/server-key';

/**
 * Global limit per address. The default is deliberately high (see AppModule); routes open to abuse tighten it with
 * `@Throttle`, and `@UserRateLimit` adds a limit per account. Our own web server is never limited: all its calls come
 * from one address.
 */
@Injectable()
export class AppThrottlerGuard extends ThrottlerGuard {
  protected shouldSkip(context: ExecutionContext): Promise<boolean> {
    if (context.getType() !== 'http') return Promise.resolve(true);
    return Promise.resolve(isServerCall(context.switchToHttp().getRequest<RequestWithUser>().headers));
  }
}
