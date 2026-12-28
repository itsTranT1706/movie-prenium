import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { REVIEW_REPOSITORY, ReviewPostDetails, ReviewRepositoryPort } from '../../domain';
import { UpdateReviewDto } from '../dto/review.dto';
import { freeSlug, toReviewFields } from '../services/review-fields';
@Injectable()
export class UpdateReviewUseCase {
  constructor(@Inject(REVIEW_REPOSITORY) private readonly reviews: ReviewRepositoryPort) {}

  async execute(id: string, dto: UpdateReviewDto): Promise<ReviewPostDetails> {
    const slug = dto.title && (await freeSlug(this.reviews, dto.title, id));
    const post = await this.reviews.updatePost(id, { ...toReviewFields(dto), slug });
    if (!post) throw new NotFoundException('Review not found');
    return post;
  }
}
