import { Module } from '@nestjs/common';
import {
  CreateCuratedListUseCase,
  DeleteCuratedListUseCase,
  GetCuratedListsUseCase,
  ReorderCuratedListsUseCase,
  UpdateCuratedListUseCase,
} from '../application';
import { CURATED_LIST_REPOSITORY } from '../domain';
import { PrismaCuratedListRepository } from './adapters/prisma-curated-list.repository';
import { CuratedListController } from './controllers/curated-list.controller';

@Module({
  controllers: [CuratedListController],
  providers: [
    GetCuratedListsUseCase,
    CreateCuratedListUseCase,
    UpdateCuratedListUseCase,
    DeleteCuratedListUseCase,
    ReorderCuratedListsUseCase,
    { provide: CURATED_LIST_REPOSITORY, useClass: PrismaCuratedListRepository },
  ],
})
export class CuratedListModule {}
