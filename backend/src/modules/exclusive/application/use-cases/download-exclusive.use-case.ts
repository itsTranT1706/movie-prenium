import { Inject, Injectable } from '@nestjs/common';
import {
  CMS_VIDEO,
  CmsLicense,
  CmsPlayback,
  CmsVideoPort,
  PLAYBACK_RECORD_REPOSITORY,
  PlaybackRecordRepositoryPort,
  Viewer,
} from '../../domain';
import { ExclusiveSourceService, fromSource } from '../services/exclusive-source.service';
import { WatermarkService } from '../services/watermark.service';

/** How long a download may be watched. The CMS uses the same seven days for its DRM licenses. */
const OFFLINE_MS = 7 * 86_400_000;

export type ExclusiveDownload = Omit<CmsPlayback, 'drm'> & {
  drm: (CmsLicense & { licenseDurationSec: number }) | null;
  watermark: string;
  offlineExpiresAt: string;
};

/** What the app needs to download: the playlist, an end date and, for DRM, a license that works offline until then. */
@Injectable()
export class DownloadExclusiveUseCase {
  constructor(
    @Inject(CMS_VIDEO) private readonly cms: CmsVideoPort,
    @Inject(PLAYBACK_RECORD_REPOSITORY) private readonly records: PlaybackRecordRepositoryPort,
    private readonly sources: ExclusiveSourceService,
    private readonly watermark: WatermarkService,
  ) {}

  async execute(slug: string, sourceId: string, viewer: Viewer): Promise<ExclusiveDownload> {
    const movieId = await this.sources.movieOfSource(slug, sourceId);
    const watermark = await this.watermark.codeFor(viewer.userId);
    const playback = await fromSource(this.cms.playback(sourceId));
    const drm = playback.protection === 'drm' ? await fromSource(this.cms.offlineLicense(sourceId)) : null;
    const lasts = Math.min(OFFLINE_MS, (drm?.licenseDurationSec ?? Infinity) * 1000);
    await this.records.add({ ...viewer, movieId, sourceId, kind: 'offline' });
    return { ...playback, drm, watermark, offlineExpiresAt: new Date(Date.now() + lasts).toISOString() };
  }
}
