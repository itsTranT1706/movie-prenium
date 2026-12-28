import { toDate } from '@/shared/dto/movie-fields.dto';
import { imageForStorage, isExternalTmdbImage, isLogoPath, toStoredImagePath } from '@/shared/utils/image-path';
import type { TopBannerChanges } from '../../domain';
import type { UpdateTopBannerDto } from '../dto/top-banner.dto';

/** The database holds pictures of our own only, and a logo is never another picture of the movie. */
export function imageProblem({ posterUrl, backdropUrl, logoUrl }: UpdateTopBannerDto): string | null {
  if ([posterUrl, backdropUrl, logoUrl].some(isExternalTmdbImage)) {
    return 'Images must be hosted on our storage; TMDB image links are not accepted';
  }
  if (logoUrl && !isLogoPath(logoUrl)) {
    return 'logoUrl must be a logo (movies/logo/...), not a poster/backdrop/other image';
  }
  return null;
}

/** The fields an editor sent, as they are stored. What was not sent stays undefined, which leaves the column alone. */
export function toBannerChanges(dto: UpdateTopBannerDto): TopBannerChanges {
  return {
    slug: dto.slug,
    title: dto.title,
    originalTitle: dto.originalTitle,
    mediaType: dto.mediaType,
    description: dto.description,
    posterUrl: toStoredImagePath(dto.posterUrl),
    backdropUrl: toStoredImagePath(dto.backdropUrl),
    logoUrl: imageForStorage('logo', dto.logoUrl, dto),
    trailerUrl: dto.trailerUrl,
    releaseDate: toDate(dto.releaseDate),
    duration: dto.duration,
    rating: dto.rating,
    genres: dto.genres,
    episodeCurrent: dto.episodeCurrent,
    quality: dto.quality,
    lang: dto.lang,
    order: dto.order,
    isActive: dto.isActive,
  };
}
