import { RepositoryPort } from '@/shared/ports';
import { ReviewPost } from '../entities/review-post.entity';
import { ReviewCategory } from '../entities/review-category.entity';
import { ReviewSection } from '../entities/review-section.entity';

export interface ReviewRepositoryPort extends RepositoryPort<
  ReviewPost,
  string
> {
  findBySlug(slug: string): Promise<ReviewPost | null>;
  findByCategory(
    categorySlug: string,
    options: { page: number; limit: number },
  ): Promise<{ posts: ReviewPost[]; total: number }>;
  findFeatured(limit: number): Promise<ReviewPost[]>;
  save(entity: ReviewPost, categoryIds?: string[]): Promise<ReviewPost>;

  // Category operations
  findAllCategories(): Promise<ReviewCategory[]>;
  findCategoryBySlug(slug: string): Promise<ReviewCategory | null>;
  saveCategory(category: ReviewCategory): Promise<ReviewCategory>;
  deleteCategory(id: string): Promise<void>;

  // Section operations
  findAllSections(categorySlug?: string): Promise<ReviewSection[]>;
  findSectionBySlug(
    categoryId: string,
    slug: string,
  ): Promise<ReviewSection | null>;
  findSectionById(id: string): Promise<ReviewSection | null>;
  saveSection(section: ReviewSection): Promise<ReviewSection>;
  deleteSection(id: string): Promise<void>;
  updateSectionsOrder(orders: { id: string; order: number }[]): Promise<void>;
  findSectionsWithPosts(categorySlug: string): Promise<ReviewSection[]>;
}

export const REVIEW_REPOSITORY = Symbol('REVIEW_REPOSITORY');
