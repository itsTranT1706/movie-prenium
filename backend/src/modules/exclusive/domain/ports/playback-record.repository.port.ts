import type { PlaybackRecord, RecordedPlayback } from '../entities/playback-record.entity';

export interface PlaybackRecordRepositoryPort {
  add(record: PlaybackRecord): Promise<void>;
  /** Newest first. */
  findByUser(userId: string, limit: number): Promise<RecordedPlayback[]>;
  deleteOlderThan(before: Date): Promise<void>;
}

export const PLAYBACK_RECORD_REPOSITORY = Symbol('PLAYBACK_RECORD_REPOSITORY');
