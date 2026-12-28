import { Module } from '@nestjs/common';
import { MovieModule } from '@/modules/movie/infrastructure/movie.module';
import { GetRecommendationsUseCase } from '../application';
import { TASTE_REPOSITORY } from '../domain';
import { PrismaTasteRepository } from './adapters/prisma-taste.repository';
import { RecommendationController } from './controllers/recommendation.controller';

@Module({
  imports: [MovieModule],
  controllers: [RecommendationController],
  providers: [GetRecommendationsUseCase, { provide: TASTE_REPOSITORY, useClass: PrismaTasteRepository }],
})
export class RecommendationModule {}
