import { Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { WATERMARK_REPOSITORY, watermarkCode, WatermarkRepositoryPort } from '../../domain';
import { exclusiveUnavailable } from './cms-errors';

const ATTEMPTS = 6;

/** The code shown over every video. It names an account to the admins and nothing to anyone else. */
@Injectable()
export class WatermarkService {
  private readonly logger = new Logger(WatermarkService.name);

  constructor(
    @Inject(WATERMARK_REPOSITORY) private readonly codes: WatermarkRepositoryPort,
    private readonly config: ConfigService,
  ) {}

  async codeFor(userId: string): Promise<string> {
    const known = await this.codes.findCode(userId);
    if (known) return known;

    const secret = this.config.get<string>('WATERMARK_SECRET');
    if (!secret) {
      this.logger.error('WATERMARK_SECRET is not set: exclusive videos cannot be played');
      throw exclusiveUnavailable();
    }
    for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
      const code = watermarkCode(userId, secret, attempt);
      if (await this.codes.assign(userId, code)) return code;
    }
    throw new Error(`No free watermark code after ${ATTEMPTS} attempts`);
  }
}
