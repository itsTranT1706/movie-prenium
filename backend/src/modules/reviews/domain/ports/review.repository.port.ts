import type { ReviewCategory, NewReviewCategory, ReviewCategoryChanges } from '../entities/review-category.entity';
import type { NewReviewPost, ReviewPostChanges, ReviewPostDetails } from '../entities/review-post.entity';
import type { NewReviewSection, ReviewSection, ReviewSectionChanges } from '../entities/review-section.entity';

/** An update answers null, a delete false, when there is nothing with that id. */
export interface ReviewRepositoryPort {
  /** Newest first, drafts included. */
  findPosts(): Promise<ReviewPostDetails[]>;
  findPublishedByCategory(
    categorySlug: string,
    page: number,
    limit: number,
  ): Promise<{ posts: ReviewPostDetails[]; total: number }>;
  findPublishedBySlug(slug: string): Promise<ReviewPostDetails | null>;
  isPostSlugTaken(slug: string, exceptId?: string): Promise<boolean>;
  createPost(post: NewReviewPost): Promise<ReviewPostDetails>;
  updatePost(id: string, changes: ReviewPostChanges): Promise<ReviewPostDetails | null>;

  findCategories(): Promise<ReviewCategory[]>;
  findCategoryBySlug(slug: string): Promise<ReviewCategory | null>;
  createCategory(category: NewReviewCategory): Promise<ReviewCategory>;
  updateCategory(id: string, changes: ReviewCategoryChanges): Promise<ReviewCategory | null>;
  deleteCategory(id: string): Promise<boolean>;

  /** With [publishedOnly] neither hidden sections nor drafts. */
  findSections(categorySlug: string | undefined, options: { publishedOnly: boolean }): Promise<ReviewSection[]>;
  /** With its published posts. */
  findSection(idOrSlug: string): Promise<ReviewSection | null>;
  createSection(section: NewReviewSection): Promise<ReviewSection>;
  updateSection(id: string, changes: ReviewSectionChanges): Promise<ReviewSection | null>;
  deleteSection(id: string): Promise<boolean>;
  updateSectionsOrder(orders: { id: string; order: number }[]): Promise<void>;
}

export const REVIEW_REPOSITORY = Symbol('REVIEW_REPOSITORY');
