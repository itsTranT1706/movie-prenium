import { Controller, Post, UseGuards } from '@nestjs/common';
import { TelegramBackupService } from './telegram-backup.service';
import { JwtAuthGuard } from '../auth/infrastructure/guards/jwt-auth.guard';
import { Roles, RolesGuard } from '@/shared/infrastructure/auth/guards';

@Controller('backup')
export class BackupController {
  constructor(private readonly backupService: TelegramBackupService) {}

  @Post('telegram')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  async triggerManualBackup() {
    const success = await this.backupService.performBackup('Admin API Manual Trigger');
    return {
      success,
      message: success
        ? 'Manual database backup completed and sent to Telegram successfully!'
        : 'Backup process failed or Telegram credentials not configured.',
    };
  }
}
