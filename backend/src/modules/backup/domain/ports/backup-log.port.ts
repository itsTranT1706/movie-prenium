/** The history of backups that the admin pages show. Never throws: a backup matters more than the note about it. */
export interface BackupLogPort {
  start(): Promise<string | null>;
  finish(id: string | null, result: { durationMs: number; error?: string }): Promise<void>;
}

export const BACKUP_LOG = Symbol('BACKUP_LOG');
