import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/shared/infrastructure/prisma/prisma.service';
import { ReviewRepositoryPort } from '../../domain/ports/review.repository.port';
import { ReviewPost } from '../../domain/entities/review-post.entity';
import { ReviewCategory } from '../../domain/entities/review-category.entity';
import { ReviewSection } from '../../domain/entities/review-section.entity';

@Injectable()
export class PrismaReviewRepository implements ReviewRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string): Promise<ReviewPost | null> {
    const post = await this.prisma.reviewPost.findUnique({
      where: { id },
      include: { categories: true, section: true },
    });
    return post ? ReviewPost.create(post.id, post) : null;
  }

  async findBySlug(slug: string): Promise<ReviewPost | null> {
    const post = await this.prisma.reviewPost.findUnique({
      where: { slug },
      include: { categories: true, section: true },
    });
    return post ? ReviewPost.create(post.id, post) : null;
  }

  async findAll(): Promise<ReviewPost[]> {
    const posts = await this.prisma.reviewPost.findMany({
      include: { categories: true, section: true },
      orderBy: { createdAt: 'desc' },
    });
    return posts.map((post) => ReviewPost.create(post.id, post));
  }

  async findByCategory(
    categorySlug: string,
    options: { page: number; limit: number },
  ): Promise<{ posts: ReviewPost[]; total: number }> {
    const { page, limit } = options;
    const skip = (page - 1) * limit;

    const [posts, total] = await Promise.all([
      this.prisma.reviewPost.findMany({
        where: {
          categories: {
            some: { slug: categorySlug },
          },
          status: 'PUBLISHED',
        },
        include: { categories: true, section: true },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.reviewPost.count({
        where: {
          categories: {
            some: { slug: categorySlug },
          },
          status: 'PUBLISHED',
        },
      }),
    ]);

    return {
      posts: posts.map((post) => ReviewPost.create(post.id, post)),
      total,
    };
  }

  async findFeatured(limit: number): Promise<ReviewPost[]> {
    const posts = await this.prisma.reviewPost.findMany({
      where: { isFeatured: true, status: 'PUBLISHED' },
      include: { categories: true, section: true },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
    return posts.map((post) => ReviewPost.create(post.id, post));
  }

  async save(entity: ReviewPost, categoryIds?: string[]): Promise<ReviewPost> {
    const { createdAt, updatedAt, ...data } = entity.getProps();
    const post = await this.prisma.reviewPost.upsert({
      where: { id: entity.id },
      update: {
        ...data,
        categories: categoryIds
          ? {
              set: categoryIds.map((id) => ({ id })),
            }
          : undefined,
      } as any,
      create: {
        ...data,
        id: entity.id,
        categories: categoryIds
          ? {
              connect: categoryIds.map((id) => ({ id })),
            }
          : undefined,
      } as any,
      include: { categories: true, section: true },
    });
    return ReviewPost.create(post.id, post);
  }

  async delete(id: string): Promise<void> {
    await this.prisma.reviewPost.delete({ where: { id } });
  }

  async exists(id: string): Promise<boolean> {
    const count = await this.prisma.reviewPost.count({ where: { id } });
    return count > 0;
  }

  // Category Implementations
  async findAllCategories(): Promise<ReviewCategory[]> {
    const categories = await this.prisma.reviewCategory.findMany({
      orderBy: { order: 'asc' },
    });
    return categories.map((cat) => ReviewCategory.create(cat.id, cat));
  }

  async findCategoryBySlug(slug: string): Promise<ReviewCategory | null> {
    const cat = await this.prisma.reviewCategory.findUnique({
      where: { slug },
    });
    return cat ? ReviewCategory.create(cat.id, cat) : null;
  }

  async saveCategory(category: ReviewCategory): Promise<ReviewCategory> {
    const { createdAt, updatedAt, ...data } = category.getProps();
    const cat = await this.prisma.reviewCategory.upsert({
      where: { id: category.id },
      update: data as any,
      create: {
        ...data,
        id: category.id,
      } as any,
    });
    return ReviewCategory.create(cat.id, cat);
  }

  async deleteCategory(id: string): Promise<void> {
    await this.prisma.reviewCategory.delete({ where: { id } });
  }

  // Section Implementations
  async findAllSections(categorySlug?: string): Promise<ReviewSection[]> {
    const sections = await this.prisma.reviewSection.findMany({
      where: categorySlug ? { category: { slug: categorySlug } } : undefined,
      orderBy: { order: 'asc' },
      include: {
        category: true,
        posts: {
          orderBy: { createdAt: 'desc' },
        },
      },
    });
    return sections.map((s) => ReviewSection.create(s.id, s));
  }

  async findSectionBySlug(
    categoryId: string,
    slug: string,
  ): Promise<ReviewSection | null> {
    if (!categoryId) {
      const section = await this.prisma.reviewSection.findFirst({
        where: { slug },
        include: {
          posts: {
            where: { status: 'PUBLISHED' },
            orderBy: { createdAt: 'desc' },
          },
        },
      });
      return section ? ReviewSection.create(section.id, section) : null;
    }
    const section = await this.prisma.reviewSection.findUnique({
      where: { categoryId_slug: { categoryId, slug } },
      include: {
        posts: {
          where: { status: 'PUBLISHED' },
          orderBy: { createdAt: 'desc' },
        },
      },
    });
    return section ? ReviewSection.create(section.id, section) : null;
  }

  async findSectionById(id: string): Promise<ReviewSection | null> {
    const section = await this.prisma.reviewSection.findUnique({
      where: { id },
      include: {
        posts: {
          where: { status: 'PUBLISHED' },
          orderBy: { createdAt: 'desc' },
        },
      },
    });
    return section ? ReviewSection.create(section.id, section) : null;
  }

  async saveSection(section: ReviewSection): Promise<ReviewSection> {
    const { createdAt, updatedAt, ...data } = section.getProps();
    const s = await this.prisma.reviewSection.upsert({
      where: { id: section.id },
      update: data as any,
      create: { ...data, id: section.id } as any,
    });
    return ReviewSection.create(s.id, s);
  }

  async deleteSection(id: string): Promise<void> {
    await this.prisma.reviewSection.delete({ where: { id } });
  }

  async updateSectionsOrder(
    orders: { id: string; order: number }[],
  ): Promise<void> {
    await this.prisma.$transaction(
      orders.map((o) =>
        this.prisma.reviewSection.update({
          where: { id: o.id },
          data: { order: o.order },
        }),
      ),
    );
  }

  async findSectionsWithPosts(categorySlug: string): Promise<ReviewSection[]> {
    const sections = await this.prisma.reviewSection.findMany({
      where: {
        category: { slug: categorySlug },
        isActive: true,
      },
      include: {
        posts: {
          where: { status: 'PUBLISHED' },
          orderBy: { createdAt: 'desc' },
        },
      },
      orderBy: { order: 'asc' },
    });
    return sections.map((s) => ReviewSection.create(s.id, s));
  }
}
