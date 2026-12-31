import { Controller, Delete, Get, Param, Put, Query, UseGuards } from '@nestjs/common';
import type { AuthenticatedUser } from '@/shared/infrastructure/auth/authenticated-user';
import { CurrentUser } from '@/shared/infrastructure/auth/decorators';
import { TierGuard } from '@/shared/infrastructure/auth/guards';
import { GetScheduleUseCase, ScheduleQuery, SetReminderUseCase } from '../../application';

/** What comes out on which day ("Lịch chiếu"). */
@Controller('release-schedule')
@UseGuards(TierGuard)
export class ReleaseScheduleController {
  constructor(
    private readonly getSchedule: GetScheduleUseCase,
    private readonly setReminder: SetReminderUseCase,
  ) {}

  @Get()
  async list(@CurrentUser() { userId }: AuthenticatedUser, @Query() range: ScheduleQuery) {
    return { success: true, data: await this.getSchedule.execute(userId, range) };
  }

  @Put('reminders/:titleKey')
  async remind(@CurrentUser() { userId }: AuthenticatedUser, @Param('titleKey') titleKey: string) {
    await this.setReminder.execute(userId, titleKey, true);
    return { success: true };
  }

  @Delete('reminders/:titleKey')
  async forget(@CurrentUser() { userId }: AuthenticatedUser, @Param('titleKey') titleKey: string) {
    await this.setReminder.execute(userId, titleKey, false);
    return { success: true };
  }
}
