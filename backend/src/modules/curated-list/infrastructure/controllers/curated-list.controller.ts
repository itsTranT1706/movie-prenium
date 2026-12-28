import { Body, Controller, Delete, Get, Param, Patch, Post, Put, Query, UseGuards } from '@nestjs/common';
import { ReorderDto } from '@/shared/dto/order.dto';
import { Roles, TierGuard } from '@/shared/infrastructure/auth/guards';
import {
  CreateCuratedListDto,
  CreateCuratedListUseCase,
  DeleteCuratedListUseCase,
  GetCuratedListsUseCase,
  ReorderCuratedListsUseCase,
  UpdateCuratedListDto,
  UpdateCuratedListUseCase,
} from '../../application';

/** The rows of the home page and their order. */
@Controller('curated-lists')
export class CuratedListController {
  constructor(
    private readonly getLists: GetCuratedListsUseCase,
    private readonly createList: CreateCuratedListUseCase,
    private readonly updateList: UpdateCuratedListUseCase,
    private readonly deleteList: DeleteCuratedListUseCase,
    private readonly reorderLists: ReorderCuratedListsUseCase,
  ) {}

  @UseGuards(TierGuard)
  @Get()
  async list(@Query('activeOnly') activeOnly?: string) {
    return { success: true, data: await this.getLists.execute(activeOnly !== 'false') };
  }

  @Get('admin')
  @Roles('ADMIN')
  async listAll() {
    return { success: true, data: await this.getLists.execute(false) };
  }

  @Post()
  @Roles('ADMIN')
  async create(@Body() dto: CreateCuratedListDto) {
    const result = await this.createList.execute(dto);
    return result.isFailure ? { success: false, error: result.error.message } : { success: true, data: result.value };
  }

  @Put('reorder')
  @Roles('ADMIN')
  async reorder(@Body() { updates }: ReorderDto) {
    await this.reorderLists.execute(updates);
    return { success: true, message: 'Reordered successfully' };
  }

  @Patch(':id')
  @Roles('ADMIN')
  async update(@Param('id') id: string, @Body() dto: UpdateCuratedListDto) {
    return { success: true, data: await this.updateList.execute(id, dto) };
  }

  @Delete(':id')
  @Roles('ADMIN')
  async remove(@Param('id') id: string) {
    await this.deleteList.execute(id);
    return { success: true, message: 'Deleted successfully' };
  }
}
