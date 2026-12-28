/** An error a client can act on: `code` is stable, `message` is written for the person using the app. */
export class AppError extends Error {
  constructor(
    /** HTTP status of the answer. */
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = new.target.name;
  }
}

export class RateLimitedError extends AppError {
  constructor(
    readonly retryAfterSec: number,
    message = 'Bạn thao tác quá nhanh, hãy thử lại sau ít phút',
    code = 'RATE_LIMITED',
  ) {
    super(429, code, message);
  }
}

/** A 5xx whose text was written for the user and holds no internal detail, so production shows it as is. */
export class ServiceUnavailableError extends AppError {
  constructor(code: string, message: string) {
    super(503, code, message);
  }
}
