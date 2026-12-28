import { Inject, Injectable } from '@nestjs/common';
import { REVIEW_REPOSITORY, ReviewRepositoryPort, ReviewSection } from '../../domain';
@Injectable()
export class GetSectionsByCategoryUseCase {
  constructor(@Inject(REVIEW_REPOSITORY) private readonly reviews: ReviewRepositoryPort) {}

  execute(categorySlug: string | undefined, options: { publishedOnly: boolean }): Promise<ReviewSection[]> {
    return this.reviews.findSections(categorySlug, options);
  }
}
