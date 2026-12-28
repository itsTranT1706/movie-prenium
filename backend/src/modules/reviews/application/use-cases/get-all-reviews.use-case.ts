import { Inject, Injectable } from '@nestjs/common';
import { REVIEW_REPOSITORY, ReviewPostDetails, ReviewRepositoryPort } from '../../domain';
@Injectable()
export class GetAllReviewsUseCase {
  constructor(@Inject(REVIEW_REPOSITORY) private readonly reviews: ReviewRepositoryPort) {}

  execute(): Promise<ReviewPostDetails[]> {
    return this.reviews.findPosts();
  }
}
