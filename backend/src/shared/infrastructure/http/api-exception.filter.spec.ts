import { BadRequestException, HttpException, HttpStatus, InternalServerErrorException } from '@nestjs/common';
import { ServiceUnavailableError } from '@/shared/domain';
import { publicForm } from './api-exception.filter';

describe('publicForm', () => {
  const leaky = () => new HttpException('connect ECONNREFUSED 10.0.0.5:5432', HttpStatus.INTERNAL_SERVER_ERROR);

  it('hides the message of a 5xx in production', () => {
    const shown = publicForm(leaky(), true) as InternalServerErrorException;
    expect(shown).toBeInstanceOf(InternalServerErrorException);
    expect(shown.message).toBe('Internal server error');
  });

  it('keeps it for developers', () => {
    const error = leaky();
    expect(publicForm(error, false)).toBe(error);
  });

  it('answers an AppError with its own code and text, also in production', () => {
    const shown = publicForm(
      new ServiceUnavailableError('EXCLUSIVE_UNAVAILABLE', 'Đang bảo trì'),
      true,
    ) as HttpException;
    expect(shown.getStatus()).toBe(503);
    expect(shown.getResponse()).toEqual({ success: false, code: 'EXCLUSIVE_UNAVAILABLE', message: 'Đang bảo trì' });
  });

  it.each([new BadRequestException('Movie not found'), new Error('Nest already renders this as a generic 500')])(
    'leaves %s alone',
    (error) => {
      expect(publicForm(error, true)).toBe(error);
    },
  );
});
