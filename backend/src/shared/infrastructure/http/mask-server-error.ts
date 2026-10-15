import { HttpException, InternalServerErrorException } from '@nestjs/common';

/**
 * In production, a 5xx HttpException must not leak its message (SQL, upstream API errors, file paths...).
 * Returns the exception to send to the client; 4xx and non-production are passed through unchanged.
 */
export function maskServerError(exception: unknown, isProduction: boolean): unknown {
  if (isProduction && exception instanceof HttpException && exception.getStatus() >= 500) {
    return new InternalServerErrorException('Internal server error');
  }
  return exception;
}
