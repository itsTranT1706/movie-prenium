import { Injectable, Inject } from '@nestjs/common';
import { Result } from '@/shared/domain';
import {
  REVIEW_REPOSITORY,
  ReviewRepositoryPort,
} from '../../domain/ports/review.repository.port';
import { ReviewPost } from '../../domain/entities/review-post.entity';
import { toStoredImagePath } from '@/shared/infrastructure/cdn/cdn.util';

interface UpdateReviewRequest {
  id: string;
  title?: string;
  content?: string;
  thumbnail?: string;
  backdrop?: string;
  logoUrl?: string;
  images?: string[];
  color?: string;
  excerpt?: string;
  movieSlug?: string;
  tmdbId?: number;
  categoryIds?: string[];
  sectionId?: string;
  isFeatured?: boolean;
}

@Injectable()
export class UpdateReviewUseCase {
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

  async execute(request: UpdateReviewRequest): Promise<Result<ReviewPost>> {
    try {
      const existingReview = await this.reviewRepository.findById(request.id);
      if (!existingReview) {
        return Result.fail(new Error('Review not found'));
      }

      const updates: any = { ...request };
      delete updates.id;
      delete updates.categoryIds;

      if (request.thumbnail !== undefined)
        updates.thumbnail = toStoredImagePath(request.thumbnail);
      if (request.backdrop !== undefined)
        updates.backdrop = toStoredImagePath(request.backdrop);
      if (request.logoUrl !== undefined)
        updates.logoUrl = toStoredImagePath(request.logoUrl);
      if (request.images !== undefined)
        updates.images = request.images.map((image) =>
          toStoredImagePath(image),
        );

      if (request.title && request.title !== existingReview.title) {
        updates.slug = this.slugify(request.title);
      }

      const updatedReview = ReviewPost.create(existingReview.id, {
        ...existingReview.getProps(),
        ...updates,
      });

      const savedReview = await this.reviewRepository.save(
        updatedReview,
        request.categoryIds,
      );

      return Result.ok(savedReview);
    } catch (error) {
      return Result.fail(error as Error);
    }
  }
}
