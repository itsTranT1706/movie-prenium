import { Movie } from '../entities';
import { CastMember } from './movie-record';
import { CatalogPage, CatalogQuery } from './catalog-query';

/**
 * Read side of the movie catalog. Use cases depend on this and nothing else for movie data; the adapter decides where
 * the data lives (PostgreSQL, Directus...). Never fetches from KKPhim/TMDB and never writes.
 */
export interface MovieCatalogReaderPort {
  /** Slug, or a TMDB id when [identifier] is all digits. Null when the catalog does not have the movie. */
  find(identifier: string): Promise<Movie | null>;
  /** The movie with this internal id (any provider, full columns); null for an unknown id or an empty / 'undefined' / 'null' input. */
  findById(id: string): Promise<Movie | null>;
  /** The movie with this TMDB id from ANY provider, slug or not; null for an unknown id or an empty / 'undefined' / 'null' input. */
  findByExternalId(externalId: string): Promise<Movie | null>;
  /** Slugs of every bilingual movie. */
  listBilingualSlugs(): Promise<string[]>;
  /** Id of the movie with this slug, or null. */
  findIdBySlug(slug: string): Promise<string | null>;
  list(query: CatalogQuery): Promise<CatalogPage<Movie>>;
  /** The movies we host ourselves ("Đặc quyền"), newest link first. */
  listExclusive(page: number, limit: number): Promise<CatalogPage<Movie>>;
  /** The most viewed movies of all time, most viewed first. */
  listTop(limit: number): Promise<Movie[]>;
  /**
   * The movies with these ids, in the SAME order as [ids]; unknown ids are skipped, and so are movies only our CMS has
   * unless [includeExclusive] is set (search results, not rankings or suggestions).
   */
  findByIds(ids: string[], options?: { includeExclusive?: boolean }): Promise<Movie[]>;
  /** The stored cast of a movie (slug or TMDB id); empty when unknown. Falls back to plain names when no detailed cast is stored. */
  getCast(identifier: string): Promise<CastMember[]>;
}

export const MOVIE_CATALOG_READER = Symbol('MOVIE_CATALOG_READER');
