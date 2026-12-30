import { Module } from '@nestjs/common';
import { MovieModule } from '@/modules/movie/infrastructure/movie.module';
import { GetMatchUseCase, GetRecommendationsUseCase } from '../application';
import { MATCH_REPOSITORY, TASTE_REPOSITORY } from '../domain';
import { PrismaMatchRepository } from './adapters/prisma-match.repository';
import { PrismaTasteRepository } from './adapters/prisma-taste.repository';
import { RecommendationController } from './controllers/recommendation.controller';

@Module({
  imports: [MovieModule],
  controllers: [RecommendationController],
  providers: [
    GetRecommendationsUseCase,
    GetMatchUseCase,
    { provide: TASTE_REPOSITORY, useClass: PrismaTasteRepository },
    { provide: MATCH_REPOSITORY, useClass: PrismaMatchRepository },
  ],
})
export class RecommendationModule {}
