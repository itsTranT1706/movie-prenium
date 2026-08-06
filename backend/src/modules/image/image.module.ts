import { Module } from '@nestjs/common';
import { ImageService } from './image.service';
import { ImageController } from './image.controller';
import { B2Module } from '../../shared/infrastructure/b2/b2.module';

import { PrismaModule } from '../../shared/infrastructure/prisma/prisma.module';

@Module({
  imports: [B2Module, PrismaModule],
  providers: [ImageService],
  controllers: [ImageController],
  exports: [ImageService],
})
export class ImageModule {}
