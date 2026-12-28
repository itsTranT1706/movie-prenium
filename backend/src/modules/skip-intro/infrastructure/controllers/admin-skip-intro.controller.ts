import { Body, Controller, Delete, Get, Param, Patch, Post, Put, Query } from '@nestjs/common';
import { Result } from '@/shared/domain';
import { Roles } from '@/shared/infrastructure/auth/guards';
import {
  AdminSkipIntroDto,
  DeleteSkipIntroUseCase,
  DuplicateSkipIntroDto,
  DuplicateSkipIntroUseCase,
  GetSkipIntroListUseCase,
  ReviewSkipIntroUseCase,
  SaveSkipIntroUseCase,
  SkipIntrosQuery,
} from '../../application';

const answer = (result: Result<unknown>, message?: string) =>
  result.isFailure
    ? { success: false, error: result.error.message }
    : { success: true, ...(result.value !== undefined && { data: result.value }), ...(message && { message }) };

@Controller('admin/skip-intro')
@Roles('ADMIN')
export class AdminSkipIntroController {
  constructor(
    private readonly getList: GetSkipIntroListUseCase,
    private readonly review: ReviewSkipIntroUseCase,
    private readonly save: SaveSkipIntroUseCase,
    private readonly deleteEntry: DeleteSkipIntroUseCase,
    private readonly duplicateEntry: DuplicateSkipIntroUseCase,
  ) {}

  @Get()
  async list(@Query() query: SkipIntrosQuery) {
    return { success: true, data: await this.getList.execute(query) };
  }

  @Put()
  async upsert(@Body() dto: AdminSkipIntroDto) {
    return answer(await this.save.execute(dto));
  }

  @Patch(':id/approve')
  async approve(@Param('id') id: string) {
    return answer(await this.review.execute(id, 'APPROVED'), 'Đã duyệt đóng góp');
  }

  @Patch(':id/reject')
  async reject(@Param('id') id: string) {
    return answer(await this.review.execute(id, 'REJECTED'), 'Đã từ chối đóng góp');
  }

  @Delete(':id')
  async remove(@Param('id') id: string) {
    return answer(await this.deleteEntry.execute(id), 'Đã xóa');
  }

  @Post(':id/duplicate')
  async duplicate(@Param('id') id: string, @Body() dto: DuplicateSkipIntroDto) {
    return answer(await this.duplicateEntry.execute(id, dto), 'Đã sao chép đóng góp thành công');
  }
}
