import { Injectable, Inject } from '@nestjs/common';
import { Result } from '@/shared/domain';
import {
  REVIEW_REPOSITORY,
  ReviewRepositoryPort,
} from '../../domain/ports/review.repository.port';
import { ReviewCategory } from '../../domain/entities/review-category.entity';
import { v4 as uuidv4 } from 'uuid';

interface CreateCategoryRequest {
  name: string;
  description?: string;
  order?: number;
  color?: string;
  logo?: string;
}

@Injectable()
export class CreateCategoryUseCase {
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
    request: CreateCategoryRequest,
  ): Promise<Result<ReviewCategory>> {
    try {
      const slug = this.slugify(request.name);

      const category = ReviewCategory.create(uuidv4(), {
        ...request,
        slug,
      });

      const savedCategory = await this.reviewRepository.saveCategory(category);
      return Result.ok(savedCategory);
    } catch (error) {
      return Result.fail(error as Error);
    }
  }
}
