import { CallHandler, ExecutionContext, Inject, Injectable, NestInterceptor } from '@nestjs/common';
import { Observable } from 'rxjs';
import type { RequestWithUser } from '@/shared/infrastructure/auth/authenticated-user';
import { detectPlatform, PRESENCE, PresencePort } from '../../domain';

/** Players send their position here every few seconds. */
const PROGRESS_ROUTE = /\/watch-history\/progress(\?|$)/;

/** Marks the signed-in account as active on every HTTP request, without delaying the response. */
@Injectable()
export class PresenceInterceptor implements NestInterceptor {
  constructor(@Inject(PRESENCE) private readonly presence: PresencePort) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    if (context.getType() === 'http') {
      const { user, headers, originalUrl } = context.switchToHttp().getRequest<RequestWithUser>();
      if (user) {
        void this.presence.touch(user.userId, detectPlatform(headers['user-agent']), PROGRESS_ROUTE.test(originalUrl));
      }
    }
    return next.handle();
  }
}
