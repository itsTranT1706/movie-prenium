import { Inject, Injectable } from '@nestjs/common';
import {
  CMS_VIDEO,
  CmsPlayback,
  CmsVideoPort,
  PLAYBACK_RECORD_REPOSITORY,
  PlaybackRecordRepositoryPort,
  Viewer,
} from '../../domain';
import { ExclusiveSourceService, fromSource } from '../services/exclusive-source.service';
import { WatermarkService } from '../services/watermark.service';

/**
 * Hands out the playlist of a self-hosted video to a viewer the caller has already checked. Every hand-out carries the
 * account's watermark and is recorded, so a leaked copy leads back to who received it.
 */
@Injectable()
export class StreamExclusiveUseCase {
  constructor(
    @Inject(CMS_VIDEO) private readonly cms: CmsVideoPort,
    @Inject(PLAYBACK_RECORD_REPOSITORY) private readonly records: PlaybackRecordRepositoryPort,
    private readonly sources: ExclusiveSourceService,
    private readonly watermark: WatermarkService,
  ) {}

  async execute(slug: string, sourceId: string, viewer: Viewer): Promise<CmsPlayback & { watermark: string }> {
    const movieId = await this.sources.movieOfSource(slug, sourceId);
    const watermark = await this.watermark.codeFor(viewer.userId);
    const playback = await fromSource(this.cms.playback(sourceId));
    await this.records.add({ ...viewer, movieId, sourceId, kind: 'stream' });
    return { ...playback, watermark };
  }
}
