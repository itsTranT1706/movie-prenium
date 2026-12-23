import {
  Injectable,
  CanActivate,
  ExecutionContext,
  NotFoundException,
} from '@nestjs/common';
import { hasPremiumAccess } from '@/shared/domain';

@Injectable()
export class TierGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();

    const apiKey = request.headers['x-server-api-key'];
    const serverSecret = process.env.SERVER_API_KEY;
    if (apiKey && serverSecret && apiKey === serverSecret) {
      return true;
    }

    const { user } = request;

    if (!hasPremiumAccess(user)) {
      throw new NotFoundException();
    }

    return true;
  }
}
