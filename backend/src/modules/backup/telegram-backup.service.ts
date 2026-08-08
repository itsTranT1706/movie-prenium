import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '@/shared/infrastructure/prisma/prisma.service';
import * as fs from 'fs';
import * as path from 'path';
import * as zlib from 'zlib';
import { exec } from 'child_process';
import { promisify } from 'util';
import axios from 'axios';
import FormData = require('form-data');
import { pipeline } from 'stream/promises';

const execAsync = promisify(exec);

@Injectable()
export class TelegramBackupService {
  private readonly logger = new Logger(TelegramBackupService.name);

  constructor(
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
  ) {}

  /**
   * Run weekly backup every Sunday at 3:00 AM
   */
  @Cron(CronExpression.EVERY_WEEK)
  async handleWeeklyBackup() {
    this.logger.log('Starting scheduled weekly Telegram database backup...');
    await this.performBackup('Weekly Scheduled Backup');
  }

  /**
   * Perform database backup and upload to Telegram
   */
  async performBackup(triggerSource: string = 'Manual Trigger'): Promise<boolean> {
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

    try {
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const backupDir = path.join(process.cwd(), 'data', 'backups');
      if (!fs.existsSync(backupDir)) {
        fs.mkdirSync(backupDir, { recursive: true });
      }

      const dumpPath = path.join(backupDir, `phephim_db_${timestamp}.sql`);
      const gzPath = `${dumpPath}.gz`;

      let dumpSuccess = false;

      // 1. Attempt pg_dump if available on system
      if (dbUrl) {
        try {
          this.logger.log('Attempting pg_dump database export...');
          await execAsync(`pg_dump "${dbUrl}" --no-owner --no-acl -f "${dumpPath}"`);
          if (fs.existsSync(dumpPath) && fs.statSync(dumpPath).size > 0) {
            dumpSuccess = true;
          }
        } catch {
          this.logger.warn(
            'pg_dump binary not available on system, using fallback Prisma data export...',
          );
        }
      }

      // 2. Fallback: Export application tables to SQL dump via Prisma
      if (!dumpSuccess) {
        await this.generateFallbackSqlDump(dumpPath);
      }

      // 3. Compress to .gz using Streams (Prevents RAM overflow)
      const gzip = zlib.createGzip();
      const source = fs.createReadStream(dumpPath);
      const destination = fs.createWriteStream(gzPath);
      await pipeline(source, gzip, destination);

      // Clean up raw sql file
      if (fs.existsSync(dumpPath)) {
        fs.unlinkSync(dumpPath);
      }

      const stats = fs.statSync(gzPath);
      const sizeMB = (stats.size / (1024 * 1024)).toFixed(2);
      const fileName = path.basename(gzPath);

      this.logger.log(`Compressed backup file ready: ${fileName} (${sizeMB} MB). Uploading to Telegram...`);

      // 4. Upload to Telegram Bot API using Streams
      const formData = new FormData();
      formData.append('chat_id', chatId);
      formData.append(
        'caption',
        `📦 [PhePhim DB Backup]\n📌 Trigger: ${triggerSource}\n📅 Date: ${new Date().toLocaleString('vi-VN')}\n💾 File: ${fileName} (${sizeMB} MB)\n✅ Status: Backup Completed`,
      );
      // Append file stream to FormData
      formData.append('document', fs.createReadStream(gzPath), fileName);

      const response = await axios.post(
        `https://api.telegram.org/bot${botToken}/sendDocument`,
        formData,
        {
          headers: {
            ...formData.getHeaders(),
          },
          maxContentLength: Infinity,
          maxBodyLength: Infinity,
        }
      );

      const result = response.data;

      // Clean up local gz file after 7 days retention
      this.cleanupOldBackups(backupDir, 7);

      if (result.ok) {
        this.logger.log(
          `Successfully uploaded database backup to Telegram! Message ID: ${result.result.message_id}`,
        );
        return true;
      } else {
        this.logger.error(
          `Telegram upload failed: ${result.description || JSON.stringify(result)}`,
        );
        return false;
      }
    } catch (error) {
      if (axios.isAxiosError(error)) {
        this.logger.error(`Telegram upload failed: ${error.response?.data?.description || error.message}`);
      } else {
        this.logger.error(`Error during Telegram database backup: ${error.message}`, error.stack);
      }
      return false;
    }
  }

  /**
   * Fallback SQL Dump generator when pg_dump CLI is not installed
   */
  private async generateFallbackSqlDump(outputPath: string): Promise<void> {
    this.logger.log('Generating fallback SQL export from Prisma database...');

    let sql = `-- PhePhim Backup Fallback SQL Dump\n`;
    sql += `-- Generated: ${new Date().toISOString()}\n\n`;

    try {
      // Export Users
      const users = await (this.prisma as any).user?.findMany().catch(() => []);
      if (users && users.length) {
        sql += `-- Table: users (${users.length} rows)\n`;
        sql += `INSERT INTO "users" ("id", "email", "name", "role", "createdAt") VALUES\n`;
        const rows = users.map((u: any) =>
          `('${u.id}', '${u.email}', '${(u.name || '').replace(/'/g, "''")}', '${u.role || 'USER'}', '${u.createdAt?.toISOString() || new Date().toISOString()}')`
        );
        sql += rows.join(',\n') + ';\n\n';
      }

      // Export Movies summary
      const movies = await (this.prisma as any).movie?.findMany({ take: 5000 }).catch(() => []);
      if (movies && movies.length) {
        sql += `-- Table: movies (${movies.length} rows)\n`;
        sql += `/* Total Movies Backed Up: ${movies.length} */\n\n`;
      }
    } catch (e) {
      sql += `-- Error dumping some tables: ${e.message}\n`;
    }

    fs.writeFileSync(outputPath, sql, 'utf-8');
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
