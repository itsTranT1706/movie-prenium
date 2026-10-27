import { Injectable, Inject, Logger } from '@nestjs/common';
import {
  TOP_BANNER_REPOSITORY,
  TopBannerRepository,
  TopBanner,
} from '../domain';
import { MOVIE_SYNC_PORT, MovieSyncPort } from '@/modules/movie/domain';
import { imageForStorage, isExternalTmdbImage, isLogoPath, toStoredImagePath } from '@/shared/infrastructure/cdn/cdn.util';

export interface CreateTopBannerInput {
  externalId?: string;
  slug?: string;
  title: string;
  originalTitle?: string;
  mediaType?: 'MOVIE' | 'TV';
  description?: string;
  posterUrl?: string;
  backdropUrl?: string;
  logoUrl?: string;
  trailerUrl?: string;
  releaseDate?: string;
  duration?: number;
  rating?: number;
  genres?: string[];
  episodeCurrent?: string;
  quality?: string;
  lang?: string;
  order?: number;
  isActive?: boolean;
}

@Injectable()
export class CreateTopBannerUseCase {
  private readonly logger = new Logger(CreateTopBannerUseCase.name);

  constructor(
    @Inject(TOP_BANNER_REPOSITORY)
    private readonly topBannerRepository: TopBannerRepository,
    @Inject(MOVIE_SYNC_PORT)
    private readonly movieSyncService: MovieSyncPort,
  ) {}

  async execute(input: CreateTopBannerInput): Promise<{
    isFailure: boolean;
    value?: TopBanner;
    error?: { message: string };
  }> {
    // The database stores our own image paths only: a link to TMDB's image CDN is never accepted.
    if ([input.posterUrl, input.backdropUrl, input.logoUrl].some(isExternalTmdbImage)) {
      return { isFailure: true, error: { message: 'Images must be hosted on our storage; TMDB image links are not accepted' } };
    }
    if (input.logoUrl && !isLogoPath(input.logoUrl)) {
      return { isFailure: true, error: { message: 'logoUrl must be a logo (movies/logo/... or a TMDB logo), not a poster/backdrop/other image' } };
    }
    try {
      // Check if externalId already exists
      if (input.externalId) {
        const existing = await this.topBannerRepository.findByExternalId(
          input.externalId,
        );
        if (existing) {
          return {
            isFailure: true,
            error: { message: 'Banner with this externalId already exists' },
          };
        }
      }

      // Sync movie from KKPhim if slug provided
      let movieId: string | null = null;
      if (input.slug) {
        movieId = await this.movieSyncService.findIdBySlug(input.slug);
        if (movieId) {
          this.logger.log(`Linked banner to movie: ${input.slug} → ${movieId}`);
        }
      }

      const banner = await this.topBannerRepository.create({
        movieId: movieId || undefined,
        externalId: input.externalId || null,
        slug: input.slug || null,
        title: input.title,
        originalTitle: input.originalTitle || null,
        mediaType: input.mediaType || 'MOVIE',
        description: input.description || null,
        posterUrl: toStoredImagePath(input.posterUrl) || null,
        backdropUrl: toStoredImagePath(input.backdropUrl) || null,
        logoUrl: imageForStorage('logo', input.logoUrl, input) ?? null,
        trailerUrl: input.trailerUrl || null,
        releaseDate: input.releaseDate || null,
        duration: input.duration || null,
        rating: input.rating || null,
        genres: input.genres || [],
        episodeCurrent: input.episodeCurrent || null,
        quality: input.quality || null,
        lang: input.lang || null,
        order: input.order ?? 0,
        isActive: input.isActive ?? true,
      });

      return { isFailure: false, value: banner };
    } catch (error) {
      this.logger.error(`Failed to create top banner: ${error.message}`);
      return {
        isFailure: true,
        error: { message: 'Failed to create top banner' },
      };
    }
  }
}
