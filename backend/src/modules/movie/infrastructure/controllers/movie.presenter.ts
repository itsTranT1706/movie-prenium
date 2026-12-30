import { Inject, Injectable } from '@nestjs/common';
import { FilmInfo } from '@/shared/domain';
import { sanitizeLogoPath } from '@/shared/utils/image-path';
import { BILINGUAL_MOVIES, BilingualMoviesPort, Movie, StreamSource } from '../../domain';

/** The web gallery shows five and picks them at random; TMDB can attach dozens. */
const MAX_IMAGES = 8;

/** What a card needs. Met by the Movie entity and by the rows linked to an actor or a company. */
export interface CardSource {
  id: string;
  externalId?: string | null;
  slug?: string | null;
  title?: string;
  originalTitle?: string | null;
  mediaType?: string;
  posterUrl?: string | null;
  backdropUrl?: string | null;
  logoUrl?: string | null;
  rating?: number | null;
  releaseDate?: Date | string | null;
  quality?: string | null;
  lang?: string | null;
  episodeCurrent?: string | null;
  duration?: number | null;
  genres?: string[];
  viewCount?: number;
  isExclusive?: boolean;
  info?: FilmInfo;
}

const yearOf = (date?: Date | string | null) => (date ? new Date(date).getFullYear() : undefined);

/** The shapes in which the API shows a movie. */
@Injectable()
export class MoviePresenter {
  constructor(@Inject(BILINGUAL_MOVIES) private readonly bilingual: BilingualMoviesPort) {}

  card = (movie: CardSource) => ({
    ...this.common(movie),
    genres: movie.genres ?? [],
    viewCount: movie.viewCount ?? 0,
  });

  preview(movie: Movie) {
    return {
      id: movie.id,
      slug: movie.slug,
      logoUrl: sanitizeLogoPath(movie.logoUrl),
      trailerUrl: movie.trailerUrl,
      isBilingual: this.isBilingual(movie.slug),
    };
  }

  detail(movie: Movie, sources: StreamSource[]) {
    return {
      ...this.common(movie),
      description: movie.description,
      backdrops: (movie.backdrops ?? []).slice(0, MAX_IMAGES),
      posters: (movie.posters ?? []).slice(0, MAX_IMAGES),
      trailerUrl: movie.trailerUrl,
      genres: movie.genres,
      cast: movie.cast,
      director: movie.director,
      country: movie.country,
      provider: movie.provider,
      sources: this.sources(sources),
    };
  }

  sources(sources: StreamSource[]) {
    return sources.map(({ provider, serverName, quality, language, episodes }) => ({
      provider,
      serverName,
      quality,
      language,
      episodes: episodes.map(({ episodeNumber, title, slug, streamUrl, embedUrl }) => ({
        episodeNumber,
        title,
        slug,
        streamUrl,
        embedUrl,
      })),
    }));
  }

  private common(movie: CardSource) {
    const year = yearOf(movie.releaseDate);
    return {
      id: movie.id,
      externalId: movie.externalId,
      slug: movie.slug,
      title: movie.title,
      originalTitle: movie.originalTitle,
      mediaType: movie.mediaType,
      posterUrl: movie.posterUrl,
      backdropUrl: movie.backdropUrl,
      logoUrl: sanitizeLogoPath(movie.logoUrl),
      rating: movie.rating,
      year,
      releaseDate: year?.toString(),
      quality: movie.quality ?? '',
      lang: movie.lang ?? '',
      episodeCurrent: movie.episodeCurrent ?? '',
      duration: movie.duration,
      isExclusive: movie.isExclusive ?? false,
      info: movie.info,
      isBilingual: this.isBilingual(movie.slug),
    };
  }

  private isBilingual(slug?: string | null): boolean {
    return !!slug && this.bilingual.isBilingual(slug);
  }
}
