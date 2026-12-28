import { Inject, Injectable } from '@nestjs/common';
import { REVIEW_REPOSITORY, ReviewRepositoryPort } from '../../domain';
@Injectable()
export class ReorderSectionsUseCase {
  constructor(@Inject(REVIEW_REPOSITORY) private readonly reviews: ReviewRepositoryPort) {}

  execute(orders: { id: string; order: number }[]): Promise<void> {
    return this.reviews.updateSectionsOrder(orders);
  }
}
