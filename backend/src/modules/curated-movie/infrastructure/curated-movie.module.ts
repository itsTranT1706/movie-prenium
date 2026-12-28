import { Module } from '@nestjs/common';
import { MovieModule } from '@/modules/movie/infrastructure/movie.module';
import {
  AddCuratedMovieUseCase,
  BulkAddCuratedMoviesUseCase,
  DeleteCuratedMoviesUseCase,
  GetCountrySectionsUseCase,
  GetCuratedMoviesUseCase,
  RefreshCuratedMovieUseCase,
  ReorderCuratedMoviesUseCase,
  UpdateCuratedMovieUseCase,
} from '../application';
import { CURATED_MOVIE_REPOSITORY } from '../domain';
import { PrismaCuratedMovieRepository } from './adapters/prisma-curated-movie.repository';
import { CuratedMovieController } from './controllers/curated-movie.controller';

@Module({
  imports: [MovieModule],
  controllers: [CuratedMovieController],
  providers: [
    GetCuratedMoviesUseCase,
    GetCountrySectionsUseCase,
    AddCuratedMovieUseCase,
    BulkAddCuratedMoviesUseCase,
    UpdateCuratedMovieUseCase,
    DeleteCuratedMoviesUseCase,
    ReorderCuratedMoviesUseCase,
    RefreshCuratedMovieUseCase,
    { provide: CURATED_MOVIE_REPOSITORY, useClass: PrismaCuratedMovieRepository },
  ],
})
export class CuratedMovieModule {}
