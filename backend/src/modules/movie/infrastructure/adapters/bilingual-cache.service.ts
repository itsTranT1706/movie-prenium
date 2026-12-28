import { Inject, Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { BilingualMoviesPort, MOVIE_CATALOG_READER, MovieCatalogReaderPort } from '../../domain';

/** Kept in memory: every movie card asks. */
@Injectable()
export class BilingualCacheService implements BilingualMoviesPort, OnModuleInit {
  private readonly logger = new Logger(BilingualCacheService.name);
  private slugs = new Set<string>();

  constructor(@Inject(MOVIE_CATALOG_READER) private readonly catalog: MovieCatalogReaderPort) {}

  async onModuleInit(): Promise<void> {
    try {
      this.slugs = new Set(await this.catalog.listBilingualSlugs());
    } catch (error) {
      this.logger.error('Could not load the bilingual movies', (error as Error).stack);
    }
  }

  isBilingual(slug: string): boolean {
    return this.slugs.has(slug);
  }

  addSlug(slug: string): void {
    this.slugs.add(slug);
  }

  removeSlug(slug: string): void {
    this.slugs.delete(slug);
  }
}
