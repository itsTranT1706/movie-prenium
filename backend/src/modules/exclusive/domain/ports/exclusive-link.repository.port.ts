import type { FilmInfo } from '@/shared/domain';
import type { ExclusiveLink, MovieRef } from '../entities/exclusive-link.entity';

/** Writes throw ALREADY_LINKED when either movie has a link, and LINK_NOT_FOUND when the link is gone. */
export interface ExclusiveLinkRepositoryPort {
  findByCmsMovies(cmsMovieIds: string[]): Promise<ExclusiveLink[]>;
  findById(id: string): Promise<ExclusiveLink | null>;
  findActiveBySlug(slug: string): Promise<{ movieId: string; cmsMovieId: string } | null>;
  /** Those that are on, with what is stored about each movie. */
  findActive(): Promise<{ id: string; cmsMovieId: string; movieId: string; info: FilmInfo | null }[]>;
  create(link: {
    cmsMovieId: string;
    movieId: string;
    linkedBy?: string;
    info: FilmInfo | null;
  }): Promise<ExclusiveLink>;
  update(id: string, changes: { isActive?: boolean; movieId?: string }): Promise<ExclusiveLink>;
  /** Null when the CMS knows nothing (any more). */
  saveInfo(id: string, info: FilmInfo | null): Promise<void>;
  delete(id: string): Promise<void>;

  findCatalogMovies(slugs: string[]): Promise<MovieRef[]>;
  /** Released movies of the catalog that may be the same one: the slug or the TMDB id is equal. */
  findSameMovies(slug: string, tmdbId: string | null): Promise<MovieRef[]>;
  isInCatalog(movieId: string): Promise<boolean>;
}

export const EXCLUSIVE_LINK_REPOSITORY = Symbol('EXCLUSIVE_LINK_REPOSITORY');
