import { Module } from '@nestjs/common';
import { ImageModule } from '@/modules/image/infrastructure/image.module';
import { MovieModule } from '@/modules/movie/infrastructure/movie.module';
import { GetCollectionsUseCase, GetCollectionUseCase, ProcessMovieForCollectionUseCase } from '../application';
import { COLLECTION_REPOSITORY, FILM_SERIES } from '../domain';
import { PrismaCollectionRepository } from './adapters/prisma-collection.repository';
import { TmdbFilmSeries } from './adapters/tmdb-film-series';
import { CollectionController } from './controllers/collection.controller';
import { CollectionListener } from './listeners/collection.listener';

@Module({
  imports: [ImageModule, MovieModule],
  controllers: [CollectionController],
  providers: [
    GetCollectionsUseCase,
    GetCollectionUseCase,
    ProcessMovieForCollectionUseCase,
    CollectionListener,
    { provide: COLLECTION_REPOSITORY, useClass: PrismaCollectionRepository },
    { provide: FILM_SERIES, useClass: TmdbFilmSeries },
  ],
})
export class CollectionModule {}
