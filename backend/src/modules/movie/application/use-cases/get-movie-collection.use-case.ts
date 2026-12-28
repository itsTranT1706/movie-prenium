import { Inject, Injectable } from '@nestjs/common';
import {
  Movie,
  MOVIE_CATALOG_READER,
  MOVIE_METADATA,
  MovieCatalogReaderPort,
  MovieCollection,
  MovieMetadataPort,
} from '../../domain';

/** The film series a movie belongs to, with the parts we have replaced by our own entries so they can be opened. */
@Injectable()
export class GetMovieCollectionUseCase {
  constructor(
    @Inject(MOVIE_CATALOG_READER) private readonly catalog: MovieCatalogReaderPort,
    @Inject(MOVIE_METADATA) private readonly metadata: MovieMetadataPort,
  ) {}

  async execute(tmdbId: string, mediaType: 'movie' | 'tv' = 'movie'): Promise<MovieCollection | null> {
    // Shows have seasons, not collections, and their ids overlap with those of films.
    if (mediaType === 'tv') return null;
    const collection = await this.metadata.collectionOf(tmdbId);
    if (!collection) return null;
    const parts = await Promise.all(collection.parts.map((part) => this.ours(part)));
    return new MovieCollection({ ...collection, parts });
  }

  private async ours(part: Movie): Promise<Movie> {
    const stored = part.externalId ? await this.catalog.findByExternalId(part.externalId) : null;
    return stored?.slug ? stored : part;
  }
}
