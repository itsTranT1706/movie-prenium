import { Injectable, Inject } from '@nestjs/common';
import { Result } from '@/shared/domain';
import {
  REVIEW_REPOSITORY,
  ReviewRepositoryPort,
} from '../../domain/ports/review.repository.port';

@Injectable()
export class DeleteSectionUseCase {
  constructor(
    @Inject(REVIEW_REPOSITORY)
    private readonly reviewRepository: ReviewRepositoryPort,
  ) {}

  async execute(id: string): Promise<Result<void>> {
    try {
      await this.reviewRepository.deleteSection(id);
      return Result.ok();
    } catch (error) {
      return Result.fail(error as Error);
    }
  }
}
