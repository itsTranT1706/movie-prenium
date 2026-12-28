import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { slugify } from '@/shared/utils/slugify';
import { REVIEW_REPOSITORY, ReviewRepositoryPort, ReviewSection } from '../../domain';
import { CreateSectionDto } from '../dto/review.dto';
@Injectable()
export class CreateSectionUseCase {
  constructor(@Inject(REVIEW_REPOSITORY) private readonly reviews: ReviewRepositoryPort) {}

  async execute({ categorySlug, ...dto }: CreateSectionDto): Promise<ReviewSection> {
    const category = await this.reviews.findCategoryBySlug(categorySlug);
    if (!category) throw new NotFoundException('Category not found');
    return this.reviews.createSection({ ...dto, slug: slugify(dto.name), categoryId: category.id });
  }
}
