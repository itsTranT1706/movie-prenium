import { Logger } from '@nestjs/common';
import { ServiceUnavailableError } from '@/shared/domain';
import { CmsUnavailableError } from '../../domain';

const logger = new Logger('ExclusiveCms');

export const exclusiveUnavailable = () =>
  new ServiceUnavailableError('EXCLUSIVE_UNAVAILABLE', 'Nguồn đặc quyền đang bảo trì');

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
