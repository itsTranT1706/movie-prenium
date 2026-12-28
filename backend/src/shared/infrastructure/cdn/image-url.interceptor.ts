import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { resolveImageFieldsInTree } from '@/shared/utils/image-path';

/** The database stores paths of pictures (`movies/poster/a.webp`); clients get full addresses. */
@Injectable()
export class ImageUrlInterceptor implements NestInterceptor {
  intercept(_context: ExecutionContext, next: CallHandler): Observable<unknown> {
    return next
      .handle()
      .pipe(tap((body: { data?: unknown } | null | undefined) => resolveImageFieldsInTree(body?.data ?? body)));
  }
}
