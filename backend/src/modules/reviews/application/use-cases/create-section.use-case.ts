import { Injectable, Inject } from '@nestjs/common';
import { Result } from '@/shared/domain';
import {
  REVIEW_REPOSITORY,
  ReviewRepositoryPort,
} from '../../domain/ports/review.repository.port';
import { ReviewSection } from '../../domain/entities/review-section.entity';
import { v4 as uuidv4 } from 'uuid';

interface CreateSectionRequest {
  name: string;
  categorySlug: string;
  layoutType?: string;
  description?: string;
  order?: number;
  backgroundColor?: string;
}

@Injectable()
export class CreateSectionUseCase {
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

  async execute(request: CreateSectionRequest): Promise<Result<ReviewSection>> {
    try {
      const category = await this.reviewRepository.findCategoryBySlug(
        request.categorySlug,
      );
      if (!category) {
        return Result.fail(new Error('Category not found'));
      }

      const slug = this.slugify(request.name);

      const section = ReviewSection.create(uuidv4(), {
        name: request.name,
        slug,
        description: request.description,
        layoutType: request.layoutType,
        order: request.order,
        categoryId: category.id,
        backgroundColor: request.backgroundColor,
      });

      const savedSection = await this.reviewRepository.saveSection(section);
      return Result.ok(savedSection);
    } catch (error) {
      return Result.fail(error as Error);
    }
  }
}
