import { Module } from '@nestjs/common';
import { PrismaService } from '@/shared/infrastructure/prisma';
import { CuratedMovieController } from './controllers/curated-movie.controller';
import { PrismaCuratedMovieRepository } from './adapters/prisma-curated-movie.repository';
import { CURATED_MOVIE_REPOSITORY } from '../domain';
import {
    GetCuratedMoviesUseCase,
    AddCuratedMovieUseCase,
    UpdateCuratedMovieUseCase,
    DeleteCuratedMovieUseCase,
    ReorderCuratedMoviesUseCase,
    BulkAddCuratedMoviesUseCase,
    GetCountrySectionsUseCase,
    RefreshCuratedMovieUseCase,
    BulkDeleteCuratedMoviesUseCase,
} from '../application';
import { MovieModule } from '@/modules/movie/infrastructure/movie.module';

@Module({
    imports: [MovieModule],
    controllers: [CuratedMovieController],
    providers: [
        PrismaService,
        {
            provide: CURATED_MOVIE_REPOSITORY,
            useClass: PrismaCuratedMovieRepository,
        },
        GetCuratedMoviesUseCase,
        AddCuratedMovieUseCase,
        UpdateCuratedMovieUseCase,
        DeleteCuratedMovieUseCase,
        ReorderCuratedMoviesUseCase,
        BulkAddCuratedMoviesUseCase,
        GetCountrySectionsUseCase,
        RefreshCuratedMovieUseCase,
        BulkDeleteCuratedMoviesUseCase,
    ],
    exports: [
        GetCuratedMoviesUseCase,
    ],
})
export class CuratedMovieModule { }
