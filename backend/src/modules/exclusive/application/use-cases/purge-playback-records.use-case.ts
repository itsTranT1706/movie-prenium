import { Inject, Injectable } from '@nestjs/common';
import { PLAYBACK_RECORD_REPOSITORY, PlaybackRecordRepositoryPort } from '../../domain';

const KEEP_MS = 90 * 86_400_000;

/** Records name people and addresses, so they are not kept longer than an investigation needs. */
@Injectable()
export class PurgePlaybackRecordsUseCase {
  constructor(@Inject(PLAYBACK_RECORD_REPOSITORY) private readonly records: PlaybackRecordRepositoryPort) {}

  execute(now = Date.now()): Promise<void> {
    return this.records.deleteOlderThan(new Date(now - KEEP_MS));
  }
}
