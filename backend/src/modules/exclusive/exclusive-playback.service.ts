import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { PrismaService } from '@/shared/infrastructure/prisma';
import { CMS_VIDEO, CmsLicense, CmsMovie, CmsPlayback, CmsVideoPort } from './cms-video.port';
import { fromCms } from './cms-errors';
import { WatermarkService } from './watermark.service';

const KEEP_RECORDS_MS = 90 * 86400_000;

export interface Viewer { userId: string; ip?: string }

/** Hands out playback and download data of self-hosted videos to a user the controller has already checked. */
@Injectable()
export class ExclusivePlaybackService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(CMS_VIDEO) private readonly cms: CmsVideoPort,
    private readonly watermark: WatermarkService,
  ) {}

  async episodes(slug: string): Promise<{ episodes: CmsMovie['episodes'] }> {
    const link = await this.activeLink(slug);
    const movie = await fromCms(this.cms.getMovie(link.cmsMovieId));
    return { episodes: movie?.episodes ?? [] };
  }

  async playback(slug: string, sourceId: string, viewer: Viewer): Promise<CmsPlayback & { watermark: string | null }> {
    const movieId = await this.movieOfSource(slug, sourceId);
    const data = await fromCms(this.cms.playback(sourceId));
    if (!data) throw new NotFoundException();
    return this.handOut(data, movieId, sourceId, viewer, 'stream');
  }

  /** What the app needs to download: the playlist and, for DRM, a license that works offline for a few days. */
  async offline(slug: string, sourceId: string, viewer: Viewer) {
    const movieId = await this.movieOfSource(slug, sourceId);
    const data = await fromCms(this.cms.playback(sourceId));
    if (!data) throw new NotFoundException();
    let drm: (CmsLicense & { licenseDurationSec: number }) | null = null;
    if (data.protection === 'drm') {
      drm = await fromCms(this.cms.offlineLicense(sourceId));
      if (!drm) throw new NotFoundException();
    }
    return this.handOut({ ...data, drm }, movieId, sourceId, viewer, 'offline');
  }

  @Cron('45 3 * * *', { timeZone: 'Asia/Ho_Chi_Minh' })
  async deleteOldRecords(): Promise<void> {
    await this.prisma.exclusivePlayback.deleteMany({ where: { createdAt: { lt: new Date(Date.now() - KEEP_RECORDS_MS) } } });
  }

  private async handOut<T extends { protection: 'aes128' | 'drm' }>(data: T, movieId: string, sourceId: string, viewer: Viewer, kind: 'stream' | 'offline') {
    const watermark = data.protection === 'drm' ? await this.watermark.codeFor(viewer.userId) : null;
    await this.prisma.exclusivePlayback.create({ data: { userId: viewer.userId, movieId, sourceId, kind, ip: viewer.ip } });
    return { ...data, watermark };
  }

  private async activeLink(slug: string) {
    const link = await this.prisma.exclusiveMovie.findFirst({
      where: { isActive: true, movie: { slug } },
      select: { movieId: true, cmsMovieId: true },
    });
    if (!link) throw new NotFoundException();
    return link;
  }

  /** The source must belong to this very movie: otherwise any linked movie would open every video of the CMS. */
  private async movieOfSource(slug: string, sourceId: string): Promise<string> {
    const link = await this.activeLink(slug);
    const movie = await fromCms(this.cms.getMovie(link.cmsMovieId));
    if (!movie?.episodes.some((e) => e.sources.some((s) => s.id === sourceId))) throw new NotFoundException();
    return link.movieId;
  }
}
