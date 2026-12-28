import { Controller, Get, Param, Query } from '@nestjs/common';
import { Public } from '@/shared/infrastructure/auth/decorators';
import {
  GetAllCategoriesUseCase,
  GetReviewDetailUseCase,
  GetReviewsByCategoryUseCase,
  GetSectionByIdUseCase,
  GetSectionsByCategoryUseCase,
  ReviewsQuery,
} from '../../application';
import type { ReviewPostDetails } from '../../domain';

const withCategoryName = (post: ReviewPostDetails) => ({
  ...post,
  category: post.categories[0]?.name || 'Uncategorized',
});

/** The magazine part of the website, open to everyone. */
@Public()
@Controller('reviews')
export class ReviewController {
  constructor(
    private readonly getAllCategories: GetAllCategoriesUseCase,
    private readonly getByCategory: GetReviewsByCategoryUseCase,
    private readonly getDetail: GetReviewDetailUseCase,
    private readonly getSections: GetSectionsByCategoryUseCase,
    private readonly getSectionById: GetSectionByIdUseCase,
  ) {}

  @Get('categories')
  async categories() {
    return { success: true, data: await this.getAllCategories.execute() };
  }

  @Get('sections/:id')
  async section(@Param('id') id: string) {
    return { success: true, data: await this.getSectionById.execute(id) };
  }

  @Get('category/:slug')
  async category(@Param('slug') slug: string, @Query() { page, limit }: ReviewsQuery) {
    const { posts, pagination } = await this.getByCategory.execute(slug, page, limit);
    return { success: true, data: posts.map(withCategoryName), pagination };
  }

  @Get('category/:slug/sections')
  async categorySections(@Param('slug') slug: string) {
    return { success: true, data: await this.getSections.execute(slug, { publishedOnly: true }) };
  }

  @Get(':slug')
  async detail(@Param('slug') slug: string) {
    const { post, movieData } = await this.getDetail.execute(slug);
    return { success: true, data: { post: withCategoryName(post), movieData } };
  }
}
