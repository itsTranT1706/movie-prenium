import { Injectable, Inject } from '@nestjs/common';
import { Result } from '@/shared/domain';
import {
  REVIEW_REPOSITORY,
  ReviewRepositoryPort,
} from '../../domain/ports/review.repository.port';
import { ReviewPost } from '../../domain/entities/review-post.entity';

@Injectable()
export class GetAllReviewsUseCase {
  constructor(
    @Inject(REVIEW_REPOSITORY)
    private readonly reviewRepository: ReviewRepositoryPort,
  ) {}

  async execute(): Promise<Result<ReviewPost[]>> {
    try {
      const posts = await this.reviewRepository.findAll();
      return Result.ok(posts);
    } catch (error) {
      return Result.fail(error as Error);
    }
  }
}
