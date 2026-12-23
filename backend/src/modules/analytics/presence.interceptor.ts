import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Observable } from 'rxjs';
import { detectPlatform } from './client-platform';
import { PresenceService } from './presence.service';

/** Players send their position here every few seconds. */
const PROGRESS_ROUTE = /\/watch-history\/progress(\?|$)/;

/** Marks the signed-in account as active on every HTTP request, without delaying the response. */
@Injectable()
export class PresenceInterceptor implements NestInterceptor {
  constructor(private readonly presence: PresenceService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    if (context.getType() === 'http') {
      const req = context.switchToHttp().getRequest();
      const userId = req.user?.userId;
      if (userId) void this.presence.touch(userId, detectPlatform(req.headers['user-agent']), PROGRESS_ROUTE.test(req.originalUrl));
    }
    return next.handle();
  }
}
