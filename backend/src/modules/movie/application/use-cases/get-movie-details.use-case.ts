import { Inject, Injectable } from '@nestjs/common';
import {
  Movie,
  MOVIE_CATALOG_READER,
  MovieCatalogReaderPort,
  STREAM_SOURCE,
  StreamSource,
  StreamSourcePort,
} from '../../domain';

/**
 * Movies come from the database only: the sync cron stores every field, so nothing is fetched or written here. The
 * stream sources are read live, because the episode list changes without the movie row changing.
 */
@Injectable()
export class GetMovieDetailsUseCase {
  constructor(
    @Inject(MOVIE_CATALOG_READER) private readonly catalog: MovieCatalogReaderPort,
    @Inject(STREAM_SOURCE) private readonly streams: StreamSourcePort,
  ) {}

  /** Null when the catalog does not have the movie yet. [identifier] is a slug, or a TMDB id (all digits). */
  async movie(identifier: string): Promise<(Movie & { slug: string }) | null> {
    const movie = await this.catalog.find(identifier);
    return movie?.slug ? (movie as Movie & { slug: string }) : null;
  }

  /** Sources of a stored movie, or of one known by its TMDB id only (reached through an actor's filmography). */
  async sources(identifier: string): Promise<StreamSource[]> {
    const movie = await this.movie(identifier);
    if (movie) return this.streams.bySlug(movie.slug);
    return /^\d+$/.test(identifier) ? this.streams.byTmdbId(identifier) : [];
  }
}
