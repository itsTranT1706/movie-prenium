import { Module } from '@nestjs/common';
import { SKIP_INTRO_REPOSITORY } from '../domain';
import {
  SubmitSkipIntroUseCase,
  VoteSkipIntroUseCase,
  ApproveSkipIntroUseCase,
  RejectSkipIntroUseCase,
  AdminUpsertSkipIntroUseCase,
  DeleteSkipIntroUseCase,
  DuplicateSkipIntroUseCase,
} from '../application';
import { PrismaSkipIntroRepository } from './adapters';
import { SkipIntroController } from './controllers';

@Module({
  controllers: [SkipIntroController],
  providers: [
    SubmitSkipIntroUseCase,
    VoteSkipIntroUseCase,
    ApproveSkipIntroUseCase,
    RejectSkipIntroUseCase,
    AdminUpsertSkipIntroUseCase,
    DeleteSkipIntroUseCase,
    DuplicateSkipIntroUseCase,
    {
      provide: SKIP_INTRO_REPOSITORY,
      useClass: PrismaSkipIntroRepository,
    },
  ],
  exports: [SKIP_INTRO_REPOSITORY],
})
export class SkipIntroModule {}
