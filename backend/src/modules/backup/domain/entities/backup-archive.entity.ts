/** A dump of the database, compressed and encrypted. It exists on this server only until [discard]. */
export interface BackupArchive {
  name: string;
  size: number;
  /** The bytes from [start] up to, not including, [end]. */
  read(start: number, end: number): Promise<Buffer>;
  discard(): Promise<void>;
}
