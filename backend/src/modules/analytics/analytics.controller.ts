import { BadRequestException, Controller, Get, Query } from '@nestjs/common';
import { Roles } from '@/shared/infrastructure/auth/guards';
import { ANALYTICS_RANGES, AnalyticsRange, AnalyticsService } from './analytics.service';
import { PresenceService } from './presence.service';

@Controller('admin/analytics')
@Roles('ADMIN')
export class AnalyticsController {
  constructor(
    private readonly analytics: AnalyticsService,
    private readonly presence: PresenceService,
  ) {}

  @Get()
  async report(@Query('range') range = '30') {
    const days = Number(range) as AnalyticsRange;
    if (!ANALYTICS_RANGES.includes(days)) throw new BadRequestException('range must be 7, 30 or 90');
    return { success: true, data: await this.analytics.getReport(days) };
  }

  @Get('online')
  async online() {
    return { success: true, data: await this.presence.getOnline() };
  }

  @Get('hourly')
  async hourly(@Query('date') date?: string) {
    if (date && (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(`${date}T00:00:00Z`)))) {
      throw new BadRequestException('date must be YYYY-MM-DD');
    }
    return { success: true, data: await this.analytics.getHourly(date) };
  }
}
