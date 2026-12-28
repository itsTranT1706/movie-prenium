import { Inject, Injectable, Logger } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import {
  APP_SETTINGS_REPOSITORY,
  AppSettings,
  AppSettingsRepositoryPort,
  DEFAULT_SETTINGS,
  SETTINGS_UPDATED,
} from '../../domain';

const CACHE_MS = 30_000;
const isKnown = (key: string): key is keyof AppSettings => key in DEFAULT_SETTINGS;

/** The settings an admin can change while the server runs. Other modules read them here. */
@Injectable()
export class AppSettingsService {
  private readonly logger = new Logger(AppSettingsService.name);
  private cache: { value: AppSettings; expiresAt: number } | null = null;

  constructor(
    @Inject(APP_SETTINGS_REPOSITORY) private readonly repository: AppSettingsRepositoryPort,
    private readonly events: EventEmitter2,
  ) {}

  /** Never throws: when the table cannot be read, the last known values (or the defaults) apply. */
  async get(): Promise<AppSettings> {
    if (this.cache && this.cache.expiresAt > Date.now()) return this.cache.value;
    try {
      return this.keep(await this.load());
    } catch (error) {
      const fallback = this.cache ? 'the last known values' : 'defaults';
      this.logger.warn(`Cannot read app_settings, using ${fallback}: ${(error as Error).message}`);
      return this.keep(this.cache?.value ?? DEFAULT_SETTINGS);
    }
  }

  async update(patch: Partial<AppSettings>, updatedBy?: string): Promise<AppSettings> {
    const known = Object.entries(patch).filter(([key, value]) => isKnown(key) && value !== undefined && value !== null);
    if (known.length) await this.repository.save(Object.fromEntries(known), updatedBy);
    const value = this.keep(await this.load());
    this.events.emit(SETTINGS_UPDATED, value);
    return value;
  }

  private keep(value: AppSettings): AppSettings {
    this.cache = { value, expiresAt: Date.now() + CACHE_MS };
    return value;
  }

  private async load(): Promise<AppSettings> {
    // A value of another type (edited by hand) must not reach the code that uses it.
    const usable = (await this.repository.findAll()).filter(
      ({ key, value }) => isKnown(key) && typeof value === typeof DEFAULT_SETTINGS[key],
    );
    return { ...DEFAULT_SETTINGS, ...Object.fromEntries(usable.map(({ key, value }) => [key, value])) };
  }
}
