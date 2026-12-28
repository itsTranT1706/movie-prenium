import { ArgumentsHost, Catch, HttpException, InternalServerErrorException, Logger } from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';
import * as Sentry from '@sentry/nestjs';
import type { Response } from 'express';
import { AppError, RateLimitedError } from '@/shared/domain';

/**
 * The one place that turns an exception into a response. Code below the controllers just throws: there is no need to
 * catch and re-wrap, and nothing internal (SQL, upstream errors, file paths) can reach a client in production.
 */
@Catch()
export class ApiExceptionFilter extends BaseExceptionFilter {
  private readonly logger = new Logger('Api');

  catch(exception: unknown, host: ArgumentsHost): void {
    const status = statusOf(exception);
    if (status >= 500) {
      Sentry.captureException(exception);
      this.logger.error(exception instanceof Error ? (exception.stack ?? exception.message) : exception);
    }
    if (exception instanceof RateLimitedError && host.getType() === 'http') {
      host.switchToHttp().getResponse<Response>().setHeader('Retry-After', exception.retryAfterSec);
    }
    super.catch(publicForm(exception, process.env.NODE_ENV === 'production'), host);
  }
}

function statusOf(exception: unknown): number {
  if (exception instanceof AppError) return exception.status;
  return exception instanceof HttpException ? exception.getStatus() : 500;
}

/** What a client may see. Only an AppError keeps its text on a 5xx, because that text was written for people. */
export function publicForm(exception: unknown, isProduction: boolean): unknown {
  if (exception instanceof AppError) {
    const { status, code, message } = exception;
    return new HttpException({ success: false, code, message }, status);
  }
  const isInternal = exception instanceof HttpException && exception.getStatus() >= 500;
  return isProduction && isInternal ? new InternalServerErrorException('Internal server error') : exception;
}
