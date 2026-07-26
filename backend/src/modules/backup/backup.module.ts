import { Module } from '@nestjs/common';
import { TelegramBackupService } from './telegram-backup.service';
import { BackupController } from './backup.controller';

@Module({
  controllers: [BackupController],
  providers: [TelegramBackupService],
  exports: [TelegramBackupService],
})
export class BackupModule {}
