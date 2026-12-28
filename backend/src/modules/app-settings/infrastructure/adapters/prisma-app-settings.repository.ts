import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/shared/infrastructure/prisma';
import { AppSettings, AppSettingsRepositoryPort, BackupRun } from '../../domain';

@Injectable()
export class PrismaAppSettingsRepository implements AppSettingsRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  findAll(): Promise<{ key: string; value: unknown }[]> {
    return this.prisma.appSetting.findMany({ select: { key: true, value: true } });
  }

  async save(values: Partial<AppSettings>, updatedBy?: string): Promise<void> {
    await this.prisma.$transaction(
      Object.entries(values).map(([key, value]) =>
        this.prisma.appSetting.upsert({
          where: { key },
          create: { key, value, updatedBy },
          update: { value, updatedBy },
        }),
      ),
    );
  }

  findLastBackup(): Promise<BackupRun | null> {
    return this.prisma.cronJobLog.findFirst({
      where: { jobName: 'DatabaseBackup' },
      orderBy: { startedAt: 'desc' },
      select: { status: true, startedAt: true, errorMessage: true },
    });
  }
}
