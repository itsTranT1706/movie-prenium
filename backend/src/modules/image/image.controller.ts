import { Throttle } from '@nestjs/throttler';
import {
  BadRequestException,
  Controller,
  Post,
  UploadedFile,
  UseInterceptors,
  ParseFilePipe,
  MaxFileSizeValidator,
  FileTypeValidator,
  UseGuards,
  HttpCode,
  HttpStatus,
  Body,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ImageService } from './image.service';
import { resolveImageUrl } from '../../shared/infrastructure/cdn/cdn.util';

const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

@Controller('images')
export class ImageController {
  constructor(private readonly imageService: ImageService) {}

  @Post('upload')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  // Multer stops reading at the limit; ParseFilePipe below only sees a file already held in memory.
  @UseInterceptors(FileInterceptor('image', { limits: { fileSize: MAX_IMAGE_BYTES, files: 1, fields: 5 } }))
  async uploadImage(
    @UploadedFile(
      new ParseFilePipe({
        validators: [
          new MaxFileSizeValidator({ maxSize: MAX_IMAGE_BYTES }),
          new FileTypeValidator({ fileType: /(jpg|jpeg|png|webp|gif)$/ }),
        ],
        fileIsRequired: true,
      }),
    )
    file: any,
    @Body('folder') folder?: string,
  ) {
    if (folder !== undefined && !/^[a-z0-9_-]{1,40}$/i.test(folder)) {
      throw new BadRequestException('Invalid folder');
    }
    console.log('📬 [ImageController] Received file:', {
      originalname: file.originalname,
      mimetype: file.mimetype,
      size: file.size,
      folder: folder || 'general',
    });
    const path = await this.imageService.uploadImage(file, folder);
    return {
      success: true,
      data: { url: resolveImageUrl(path) },
    };
  }
}
