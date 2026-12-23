/** Store-neutral row shapes: extra columns pass through untouched. */
export interface CatalogMovieRecord {
  id: string;
  [key: string]: any;
}

export interface ActorRecord {
  id: string;
  externalId: string;
  name: string;
  profileUrl?: string | null;
  knownForDepartment?: string | null;
  alternativeNames?: string[];
  [key: string]: any;
}

export interface ActorWithMovies extends ActorRecord {
  movies: CatalogMovieRecord[];
}

export interface ActorMoviesOptions {
  /** Only movies from this provider. */
  provider?: string;
  /** Sort movies by release date, newest first. */
  newestFirst?: boolean;
}

export interface IActorRepository {
  /** Accent-insensitive fuzzy name search. Empty query returns []. */
  search(query: string, limit?: number, offset?: number): Promise<ActorRecord[]>;
  /** Number of actors matching the fuzzy search. Empty query returns 0. */
  count(query: string): Promise<number>;
  /** All actors by name ascending, paginated. */
  list(limit: number, offset: number): Promise<ActorRecord[]>;
  /** Total number of actors. */
  countAll(): Promise<number>;
  /** Actor by external (TMDB) id, with linked movies. */
  findByExternalIdWithMovies(
    externalId: string,
    options?: ActorMoviesOptions,
  ): Promise<ActorWithMovies | null>;
  /** Actor by external (TMDB) id, without movies. */
  findByExternalId(externalId: string): Promise<ActorRecord | null>;
  /** Creates the actor or updates name/department (and the photo only when a non-null one is given). */
  upsertByExternalId(input: ActorUpsertInput): Promise<ActorRecord>;
  /** Replaces the actor's linked movies with exactly these movie ids. */
  setMovies(actorId: string, movieIds: string[]): Promise<void>;
  /** Deletes every actor and its movie links (movies stay). Returns the number of actors deleted. */
  deleteAll(): Promise<number>;
}

export interface ActorUpsertInput {
  externalId: string;
  name: string;
  /** Omitted/null on update keeps the stored photo. */
  profileUrl?: string | null;
  knownForDepartment?: string | null;
}

export const ACTOR_REPOSITORY = Symbol('ACTOR_REPOSITORY');
