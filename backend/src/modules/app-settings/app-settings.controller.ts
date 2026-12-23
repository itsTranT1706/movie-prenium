import { Body, Controller, Get, Patch, Req } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '@/shared/infrastructure/prisma/prisma.service';
import { Roles } from '@/shared/infrastructure/auth/guards';
import { AppSettingsService } from './app-settings.service';
import { AppSettings } from './app-settings';
import { UpdateSettingsDto } from './update-settings.dto';

@Controller('admin/settings')
@Roles('ADMIN')
export class AppSettingsController {
  constructor(
    private readonly settings: AppSettingsService,
    private readonly config: ConfigService,
    private readonly prisma: PrismaService,
  ) {}

  @Get()
  async get() {
    return { success: true, data: await this.describe(await this.settings.get()) };
  }

  @Patch()
  async update(@Body() dto: UpdateSettingsDto, @Req() req: any) {
    return { success: true, data: await this.describe(await this.settings.update(dto, req.user?.userId)) };
  }

  /** The settings plus read-only facts the screen needs to explain them. */
  private async describe(settings: AppSettings) {
    const lastBackup = await this.prisma.cronJobLog.findFirst({
      where: { jobName: 'DatabaseBackup' },
      orderBy: { startedAt: 'desc' },
      select: { status: true, startedAt: true, errorMessage: true },
    });
    return {
      settings,
      status: {
        cronEnvEnabled: this.config.get<string>('ENABLE_CRON_JOBS') === 'true',
        movieSyncCronEnv: process.env.MOVIE_SYNC_CRON || '*/15 * * * *',
        pushConfigured: !!this.config.get<string>('FIREBASE_SERVICE_ACCOUNT'),
        // The backup job refuses to run without an encryption key.
        telegramConfigured: ['TELEGRAM_BOT_TOKEN', 'TELEGRAM_CHAT_ID', 'BACKUP_ENCRYPTION_KEY'].every((key) => !!this.config.get<string>(key)),
        lastBackup,
      },
    };
  }
}
