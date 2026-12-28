import type { BackupArchive } from '../entities/backup-archive.entity';

export interface DatabaseDumperPort {
  /** Throws when the dump is not complete; nothing is left behind then. The dump is never on disk in the clear. */
  dump(name: string): Promise<BackupArchive>;
}

export const DATABASE_DUMPER = Symbol('DATABASE_DUMPER');
