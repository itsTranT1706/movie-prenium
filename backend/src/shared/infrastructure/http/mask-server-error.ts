import { HttpException, InternalServerErrorException } from '@nestjs/common';

/** A 5xx whose text was written for the user and holds no internal detail, so production shows it as is. */
export class PublicServerError extends HttpException {}

/**
 * In production, a 5xx HttpException must not leak its message (SQL, upstream API errors, file paths...).
 * Returns the exception to send to the client; 4xx and non-production are passed through unchanged.
 */
export function maskServerError(exception: unknown, isProduction: boolean): unknown {
  if (isProduction && !(exception instanceof PublicServerError) && exception instanceof HttpException && exception.getStatus() >= 500) {
    return new InternalServerErrorException('Internal server error');
  }
  return exception;
}
