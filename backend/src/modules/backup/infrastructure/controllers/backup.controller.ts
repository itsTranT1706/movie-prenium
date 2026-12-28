import { Controller, Post } from '@nestjs/common';
import { Roles } from '@/shared/infrastructure/auth/guards';
import { RunBackupUseCase } from '../../application';

@Controller('backup')
@Roles('ADMIN')
export class BackupController {
  constructor(private readonly runBackup: RunBackupUseCase) {}

  @Post('telegram')
  async run() {
    const success = await this.runBackup.execute('Admin API Manual Trigger');
    return {
      success,
      message: success
        ? 'Manual database backup completed and sent to Telegram successfully!'
        : 'Backup process failed or Telegram credentials not configured.',
    };
  }
}
