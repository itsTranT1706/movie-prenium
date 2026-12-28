import { Inject, Injectable } from '@nestjs/common';
import { slugify } from '@/shared/utils/slugify';
import { REVIEW_REPOSITORY, ReviewCategory, ReviewRepositoryPort } from '../../domain';
import { CreateCategoryDto } from '../dto/review.dto';
@Injectable()
export class CreateCategoryUseCase {
  constructor(@Inject(REVIEW_REPOSITORY) private readonly reviews: ReviewRepositoryPort) {}

  execute(dto: CreateCategoryDto): Promise<ReviewCategory> {
    return this.reviews.createCategory({ ...dto, slug: slugify(dto.name) });
  }
}
