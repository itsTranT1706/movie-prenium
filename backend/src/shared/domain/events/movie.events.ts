export const MOVIE_SAVED = 'movie.saved';

export class MovieSavedEvent {
  constructor(
    readonly movieId: string,
    /** True the first time the full details of a movie are stored; false when it was only brought up to date. */
    readonly isNew: boolean,
  ) {}
}

/** A new episode of a show is in the catalog. */
export const EPISODE_RELEASED = 'episode.released';
export interface EpisodeReleased {
  movieId: string;
  movieTitle: string;
  episodeNumber: number;
  lang: string;
  /** It was the last one. */
  isCompleted: boolean;
}

/** A movie people were waiting for is in the catalog. */
export const MOVIE_AVAILABLE = 'movie.available';
export interface MovieAvailable {
  movieId: string;
  movieTitle: string;
  lang: string;
}
