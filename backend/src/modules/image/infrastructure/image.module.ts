import { Module } from '@nestjs/common';
import { B2Module } from '@/shared/infrastructure/b2/b2.module';
import { ImageService, UploadImageUseCase } from '../application';
import { IMAGE_CONVERTER, IMAGE_DOWNLOADER } from '../domain';
import { HttpImageDownloader } from './adapters/http-image-downloader';
import { SharpImageConverter } from './adapters/sharp-image-converter';
import { ImageController } from './controllers/image.controller';

@Module({
  imports: [B2Module],
  controllers: [ImageController],
  providers: [
    UploadImageUseCase,
    ImageService,
    { provide: IMAGE_CONVERTER, useClass: SharpImageConverter },
    { provide: IMAGE_DOWNLOADER, useClass: HttpImageDownloader },
  ],
  exports: [ImageService],
})
export class ImageModule {}
