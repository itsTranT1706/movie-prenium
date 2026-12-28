import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/shared/infrastructure/prisma';
import { LocatedMovie, MovieLocatorPort } from '../../domain';

const FIELDS = { id: true, slug: true, title: true, externalId: true, mediaType: true, status: true } as const;

@Injectable()
export class MovieLocator implements MovieLocatorPort {
  constructor(private readonly prisma: PrismaService) {}

  async find(...names: (string | null | undefined)[]): Promise<LocatedMovie | null> {
    const wanted = [...new Set(names.flatMap((name) => (name ? [name, name.split('.tmdb.')[0]] : [])))];
    if (!wanted.length) return null;
    const movies = await this.prisma.movie.findMany({
      where: { OR: [{ id: { in: wanted } }, { slug: { in: wanted } }, { externalId: { in: wanted } }] },
      select: FIELDS,
      take: 20,
    });
    for (const name of wanted) {
      const movie =
        movies.find((m) => m.id === name) ??
        movies.find((m) => m.slug === name) ??
        movies.find((m) => m.externalId === name);
      if (movie) return movie;
    }
    return null;
  }
}
