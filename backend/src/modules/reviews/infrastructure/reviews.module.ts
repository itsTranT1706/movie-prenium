import { Module } from '@nestjs/common';
import { MovieModule } from '@/modules/movie/infrastructure/movie.module';
import {
  CreateCategoryUseCase,
  CreateReviewUseCase,
  CreateSectionUseCase,
  DeleteCategoryUseCase,
  DeleteSectionUseCase,
  GetAllCategoriesUseCase,
  GetAllReviewsUseCase,
  GetReviewDetailUseCase,
  GetReviewsByCategoryUseCase,
  GetSectionByIdUseCase,
  GetSectionsByCategoryUseCase,
  ReorderSectionsUseCase,
  UpdateCategoryUseCase,
  UpdateReviewUseCase,
  UpdateSectionUseCase,
} from '../application';
import { REVIEW_REPOSITORY } from '../domain';
import { PrismaReviewRepository } from './adapters/prisma-review.repository';
import { AdminReviewController } from './controllers/admin-review.controller';
import { ReviewController } from './controllers/review.controller';

@Module({
  imports: [MovieModule],
  controllers: [ReviewController, AdminReviewController],
  providers: [
    GetAllCategoriesUseCase,
    CreateCategoryUseCase,
    UpdateCategoryUseCase,
    DeleteCategoryUseCase,
    GetAllReviewsUseCase,
    GetReviewsByCategoryUseCase,
    GetReviewDetailUseCase,
    CreateReviewUseCase,
    UpdateReviewUseCase,
    GetSectionsByCategoryUseCase,
    GetSectionByIdUseCase,
    CreateSectionUseCase,
    UpdateSectionUseCase,
    DeleteSectionUseCase,
    ReorderSectionsUseCase,
    { provide: REVIEW_REPOSITORY, useClass: PrismaReviewRepository },
  ],
})
export class ReviewsModule {}
