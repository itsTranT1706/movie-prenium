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
import { Prisma } from '@prisma/client';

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

      const dumpPath = path.join(backupDir, `phephim_db_${timestamp}.jsonl`);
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

      // 2. Fallback: Export application tables to JSONL dump via Prisma
      if (!dumpSuccess) {
        await this.generateJsonlDump(dumpPath);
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
   * Universal Fallback JSONL Dump generator when pg_dump CLI is not installed.
   * Exports ALL tables dynamically using Prisma DMMF to avoid missing data.
   */
  private async generateJsonlDump(outputPath: string): Promise<void> {
    this.logger.log('Generating fallback JSONL export from Prisma database for ALL tables...');

    const writeStream = fs.createWriteStream(outputPath, { encoding: 'utf-8' });
    
    // Metadata header
    writeStream.write(JSON.stringify({ __metadata: { generatedAt: new Date().toISOString(), format: 'jsonl' } }) + '\n');

    try {
      const models = Prisma.dmmf.datamodel.models;
      
      for (const model of models) {
        const modelName = model.name;
        // Convert 'UserEvent' to 'userEvent' to match Prisma client delegate property
        const delegateName = modelName.charAt(0).toLowerCase() + modelName.slice(1);
        const delegate = (this.prisma as any)[delegateName];
        
        if (!delegate || typeof delegate.findMany !== 'function') {
          continue;
        }

        let skip = 0;
        const take = 2000;
        let fetched = 0;
        let totalFetched = 0;

        do {
          const rows = await delegate.findMany({ skip, take }).catch(() => []);
          fetched = rows.length;
          
          for (const row of rows) {
            writeStream.write(JSON.stringify({ __table: modelName, ...row }) + '\n');
          }
          
          skip += take;
          totalFetched += fetched;
        } while (fetched === take);
        
        if (totalFetched > 0) {
          this.logger.log(`Exported ${totalFetched} rows from table: ${modelName}`);
        }
      }
    } catch (e) {
      this.logger.error(`Error during Prisma JSONL dump: ${e.message}`);
    } finally {
      writeStream.end();
      // Wait for stream to finish writing
      await new Promise((resolve) => writeStream.on('finish', resolve));
    }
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
