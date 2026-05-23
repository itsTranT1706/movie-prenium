import { Module } from '@nestjs/common';
import { PrismaModule } from '@/shared/infrastructure/prisma/prisma.module';
import { MovieModule } from '@/modules/movie/infrastructure/movie.module';
import { REVIEW_REPOSITORY } from '../domain/ports/review.repository.port';
import { PrismaReviewRepository } from './adapters/prisma-review.repository';
import { ReviewController } from './controllers/review.controller';
import { AdminReviewController } from './controllers/admin-review.controller';
import { GetAllCategoriesUseCase } from '../application/use-cases/get-all-categories.use-case';
import { GetReviewsByCategoryUseCase } from '../application/use-cases/get-reviews-by-category.use-case';
import { GetReviewDetailUseCase } from '../application/use-cases/get-review-detail.use-case';
import { CreateReviewUseCase } from '../application/use-cases/create-review.use-case';
import { UpdateReviewUseCase } from '../application/use-cases/update-review.use-case';
import { CreateCategoryUseCase } from '../application/use-cases/create-category.use-case';
import { GetAllReviewsUseCase } from '../application/use-cases/get-all-reviews.use-case';
import { CreateSectionUseCase } from '../application/use-cases/create-section.use-case';
import { UpdateSectionUseCase } from '../application/use-cases/update-section.use-case';
import { DeleteSectionUseCase } from '../application/use-cases/delete-section.use-case';
import { ReorderSectionsUseCase } from '../application/use-cases/reorder-sections.use-case';
import { GetSectionsByCategoryUseCase } from '../application/use-cases/get-sections-by-category.use-case';
import { GetSectionByIdUseCase } from '../application/use-cases/get-section-by-id.use-case';
import { UpdateCategoryUseCase } from '../application/use-cases/update-category.use-case';
import { DeleteCategoryUseCase } from '../application/use-cases/delete-category.use-case';

@Module({
  imports: [PrismaModule, MovieModule],
  controllers: [ReviewController, AdminReviewController],
  providers: [
    {
      provide: REVIEW_REPOSITORY,
      useClass: PrismaReviewRepository,
    },
    GetAllCategoriesUseCase,
    GetReviewsByCategoryUseCase,
    GetReviewDetailUseCase,
    CreateReviewUseCase,
    UpdateReviewUseCase,
    CreateCategoryUseCase,
    GetAllReviewsUseCase,
    CreateSectionUseCase,
    UpdateSectionUseCase,
    DeleteSectionUseCase,
    ReorderSectionsUseCase,
    GetSectionsByCategoryUseCase,
    GetSectionByIdUseCase,
    UpdateCategoryUseCase,
    DeleteCategoryUseCase,
  ],
  exports: [REVIEW_REPOSITORY],
})
export class ReviewsModule {}

