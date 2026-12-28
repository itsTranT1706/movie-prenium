import { Module } from '@nestjs/common';
import { MovieModule } from '@/modules/movie/infrastructure/movie.module';
import { B2Module } from '@/shared/infrastructure/b2/b2.module';
import {
  BilingualStatusService,
  DeleteSubtitleUseCase,
  GetSubtitlesUseCase,
  ReadSubtitleUseCase,
  UploadSubtitleUseCase,
} from '../application';
import { SUBTITLE_FILES, SUBTITLE_REPOSITORY } from '../domain';
import { PrismaSubtitleRepository } from './adapters/prisma-subtitle.repository';
import { StoredSubtitleFiles } from './adapters/stored-subtitle-files';
import { SubtitleController } from './controllers/subtitle.controller';

@Module({
  imports: [B2Module, MovieModule],
  controllers: [SubtitleController],
  providers: [
    UploadSubtitleUseCase,
    GetSubtitlesUseCase,
    ReadSubtitleUseCase,
    DeleteSubtitleUseCase,
    BilingualStatusService,
    { provide: SUBTITLE_REPOSITORY, useClass: PrismaSubtitleRepository },
    { provide: SUBTITLE_FILES, useClass: StoredSubtitleFiles },
  ],
})
export class SubtitleModule {}
