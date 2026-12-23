import {
  Injectable,
  ExecutionContext,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from '@nestjs/passport';
import { IS_PUBLIC_KEY } from '@/shared/infrastructure/auth/decorators/public.decorator';
import { TierGuard } from '@/shared/infrastructure/auth/guards/tier.guard';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  constructor(private reflector: Reflector) {
    super();
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    if (context.getType() === 'http') {
      const request = context.switchToHttp().getRequest();
      const apiKey = request.headers['x-server-api-key'];
      const serverSecret = process.env.SERVER_API_KEY;
      if (apiKey && serverSecret && apiKey === serverSecret) {
        return true;
      }
    }

    // Check if route is marked @Public() — skip auth constraints if so
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) {
      try {
        const result = super.canActivate(context);
        if (result instanceof Promise) {
          await result;
        } else if (typeof result === 'boolean' && !result) {
          // If boolean false is returned
        } else if (result && typeof (result as any).subscribe === 'function') {
          // If observable is returned
          await new Promise((resolve, reject) => {
            (result as any).subscribe({
              next: (val: any) => {
                if (val) resolve(true);
                else reject(new Error('Auth failed'));
              },
              error: (err: any) => reject(err),
            });
          });
        }
      } catch (err) {
        // Suppress auth error for public routes so they can be accessed anonymously,
        // but if a valid token is provided, req.user will be populated correctly.
      }
      return true;
    }

    const result = super.canActivate(context);
    if (result instanceof Promise) {
      return await result;
    }
    return result as boolean;
  }

  handleRequest(err: any, user: any, info: any, context: ExecutionContext) {
    if (err || !user) {
      const classGuards =
        this.reflector.get<any[]>('__guards__', context.getClass()) || [];
      const handlerGuards =
        this.reflector.get<any[]>('__guards__', context.getHandler()) || [];
      const hasTierGuard =
        classGuards.includes(TierGuard) || handlerGuards.includes(TierGuard);

      // Strangers see 404. A client that did send a token gets 401, its cue to refresh an expired one.
      const sentToken = Boolean(context.switchToHttp().getRequest().headers?.authorization);
      if (hasTierGuard && !sentToken) {
        throw new NotFoundException();
      }

      throw err || new UnauthorizedException();
    }
    return user;
  }
}
