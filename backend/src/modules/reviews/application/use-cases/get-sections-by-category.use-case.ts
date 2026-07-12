import { Injectable, Inject } from '@nestjs/common';
import { Result } from '@/shared/domain';
import {
  REVIEW_REPOSITORY,
  ReviewRepositoryPort,
} from '../../domain/ports/review.repository.port';
import { ReviewSection } from '../../domain/entities/review-section.entity';

interface GetSectionsByCategoryRequest {
  categorySlug: string;
  isAdmin?: boolean;
}

@Injectable()
export class GetSectionsByCategoryUseCase {
  constructor(
    @Inject(REVIEW_REPOSITORY)
    private readonly reviewRepository: ReviewRepositoryPort,
  ) {}

  async execute(
    request: GetSectionsByCategoryRequest,
  ): Promise<Result<ReviewSection[]>> {
    try {
      let sections: ReviewSection[];

      if (request.isAdmin) {
        sections = await this.reviewRepository.findAllSections(
          request.categorySlug,
        );
      } else {
        sections = await this.reviewRepository.findSectionsWithPosts(
          request.categorySlug,
        );
      }

      return Result.ok(sections);
    } catch (error) {
      return Result.fail(error as Error);
    }
  }
}
