import { Injectable, Inject, Logger } from '@nestjs/common';
import {
  TOP_BANNER_REPOSITORY,
  TopBannerRepository,
  TopBanner,
} from '../domain';
import { MOVIE_SYNC_PORT, MovieSyncPort } from '@/modules/movie/domain';
import { imageForStorage, isExternalTmdbImage, isLogoPath, toStoredImagePath } from '@/shared/infrastructure/cdn/cdn.util';

export interface UpdateTopBannerInput {
  id: string;
  slug?: string;
  title?: string;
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
export class UpdateTopBannerUseCase {
  private readonly logger = new Logger(UpdateTopBannerUseCase.name);

  constructor(
    @Inject(TOP_BANNER_REPOSITORY)
    private readonly topBannerRepository: TopBannerRepository,
    @Inject(MOVIE_SYNC_PORT)
    private readonly movieSyncService: MovieSyncPort,
  ) {}

  async execute(input: UpdateTopBannerInput): Promise<{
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
      const existing = await this.topBannerRepository.findById(input.id);
      if (!existing) {
        return { isFailure: true, error: { message: 'Top banner not found' } };
      }

      // Sync movie from KKPhim if slug changes
      const slug = input.slug || existing.slug;
      let movieId: string | null | undefined = undefined;
      if (slug && (input.slug || !existing.movieId)) {
        movieId = await this.movieSyncService.findIdBySlug(slug);
        if (movieId) {
          this.logger.log(`Linked banner to movie: ${slug} → ${movieId}`);
        }
      }

      const updateData: Partial<TopBanner> & { movieId?: string | null } = {};

      if (movieId !== undefined) updateData.movieId = movieId;
      if (input.slug !== undefined) updateData.slug = input.slug;
      if (input.title !== undefined) updateData.title = input.title;
      if (input.originalTitle !== undefined)
        updateData.originalTitle = input.originalTitle;
      if (input.mediaType !== undefined) updateData.mediaType = input.mediaType;
      if (input.description !== undefined)
        updateData.description = input.description;
      if (input.posterUrl !== undefined)
        updateData.posterUrl = toStoredImagePath(input.posterUrl);
      if (input.backdropUrl !== undefined)
        updateData.backdropUrl = toStoredImagePath(input.backdropUrl);
      if (input.logoUrl !== undefined)
        updateData.logoUrl = imageForStorage('logo', input.logoUrl, input);
      if (input.trailerUrl !== undefined)
        updateData.trailerUrl = input.trailerUrl;
      if (input.releaseDate !== undefined)
        updateData.releaseDate = input.releaseDate;
      if (input.duration !== undefined) updateData.duration = input.duration;
      if (input.rating !== undefined) updateData.rating = input.rating;
      if (input.genres !== undefined) updateData.genres = input.genres;
      if (input.episodeCurrent !== undefined)
        updateData.episodeCurrent = input.episodeCurrent;
      if (input.quality !== undefined) updateData.quality = input.quality;
      if (input.lang !== undefined) updateData.lang = input.lang;
      if (input.order !== undefined) updateData.order = input.order;
      if (input.isActive !== undefined) updateData.isActive = input.isActive;

      const banner = await this.topBannerRepository.update(
        input.id,
        updateData,
      );

      return { isFailure: false, value: banner };
    } catch (error) {
      this.logger.error(`Failed to update top banner: ${error.message}`);
      return {
        isFailure: true,
        error: { message: 'Failed to update top banner' },
      };
    }
  }
}
