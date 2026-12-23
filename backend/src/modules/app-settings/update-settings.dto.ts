import { IsBoolean, IsIn, IsInt, IsOptional, Max, Min } from 'class-validator';
import { AppSettings, BACKUP_SCHEDULES, BackupSchedule, SYNC_SCHEDULES, SyncSchedule } from './app-settings';

export class UpdateSettingsDto implements Partial<AppSettings> {
  @IsOptional() @IsBoolean() allowSignup?: boolean;
  @IsOptional() @IsInt() @Min(1) @Max(90) sessionDays?: number;
  @IsOptional() @IsBoolean() movieSyncEnabled?: boolean;
  @IsOptional() @IsIn(SYNC_SCHEDULES) movieSyncSchedule?: SyncSchedule;
  @IsOptional() @IsBoolean() watchReminderEnabled?: boolean;
  @IsOptional() @IsBoolean() pushEnabled?: boolean;
  @IsOptional() @IsBoolean() newEpisodeAlerts?: boolean;
  @IsOptional() @IsIn(BACKUP_SCHEDULES) backupSchedule?: BackupSchedule;
  /** Telegram rejects files over 50 MB. */
  @IsOptional() @IsInt() @Min(5) @Max(49) backupChunkMb?: number;
}
