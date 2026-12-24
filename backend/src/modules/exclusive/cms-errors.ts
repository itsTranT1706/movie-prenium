import { HttpStatus, Logger } from '@nestjs/common';
import { PublicServerError } from '@/shared/infrastructure/http/mask-server-error';
import { CmsUnavailableError } from './cms-video.port';

const logger = new Logger('ExclusiveCms');

export const exclusiveUnavailable = () =>
  new PublicServerError({ success: false, code: 'EXCLUSIVE_UNAVAILABLE', message: 'Nguồn đặc quyền đang bảo trì' }, HttpStatus.SERVICE_UNAVAILABLE);

/** Runs a CMS call; an unreachable CMS becomes a 503 the clients can explain. */
export async function fromCms<T>(call: Promise<T>): Promise<T> {
  try {
    return await call;
  } catch (error) {
    if (!(error instanceof CmsUnavailableError)) throw error;
    logger.warn(error.message);
    throw exclusiveUnavailable();
  }
}
