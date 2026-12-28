import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '@/shared/infrastructure/prisma';
import { BackupLogPort } from '../../domain';

@Injectable()
export class PrismaBackupLog implements BackupLogPort {
  private readonly logger = new Logger(PrismaBackupLog.name);

  constructor(private readonly prisma: PrismaService) {}

  async start(): Promise<string | null> {
    const data = { jobName: 'DatabaseBackup', status: 'RUNNING' };
    return this.prisma.cronJobLog.create({ data, select: { id: true } }).then(({ id }) => id, this.warn);
  }

  async finish(id: string | null, { durationMs, error }: { durationMs: number; error?: string }): Promise<void> {
    if (!id) return;
    const status = error ? 'FAILED' : 'SUCCESS';
    const data = { status, completedAt: new Date(), durationMs, errorMessage: error ?? null };
    await this.prisma.cronJobLog.update({ where: { id }, data, select: { id: true } }).catch(this.warn);
  }

  private readonly warn = (error: Error): null => {
    this.logger.warn(`Could not write the backup log: ${error.message}`);
    return null;
  };
}
