import { Injectable, CanActivate, ExecutionContext, NotFoundException } from '@nestjs/common';

@Injectable()
export class TierGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    
    // Allow trusted server-to-server requests from Next.js server to fetch SSR content
    const apiKey = request.headers['x-server-api-key'];
    const serverSecret = process.env.SERVER_API_KEY;
    if (apiKey && serverSecret && apiKey === serverSecret) {
      return true;
    }

    const { user } = request;

    // If no user is authenticated or the user is not PRO (and not ADMIN), throw a 404 Not Found exception to cloak the API.
    if (!user || (user.tier !== 'PRO' && user.role !== 'ADMIN')) {
      throw new NotFoundException();
    }

    return true;
  }
}
