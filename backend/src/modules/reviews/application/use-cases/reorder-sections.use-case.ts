import { Injectable, Inject } from '@nestjs/common';
import { Result } from '@/shared/domain';
import {
  REVIEW_REPOSITORY,
  ReviewRepositoryPort,
} from '../../domain/ports/review.repository.port';

interface ReorderSectionsRequest {
  orders: { id: string; order: number }[];
}

@Injectable()
export class ReorderSectionsUseCase {
  constructor(
    @Inject(REVIEW_REPOSITORY)
    private readonly reviewRepository: ReviewRepositoryPort,
  ) {}

  async execute(request: ReorderSectionsRequest): Promise<Result<void>> {
    try {
      await this.reviewRepository.updateSectionsOrder(request.orders);
      return Result.ok();
    } catch (error) {
      return Result.fail(error as Error);
    }
  }
}
