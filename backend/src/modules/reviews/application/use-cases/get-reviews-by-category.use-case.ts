import { Inject, Injectable } from '@nestjs/common';
import { REVIEW_REPOSITORY, ReviewRepositoryPort } from '../../domain';
@Injectable()
export class GetReviewsByCategoryUseCase {
  constructor(@Inject(REVIEW_REPOSITORY) private readonly reviews: ReviewRepositoryPort) {}

  async execute(categorySlug: string, page: number, limit: number) {
    const { posts, total } = await this.reviews.findPublishedByCategory(categorySlug, page, limit);
    return { posts, pagination: { total, page, totalPages: Math.ceil(total / limit), limit } };
  }
}
