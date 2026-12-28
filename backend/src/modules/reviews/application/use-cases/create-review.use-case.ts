import { Inject, Injectable } from '@nestjs/common';
import { REVIEW_REPOSITORY, ReviewPostDetails, ReviewRepositoryPort } from '../../domain';
import { CreateReviewDto } from '../dto/review.dto';
import { freeSlug, toReviewFields } from '../services/review-fields';
@Injectable()
export class CreateReviewUseCase {
  constructor(@Inject(REVIEW_REPOSITORY) private readonly reviews: ReviewRepositoryPort) {}

  async execute(authorId: string, dto: CreateReviewDto): Promise<ReviewPostDetails> {
    const slug = await freeSlug(this.reviews, dto.title);
    const { title, content } = dto;
    return this.reviews.createPost({ ...toReviewFields(dto), title, content, authorId, slug, status: 'PUBLISHED' });
  }
}
