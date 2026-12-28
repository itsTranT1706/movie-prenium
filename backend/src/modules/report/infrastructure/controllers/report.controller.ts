import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import type { AuthenticatedUser } from '@/shared/infrastructure/auth/authenticated-user';
import { CurrentUser } from '@/shared/infrastructure/auth/decorators';
import { Roles } from '@/shared/infrastructure/auth/guards';
import { UserRateLimit } from '@/shared/infrastructure/rate-limit';
import {
  CreateReportDto,
  CreateReportUseCase,
  DeleteReportUseCase,
  GetReportsUseCase,
  ReportsQuery,
  UpdateReportStatusDto,
  UpdateReportStatusUseCase,
} from '../../application';

@Controller('reports')
export class ReportController {
  constructor(
    private readonly createReport: CreateReportUseCase,
    private readonly getReports: GetReportsUseCase,
    private readonly updateStatus: UpdateReportStatusUseCase,
    private readonly deleteReport: DeleteReportUseCase,
  ) {}

  @Post()
  @UserRateLimit('report', { limit: 10, windowSec: 600 })
  create(@CurrentUser() { userId }: AuthenticatedUser, @Body() dto: CreateReportDto) {
    return this.createReport.execute(userId, dto);
  }

  @Get()
  @Roles('ADMIN')
  list(@Query() { skip, take }: ReportsQuery) {
    return this.getReports.execute(skip, take);
  }

  @Patch(':id/status')
  @Roles('ADMIN')
  setStatus(@Param('id') id: string, @Body() { status }: UpdateReportStatusDto) {
    return this.updateStatus.execute(id, status);
  }

  @Delete(':id')
  @Roles('ADMIN')
  remove(@Param('id') id: string) {
    return this.deleteReport.execute(id);
  }
}
