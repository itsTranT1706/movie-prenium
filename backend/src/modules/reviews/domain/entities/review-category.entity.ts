export interface ReviewCategory {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  logo: string | null;
  color: string | null;
  order: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export type ReviewCategoryChanges = Partial<
  Pick<ReviewCategory, 'name' | 'slug' | 'description' | 'logo' | 'color' | 'order'>
>;
export type NewReviewCategory = ReviewCategoryChanges & Pick<ReviewCategory, 'name' | 'slug'>;
