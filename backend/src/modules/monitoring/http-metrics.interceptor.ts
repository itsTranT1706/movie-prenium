import { Injectable, NestInterceptor, ExecutionContext, CallHandler } from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { MetricsService } from './metrics.service';

@Injectable()
export class HttpMetricsInterceptor implements NestInterceptor {
  constructor(private readonly metricsService: MetricsService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    const response = context.switchToHttp().getResponse();
    const { method, route } = request;
    const path = route ? route.path : request.url;

    const end = this.metricsService.httpRequestDurationSeconds.startTimer();

    return next.handle().pipe(
      tap({
        next: () => {
          const statusCode = response.statusCode;
          this.metricsService.httpRequestsTotal.inc({ method, route: path, status_code: statusCode });
          end({ method, route: path, status_code: statusCode });
        },
        error: (err) => {
          const statusCode = err.status || 500;
          this.metricsService.httpRequestsTotal.inc({ method, route: path, status_code: statusCode });
          end({ method, route: path, status_code: statusCode });
        },
      }),
    );
  }
}
