import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Cron, CronExpression, SchedulerRegistry } from '@nestjs/schedule';
import { OnEvent } from '@nestjs/event-emitter';
import { CronTime } from 'cron';
import { AppSettings, SCHEDULE_TIMEZONE, SETTINGS_UPDATED } from '@/modules/app-settings/app-settings';
import { AppSettingsService } from '@/modules/app-settings/app-settings.service';
import { PrismaService } from '@/shared/infrastructure/prisma/prisma.service';
import * as fs from 'fs';
import * as path from 'path';
import * as zlib from 'zlib';
import { execFile } from 'child_process';
import { createEncryptStream } from './backup-encryption';
import { promisify } from 'util';
import axios from 'axios';
import FormData = require('form-data');
import { pipeline } from 'stream/promises';

const execFileAsync = promisify(execFile);

/** Connection settings for pg_dump. Passed by environment: a failed command's error message repeats its arguments. */
function pgEnv(dbUrl: string): Record<string, string> {
  const url = new URL(dbUrl);
  return {
    PGHOST: url.hostname,
    PGPORT: url.port || '5432',
    PGUSER: decodeURIComponent(url.username),
    PGPASSWORD: decodeURIComponent(url.password),
    PGDATABASE: decodeURIComponent(url.pathname.slice(1)),
  };
}

const JOB_NAME = 'database-backup';
/** 07:00 in Vietnam is 00:00 UTC, the hour the weekly job has always used on the server. */
const SCHEDULES = { daily: '0 7 * * *', weekly: '0 7 * * 0' };

@Injectable()
export class TelegramBackupService implements OnApplicationBootstrap {
  private readonly logger = new Logger(TelegramBackupService.name);

  constructor(
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
    private readonly settings: AppSettingsService,
    private readonly scheduler: SchedulerRegistry,
  ) {}

  async onApplicationBootstrap() {
    this.applySchedule(await this.settings.get());
  }

  @OnEvent(SETTINGS_UPDATED)
  applySchedule({ backupSchedule }: AppSettings) {
    // "off" keeps the timer and is checked when it fires.
    const expression = SCHEDULES[backupSchedule === 'off' ? 'weekly' : backupSchedule];
    this.scheduler.getCronJob(JOB_NAME).setTime(new CronTime(expression, SCHEDULE_TIMEZONE));
  }

  @Cron(CronExpression.EVERY_WEEK, { name: JOB_NAME })
  async handleScheduledBackup() {
    if ((await this.settings.get()).backupSchedule === 'off') return;
    this.logger.log('Starting scheduled Telegram database backup...');
    await this.performBackup('Scheduled Backup');
  }

  /** Runs a backup and records it in cron_job_logs, where the admin screens read the last result. */
  async performBackup(triggerSource: string = 'Manual Trigger'): Promise<boolean> {
    const startedAt = Date.now();
    const log = await this.prisma.cronJobLog
      .create({ data: { jobName: 'DatabaseBackup', status: 'RUNNING' } })
      .catch(() => null);
    const success = await this.runBackup(triggerSource);
    if (log) {
      await this.prisma.cronJobLog
        .update({
          where: { id: log.id },
          data: {
            status: success ? 'SUCCESS' : 'FAILED',
            completedAt: new Date(),
            durationMs: Date.now() - startedAt,
            errorMessage: success ? null : 'Sao lưu thất bại hoặc chưa cấu hình Telegram. Xem log server để biết chi tiết.',
          },
        })
        .catch((e) => this.logger.warn(`Could not update the backup log: ${e.message}`));
    }
    return success;
  }

