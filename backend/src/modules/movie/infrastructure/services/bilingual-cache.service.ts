import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { MOVIE_CATALOG_READER, MovieCatalogReaderPort } from '../../domain';

@Injectable()
export class BilingualCacheService implements OnModuleInit {
  private bilingualSlugs = new Set<string>();

  constructor(@Inject(MOVIE_CATALOG_READER) private readonly catalog: MovieCatalogReaderPort) {}

  async onModuleInit() {
    await this.loadCache();
  }

  async loadCache() {
    try {
      const slugs = await this.catalog.listBilingualSlugs();

      this.bilingualSlugs.clear();
      for (const slug of slugs) {
        this.bilingualSlugs.add(slug);
      }
    } catch (error) {
      console.error('Failed to load bilingual slugs cache:', error);
    }
  }

  isBilingual(slug: string): boolean {
    return this.bilingualSlugs.has(slug);
  }

  addSlug(slug: string) {
    this.bilingualSlugs.add(slug);
  }

  removeSlug(slug: string) {
    this.bilingualSlugs.delete(slug);
  }
}
