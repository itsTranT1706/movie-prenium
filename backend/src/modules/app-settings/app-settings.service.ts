import { Injectable, Logger } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { PrismaService } from '@/shared/infrastructure/prisma/prisma.service';
import { AppSettings, DEFAULT_SETTINGS, SETTINGS_UPDATED } from './app-settings';

const CACHE_MS = 30_000;

@Injectable()
export class AppSettingsService {
  private readonly logger = new Logger(AppSettingsService.name);
  private cache: { value: AppSettings; expiresAt: number } | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly events: EventEmitter2,
  ) {}

  /** Never throws: when the table cannot be read, the last known values (or the defaults) apply. */
  async get(): Promise<AppSettings> {
    if (this.cache && this.cache.expiresAt > Date.now()) return this.cache.value;
    let value: AppSettings;
    try {
      value = await this.load();
    } catch (error: any) {
      this.logger.warn(`Cannot read app_settings, using ${this.cache ? 'the last known values' : 'defaults'}: ${error.message}`);
      value = this.cache?.value ?? DEFAULT_SETTINGS;
    }
    this.cache = { value, expiresAt: Date.now() + CACHE_MS };
    return value;
  }

  async update(patch: Partial<AppSettings>, updatedBy?: string): Promise<AppSettings> {
    const entries = Object.entries(patch).filter(([key, value]) => key in DEFAULT_SETTINGS && value !== undefined && value !== null);
    if (entries.length > 0) {
      await this.prisma.$transaction(
        entries.map(([key, value]) =>
          this.prisma.appSetting.upsert({
            where: { key },
            create: { key, value: value as any, updatedBy },
            update: { value: value as any, updatedBy },
          }),
        ),
      );
    }
    const value = await this.load();
    this.cache = { value, expiresAt: Date.now() + CACHE_MS };
    this.events.emit(SETTINGS_UPDATED, value);
    return value;
  }

  private async load(): Promise<AppSettings> {
    const rows = await this.prisma.appSetting.findMany();
    const stored: Record<string, unknown> = {};
    for (const row of rows) {
      // A value of another type (edited by hand) must not reach the code that uses it.
      if (row.key in DEFAULT_SETTINGS && typeof row.value === typeof DEFAULT_SETTINGS[row.key as keyof AppSettings]) {
        stored[row.key] = row.value;
      }
    }
    return { ...DEFAULT_SETTINGS, ...stored } as AppSettings;
  }
}
