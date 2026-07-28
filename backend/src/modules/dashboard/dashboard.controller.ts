import { Controller, Get, UseGuards } from '@nestjs/common';
import { DashboardService } from './dashboard.service';
import { JwtAuthGuard } from '@/modules/auth/infrastructure/guards/jwt-auth.guard';
import { RolesGuard, Roles } from '@/shared/infrastructure/auth/guards';

@Controller('dashboard')
@UseGuards(JwtAuthGuard, RolesGuard)
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('overview')
  @Roles('ADMIN')
  async getOverviewStats() {
    const data = await this.dashboardService.getOverviewStats();
    return {
      success: true,
      data
    };
  }
}
