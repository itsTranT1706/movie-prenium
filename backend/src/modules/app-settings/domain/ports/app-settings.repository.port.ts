import type { AppSettings } from '../entities/app-settings.entity';

export interface BackupRun {
  status: string;
  startedAt: Date;
  errorMessage: string | null;
}

export interface AppSettingsRepositoryPort {
  /** What is stored, as it is: keys may be unknown and values of the wrong type when somebody edited them by hand. */
  findAll(): Promise<{ key: string; value: unknown }[]>;
  save(values: Partial<AppSettings>, updatedBy?: string): Promise<void>;
  findLastBackup(): Promise<BackupRun | null>;
}

export const APP_SETTINGS_REPOSITORY = Symbol('APP_SETTINGS_REPOSITORY');
