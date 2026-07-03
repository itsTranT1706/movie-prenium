import { Injectable, OnModuleInit } from '@nestjs/common';
import { PrismaService } from '@/shared/infrastructure/prisma/prisma.service';

@Injectable()
export class BilingualCacheService implements OnModuleInit {
  private bilingualSlugs = new Set<string>();

  constructor(private readonly prisma: PrismaService) {}

  async onModuleInit() {
    await this.loadCache();
  }

  async loadCache() {
    try {
      const movies = await this.prisma.movie.findMany({
        where: { isBilingual: true },
        select: { slug: true },
      });
      
      this.bilingualSlugs.clear();
      for (const movie of movies) {
        if (movie.slug) {
          this.bilingualSlugs.add(movie.slug);
        }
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
