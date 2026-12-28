import { Inject, Injectable, Logger } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { ImageService } from '@/modules/image/application';
import { MOVIE_SAVED, MovieSavedEvent } from '@/shared/domain/events/movie.events';
import { managedKindOf, sanitizeLogoPath } from '@/shared/utils/image-path';
import { mapWithConcurrency } from '@/shared/utils/map-with-concurrency';
import {
  CastMember,
  Enrichment,
  MOVIE_CATALOG_WRITER,
  MOVIE_ENRICHER,
  MOVIE_SOURCE,
  MovieCatalogWriterPort,
  MovieEnricherPort,
  MovieSourcePort,
  applyEnrichment,
  mergeMovieRecord,
  MovieIngestPort,
} from '../../domain';

export interface IngestResult {
  id: string;
  created: boolean;
}

/** Max concurrent actor photo re-hosts. */
const PHOTO_CONCURRENCY = 4;

/**
 * The pipeline that fills the catalog. For one slug it asks the source for the full detail, re-hosts the pictures on our
 * storage, enriches from the metadata provider (logo, rating, cast), merges with what is stored and writes the result
 * through the catalog writer, so readers never need KKPhim or TMDB. Already-complete movies are refreshed from the cheap
 * source detail only; enrichment and picture work is redone just for what is still missing.
 */
@Injectable()
export class MovieIngestService implements MovieIngestPort {
  private readonly logger = new Logger(MovieIngestService.name);

  constructor(
    @Inject(MOVIE_SOURCE) private readonly source: MovieSourcePort,
    @Inject(MOVIE_ENRICHER) private readonly enricher: MovieEnricherPort,
    @Inject(MOVIE_CATALOG_WRITER) private readonly writer: MovieCatalogWriterPort,
    private readonly images: ImageService,
    private readonly events: EventEmitter2,
  ) {}

  /** Returns null when the source no longer has the movie. Throws on a store failure so the caller can retry later. */
  async ingest(slug: string): Promise<IngestResult | null> {
    const existing = await this.writer.findBySlug(slug);
    const needImages =
      managedKindOf(existing?.posterUrl ?? '') !== 'poster' ||
      managedKindOf(existing?.backdropUrl ?? '') !== 'backdrop';
    const fetched = await this.source.fetch(slug, { withImages: needImages });
    if (!fetched) return null;

    const incoming = { ...fetched.record };
    const tmdbId = incoming.tmdbId ?? (existing?.tmdbId && /^\d+$/.test(existing.tmdbId) ? existing.tmdbId : undefined);
    if (tmdbId) incoming.tmdbId = tmdbId;

    const needTmdb =
      !!tmdbId && (!existing?.syncedAt || !existing.logoUrl || !existing.cast?.length || existing.rating == null);
    const needCast = needTmdb && !existing?.cast?.length;

    const enrichment = needTmdb
      ? await this.enricher.enrich(tmdbId, incoming.mediaType, { withCast: needCast }).catch(() => null)
      : null;

    if (needImages) {
      const imgs = fetched.images;
      const poster = await this.mainImage(existing?.posterUrl, imgs.posters[0], imgs.poster, slug, 'poster');
      const backdrop = await this.mainImage(existing?.backdropUrl, imgs.backdrops[0], imgs.backdrop, slug, 'backdrop');
      if (poster) incoming.posterUrl = poster;
      if (backdrop) incoming.backdropUrl = backdrop;
    }

    let merged = mergeMovieRecord(existing, incoming);
    if (enrichment) merged = applyEnrichment(merged, await this.rehost(enrichment, slug, needCast));
    merged.syncedAt = new Date();

    const saved = await this.writer.upsert(merged);
    this.events.emit(MOVIE_SAVED, new MovieSavedEvent(saved.id, !existing?.syncedAt));
    return saved;
  }

  /** The enrichment with the logo and the cast photos on our storage. The cast is dropped unless [withCast]. */
  private async rehost(e: Enrichment, slug: string, withCast: boolean): Promise<Enrichment> {
    const logo = e.logo
      ? await this.images.processExternalImageUrl(sanitizeLogoPath(e.logo), slug, 'logo').catch(() => null)
      : null;
    const cast: CastMember[] = withCast
      ? await mapWithConcurrency(e.cast, PHOTO_CONCURRENCY, async (m) => {
          const photo = await this.images.rehostActorPhoto(m.id, m.profileUrl).catch(() => null);
          return { ...m, profileUrl: typeof photo === 'string' && !photo.includes('tmdb.org') ? photo : null };
        })
      : [];
    return { ...e, logo: typeof logo === 'string' && managedKindOf(logo) === 'logo' ? logo : undefined, cast };
  }

  /**
   * Our storage path for the main poster/backdrop: kept when already ours (undefined), else the picture re-hosted from the
   * images API (TMDB) or the source CDN. When the re-host fails the CDN link is used so the card is never blank;
   * a TMDB link is never stored.
   */
  private async mainImage(
    current: string | null | undefined,
    tmdbUrl: string | undefined,
    cdnUrl: string | undefined,
    slug: string,
    kind: 'poster' | 'backdrop',
  ): Promise<string | undefined> {
    if (managedKindOf(current ?? '') === kind) return undefined;
    for (const url of [tmdbUrl, cdnUrl]) {
      if (!url) continue;
      const stored = await this.images.processExternalImageUrl(url, slug, kind);
      if (typeof stored === 'string' && managedKindOf(stored) === kind) return stored;
    }
    return cdnUrl?.startsWith('http') ? cdnUrl : undefined;
  }
}
