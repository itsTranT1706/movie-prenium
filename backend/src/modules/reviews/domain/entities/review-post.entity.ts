import type { ReviewCategory } from './review-category.entity';

export type ReviewPostStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';

export interface ReviewPost {
  id: string;
  title: string;
  slug: string;
  content: string;
  thumbnail: string | null;
  backdrop: string | null;
  logoUrl: string | null;
  images: string[];
  color: string | null;
  excerpt: string | null;
  viewCount: number;
  isFeatured: boolean;
  status: ReviewPostStatus;
  movieSlug: string | null;
  tmdbId: number | null;
  authorId: string;
  sectionId: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export type ReviewPostDetails = ReviewPost & { categories: ReviewCategory[]; section: { id: string } | null };

export type ReviewPostChanges = Partial<
  Omit<ReviewPost, 'id' | 'authorId' | 'viewCount' | 'createdAt' | 'updatedAt'>
> & {
  /** Replaces the categories of the post. */
  categoryIds?: string[];
};
export type NewReviewPost = ReviewPostChanges & Pick<ReviewPost, 'title' | 'slug' | 'content' | 'authorId'>;
