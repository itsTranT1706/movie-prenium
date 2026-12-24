import { createHmac } from 'crypto';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '@/shared/infrastructure/prisma';
import { exclusiveUnavailable } from './cms-errors';

/** No 0/O or 1/I: the code is read off a recording. */
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/** The code shown over DRM videos. It names an account to the admins and nothing to anyone else. */
@Injectable()
export class WatermarkService {
  private readonly logger = new Logger(WatermarkService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  async codeFor(userId: string): Promise<string> {
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { watermarkCode: true } });
    if (user.watermarkCode) return user.watermarkCode;

    const secret = this.config.get<string>('WATERMARK_SECRET');
    if (!secret) {
      this.logger.error('WATERMARK_SECRET is not set: DRM videos cannot be played');
      throw exclusiveUnavailable();
    }
    for (let attempt = 0; ; attempt++) {
      const digest = createHmac('sha256', secret).update(`${userId}:${attempt}`).digest();
      const code = Array.from(digest.subarray(0, 8), (byte) => ALPHABET[byte % ALPHABET.length]).join('');
      try {
        await this.prisma.user.update({ where: { id: userId }, data: { watermarkCode: code } });
        return code;
      } catch (error: any) {
        // Another account already has this code: derive the next one.
        if (error?.code !== 'P2002' || attempt >= 5) throw error;
      }
    }
  }
}
