import { Controller, Get, Header, UseGuards } from '@nestjs/common';
import type { AuthenticatedUser } from '@/shared/infrastructure/auth/authenticated-user';
import { CurrentUser } from '@/shared/infrastructure/auth/decorators';
import { TierGuard } from '@/shared/infrastructure/auth/guards';
import { WatermarkService } from '../../application';

/** The viewer's own code, which the apps draw over movies that do not come from our CMS. */
@UseGuards(TierGuard)
@Controller('users/me/watermark')
export class WatermarkController {
  constructor(private readonly watermark: WatermarkService) {}

  @Get()
  @Header('Cache-Control', 'no-store')
  async mine(@CurrentUser() { userId }: AuthenticatedUser) {
    return { success: true, data: { code: await this.watermark.codeFor(userId) } };
  }
}
