import { Module } from '@nestjs/common';
import { RunBackupUseCase } from '../application';
import { BACKUP_COURIER, BACKUP_LOG, DATABASE_DUMPER } from '../domain';
import { PgDatabaseDumper } from './adapters/pg-database-dumper';
import { PrismaBackupLog } from './adapters/prisma-backup-log';
import { TelegramCourier } from './adapters/telegram-courier';
import { BackupController } from './controllers/backup.controller';
import { BackupJob } from './jobs/backup.job';

@Module({
  controllers: [BackupController],
  providers: [
    RunBackupUseCase,
    BackupJob,
    { provide: DATABASE_DUMPER, useClass: PgDatabaseDumper },
    { provide: BACKUP_COURIER, useClass: TelegramCourier },
    { provide: BACKUP_LOG, useClass: PrismaBackupLog },
  ],
})
export class BackupModule {}
