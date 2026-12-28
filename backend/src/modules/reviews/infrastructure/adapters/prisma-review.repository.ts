import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { AppError } from '@/shared/domain';
import { PrismaService } from '@/shared/infrastructure/prisma';
import {
  NewReviewCategory,
  NewReviewPost,
  NewReviewSection,
  ReviewCategory,
  ReviewCategoryChanges,
  ReviewPostChanges,
  ReviewPostDetails,
  ReviewRepositoryPort,
  ReviewSection,
  ReviewSectionChanges,
} from '../../domain';

const DETAILS = { categories: true, section: true } satisfies Prisma.ReviewPostInclude;
const NEWEST_FIRST = { createdAt: 'desc' } as const;
const PUBLISHED_POSTS = { posts: { where: { status: 'PUBLISHED' }, orderBy: NEWEST_FIRST } } as const;

@Injectable()
export class PrismaReviewRepository implements ReviewRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  findPosts(): Promise<ReviewPostDetails[]> {
    return this.prisma.reviewPost.findMany({ include: DETAILS, orderBy: NEWEST_FIRST });
  }

  async findPublishedByCategory(slug: string, page: number, limit: number) {
    const where = { categories: { some: { slug } }, status: 'PUBLISHED' } satisfies Prisma.ReviewPostWhereInput;
    const [posts, total] = await Promise.all([
      this.prisma.reviewPost.findMany({
        where,
        include: DETAILS,
        orderBy: NEWEST_FIRST,
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.reviewPost.count({ where }),
    ]);
    return { posts, total };
  }

  findPublishedBySlug(slug: string): Promise<ReviewPostDetails | null> {
    return this.prisma.reviewPost.findUnique({ where: { slug, status: 'PUBLISHED' }, include: DETAILS });
  }

  async isPostSlugTaken(slug: string, exceptId?: string): Promise<boolean> {
    return (await this.prisma.reviewPost.count({ where: { slug, id: { not: exceptId } } })) > 0;
  }

  createPost({ categoryIds = [], ...post }: NewReviewPost): Promise<ReviewPostDetails> {
    const categories = { connect: categoryIds.map((id) => ({ id })) };
    return explained(this.prisma.reviewPost.create({ data: { ...post, categories }, include: DETAILS }));
  }

  updatePost(id: string, { categoryIds, ...changes }: ReviewPostChanges): Promise<ReviewPostDetails | null> {
    const categories = categoryIds && { set: categoryIds.map((categoryId) => ({ id: categoryId })) };
    const data = { ...changes, categories };
    return orNull(this.prisma.reviewPost.update({ where: { id }, data, include: DETAILS }));
  }

  findCategories(): Promise<ReviewCategory[]> {
    return this.prisma.reviewCategory.findMany({ orderBy: { order: 'asc' } });
  }

  findCategoryBySlug(slug: string): Promise<ReviewCategory | null> {
    return this.prisma.reviewCategory.findUnique({ where: { slug } });
  }

  createCategory(data: NewReviewCategory): Promise<ReviewCategory> {
    return explained(this.prisma.reviewCategory.create({ data }));
  }

  updateCategory(id: string, data: ReviewCategoryChanges): Promise<ReviewCategory | null> {
    return orNull(this.prisma.reviewCategory.update({ where: { id }, data }));
  }

  async deleteCategory(id: string): Promise<boolean> {
    return (await this.prisma.reviewCategory.deleteMany({ where: { id } })).count > 0;
  }

  findSections(
    categorySlug: string | undefined,
    { publishedOnly }: { publishedOnly: boolean },
  ): Promise<ReviewSection[]> {
    const where = { category: { slug: categorySlug } };
    const orderBy = { order: 'asc' } as const;
    return publishedOnly
      ? this.prisma.reviewSection.findMany({ where: { ...where, isActive: true }, include: PUBLISHED_POSTS, orderBy })
      : this.prisma.reviewSection.findMany({
          where,
          include: { category: true, posts: { orderBy: NEWEST_FIRST } },
          orderBy,
        });
  }

  findSection(idOrSlug: string): Promise<ReviewSection | null> {
    return this.prisma.reviewSection.findFirst({
      where: { OR: [{ id: idOrSlug }, { slug: idOrSlug }] },
      include: PUBLISHED_POSTS,
    });
  }

  createSection(data: NewReviewSection): Promise<ReviewSection> {
    return explained(this.prisma.reviewSection.create({ data }));
  }

  updateSection(id: string, data: ReviewSectionChanges): Promise<ReviewSection | null> {
    return orNull(this.prisma.reviewSection.update({ where: { id }, data }));
  }

  async deleteSection(id: string): Promise<boolean> {
    return (await this.prisma.reviewSection.deleteMany({ where: { id } })).count > 0;
  }

  async updateSectionsOrder(orders: { id: string; order: number }[]): Promise<void> {
    await this.prisma.$transaction(
      orders.map(({ id, order }) => this.prisma.reviewSection.updateMany({ where: { id }, data: { order } })),
    );
  }
}

const codeOf = (error: unknown) => (error as { code?: string }).code;

async function explained<T>(write: Promise<T>): Promise<T> {
  try {
    return await write;
  } catch (error) {
    if (codeOf(error) === 'P2002') throw new AppError(400, 'NAME_TAKEN', 'Tên này đã được dùng');
    if (codeOf(error) === 'P2025') throw new AppError(400, 'CATEGORY_NOT_FOUND', 'Chuyên mục không tồn tại');
    throw error;
  }
}

/** Null when the row itself is missing. */
async function orNull<T>(write: Promise<T>): Promise<T | null> {
  try {
    return await explained(write);
  } catch (error) {
    if (error instanceof AppError && error.code === 'CATEGORY_NOT_FOUND') return null;
    throw error;
  }
}
