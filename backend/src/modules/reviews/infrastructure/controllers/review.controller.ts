import {
  Controller,
  Get,
  Param,
  Query,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Public } from '@/shared/infrastructure/auth/decorators';
import { GetAllCategoriesUseCase } from '../../application/use-cases/get-all-categories.use-case';
import { GetReviewsByCategoryUseCase } from '../../application/use-cases/get-reviews-by-category.use-case';
import { GetReviewDetailUseCase } from '../../application/use-cases/get-review-detail.use-case';
import { GetSectionsByCategoryUseCase } from '../../application/use-cases/get-sections-by-category.use-case';
import { GetSectionByIdUseCase } from '../../application/use-cases/get-section-by-id.use-case';

@Public()
@Controller('reviews')
export class ReviewController {
  constructor(
    private readonly getAllCategoriesUseCase: GetAllCategoriesUseCase,
    private readonly getReviewsByCategoryUseCase: GetReviewsByCategoryUseCase,
    private readonly getReviewDetailUseCase: GetReviewDetailUseCase,
    private readonly getSectionsByCategoryUseCase: GetSectionsByCategoryUseCase,
    private readonly getSectionByIdUseCase: GetSectionByIdUseCase,
  ) {}

  @Get('categories')
  async getCategories() {
    const result = await this.getAllCategoriesUseCase.execute();
    if (result.isFailure) {
      throw new HttpException(
        result.error.message,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
    return { success: true, data: result.value };
  }

  @Get('sections/:id')
  async getSectionById(@Param('id') id: string) {
    const result = await this.getSectionByIdUseCase.execute(id);
    if (result.isFailure) {
      throw new HttpException(
        result.error.message,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
    return { success: true, data: result.value };
  }

  @Get('category/:slug')
  async getByCategory(
    @Param('slug') slug: string,
    @Query('page') page = 1,
    @Query('limit') limit = 10,
  ) {
    const result = await this.getReviewsByCategoryUseCase.execute({
      categorySlug: slug,
      page: Number(page),
      limit: Number(limit),
    });

    if (result.isFailure) {
      throw new HttpException(
        result.error.message,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }

    return {
      success: true,
      data: result.value.posts.map((post) => ({
        ...post,
        category: (post as any).categories?.[0]?.name || 'Uncategorized',
      })),
      pagination: {
        total: result.value.total,
        page: result.value.page,
        totalPages: result.value.totalPages,
        limit: result.value.limit,
      },
    };
  }

  @Get(':slug')
  async getDetail(@Param('slug') slug: string) {
    const result = await this.getReviewDetailUseCase.execute(slug);
    if (result.isFailure) {
      throw new HttpException(result.error.message, HttpStatus.NOT_FOUND);
    }

    const postData = result.value.post;
    const flattenedPost = {
      ...postData,
      category: (postData as any).categories?.[0]?.name || 'Uncategorized',
    };

    return {
      success: true,
      data: {
        ...result.value,
        post: flattenedPost,
      },
    };
  }

  @Get('category/:slug/sections')
  async getCategorySections(@Param('slug') slug: string) {
    const result = await this.getSectionsByCategoryUseCase.execute({
      categorySlug: slug,
      isAdmin: false,
    });
    if (result.isFailure) {
      throw new HttpException(
        result.error.message,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
    return { success: true, data: result.value };
  }
}
