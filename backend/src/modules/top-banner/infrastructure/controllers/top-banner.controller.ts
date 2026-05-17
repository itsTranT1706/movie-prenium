import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  UseGuards,
} from '@nestjs/common';
import {
  GetTopBannersUseCase,
  CreateTopBannerUseCase,
  UpdateTopBannerUseCase,
  DeleteTopBannerUseCase,
  ReorderTopBannersUseCase,
  RefreshTopBannerUseCase,
} from '../../application';
import { RolesGuard, Roles } from '@/modules/auth/infrastructure/guards';
import { Public } from '@/modules/auth/infrastructure/decorators/public.decorator';

@Controller('top-banners')
export class TopBannerController {
  constructor(
    private readonly getTopBannersUseCase: GetTopBannersUseCase,
    private readonly createTopBannerUseCase: CreateTopBannerUseCase,
    private readonly updateTopBannerUseCase: UpdateTopBannerUseCase,
    private readonly deleteTopBannerUseCase: DeleteTopBannerUseCase,
    private readonly reorderTopBannersUseCase: ReorderTopBannersUseCase,
    private readonly refreshTopBannerUseCase: RefreshTopBannerUseCase,
  ) {}

  // Admin: Reorder banners
  @Post('reorder')
  @UseGuards(RolesGuard)
  @Roles('ADMIN')
  async reorderBanners(@Body() body: { ids: string[] }) {
    const result = await this.reorderTopBannersUseCase.execute(body);

    if (result.isFailure) {
      return { success: false, error: result.error?.message };
    }

    return {
      success: true,
      message: 'Top banners reordered successfully',
    };
  }

  // Public: Get all active banners
  @Public()
  @Get()
  async getTopBanners() {
    const result = await this.getTopBannersUseCase.execute({
      activeOnly: true,
    });

    if (result.isFailure) {
      return { success: false, error: result.error?.message };
    }

    return {
      success: true,
      data: result.value,
    };
  }

  // Admin: Get all banners (including inactive)
  @Get('admin')
  @UseGuards(RolesGuard)
  @Roles('ADMIN')
  async getAllBanners() {
    const result = await this.getTopBannersUseCase.execute({
      activeOnly: false,
    });

    if (result.isFailure) {
      return { success: false, error: result.error?.message };
    }

    return {
      success: true,
      data: result.value,
    };
  }

  // Admin: Create new banner
  @Post()
  @UseGuards(RolesGuard)
  @Roles('ADMIN')
  async createBanner(@Body() body: any) {
    const result = await this.createTopBannerUseCase.execute(body);

    if (result.isFailure) {
      return { success: false, error: result.error?.message };
    }

    return {
      success: true,
      data: result.value,
      message: 'Top banner created successfully',
    };
  }

  // Admin: Update banner
  @Put(':id')
  @UseGuards(RolesGuard)
  @Roles('ADMIN')
  async updateBanner(@Param('id') id: string, @Body() body: any) {
    const result = await this.updateTopBannerUseCase.execute({ id, ...body });

    if (result.isFailure) {
      return { success: false, error: result.error?.message };
    }

    return {
      success: true,
      data: result.value,
      message: 'Top banner updated successfully',
    };
  }

  // Admin: Delete banner
  @Delete(':id')
  @UseGuards(RolesGuard)
  @Roles('ADMIN')
  async deleteBanner(@Param('id') id: string) {
    const result = await this.deleteTopBannerUseCase.execute({ id });

    if (result.isFailure) {
      return { success: false, error: result.error?.message };
    }

    return {
      success: true,
      message: 'Top banner deleted successfully',
    };
  }

  // Admin: Refresh a single banner's metadata from KKPhim
  @Post(':id/refresh')
  @UseGuards(RolesGuard)
  @Roles('ADMIN')
  async refreshBanner(@Param('id') id: string) {
    const result = await this.refreshTopBannerUseCase.execute(id);

    if (result.isFailure) {
      return { success: false, error: result.error?.message };
    }

    return {
      success: true,
      data: result.value,
      message: 'Banner metadata refreshed from source successfully',
    };
  }
}
