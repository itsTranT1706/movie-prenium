import { ExecutionContext, Injectable } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';

/**
 * Global rate limiter. The default limit is deliberately high (see AppModule); expensive or abuse-prone routes
 * tighten it with `@Throttle`. Calls made by our own web server (valid `x-server-api-key`) are never limited,
 * because they all arrive from one IP.
 */
@Injectable()
export class AppThrottlerGuard extends ThrottlerGuard {
  protected async shouldSkip(context: ExecutionContext): Promise<boolean> {
    if (context.getType() !== 'http') return true;
    const request = context.switchToHttp().getRequest();
    const apiKey = request.headers?.['x-server-api-key'];
    const serverSecret = process.env.SERVER_API_KEY;
    return Boolean(apiKey && serverSecret && apiKey === serverSecret);
  }
}
