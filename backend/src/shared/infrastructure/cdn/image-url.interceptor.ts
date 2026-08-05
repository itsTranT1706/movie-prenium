import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { resolveImageFieldsInTree } from './cdn.util';

/**
 * Resolves stored image paths (e.g. `posters/foo.webp`) back into full CDN
 * URLs on every HTTP response, without touching absolute/external URLs.
 * DB stores paths; the frontend keeps receiving full URLs.
 */
@Injectable()
export class ImageUrlInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    return next.handle().pipe(
      map((response) => {
        if (response && typeof response === 'object') {
          const target = (response as Record<string, unknown>).data ?? response;
          resolveImageFieldsInTree(target);
        }
        return response;
      }),
    );
  }
}
