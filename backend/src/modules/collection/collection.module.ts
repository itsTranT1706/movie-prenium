import { Module } from '@nestjs/common';
import { CollectionController } from './infrastructure/controllers/collection.controller';
import { PrismaCollectionRepository } from './infrastructure/adapters/prisma-collection.repository';
import { ProcessMovieForCollectionUseCase } from './application/use-cases/process-movie-for-collection.use-case';
import { TMDBModule } from '../../shared/infrastructure/tmdb/tmdb.module';

@Module({
  imports: [TMDBModule],
  controllers: [CollectionController],
  providers: [
    PrismaCollectionRepository,
    ProcessMovieForCollectionUseCase
  ],
  exports: [
    PrismaCollectionRepository,
    ProcessMovieForCollectionUseCase
  ]
})
export class CollectionModule {}
