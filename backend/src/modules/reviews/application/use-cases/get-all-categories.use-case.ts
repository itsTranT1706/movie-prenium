import { Inject, Injectable } from '@nestjs/common';
import { REVIEW_REPOSITORY, ReviewCategory, ReviewRepositoryPort } from '../../domain';
@Injectable()
export class GetAllCategoriesUseCase {
  constructor(@Inject(REVIEW_REPOSITORY) private readonly reviews: ReviewRepositoryPort) {}

  execute(): Promise<ReviewCategory[]> {
    return this.reviews.findCategories();
  }
}
