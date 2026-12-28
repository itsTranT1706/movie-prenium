import { Controller, Get } from '@nestjs/common';
import { Roles } from '@/shared/infrastructure/auth/guards';
import { GetOverviewUseCase } from '../../application';

@Controller('dashboard')
@Roles('ADMIN')
export class DashboardController {
  constructor(private readonly getOverview: GetOverviewUseCase) {}

  @Get('overview')
  async overview() {
    return { success: true, data: await this.getOverview.execute() };
  }
}
