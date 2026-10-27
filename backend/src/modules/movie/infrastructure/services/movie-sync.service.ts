import { Inject, Injectable } from '@nestjs/common';
import { MOVIE_CATALOG_READER, MovieCatalogReaderPort, MovieSyncPort } from '../../domain';

/** Slug lookup delegated to the catalog reader. Never writes; only the sync pipeline does. */
@Injectable()
export class MovieSyncService implements MovieSyncPort {
  constructor(@Inject(MOVIE_CATALOG_READER) private readonly reader: MovieCatalogReaderPort) {}

  async findIdBySlug(slug: string): Promise<string | null> {
    if (!slug) return null;
    return this.reader.findIdBySlug(slug);
  }
}
