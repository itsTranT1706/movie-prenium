import { Body, Controller, HttpCode, HttpStatus, Post, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Throttle } from '@nestjs/throttler';
import type { AuthenticatedUser } from '@/shared/infrastructure/auth/authenticated-user';
import { CurrentUser } from '@/shared/infrastructure/auth/decorators';
import { UserRateLimit } from '@/shared/infrastructure/rate-limit';
import { resolveImageUrl } from '@/shared/utils/image-path';
import { UploadImageUseCase } from '../../application';

const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

@Controller('images')
export class ImageController {
  constructor(private readonly uploadImage: UploadImageUseCase) {}

  @Post('upload')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @UserRateLimit('upload', { limit: 10, windowSec: 60 }, { limit: 100, windowSec: 86_400 })
  // Multer stops reading at the limit, so a larger file is never held in memory.
  @UseInterceptors(FileInterceptor('image', { limits: { fileSize: MAX_IMAGE_BYTES, files: 1, fields: 5 } }))
  async upload(
    @CurrentUser() { role }: AuthenticatedUser,
    @UploadedFile() file: Express.Multer.File | undefined,
    @Body('folder') folder?: unknown,
  ) {
    const path = await this.uploadImage.execute({ file: file?.buffer, folder, isAdmin: role === 'ADMIN' });
    return { success: true, data: { url: resolveImageUrl(path) } };
  }
}
