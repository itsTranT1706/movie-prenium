import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { REVIEW_REPOSITORY, ReviewRepositoryPort, ReviewSection } from '../../domain';
@Injectable()
export class GetSectionByIdUseCase {
  constructor(@Inject(REVIEW_REPOSITORY) private readonly reviews: ReviewRepositoryPort) {}

  async execute(idOrSlug: string): Promise<ReviewSection> {
    const section = await this.reviews.findSection(idOrSlug);
    if (!section) throw new NotFoundException('Section not found');
    return section;
  }
}
