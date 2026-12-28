import { ExecutionContext, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { GUARDS_METADATA } from '@nestjs/common/constants';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from '@nestjs/passport';
import type { RequestWithUser } from '@/shared/infrastructure/auth/authenticated-user';
import { IS_PUBLIC_KEY } from '@/shared/infrastructure/auth/decorators/public.decorator';
import { TierGuard } from '@/shared/infrastructure/auth/guards/tier.guard';
import { isServerCall } from '@/shared/infrastructure/auth/server-key';

/** Global: every route needs a live session unless it is @Public. */
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  constructor(private readonly reflector: Reflector) {
    super();
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    if (context.getType() === 'http') {
      const { headers } = context.switchToHttp().getRequest<RequestWithUser>();
      if (isServerCall(headers)) return true;
    }
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!isPublic) return (await super.canActivate(context)) as boolean;
    // A public route still learns who is asking when a valid token came along.
    await Promise.resolve(super.canActivate(context)).catch(() => undefined);
    return true;
  }

  handleRequest<T>(error: Error | null, user: T | false, _info: unknown, context: ExecutionContext): T {
    if (user && !error) return user;
    // Strangers see 404 on premium routes. A client that did send a token gets 401, its cue to refresh an expired one.
    const sentToken = !!context.switchToHttp().getRequest<RequestWithUser>().headers.authorization;
    if (!sentToken && this.isPremium(context)) throw new NotFoundException();
    throw error ?? new UnauthorizedException();
  }

  private isPremium(context: ExecutionContext): boolean {
    return [context.getHandler(), context.getClass()].some((target) =>
      this.reflector.get<unknown[] | undefined>(GUARDS_METADATA, target)?.includes(TierGuard),
    );
  }
}
