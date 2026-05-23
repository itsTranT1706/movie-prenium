import { Controller, Get, Post, Put, Patch, Delete, Param, Query, Body, UseGuards, HttpException, HttpStatus, Req } from '@nestjs/common';
import { JwtAuthGuard } from '@/modules/auth/infrastructure/guards/jwt-auth.guard';
import { RolesGuard, Roles } from '@/modules/auth/infrastructure/guards/roles.guard';
import { CreateReviewUseCase } from '../../application/use-cases/create-review.use-case';
import { UpdateReviewUseCase } from '../../application/use-cases/update-review.use-case';
import { CreateCategoryUseCase } from '../../application/use-cases/create-category.use-case';
import { GetAllReviewsUseCase } from '../../application/use-cases/get-all-reviews.use-case';
import { CreateSectionUseCase } from '../../application/use-cases/create-section.use-case';
import { UpdateSectionUseCase } from '../../application/use-cases/update-section.use-case';
import { DeleteSectionUseCase } from '../../application/use-cases/delete-section.use-case';
import { ReorderSectionsUseCase } from '../../application/use-cases/reorder-sections.use-case';
import { GetSectionsByCategoryUseCase } from '../../application/use-cases/get-sections-by-category.use-case';
import { UpdateCategoryUseCase } from '../../application/use-cases/update-category.use-case';
import { DeleteCategoryUseCase } from '../../application/use-cases/delete-category.use-case';

@Controller('admin/reviews')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
export class AdminReviewController {
  constructor(
    private readonly createReviewUseCase: CreateReviewUseCase,
    private readonly updateReviewUseCase: UpdateReviewUseCase,
    private readonly createCategoryUseCase: CreateCategoryUseCase,
    private readonly updateCategoryUseCase: UpdateCategoryUseCase,
    private readonly deleteCategoryUseCase: DeleteCategoryUseCase,
    private readonly getAllReviewsUseCase: GetAllReviewsUseCase,
    private readonly createSectionUseCase: CreateSectionUseCase,
    private readonly updateSectionUseCase: UpdateSectionUseCase,
    private readonly deleteSectionUseCase: DeleteSectionUseCase,
    private readonly reorderSectionsUseCase: ReorderSectionsUseCase,
    private readonly getSectionsByCategoryUseCase: GetSectionsByCategoryUseCase,
  ) {}

  @Get()
  async getAllReviews() {
    const result = await this.getAllReviewsUseCase.execute();
    if (result.isFailure) {
      throw new HttpException(result.error.message, HttpStatus.BAD_REQUEST);
    }
    return { success: true, data: result.value };
  }

  @Put(':id')
  async updateReview(@Param('id') id: string, @Body() body: any) {
    const result = await this.updateReviewUseCase.execute({
      ...body,
      id,
    });

    if (result.isFailure) {
      throw new HttpException(result.error.message, HttpStatus.BAD_REQUEST);
    }

    return { success: true, data: result.value };
  }

  @Post('categories')
  async createCategory(@Body() body: any) {
    const result = await this.createCategoryUseCase.execute(body);
    if (result.isFailure) {
      throw new HttpException(result.error.message, HttpStatus.BAD_REQUEST);
    }
    return { success: true, data: result.value };
  }

  @Put('categories/:id')
  async updateCategory(@Param('id') id: string, @Body() body: any) {
    const result = await this.updateCategoryUseCase.execute({ ...body, id });
    if (result.isFailure) {
      throw new HttpException(result.error.message, HttpStatus.BAD_REQUEST);
    }
    return { success: true, data: result.value };
  }

  @Delete('categories/:id')
  async deleteCategory(@Param('id') id: string) {
    const result = await this.deleteCategoryUseCase.execute(id);
    if (result.isFailure) {
      throw new HttpException(result.error.message, HttpStatus.BAD_REQUEST);
    }
    return { success: true };
  }

  @Post()
  async createReview(@Body() body: any, @Req() req: any) {
    const authorId = req.user.id;
    const result = await this.createReviewUseCase.execute({
      ...body,
      authorId,
    });

    if (result.isFailure) {
      throw new HttpException(result.error.message, HttpStatus.BAD_REQUEST);
    }

    return { success: true, data: result.value };
  }

  // Section Endpoints
  @Get('sections')
  async getSections(@Query('categorySlug') categorySlug: string) {
    const result = await this.getSectionsByCategoryUseCase.execute({
      categorySlug,
      isAdmin: true
    });
    if (result.isFailure) {
      throw new HttpException(result.error.message, HttpStatus.BAD_REQUEST);
    }
    return { success: true, data: result.value };
  }

  @Post('sections')
  async createSection(@Body() body: any) {
    const result = await this.createSectionUseCase.execute(body);
    if (result.isFailure) {
      throw new HttpException(result.error.message, HttpStatus.BAD_REQUEST);
    }
    return { success: true, data: result.value };
  }

  @Put('sections/:id')
  async updateSection(@Param('id') id: string, @Body() body: any) {
    const result = await this.updateSectionUseCase.execute({
      ...body,
      id,
    });
    if (result.isFailure) {
      throw new HttpException(result.error.message, HttpStatus.BAD_REQUEST);
    }
    return { success: true, data: result.value };
  }

  @Delete('sections/:id')
  async deleteSection(@Param('id') id: string) {
    const result = await this.deleteSectionUseCase.execute(id);
    if (result.isFailure) {
      throw new HttpException(result.error.message, HttpStatus.BAD_REQUEST);
    }
    return { success: true };
  }

  @Patch('sections/reorder')
  async reorderSections(@Body() body: { orders: { id: string, order: number }[] }) {
    const result = await this.reorderSectionsUseCase.execute(body);
    if (result.isFailure) {
      throw new HttpException(result.error.message, HttpStatus.BAD_REQUEST);
    }
    return { success: true };
  }
}