  /**
   * Perform database backup and upload to Telegram
   */
  private async runBackup(triggerSource: string): Promise<boolean> {
    const botToken =
      this.configService.get<string>('TELEGRAM_BOT_TOKEN') ||
      process.env.TELEGRAM_BOT_TOKEN;
    const chatId =
      this.configService.get<string>('TELEGRAM_CHAT_ID') ||
      process.env.TELEGRAM_CHAT_ID;
    const dbUrl =
      this.configService.get<string>('database.url') || process.env.DATABASE_URL;

    if (!botToken || !chatId) {
      this.logger.warn(
        `Telegram backup skipped (${triggerSource}): TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID not configured in environment variables.`,
      );
      return false;
    }

    // The dump holds password hashes and emails: it never leaves this server in the clear.
    const encryptionKey = process.env.BACKUP_ENCRYPTION_KEY;
    if (!encryptionKey) {
      this.logger.error(`Telegram backup NOT made (${triggerSource}): BACKUP_ENCRYPTION_KEY is not set.`);
      return false;
    }
    if (!dbUrl) {
      this.logger.error(`Telegram backup NOT made (${triggerSource}): DATABASE_URL is not set.`);
      return false;
    }

    let dumpPath: string | undefined;
    let gzPath: string | undefined;
    try {
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const backupDir = path.join(process.cwd(), 'data', 'backups');
      if (!fs.existsSync(backupDir)) {
        fs.mkdirSync(backupDir, { recursive: true });
      }

      dumpPath = path.join(backupDir, `phephim_db_${timestamp}.sql`);
      gzPath = `${dumpPath}.gz.enc`;

      // 2. Run pg_dump
      this.logger.log('Attempting pg_dump database export...');
      let dumpSuccess = false;
      try {
        const { stderr } = await execFileAsync(
          'pg_dump',
          // Live refresh tokens have no use in a backup: after a restore everyone signs in again.
          ['--no-owner', '--no-acl', '--exclude-table-data=public.refresh_tokens', '-f', dumpPath],
          { env: { ...process.env, ...pgEnv(dbUrl) } },
        );
        if (stderr) {
          this.logger.warn(`pg_dump stderr: ${stderr}`);
        }
        
        if (fs.existsSync(dumpPath) && fs.statSync(dumpPath).size > 0) {
          dumpSuccess = true;
        } else {
          throw new Error('pg_dump completed but output file is empty or missing.');
        }
      } catch (err: any) {
        this.logger.error(`pg_dump execution failed!`);
        this.logger.error(`Error message: ${err.message}`);
        if (err.stderr) {
          this.logger.error(`pg_dump stderr: ${err.stderr}`);
        }
        this.logger.error(`Ensure postgresql-client is installed in your Docker container and your database URL is correct.`);
        return false;
      }

      // 3. Compress to .gz using Streams (Prevents RAM overflow)
      const gzip = zlib.createGzip();
      const source = fs.createReadStream(dumpPath);
      const destination = fs.createWriteStream(gzPath);
      await pipeline(source, gzip, createEncryptStream(encryptionKey, destination), destination);

      // Clean up raw sql file
      if (fs.existsSync(dumpPath)) {
        fs.unlinkSync(dumpPath);
      }

      const stats = fs.statSync(gzPath);
      const sizeMB = (stats.size / (1024 * 1024)).toFixed(2);
      const fileName = path.basename(gzPath);

      this.logger.log(`Compressed backup file ready: ${fileName} (${sizeMB} MB). Uploading to Telegram...`);

      // 4. Upload to Telegram Bot API using Streams
      // 4. Upload to Telegram Bot API
      const { backupChunkMb } = await this.settings.get();
      const maxTelegramSize = backupChunkMb * 1024 * 1024;
      const stat = fs.statSync(gzPath);
      
      if (stat.size <= maxTelegramSize) {
        // Upload as single file
        const form = new FormData();
        form.append('chat_id', chatId);
        form.append(
          'caption',
          `📦 [PhePhim DB Backup]\n📌 Trigger: ${triggerSource}\n📅 Date: ${new Date().toLocaleString('vi-VN')}\n💾 File: ${fileName} (${sizeMB} MB)\n✅ Status: Backup Completed`,
        );
        form.append('document', fs.createReadStream(gzPath), {
          filename: path.basename(gzPath),
        });

        const response = await axios.post(
          `https://api.telegram.org/bot${botToken}/sendDocument`,
          form,
          {
            headers: form.getHeaders(),
            maxBodyLength: Infinity,
            maxContentLength: Infinity,
          },
        );
        this.logger.log('Database backup successfully sent to Telegram!');
      } else {
        // File is too large, need to split and upload
        this.logger.log(`File size is ${Math.round(stat.size / 1024 / 1024)}MB. Splitting into ${backupChunkMb}MB chunks...`);
        const totalParts = Math.ceil(stat.size / maxTelegramSize);
        
        for (let i = 0; i < totalParts; i++) {
          const start = i * maxTelegramSize;
          const end = Math.min(start + maxTelegramSize - 1, stat.size - 1);
          
          const partPath = `${gzPath}.part${(i + 1).toString().padStart(3, '0')}`;
          const partFilename = path.basename(partPath);
          
          // Extract chunk to a temporary file
          const chunkData = await this.readChunk(gzPath, start, end);
          fs.writeFileSync(partPath, chunkData);
          
          const form = new FormData();
          form.append('chat_id', chatId);
          form.append('document', fs.createReadStream(partPath), {
            filename: partFilename,
          });
          
          let caption = `Part ${i + 1} of ${totalParts}`;
          if (i === 0) {
            caption = `Database Backup (Too large, split into ${totalParts} parts).\nTo restore: cat ${path.basename(gzPath)}.part* > ${path.basename(gzPath)}`;
          }
          form.append('caption', caption);

          this.logger.log(`Uploading part ${i + 1}/${totalParts} (${Math.round(chunkData.length / 1024 / 1024)}MB)...`);
          await axios.post(
            `https://api.telegram.org/bot${botToken}/sendDocument`,
            form,
            {
              headers: form.getHeaders(),
              maxBodyLength: Infinity,
              maxContentLength: Infinity,
            },
          );
          
          // Clean up part
          fs.unlinkSync(partPath);
        }
        this.logger.log('All backup parts successfully sent to Telegram!');
      }

      // 5. Cleanup primary files
      if (fs.existsSync(dumpPath)) fs.unlinkSync(dumpPath);
      if (fs.existsSync(gzPath)) fs.unlinkSync(gzPath);
      
      // Clean up local gz file after 7 days retention
      this.cleanupOldBackups(backupDir, 7);

      return true;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        this.logger.error(`Telegram upload failed: ${error.response?.data?.description || error.message}`);
      } else {
        this.logger.error(`Error during Telegram database backup: ${error.message}`, error.stack);
      }
      return false;
    } finally {
      // A failed run must not leave a readable dump on the disk.
      for (const file of [dumpPath, gzPath]) if (file) fs.rmSync(file, { force: true });
    }
  }



  /**
   * Helper to read a chunk of a file
   */
  private readChunk(filePath: string, start: number, end: number): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      const stream = fs.createReadStream(filePath, { start, end });
      const chunks: Buffer[] = [];
      stream.on('data', (chunk) => chunks.push(Buffer.from(chunk)));
      stream.on('error', (err) => reject(err));
      stream.on('end', () => resolve(Buffer.concat(chunks)));
    });
  }

  /**
   * Remove backups older than retentionDays
   */
  private cleanupOldBackups(dir: string, retentionDays: number) {
    try {
      const files = fs.readdirSync(dir);
      const now = Date.now();
      const maxAge = retentionDays * 24 * 60 * 60 * 1000;

      files.forEach((file) => {
        const filePath = path.join(dir, file);
        const stat = fs.statSync(filePath);
        if (now - stat.mtimeMs > maxAge) {
          fs.unlinkSync(filePath);
        }
      });
    } catch (e) {
      this.logger.warn(`Failed to cleanup old backups: ${e.message}`);
    }
  }
}
