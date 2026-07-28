import { Injectable, NestInterceptor, ExecutionContext, CallHandler } from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { LoggerService } from './logger.service';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  constructor(private readonly logger: LoggerService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    const response = context.switchToHttp().getResponse();
    
    const startTime = Date.now();
    const requestId = request.headers['x-request-id'] || uuidv4();
    request.requestId = requestId;

    return next.handle().pipe(
      tap({
        next: () => {
          const duration = Date.now() - startTime;
          this.logger.logRequest({
            timestamp: new Date().toISOString(),
            level: 'info',
            request_id: requestId,
            user_id: request.user?.id || null,
            action: `${request.method} ${request.url}`,
            duration_ms: duration,
            status_code: response.statusCode,
            message: 'Request completed',
          });
        },
        error: (err) => {
          const duration = Date.now() - startTime;
          this.logger.logRequest({
            timestamp: new Date().toISOString(),
            level: 'error',
            request_id: requestId,
            user_id: request.user?.id || null,
            action: `${request.method} ${request.url}`,
            duration_ms: duration,
            status_code: err.status || 500,
            message: err.message || 'Request failed',
            error: err.stack,
          });
        },
      }),
    );
  }
}
