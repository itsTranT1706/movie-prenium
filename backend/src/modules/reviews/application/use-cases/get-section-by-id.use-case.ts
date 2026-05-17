import { Injectable, Inject } from '@nestjs/common';
import { Result } from '@/shared/domain';
import { ReviewRepositoryPort, REVIEW_REPOSITORY } from '../../domain/ports/review.repository.port';
import { ReviewSection } from '../../domain/entities/review-section.entity';

@Injectable()
export class GetSectionByIdUseCase {
  constructor(
    @Inject(REVIEW_REPOSITORY)
    private readonly reviewRepository: ReviewRepositoryPort,
  ) {}

  async execute(idOrSlug: string): Promise<Result<ReviewSection>> {
    try {
      // Try by ID first
      let section = await this.reviewRepository.findSectionById(idOrSlug);
      
      // If not found, try by slug
      if (!section) {
        section = await this.reviewRepository.findSectionBySlug('', idOrSlug); // The categoryId is not strictly needed if slug is globally unique enough or we handle it
      }

      if (!section) {
        return Result.fail(new Error('Section not found'));
      }

      return Result.ok(section);
    } catch (error) {
      console.error('Error in GetSectionByIdUseCase:', error);
      return Result.fail(error as Error);
    }
  }
}
