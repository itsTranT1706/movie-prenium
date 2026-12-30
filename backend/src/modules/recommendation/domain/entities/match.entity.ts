/** What is known of a movie when it is compared with somebody's taste. */
export interface MatchSubject {
  id: string;
  title: string;
  genres: string[];
  castNames: string[];
  directors: string[];
}

/** A movie somebody finished, or marked as one they like. */
export interface LikedMovie extends MatchSubject {
  /** A favorite or a warm reaction. Otherwise they only watched it to the end. */
  isLoved: boolean;
}

export interface MovieMatch {
  /** Percent of the catalog that fits this person less well. */
  score: number;
  /** For the viewer to read, at most three. */
  reasons: string[];
}
