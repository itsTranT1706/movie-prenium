import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { REVIEW_REPOSITORY, ReviewRepositoryPort } from '../../domain';
@Injectable()
export class DeleteCategoryUseCase {
  constructor(@Inject(REVIEW_REPOSITORY) private readonly reviews: ReviewRepositoryPort) {}

  async execute(id: string): Promise<void> {
    if (!(await this.reviews.deleteCategory(id))) throw new NotFoundException('Category not found');
  }
}
