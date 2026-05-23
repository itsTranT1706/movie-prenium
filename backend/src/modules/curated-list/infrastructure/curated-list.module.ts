import { Module } from '@nestjs/common';
import { CuratedListController } from './controllers/curated-list.controller';
import {
    GetCuratedListsUseCase,
    CreateCuratedListUseCase,
    UpdateCuratedListUseCase,
    DeleteCuratedListUseCase,
    ReorderCuratedListsUseCase,
} from '../application';
import { CURATED_LIST_REPOSITORY } from '../domain';
import { PrismaCuratedListRepository } from './adapters/prisma-curated-list.repository';

@Module({
    controllers: [CuratedListController],
    providers: [
        GetCuratedListsUseCase,
        CreateCuratedListUseCase,
        UpdateCuratedListUseCase,
        DeleteCuratedListUseCase,
        ReorderCuratedListsUseCase,
        {
            provide: CURATED_LIST_REPOSITORY,
            useClass: PrismaCuratedListRepository,
        },
    ],
    exports: [GetCuratedListsUseCase],
})
export class CuratedListModule { }
