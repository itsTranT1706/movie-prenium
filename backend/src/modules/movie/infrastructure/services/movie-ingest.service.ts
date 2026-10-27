import { Injectable, Logger } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { MediaType } from '@prisma/client';
import { v4 as uuidv4 } from 'uuid';
import { PrismaService } from '@/shared/infrastructure/prisma';
import { ImageService } from '@/modules/image/image.service';
import { MovieSavedEvent } from '@/shared/domain/events/movie.events';
import { managedKindOf, sanitizeLogoPath } from '@/shared/infrastructure/cdn/cdn.util';
import { KKPhimMovieProvider } from '../adapters/kkphim-movie.provider';
import { TMDBMovieProvider } from '../adapters/tmdb-movie.provider';
import { MovieCastIngestService } from './movie-cast-ingest.service';
import { buildEnrichmentData, buildUpsertData } from './kkphim-upsert';

export interface IngestResult { id: string; created: boolean }

const TV_TYPES = ['series', 'hoathinh', 'tvshows'];

/**
 * The only writer of movie rows. For one KKPhim slug it fetches the full detail, re-hosts the images on our storage,
 * enriches from TMDB (logo, rating, cast) and writes every column in one place, so readers never need KKPhim or TMDB.
 * Already-complete movies are refreshed from the cheap KKPhim detail only; TMDB and image work is redone just for
 * what is still missing.
 */
@Injectable()
export class MovieIngestService {
  private readonly logger = new Logger(MovieIngestService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly kkphim: KKPhimMovieProvider,
    private readonly tmdb: TMDBMovieProvider,
    private readonly images: ImageService,
    private readonly cast: MovieCastIngestService,
    private readonly events: EventEmitter2,
  ) {}

  /** Returns null when KKPhim no longer has the movie. Throws on a database failure so the caller can retry later. */
  async ingest(slug: string): Promise<IngestResult | null> {
    const raw = await this.kkphim.getRawMovieDetail(slug);
    if (!raw) return null;

    const existing = await this.prisma.movie.findFirst({ where: { slug } });
    const mediaType = this.mediaTypeOf(raw);
    const tmdbId = raw.tmdb?.id ? String(raw.tmdb.id) : (existing?.externalId && /^\d+$/.test(existing.externalId) ? existing.externalId : null);

    const needImages = managedKindOf(existing?.posterUrl ?? '') !== 'poster' || managedKindOf(existing?.backdropUrl ?? '') !== 'backdrop';
    const needTmdb = !!tmdbId && (!existing?.syncedAt || !existing.logoUrl || !existing.castDetails || existing.rating == null);

    const [kkImages, tmdbData] = await Promise.all([
      needImages ? this.kkphim.getMovieImages(slug).catch(() => null) : null,
      needTmdb ? this.fetchTmdb(tmdbId!, mediaType, slug) : null,
    ]);

    const poster = await this.mainImage(existing?.posterUrl, kkImages?.posters[0], raw.poster_url, slug, 'poster');
    const backdrop = await this.mainImage(existing?.backdropUrl, kkImages?.backdrops[0], raw.thumb_url, slug, 'backdrop');

    const isComplete = raw.status === 'completed' || raw.status === 'complete' || /hoàn\s*tất|hoan\s*tat|full/i.test(raw.episode_current || '');
    const data: Record<string, unknown> = buildUpsertData(raw, existing, { posterUrl: poster, backdropUrl: backdrop, mediaType: mediaType as MediaType, isComplete });
    if (tmdbData) {
      const logo = await this.images.processExternalImageUrl(sanitizeLogoPath(tmdbData.logoUrl), slug, 'logo');
      // TMDB fills only what neither the stored row nor KKPhim's own record already has (its rating still wins).
      Object.assign(data, buildEnrichmentData({ ...(existing ?? {}), ...data } as any, {
        rating: tmdbData.rating, originalTitle: tmdbData.originalTitle, imdbId: tmdbData.imdbId,
        originalLanguage: tmdbData.originalLanguage, trailerUrl: tmdbData.trailerUrl,
        logoUrl: typeof logo === 'string' && managedKindOf(logo) === 'logo' ? logo : undefined,
      }));
    }

    const row = existing
      ? await this.prisma.movie.update({ where: { id: existing.id }, data: data as any })
      : await this.prisma.movie.create({ data: { id: uuidv4(), ...data } as any });

    const castDetails = tmdbId && needTmdb && !existing?.castDetails
      ? await this.cast.ingest(row.id, tmdbId, mediaType === 'TV' ? 'tv' : 'movie').catch((e) => {
          this.logger.warn(`Cast ingest failed for ${slug}: ${e.message}`);
          return [];
        })
      : [];
    await this.prisma.movie.update({
      where: { id: row.id },
      data: { syncedAt: new Date(), ...buildEnrichmentData(null, { castDetails }) } as any,
    });

    this.events.emit('movie.saved', new MovieSavedEvent(row.id, row.mediaType));
    return { id: row.id, created: !existing };
  }

  private mediaTypeOf(raw: { tmdb?: { type?: string | null }; type?: string }): 'MOVIE' | 'TV' {
    if (raw.tmdb?.type) return raw.tmdb.type === 'tv' ? 'TV' : 'MOVIE';
    return TV_TYPES.includes(raw.type ?? '') ? 'TV' : 'MOVIE';
  }

  private async fetchTmdb(tmdbId: string, mediaType: 'MOVIE' | 'TV', slug: string) {
    try {
      return mediaType === 'TV' ? await this.tmdb.getTVShowDetails(tmdbId) : await this.tmdb.getMovieDetails(tmdbId);
    } catch (e: any) {
      this.logger.warn(`TMDB enrichment failed for ${slug}: ${e.message}`);
      return null;
    }
  }

  /**
   * Our storage path for the main poster/backdrop: kept when already ours, else the picture re-hosted from the KKPhim
   * images API (TMDB) or the KKPhim CDN. When the re-host fails the KKPhim CDN link is used so the card is never blank;
   * a TMDB link is never stored.
   */
  private async mainImage(current: string | null | undefined, tmdbUrl: string | undefined, cdnUrl: string, slug: string,
    kind: 'poster' | 'backdrop'): Promise<string | null> {
    if (managedKindOf(current ?? '') === kind) return null;
    for (const url of [tmdbUrl, cdnUrl]) {
      if (!url) continue;
      const stored = await this.images.processExternalImageUrl(url, slug, kind);
      if (typeof stored === 'string' && managedKindOf(stored) === kind) return stored;
    }
    return cdnUrl?.startsWith('http') ? cdnUrl : null;
  }
}
