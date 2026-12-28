/** Takes a backup off this server. */
export interface BackupCourierPort {
  readonly isConfigured: boolean;
  send(file: { name: string; data: Buffer; caption: string }): Promise<void>;
}

export const BACKUP_COURIER = Symbol('BACKUP_COURIER');
