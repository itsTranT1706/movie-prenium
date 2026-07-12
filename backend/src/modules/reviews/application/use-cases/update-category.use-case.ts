import { Injectable, Inject } from '@nestjs/common';
import { Result } from '@/shared/domain';
import {
  REVIEW_REPOSITORY,
  ReviewRepositoryPort,
} from '../../domain/ports/review.repository.port';
import { ReviewCategory } from '../../domain/entities/review-category.entity';

interface UpdateCategoryRequest {
  id: string;
  name?: string;
  description?: string;
  order?: number;
  color?: string;
  logo?: string;
}

@Injectable()
export class UpdateCategoryUseCase {
  constructor(
    @Inject(REVIEW_REPOSITORY)
    private readonly reviewRepository: ReviewRepositoryPort,
  ) {}

  private slugify(text: string): string {
    return text
      .toString()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/\s+/g, '-')
      .replace(/[^\w\-]+/g, '')
      .replace(/\-\-+/g, '-')
      .replace(/^-+/, '')
      .replace(/-+$/, '');
  }

  async execute(
    request: UpdateCategoryRequest,
  ): Promise<Result<ReviewCategory>> {
    try {
      const existing = await this.reviewRepository.findCategoryBySlug(
        this.slugify(request.name || ''),
      ); // This is a bit weak, better find by ID first

      // Let's find by ID if possible, but the port doesn't have findCategoryById.
      // Wait, let's check the port again.

      const allCats = await this.reviewRepository.findAllCategories();
      const category = allCats.find((c) => c.id === request.id);

      if (!category) {
        return Result.fail(new Error('Category not found'));
      }

      const updatedCategory = ReviewCategory.create(category.id, {
        ...category.getProps(),
        ...request,
        slug: request.name ? this.slugify(request.name) : category.slug,
      });

      const savedCategory =
        await this.reviewRepository.saveCategory(updatedCategory);
      return Result.ok(savedCategory);
    } catch (error) {
      return Result.fail(error as Error);
    }
  }
}
