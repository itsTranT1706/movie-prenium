import { BadRequestException, HttpException, HttpStatus, InternalServerErrorException } from '@nestjs/common';
import { maskServerError, PublicServerError } from './mask-server-error';

describe('maskServerError', () => {
  const leaky = () => new HttpException('Sync failed: connect ECONNREFUSED 10.0.0.5:5432', HttpStatus.INTERNAL_SERVER_ERROR);

  it('hides the message of 5xx errors in production', () => {
    const masked = maskServerError(leaky(), true) as InternalServerErrorException;
    expect(masked).toBeInstanceOf(InternalServerErrorException);
    expect(masked.message).toBe('Internal server error');
  });

  it('keeps 5xx details outside production', () => {
    const e = leaky();
    expect(maskServerError(e, false)).toBe(e);
  });

  it('keeps a 5xx error that was written for the user', () => {
    const e = new PublicServerError({ code: 'EXCLUSIVE_UNAVAILABLE', message: 'Nguồn đặc quyền đang bảo trì' }, HttpStatus.SERVICE_UNAVAILABLE);
    expect(maskServerError(e, true)).toBe(e);
  });

  it('never touches 4xx errors', () => {
    const e = new BadRequestException('Movie not found');
    expect(maskServerError(e, true)).toBe(e);
  });

  it('passes unknown errors through (Nest already renders them as a generic 500)', () => {
    const e = new Error('boom');
    expect(maskServerError(e, true)).toBe(e);
  });
});
