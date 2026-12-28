import type { ReviewPost } from './review-post.entity';

/** A block of a category page, with the posts in it. */
export interface ReviewSection {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  layoutType: string;
  order: number;
  isActive: boolean;
  categoryId: string;
  backgroundColor: string | null;
  createdAt: Date;
  updatedAt: Date;
  posts?: ReviewPost[];
}

export type ReviewSectionChanges = Partial<
  Pick<ReviewSection, 'name' | 'slug' | 'description' | 'layoutType' | 'order' | 'isActive' | 'backgroundColor'>
>;
export type NewReviewSection = ReviewSectionChanges & Pick<ReviewSection, 'name' | 'slug' | 'categoryId'>;
