import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '@/shared/infrastructure/prisma';
import { VISIBLE_MOVIE } from '@/shared/infrastructure/prisma/visible-movie';
import { dropTmdbImageFields } from '@/shared/utils/image-path';
import { Collection, CollectionRepositoryPort, CollectionWithMovies, MovieToFile, NewCollection } from '../../domain';

const COLLECTED = {
  collectionMovies: {
    where: { movie: VISIBLE_MOVIE },
    orderBy: { order: 'asc' },
    select: {
      order: true,
      movie: {
        select: {
          id: true,
          title: true,
          originalTitle: true,
          posterUrl: true,
          backdropUrl: true,
          backdrops: true,
          slug: true,
          releaseDate: true,
          quality: true,
          provider: true,
          rating: true,
          lang: true,
          episodeCurrent: true,
          externalId: true,
        },
      },
    },
  },
} satisfies Prisma.CollectionInclude;
type Row = Prisma.CollectionGetPayload<{ include: typeof COLLECTED }>;

const TO_FILE = {
  id: true,
  externalId: true,
  title: true,
  originalTitle: true,
  mediaType: true,
  posterUrl: true,
  backdropUrl: true,
  description: true,
  releaseDate: true,
} satisfies Prisma.MovieSelect;

const toEntity = ({ collectionMovies, ...collection }: Row): CollectionWithMovies => ({
  ...collection,
  movies: collectionMovies.map(({ movie, order }) => ({ ...movie, order })),
});

@Injectable()
export class PrismaCollectionRepository implements CollectionRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  async findPage(page: number, limit: number): Promise<{ collections: Collection[]; total: number }> {
    const [collections, total] = await Promise.all([
      this.prisma.collection.findMany({ skip: (page - 1) * limit, take: limit, orderBy: { createdAt: 'desc' } }),
      this.prisma.collection.count(),
    ]);
    return { collections, total };
  }

  async findBySlug(slug: string): Promise<CollectionWithMovies | null> {
    const row = await this.prisma.collection.findUnique({ where: { slug }, include: COLLECTED });
    return row && toEntity(row);
  }

  async findByMovie(movieId: string): Promise<CollectionWithMovies | null> {
    const where = { collectionMovies: { some: { movieId } } };
    const row = await this.prisma.collection.findFirst({ where, include: COLLECTED });
    return row && toEntity(row);
  }

  findByName(name: string): Promise<Collection | null> {
    return this.prisma.collection.findFirst({ where: { name } });
  }

  async upsert({ posterUrl, backdropUrl, ...collection }: NewCollection): Promise<Collection> {
    const { slug, tmdbId } = collection;
    // The name and the address stay as they are: people have links to them.
    const update = dropTmdbImageFields({ posterUrl, backdropUrl }, ['posterUrl', 'backdropUrl']);
    try {
      return await this.prisma.collection.upsert({
        where: tmdbId ? { tmdbId } : { slug },
        update,
        create: { ...collection, ...update },
      });
    } catch (error) {
      if ((error as { code?: string }).code !== 'P2002') throw error;
      // Another worker was faster, or a collection without a TMDB id has the address: that one is it.
      return this.prisma.collection.findUniqueOrThrow({ where: { slug } });
    }
  }

  async addMovie(collectionId: string, movieId: string, order: number): Promise<void> {
    await this.prisma.collectionMovie.upsert({
      where: { collectionId_movieId: { collectionId, movieId } },
      update: { order },
      create: { collectionId, movieId, order },
    });
  }

  findMovieToFile(id: string): Promise<MovieToFile | null> {
    return this.prisma.movie.findUnique({ where: { id }, select: TO_FILE });
  }

  async findFilm({
    tmdbId,
    originalTitle,
    year,
  }: {
    tmdbId: string;
    originalTitle: string | null;
    year: number | null;
  }) {
    const select = { id: true };
    const byId = await this.prisma.movie.findFirst({
      where: { externalId: tmdbId, mediaType: 'MOVIE', exclusiveOnly: false },
      select,
    });
    if (byId || !originalTitle || !year) return byId?.id ?? null;
    const byTitle = await this.prisma.movie.findFirst({
      where: {
        originalTitle,
        exclusiveOnly: false,
        releaseDate: { gte: new Date(`${year - 1}-07-01`), lt: new Date(`${year + 2}-01-01`) },
      },
      select,
    });
    return byTitle?.id ?? null;
  }
}
