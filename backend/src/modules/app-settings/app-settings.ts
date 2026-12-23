export const SYNC_SCHEDULES = ['env', '15m', '1h', '6h', '1d'] as const;
export const BACKUP_SCHEDULES = ['off', 'daily', 'weekly'] as const;
export type SyncSchedule = (typeof SYNC_SCHEDULES)[number];
export type BackupSchedule = (typeof BACKUP_SCHEDULES)[number];

export interface AppSettings {
  allowSignup: boolean;
  /** Lifetime of a login (refresh token and "remember me" cookie). */
  sessionDays: number;
  /** Scheduled movie sync. ENABLE_CRON_JOBS must also be "true"; the env flag always wins. */
  movieSyncEnabled: boolean;
  /** "env" keeps the MOVIE_SYNC_CRON schedule. */
  movieSyncSchedule: SyncSchedule;
  watchReminderEnabled: boolean;
  pushEnabled: boolean;
  newEpisodeAlerts: boolean;
  backupSchedule: BackupSchedule;
  backupChunkMb: number;
}

/** What the system does with an empty app_settings table. */
export const DEFAULT_SETTINGS: AppSettings = {
  allowSignup: true,
  sessionDays: 30,
  movieSyncEnabled: true,
  movieSyncSchedule: 'env',
  watchReminderEnabled: true,
  pushEnabled: true,
  newEpisodeAlerts: true,
  backupSchedule: 'weekly',
  backupChunkMb: 45,
};

/** Emitted with the full AppSettings after a successful update. */
export const SETTINGS_UPDATED = 'app-settings.updated';
export const SCHEDULE_TIMEZONE = 'Asia/Ho_Chi_Minh';
