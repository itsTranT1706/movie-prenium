import type { TopBanner } from '../entities/top-banner.entity';

/** Texts come from the movie, which the sync keeps up to date; pictures are the ones an editor chose for the banner. */
export function shownBanner(banner: TopBanner) {
  const { movie } = banner;
  return {
    ...banner,
    title: movie?.title || banner.title,
    originalTitle: movie?.originalTitle || banner.originalTitle,
    mediaType: movie?.mediaType ?? banner.mediaType,
    description: movie?.description || banner.description,
    posterUrl: banner.posterUrl || movie?.posterUrl,
    backdropUrl: banner.backdropUrl || movie?.backdropUrl,
    trailerUrl: movie?.trailerUrl || banner.trailerUrl,
    releaseDate: (movie?.releaseDate ?? banner.releaseDate)?.getFullYear().toString() ?? null,
    duration: movie?.duration || banner.duration,
    rating: movie?.rating ?? banner.rating,
    genres: movie?.genres ?? banner.genres,
    quality: movie?.quality || banner.quality,
    lang: movie?.lang || banner.lang,
    episodeCurrent: movie?.episodeCurrent || banner.episodeCurrent,
  };
}
export type ShownBanner = ReturnType<typeof shownBanner>;
