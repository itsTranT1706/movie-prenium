import { Injectable, Inject } from '@nestjs/common';
import { Result } from '@/shared/domain';
import {
  REVIEW_REPOSITORY,
  ReviewRepositoryPort,
} from '../../domain/ports/review.repository.port';
import { ReviewSection } from '../../domain/entities/review-section.entity';

interface UpdateSectionRequest {
  id: string;
  name?: string;
  description?: string;
  layoutType?: string;
  isActive?: boolean;
  backgroundColor?: string;
}

@Injectable()
export class UpdateSectionUseCase {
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

  async execute(request: UpdateSectionRequest): Promise<Result<ReviewSection>> {
    try {
      const existingSection = await this.reviewRepository.findSectionById(
        request.id,
      );
      if (!existingSection) {
        return Result.fail(new Error('Section not found'));
      }

      const slug = request.name
        ? this.slugify(request.name)
        : existingSection.slug;

      const updatedSection = ReviewSection.create(request.id, {
        ...existingSection,
        ...request,
        slug,
      });

      const savedSection =
        await this.reviewRepository.saveSection(updatedSection);
      return Result.ok(savedSection);
    } catch (error) {
      return Result.fail(error as Error);
    }
  }
}
