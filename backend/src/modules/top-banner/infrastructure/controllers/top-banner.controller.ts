import { Body, Controller, Delete, Get, Param, Post, Put, UseGuards } from '@nestjs/common';
import { Result } from '@/shared/domain';
import { IdsDto } from '@/shared/dto/order.dto';
import { Roles, TierGuard } from '@/shared/infrastructure/auth/guards';
import {
  CreateTopBannerDto,
  CreateTopBannerUseCase,
  DeleteTopBannerUseCase,
  GetTopBannersUseCase,
  RefreshTopBannerUseCase,
  ReorderTopBannersUseCase,
  UpdateTopBannerDto,
  UpdateTopBannerUseCase,
} from '../../application';

const answer = (result: Result<unknown>, message: string) =>
  result.isFailure
    ? { success: false, error: result.error.message }
    : { success: true, ...(result.value !== undefined && { data: result.value }), message };

@Controller('top-banners')
export class TopBannerController {
  constructor(
    private readonly getBanners: GetTopBannersUseCase,
    private readonly createBanner: CreateTopBannerUseCase,
    private readonly updateBanner: UpdateTopBannerUseCase,
    private readonly deleteBanner: DeleteTopBannerUseCase,
    private readonly reorderBanners: ReorderTopBannersUseCase,
    private readonly refreshBanner: RefreshTopBannerUseCase,
  ) {}

  @UseGuards(TierGuard)
  @Get()
  async list() {
    return { success: true, data: await this.getBanners.execute({ visibleOnly: true }) };
  }

  @Get('admin')
  @Roles('ADMIN')
  async listAll() {
    return { success: true, data: await this.getBanners.execute({ visibleOnly: false }) };
  }

  @Post()
  @Roles('ADMIN')
  async create(@Body() dto: CreateTopBannerDto) {
    return answer(await this.createBanner.execute(dto), 'Top banner created successfully');
  }

  @Post('reorder')
  @Roles('ADMIN')
  async reorder(@Body() { ids }: IdsDto) {
    await this.reorderBanners.execute(ids);
    return { success: true, message: 'Top banners reordered successfully' };
  }

  @Put(':id')
  @Roles('ADMIN')
  async update(@Param('id') id: string, @Body() dto: UpdateTopBannerDto) {
    return answer(await this.updateBanner.execute(id, dto), 'Top banner updated successfully');
  }

  @Delete(':id')
  @Roles('ADMIN')
  async remove(@Param('id') id: string) {
    return answer(await this.deleteBanner.execute(id), 'Top banner deleted successfully');
  }

  @Post(':id/refresh')
  @Roles('ADMIN')
  async refresh(@Param('id') id: string) {
    return answer(await this.refreshBanner.execute(id), 'Banner metadata refreshed from source successfully');
  }
}
