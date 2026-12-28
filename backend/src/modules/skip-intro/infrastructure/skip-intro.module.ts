import { Module } from '@nestjs/common';
import { MovieModule } from '@/modules/movie/infrastructure/movie.module';
import {
  DeleteSkipIntroUseCase,
  DuplicateSkipIntroUseCase,
  GetSkipIntroListUseCase,
  GetSkipIntroUseCase,
  ReviewSkipIntroUseCase,
  SaveSkipIntroUseCase,
  SkipIntroTimesService,
  SubmitSkipIntroUseCase,
  VoteSkipIntroUseCase,
} from '../application';
import { SKIP_INTRO_REPOSITORY } from '../domain';
import { PrismaSkipIntroRepository } from './adapters/prisma-skip-intro.repository';
import { AdminSkipIntroController } from './controllers/admin-skip-intro.controller';
import { SkipIntroController } from './controllers/skip-intro.controller';

@Module({
  imports: [MovieModule],
  controllers: [SkipIntroController, AdminSkipIntroController],
  providers: [
    GetSkipIntroUseCase,
    GetSkipIntroListUseCase,
    SubmitSkipIntroUseCase,
    VoteSkipIntroUseCase,
    ReviewSkipIntroUseCase,
    SaveSkipIntroUseCase,
    DeleteSkipIntroUseCase,
    DuplicateSkipIntroUseCase,
    SkipIntroTimesService,
    { provide: SKIP_INTRO_REPOSITORY, useClass: PrismaSkipIntroRepository },
  ],
})
export class SkipIntroModule {}
