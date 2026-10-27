export interface MovieTitleCandidate {
  id: string;
  originalTitle: string | null;
  releaseDate: Date | string | null;
}

/** Finds catalog movies for TMDB filmography entries. Store-neutral: only ids and match keys leave it. */
export interface ActorMovieMatcherPort {
  /** Ids of the KKPhim movies whose TMDB id is in [tmdbIds]. */
  findIdsByTmdbIds(tmdbIds: string[]): Promise<{ id: string }[]>;
  /** Movies whose original title equals one of [titles], case-insensitive. */
  findByOriginalTitles(titles: string[]): Promise<MovieTitleCandidate[]>;
}

export const ACTOR_MOVIE_MATCHER = Symbol('ACTOR_MOVIE_MATCHER');
