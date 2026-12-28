import { Inject, Injectable, Logger } from '@nestjs/common';
import { AppSettingsService } from '@/modules/app-settings/application';
import {
  BACKUP_COURIER,
  BACKUP_LOG,
  BackupArchive,
  BackupCourierPort,
  BackupLogPort,
  DATABASE_DUMPER,
  DatabaseDumperPort,
} from '../../domain';

const MB = 1024 * 1024;
const FAILED = 'Sao lưu thất bại hoặc chưa cấu hình Telegram. Xem log server để biết chi tiết.';

/** Dumps the database, encrypts it and sends it off this server, in parts when it is large. */
@Injectable()
export class RunBackupUseCase {
  private readonly logger = new Logger(RunBackupUseCase.name);
  private running = false;

  constructor(
    @Inject(DATABASE_DUMPER) private readonly dumper: DatabaseDumperPort,
    @Inject(BACKUP_COURIER) private readonly courier: BackupCourierPort,
    @Inject(BACKUP_LOG) private readonly log: BackupLogPort,
    private readonly settings: AppSettingsService,
  ) {}

  /** Whether the backup was made and sent. [trigger] says who asked. */
  async execute(trigger: string): Promise<boolean> {
    if (this.running) return false;
    this.running = true;
    const startedAt = Date.now();
    const id = await this.log.start();
    try {
      await this.backUp(trigger);
      await this.log.finish(id, { durationMs: Date.now() - startedAt });
      return true;
    } catch (error) {
      this.logger.error(`Backup failed (${trigger}): ${(error as Error).message}`);
      await this.log.finish(id, { durationMs: Date.now() - startedAt, error: FAILED });
      return false;
    } finally {
      this.running = false;
    }
  }

  private async backUp(trigger: string): Promise<void> {
    if (!this.courier.isConfigured) throw new Error('TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID is not set');
    const partSize = (await this.settings.get()).backupChunkMb * MB;
    const name = `phephim_db_${new Date().toISOString().replace(/[:.]/g, '-')}.sql.gz.enc`;
    const archive = await this.dumper.dump(name);
    try {
      await this.send(archive, partSize, trigger);
      this.logger.log(`Sent ${name} (${(archive.size / MB).toFixed(2)} MB)`);
    } finally {
      await archive.discard();
    }
  }

  private async send(archive: BackupArchive, partSize: number, trigger: string): Promise<void> {
    const { name, size } = archive;
    const parts = Math.ceil(size / partSize);
    const about = [
      '📦 [PhePhim DB Backup]',
      `📌 Trigger: ${trigger}`,
      `📅 Date: ${new Date().toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}`,
      `💾 File: ${name} (${(size / MB).toFixed(2)} MB)`,
    ].join('\n');
    if (parts <= 1) {
      await this.courier.send({ name, data: await archive.read(0, size), caption: about });
      return;
    }
    for (let part = 1; part <= parts; part++) {
      const data = await archive.read((part - 1) * partSize, Math.min(part * partSize, size));
      const caption =
        part === 1
          ? `${about}\nPart 1 of ${parts}. To restore: cat ${name}.part* > ${name}`
          : `Part ${part} of ${parts}`;
      await this.courier.send({ name: `${name}.part${String(part).padStart(3, '0')}`, data, caption });
    }
  }
}
