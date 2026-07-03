import { Module } from '@nestjs/common';
import { SubtitleController } from './subtitle.controller';
import { SubtitleService } from './subtitle.service';
import { PrismaModule } from '../../shared/infrastructure/prisma/prisma.module';
import { CloudinaryModule } from '../../shared/infrastructure/cloudinary/cloudinary.module';
import { MovieModule } from '../movie/infrastructure/movie.module';

@Module({
  imports: [PrismaModule, CloudinaryModule, MovieModule],
  controllers: [SubtitleController],
  providers: [SubtitleService],
  exports: [SubtitleService],
})
export class SubtitleModule {}
