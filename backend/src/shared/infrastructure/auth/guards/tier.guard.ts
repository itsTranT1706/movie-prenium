import { CanActivate, ExecutionContext, Injectable, NotFoundException } from '@nestjs/common';
import { hasPremiumAccess } from '@/shared/domain';
import type { RequestWithUser } from '../authenticated-user';
import { isServerCall } from '../server-key';

/** PRO and admins only. Anyone else gets 404: the catalog does not admit that it exists. */
@Injectable()
export class TierGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<RequestWithUser>();
    if (isServerCall(request.headers) || hasPremiumAccess(request.user)) return true;
    throw new NotFoundException();
  }
}
