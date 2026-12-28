import {
  applyDecorators,
  CanActivate,
  ExecutionContext,
  Inject,
  Injectable,
  SetMetadata,
  UseGuards,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RateLimitedError } from '@/shared/domain';
import type { RequestWithUser } from '../auth/authenticated-user';
import { isServerCall } from '../auth/server-key';
import { RATE_LIMITER, RateLimiterPort, RateRule } from '@/shared/ports';

const POLICY = 'user-rate-limit';
interface Policy {
  name: string;
  rules: RateRule[];
}

/** Enforces @UserRateLimit. Runs after the global guards, so the user is known. */
@Injectable()
export class UserRateLimitGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    @Inject(RATE_LIMITER) private readonly limiter: RateLimiterPort,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const policy = this.reflector.get<Policy | undefined>(POLICY, context.getHandler());
    const request = context.switchToHttp().getRequest<RequestWithUser>();
    if (!policy || (!request.user && isServerCall(request.headers))) return true;
    const subject = request.user?.userId ?? `ip:${request.ip}`;
    for (const rule of policy.rules) {
      const wait = await this.limiter.consume(policy.name, subject, rule);
      if (wait > 0) throw new RateLimitedError(wait);
    }
    return true;
  }
}

/** Limits a route per account, on top of the per-address limit of AppThrottlerGuard. */
export const UserRateLimit = (name: string, ...rules: RateRule[]) =>
  applyDecorators(SetMetadata(POLICY, { name, rules } satisfies Policy), UseGuards(UserRateLimitGuard));
