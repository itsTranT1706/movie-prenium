import { Body, Controller, Delete, Get, Param, Patch, Post, Put, Query } from '@nestjs/common';
import type { AuthenticatedUser } from '@/shared/infrastructure/auth/authenticated-user';
import { CurrentUser } from '@/shared/infrastructure/auth/decorators';
import { Roles } from '@/shared/infrastructure/auth/guards';
import {
  CreateCategoryDto,
  CreateCategoryUseCase,
  CreateReviewDto,
  CreateReviewUseCase,
  CreateSectionDto,
  CreateSectionUseCase,
  DeleteCategoryUseCase,
  DeleteSectionUseCase,
  GetAllReviewsUseCase,
  GetSectionsByCategoryUseCase,
  ReorderSectionsDto,
  ReorderSectionsUseCase,
  SectionsQuery,
  UpdateCategoryDto,
  UpdateCategoryUseCase,
  UpdateReviewDto,
  UpdateReviewUseCase,
  UpdateSectionDto,
  UpdateSectionUseCase,
} from '../../application';

@Controller('admin/reviews')
@Roles('ADMIN')
export class AdminReviewController {
  constructor(
    private readonly getAllReviews: GetAllReviewsUseCase,
    private readonly createReview: CreateReviewUseCase,
    private readonly updateReview: UpdateReviewUseCase,
    private readonly createCategory: CreateCategoryUseCase,
    private readonly updateCategory: UpdateCategoryUseCase,
    private readonly deleteCategory: DeleteCategoryUseCase,
    private readonly getSections: GetSectionsByCategoryUseCase,
    private readonly createSection: CreateSectionUseCase,
    private readonly updateSection: UpdateSectionUseCase,
    private readonly deleteSection: DeleteSectionUseCase,
    private readonly reorderSections: ReorderSectionsUseCase,
  ) {}

  @Get()
  async list() {
    return { success: true, data: await this.getAllReviews.execute() };
  }

  @Post()
  async create(@CurrentUser() { userId }: AuthenticatedUser, @Body() dto: CreateReviewDto) {
    return { success: true, data: await this.createReview.execute(userId, dto) };
  }

  @Post('categories')
  async addCategory(@Body() dto: CreateCategoryDto) {
    return { success: true, data: await this.createCategory.execute(dto) };
  }

  @Put('categories/:id')
  async editCategory(@Param('id') id: string, @Body() dto: UpdateCategoryDto) {
    return { success: true, data: await this.updateCategory.execute(id, dto) };
  }

  @Delete('categories/:id')
  async removeCategory(@Param('id') id: string) {
    await this.deleteCategory.execute(id);
    return { success: true };
  }

  @Get('sections')
  async sections(@Query() { categorySlug }: SectionsQuery) {
    return { success: true, data: await this.getSections.execute(categorySlug, { publishedOnly: false }) };
  }

  @Post('sections')
  async addSection(@Body() dto: CreateSectionDto) {
    return { success: true, data: await this.createSection.execute(dto) };
  }

  @Patch('sections/reorder')
  async reorder(@Body() { orders }: ReorderSectionsDto) {
    await this.reorderSections.execute(orders);
    return { success: true };
  }

  @Put('sections/:id')
  async editSection(@Param('id') id: string, @Body() dto: UpdateSectionDto) {
    return { success: true, data: await this.updateSection.execute(id, dto) };
  }

  @Delete('sections/:id')
  async removeSection(@Param('id') id: string) {
    await this.deleteSection.execute(id);
    return { success: true };
  }

  @Put(':id')
  async edit(@Param('id') id: string, @Body() dto: UpdateReviewDto) {
    return { success: true, data: await this.updateReview.execute(id, dto) };
  }
}
