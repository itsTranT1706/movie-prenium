import { Controller, Get, Query } from '@nestjs/common';
import { Roles } from '@/shared/infrastructure/auth/guards';
import {
  GetAnalyticsReportUseCase,
  GetHourlyViewsUseCase,
  GetOnlineAccountsUseCase,
  HourlyQuery,
  ReportQuery,
} from '../../application';

@Controller('admin/analytics')
@Roles('ADMIN')
export class AnalyticsController {
  constructor(
    private readonly getReport: GetAnalyticsReportUseCase,
    private readonly getHourly: GetHourlyViewsUseCase,
    private readonly getOnline: GetOnlineAccountsUseCase,
  ) {}

  @Get()
  async report(@Query() { range }: ReportQuery) {
    return { success: true, data: await this.getReport.execute(range) };
  }

  @Get('online')
  async online() {
    return { success: true, data: await this.getOnline.execute() };
  }

  @Get('hourly')
  async hourly(@Query() { date }: HourlyQuery) {
    return { success: true, data: await this.getHourly.execute(date) };
  }
}
