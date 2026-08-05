import { Injectable, Inject } from '@nestjs/common';
import { Result } from '@/shared/domain';
import {
  REVIEW_REPOSITORY,
  ReviewRepositoryPort,
} from '../../domain/ports/review.repository.port';
import { ReviewPost } from '../../domain/entities/review-post.entity';
import { v4 as uuidv4 } from 'uuid';
import { toStoredImagePath } from '@/shared/infrastructure/cdn/cdn.util';

interface CreateReviewRequest {
  title: string;
  content: string;
  thumbnail?: string;
  backdrop?: string;
  logoUrl?: string;
  images?: string[];
  color?: string;
  excerpt?: string;
  movieSlug?: string;
  tmdbId?: number;
  authorId: string;
  categoryIds: string[];
  sectionId?: string;
  isFeatured?: boolean;
}

@Injectable()
export class CreateReviewUseCase {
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

  async execute(request: CreateReviewRequest): Promise<Result<ReviewPost>> {
    try {
      const normalized: CreateReviewRequest = {
        ...request,
        thumbnail: toStoredImagePath(request.thumbnail),
        backdrop: toStoredImagePath(request.backdrop),
        logoUrl: toStoredImagePath(request.logoUrl),
        images: request.images?.map((image) => toStoredImagePath(image)),
      };

      const baseSlug = this.slugify(request.title);
      let slug = baseSlug;

      // Ensure unique slug
      let counter = 1;
      while (await this.reviewRepository.findBySlug(slug)) {
        slug = `${baseSlug}-${counter++}`;
      }

      const post = ReviewPost.create(uuidv4(), {
        ...normalized,
        slug,
        status: 'PUBLISHED', // Default to published for now
      });

      // Handle category links in the repository or here
      // For now, we'll assume the repository save handles the simple fields
      // and we might need a more complex save for many-to-many
      const savedPost = await this.reviewRepository.save(
        post,
        request.categoryIds,
      );

      // Note: Relation handling usually happens in the Prisma Adapter save method

      return Result.ok(savedPost);
    } catch (error) {
      return Result.fail(error as Error);
    }
  }
}
