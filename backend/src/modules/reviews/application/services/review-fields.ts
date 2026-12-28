import { toStoredImagePath } from '@/shared/utils/image-path';
import { slugify } from '@/shared/utils/slugify';
import type { ReviewRepositoryPort } from '../../domain';
import type { UpdateReviewDto } from '../dto/review.dto';

/** The fields an editor sent, with pictures as the paths we store. */
export const toReviewFields = (dto: UpdateReviewDto) => ({
  ...dto,
  thumbnail: toStoredImagePath(dto.thumbnail),
  backdrop: toStoredImagePath(dto.backdrop),
  logoUrl: toStoredImagePath(dto.logoUrl),
  images: dto.images?.map((image) => toStoredImagePath(image)),
});

/** An address for a post: from its title, with a number when another post has it. */
export async function freeSlug(reviews: ReviewRepositoryPort, title: string, postId?: string): Promise<string> {
  const base = slugify(title) || 'bai-viet';
  let slug = base;
  for (let n = 1; await reviews.isPostSlugTaken(slug, postId); n++) slug = `${base}-${n}`;
  return slug;
}
