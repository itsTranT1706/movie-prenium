import type { FilmInfo } from './film-info';

/** What a movie looks like wherever it is shown in a list: a favourite, a hand-picked row, a banner. */
export interface MovieCard {
  id: string;
  externalId: string | null;
  slug: string | null;
  title: string;
  originalTitle: string | null;
  mediaType: 'MOVIE' | 'TV';
  description: string | null;
  posterUrl: string | null;
  backdropUrl: string | null;
  logoUrl: string | null;
  trailerUrl: string | null;
  releaseDate: Date | null;
  duration: number | null;
  rating: number | null;
  genres: string[];
  quality: string | null;
  lang: string | null;
  episodeCurrent: string | null;
  /** We host this movie ourselves ("Đặc quyền"). */
  isExclusive: boolean;
  /** Only movies we host have it. */
  info?: FilmInfo;
}

/** The part of a card that lists of saved titles (favourites, watchlists) send to clients. */
export function toMovieSummary(movie: MovieCard) {
  return {
    id: movie.id,
    externalId: movie.externalId,
    title: movie.title,
    mediaType: movie.mediaType,
    description: movie.description,
    posterUrl: movie.posterUrl,
    backdropUrl: movie.backdropUrl,
    releaseDate: movie.releaseDate,
    duration: movie.duration,
    rating: movie.rating,
    genres: movie.genres,
    slug: movie.slug,
    isExclusive: movie.isExclusive,
    info: movie.info,
  };
}
