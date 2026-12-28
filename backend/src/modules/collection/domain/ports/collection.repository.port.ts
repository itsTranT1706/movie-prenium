import type { Collection, CollectionWithMovies, MovieToFile, NewCollection } from '../entities/collection.entity';

/** Movies users may not open are left out of what is read. */
export interface CollectionRepositoryPort {
  /** Newest first. */
  findPage(page: number, limit: number): Promise<{ collections: Collection[]; total: number }>;
  findBySlug(slug: string): Promise<CollectionWithMovies | null>;
  findByMovie(movieId: string): Promise<CollectionWithMovies | null>;
  findByName(name: string): Promise<Collection | null>;
  /** The one with this TMDB id or slug, with its pictures brought up to date, or a new one. */
  upsert(collection: NewCollection): Promise<Collection>;
  /** Moves the movie when it is in the collection already. */
  addMovie(collectionId: string, movieId: string, order: number): Promise<void>;

  findMovieToFile(id: string): Promise<MovieToFile | null>;
  /** The film of ours with this TMDB id, or with this original title from about that year. */
  findFilm(film: { tmdbId: string; originalTitle: string | null; year: number | null }): Promise<string | null>;
}

export const COLLECTION_REPOSITORY = Symbol('COLLECTION_REPOSITORY');
