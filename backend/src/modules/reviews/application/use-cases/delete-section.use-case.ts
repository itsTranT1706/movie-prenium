import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { REVIEW_REPOSITORY, ReviewRepositoryPort } from '../../domain';
@Injectable()
export class DeleteSectionUseCase {
  constructor(@Inject(REVIEW_REPOSITORY) private readonly reviews: ReviewRepositoryPort) {}

  async execute(id: string): Promise<void> {
    if (!(await this.reviews.deleteSection(id))) throw new NotFoundException('Section not found');
  }
}
