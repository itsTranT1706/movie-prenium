import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { slugify } from '@/shared/utils/slugify';
import { REVIEW_REPOSITORY, ReviewCategory, ReviewRepositoryPort } from '../../domain';
import { UpdateCategoryDto } from '../dto/review.dto';
@Injectable()
export class UpdateCategoryUseCase {
  constructor(@Inject(REVIEW_REPOSITORY) private readonly reviews: ReviewRepositoryPort) {}

  async execute(id: string, dto: UpdateCategoryDto): Promise<ReviewCategory> {
    const category = await this.reviews.updateCategory(id, { ...dto, slug: dto.name && slugify(dto.name) });
    if (!category) throw new NotFoundException('Category not found');
    return category;
  }
}
