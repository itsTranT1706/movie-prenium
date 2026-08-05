import { Module } from '@nestjs/common';
import { SubtitleController } from './subtitle.controller';
import { SubtitleService } from './subtitle.service';
import { PrismaModule } from '../../shared/infrastructure/prisma/prisma.module';
import { B2Module } from '../../shared/infrastructure/b2/b2.module';
import { MovieModule } from '../movie/infrastructure/movie.module';

@Module({
  imports: [PrismaModule, B2Module, MovieModule],
  controllers: [SubtitleController],
  providers: [SubtitleService],
  exports: [SubtitleService],
})
export class SubtitleModule {}
