import { Injectable, Inject } from '@nestjs/common';
import { Result } from '@/shared/domain';
import {
  REVIEW_REPOSITORY,
  ReviewRepositoryPort,
} from '../../domain/ports/review.repository.port';
import { ReviewPost } from '../../domain/entities/review-post.entity';

interface GetReviewsByCategoryRequest {
  categorySlug: string;
  page: number;
  limit: number;
}

interface GetReviewsByCategoryResponse {
  posts: ReviewPost[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

@Injectable()
export class GetReviewsByCategoryUseCase {
  constructor(
    @Inject(REVIEW_REPOSITORY)
    private readonly reviewRepository: ReviewRepositoryPort,
  ) {}

  async execute(
    request: GetReviewsByCategoryRequest,
  ): Promise<Result<GetReviewsByCategoryResponse>> {
    try {
      const { posts, total } = await this.reviewRepository.findByCategory(
        request.categorySlug,
        { page: request.page, limit: request.limit },
      );

      return Result.ok({
        posts,
        total,
        page: request.page,
        limit: request.limit,
        totalPages: Math.ceil(total / request.limit),
      });
    } catch (error) {
      return Result.fail(error as Error);
    }
  }
}
