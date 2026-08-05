import {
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

@Controller('images')
export class ImageController {
  constructor(private readonly imageService: ImageService) {}

  @Post('upload')
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(FileInterceptor('image'))
  async uploadImage(
    @UploadedFile(
      new ParseFilePipe({
        validators: [
          new MaxFileSizeValidator({ maxSize: 1024 * 1024 * 10 }), // Increase to 10MB to be safe
          new FileTypeValidator({ fileType: /(jpg|jpeg|png|webp|gif)$/ }),
        ],
        fileIsRequired: true,
      }),
    )
    file: any,
    @Body('folder') folder?: string,
  ) {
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
