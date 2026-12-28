export interface SourceActor {
  externalId: string;
  /** Spelled so that our users can read it. */
  name: string;
  photoUrl: string | undefined;
  knownFor: string | null;
}

export interface ActorCredit {
  /** TMDB id of the movie. */
  movieId: string;
  originalTitle: string | undefined;
  year: number | undefined;
}

/** Where actors come from. Throws when it does not answer. */
export interface ActorSourcePort {
  /** One page of well-known people; empty after the last. */
  popular(page: number): Promise<SourceActor[]>;
  creditsOf(externalId: string): Promise<ActorCredit[]>;
}

export const ACTOR_SOURCE = Symbol('ACTOR_SOURCE');
