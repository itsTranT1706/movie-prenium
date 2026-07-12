import { Injectable, Inject } from '@nestjs/common';
import { Result } from '@/shared/domain';
import {
  REVIEW_REPOSITORY,
  ReviewRepositoryPort,
} from '../../domain/ports/review.repository.port';
import { ReviewCategory } from '../../domain/entities/review-category.entity';

@Injectable()
export class GetAllCategoriesUseCase {
  constructor(
    @Inject(REVIEW_REPOSITORY)
    private readonly reviewRepository: ReviewRepositoryPort,
  ) {}

  async execute(): Promise<Result<ReviewCategory[]>> {
    try {
      const categories = await this.reviewRepository.findAllCategories();
      return Result.ok(categories);
    } catch (error) {
      return Result.fail(error as Error);
    }
  }
}
