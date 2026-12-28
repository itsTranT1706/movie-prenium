import { Body, Controller, Get, Patch } from '@nestjs/common';
import type { AuthenticatedUser } from '@/shared/infrastructure/auth/authenticated-user';
import { CurrentUser } from '@/shared/infrastructure/auth/decorators';
import { Roles } from '@/shared/infrastructure/auth/guards';
import { AppSettingsService, DescribeSettingsUseCase, UpdateSettingsDto } from '../../application';

@Controller('admin/settings')
@Roles('ADMIN')
export class AppSettingsController {
  constructor(
    private readonly settings: AppSettingsService,
    private readonly describe: DescribeSettingsUseCase,
  ) {}

  @Get()
  async get() {
    return { success: true, data: await this.describe.execute(await this.settings.get()) };
  }

  @Patch()
  async update(@CurrentUser() { userId }: AuthenticatedUser, @Body() dto: UpdateSettingsDto) {
    return { success: true, data: await this.describe.execute(await this.settings.update(dto, userId)) };
  }
}
